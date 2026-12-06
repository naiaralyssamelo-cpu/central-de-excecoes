// =============================================================
// ROTA "PERGUNTE AO AGENTE"  (POST /api/perguntar)
// Corpo: { pergunta, historico: [{ quem: "time"|"agente", texto }], casoAtual }
//
// Roda no SERVIDOR (a chave do Gemini não vai para o navegador).
// A IA responde só com o contexto montado em lib/contexto-pergunta.mjs:
// números do dia, regras de cada caminho e os casos citados.
// =============================================================

import casos from "../../../dados/processado/casos.json";
import resumo from "../../../dados/processado/resumo.json";
import { INSTRUCOES_PERGUNTA, montarContexto } from "../../../lib/contexto-pergunta.mjs";

const MODELOS = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite,gemini-flash-lite-latest,gemini-flash-latest")
  .split(",")
  .map((m) => m.trim());
const TENTAR_PROXIMO = [404, 429, 500, 503];
const MAX_PERGUNTA = 500;
const MAX_HISTORICO = 6;

function erro(mensagem, status) {
  return Response.json({ erro: mensagem }, { status });
}

export async function POST(request) {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) return erro("A chave do Gemini não está configurada (GEMINI_API_KEY).", 500);

  let pergunta, historico, casoAtual;
  try {
    ({ pergunta, historico = [], casoAtual = null } = await request.json());
  } catch {
    return erro("Envie a pergunta no formato { pergunta: '...' }.", 400);
  }
  pergunta = String(pergunta ?? "").trim().slice(0, MAX_PERGUNTA);
  if (!pergunta) return erro("Escreva uma pergunta.", 400);

  // A conversa recente vai junto, para o agente entender "e esse caso?".
  const anteriores = (Array.isArray(historico) ? historico : []).slice(-MAX_HISTORICO).map((m) => ({
    role: m.quem === "agente" ? "model" : "user",
    parts: [{ text: String(m.texto ?? "").slice(0, 1500) }],
  }));
  const textoDaConversa = [...anteriores.map((m) => m.parts[0].text), pergunta].join(" ");

  const contexto = montarContexto({
    casos,
    resumo,
    pergunta: textoDaConversa,
    casoAtual: typeof casoAtual === "string" ? casoAtual : null,
  });

  const corpo = JSON.stringify({
    systemInstruction: { parts: [{ text: `${INSTRUCOES_PERGUNTA}\n\n${contexto}` }] },
    contents: [...anteriores, { role: "user", parts: [{ text: pergunta }] }],
    generationConfig: { temperature: 0.2 },
  });

  let resposta, modeloUsado;
  for (const modelo of MODELOS) {
    resposta = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
      body: corpo,
    });
    modeloUsado = modelo;
    if (resposta.ok) break;
    console.error("Erro do Gemini (perguntar):", modelo, resposta.status, (await resposta.text()).slice(0, 300));
    if (!TENTAR_PROXIMO.includes(resposta.status)) break;
  }

  if (!resposta.ok) {
    if (resposta.status === 429 || resposta.status === 503)
      return erro("O Gemini está lotado ou no limite gratuito. Tente de novo em alguns segundos.", 503);
    return erro(`O Gemini respondeu com erro ${resposta.status}.`, 502);
  }

  const dados = await resposta.json();
  const texto = (dados.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
  if (!texto) return erro("A IA não respondeu. Tente de novo.", 502);

  return Response.json({ resposta: texto, modelo: modeloUsado });
}
