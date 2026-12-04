// =============================================================
// ROTA DO AGENTE  (POST /api/agente  com  { "id": "GC7004826" })
//
// Roda no SERVIDOR (na Vercel), nunca no navegador. Por isso a
// chave do Gemini fica protegida: quem abre o site não a vê.
//
// Passo a passo:
//   1. acha o caso pelo número do pedido
//   2. monta as instruções + os dados do caso (lib/instrucoes-agente.mjs)
//   3. chama o Gemini pedindo resposta em JSON
//   4. devolve ao site o caminho (decidido pelo código) + o texto da IA
// =============================================================

import casos from "../../../dados/processado/casos.json";
import { INSTRUCOES_AGENTE, montarPedidoAoAgente } from "../../../lib/instrucoes-agente.mjs";

// Modelo principal + reservas. Se um estiver fora do ar ou lotado (o plano
// gratuito às vezes responde "alta demanda"), a rota tenta o próximo.
// O gemini-2.5-flash foi aposentado para contas novas (erro 404 em 03/12).
const MODELOS = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite,gemini-flash-lite-latest,gemini-flash-latest")
  .split(",")
  .map((m) => m.trim());
const TENTAR_PROXIMO = [404, 429, 500, 503];
const CAMPOS = ["resumo", "mensagemCliente", "mensagemTransportadora", "proximoPassoTime", "alertaParaOTime"];

function erro(mensagem, status) {
  return Response.json({ erro: mensagem }, { status });
}

export async function POST(request) {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) return erro("A chave do Gemini não está configurada (GEMINI_API_KEY).", 500);

  let id;
  try {
    ({ id } = await request.json());
  } catch {
    return erro("Envie o número do pedido no formato { id: 'GC...' }.", 400);
  }

  const caso = casos.find((c) => c.id === id);
  if (!caso) return erro(`Pedido ${id} não encontrado.`, 404);

  const corpo = JSON.stringify({
    systemInstruction: { parts: [{ text: INSTRUCOES_AGENTE }] },
    contents: [{ role: "user", parts: [{ text: montarPedidoAoAgente(caso) }] }],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.3, // baixa: queremos respostas consistentes, não criativas
    },
  });

  let resposta, modeloUsado;
  for (const modelo of MODELOS) {
    resposta = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
        body: corpo,
      }
    );
    modeloUsado = modelo;
    if (resposta.ok) break;
    console.error("Erro do Gemini:", modelo, resposta.status, (await resposta.text()).slice(0, 300));
    if (!TENTAR_PROXIMO.includes(resposta.status)) break;
  }

  if (!resposta.ok) {
    if (resposta.status === 429 || resposta.status === 503)
      return erro("O Gemini está lotado ou no limite gratuito. Tente de novo em alguns segundos.", 503);
    return erro(`O Gemini respondeu com erro ${resposta.status}.`, 502);
  }

  const dados = await resposta.json();
  const texto = (dados.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");

  let analise;
  try {
    analise = JSON.parse(texto);
  } catch {
    console.error("Resposta fora do formato:", texto);
    return erro("A IA respondeu fora do formato combinado. Tente rodar de novo.", 502);
  }

  // Garante os 5 campos combinados (o que faltar vira null).
  const saida = Object.fromEntries(CAMPOS.map((campo) => [campo, analise[campo] ?? null]));

  return Response.json({
    pedido: caso.id,
    caminho: caso.caminho, // decidido pelo código, não pela IA
    executor: caso.executor,
    causa: caso.causa,
    risco: caso.risco,
    analise: saida,
    modelo: modeloUsado,
  });
}
