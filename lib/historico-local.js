// Histórico do agente e auditoria, guardados no navegador (localStorage).
// Protótipo sem banco de dados: numa versão real, isto seria um registro
// central do time. Cada rodada do agente fica gravada com data e modelo,
// para dar transparência ao que ele fez em cada caso.

const CHAVE_HISTORICO = "central-excecoes:historico-agente";
const CHAVE_AUDITORIA = "central-excecoes:auditoria";

function ler(chave) {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(chave) || "{}");
  } catch {
    return {};
  }
}

function gravar(chave, valor) {
  window.localStorage.setItem(chave, JSON.stringify(valor));
  window.dispatchEvent(new Event("historico-agente"));
}

// Histórico: { [pedido]: [{ quando, modelo, analise }] } (mais recente por último)
export function lerHistorico() {
  return ler(CHAVE_HISTORICO);
}

export function registrarRodada(id, resultado) {
  const h = ler(CHAVE_HISTORICO);
  h[id] = [...(h[id] || []), { quando: new Date().toISOString(), modelo: resultado.modelo, analise: resultado.analise }];
  gravar(CHAVE_HISTORICO, h);
}

// Auditoria: { [semana]: { [pedido]: { regra, dados, tom, resultado, nota } } }
export function lerAuditoria(semana) {
  return ler(CHAVE_AUDITORIA)[semana] || {};
}

export function salvarAuditoria(semana, id, avaliacao) {
  const a = ler(CHAVE_AUDITORIA);
  a[semana] = { ...(a[semana] || {}), [id]: avaliacao };
  gravar(CHAVE_AUDITORIA, a);
}

// Chama o agente e já grava a rodada no histórico.
export async function rodarAgente(id) {
  const resposta = await fetch("/api/agente", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro desconhecido.");
  registrarRodada(id, dados);
  return dados;
}
