// =============================================================
// DIÁRIO DO AGENTE · DIA 1 (decidido em 06/12)
// O plano de ação diz que, no Dia 1, o agente avisa todos os clientes
// com exceção aberta. Aqui, a partir do caminho que as regras já
// decidiram, fica o que o agente fez em cada caso nesse dia:
//   - a mensagem enviada ao cliente (aviso, pergunta ou lembrete)
//   - como o caso ficou depois (encerrado, aguardando, para confirmar...)
//   - a cobrança à transportadora preparada, quando houver
// É a mesma regra do resto do site: nada aqui é decidido pela IA.
// =============================================================

import { dataBR } from "./rotulos.mjs";

// Mensagem que o agente enviou ao cliente no Dia 1.
export function mensagemDoDia(c) {
  const g = c.caminho.grupo;
  const espera = c.aguardandoCliente;
  if (c.tipo === "pagamento_pendente") return espera ? "Lembrete de pagamento" : "Aviso de cancelamento";
  if (espera) {
    if (espera.semResposta.startsWith("revisão humana")) return "Pedido de fotos";
    if (c.tipo === "devolvido_transportadora") return "Pergunta: motivo da devolução";
    if (c.tipo === "endereco_divergente") return "Pergunta: confirmar o endereço";
    if (c.tipo === "item_faltante") return "Pergunta: qual item faltou";
    if (c.tipo === "ruptura_pos_venda") return "Pergunta: equivalente ou reembolso";
    return "Pergunta: reenvio ou reembolso";
  }
  if (g.startsWith("A ·") || g.startsWith("B ·")) return "Mensagem de cuidado";
  if (g.startsWith("C ·") || g === "Rastreio parado · ainda no prazo") return "Aviso com a data correta";
  if (g === "Item faltante · provável brinde") return "Aviso: brinde a caminho";
  if (c.tipo === "falha_personalizacao") return "Aviso de nova produção (data vem depois)";
  return "Aviso: atraso em tratamento";
}

// Como o caso ficou depois do Dia 1.
export function situacaoDepois(c) {
  const espera = c.aguardandoCliente;
  if (espera) return `Aguardando o cliente até ${dataBR(espera.ate)}`;
  if (c.nivel === "agente") {
    if (c.tipo === "pagamento_pendente") return "Pedido cancelado pelo agente";
    if (c.caminho.grupo.startsWith("C ·") || c.caminho.grupo === "Rastreio parado · ainda no prazo")
      return "Agente acompanha a entrega";
    return "Caso encerrado pelo agente";
  }
  if (c.nivel === "confirmacao") return "Preparado para o time confirmar";
  return "Na fila do time";
}

// Linha leve para a tela (a lista completa vai para o navegador).
export function linhaDoDiario(c) {
  return {
    id: c.id,
    tipo: c.tipo,
    nivel: c.nivel,
    grupo: c.caminho.grupo,
    porque: c.caminho.porque,
    mensagem: mensagemDoDia(c),
    depois: situacaoDepois(c),
    cobranca: c.caminho.cobranca ?? null,
  };
}

// Placar do dia.
export function placarDoDia(casos) {
  const contar = (f) => casos.filter(f).length;
  return {
    mensagens: casos.length,
    aguardando: contar((c) => c.aguardandoCliente),
    soAgente: contar((c) => c.nivel === "agente"),
    encerrados: contar((c) => c.nivel === "agente" && !c.aguardandoCliente),
    paraConfirmar: contar((c) => c.nivel === "confirmacao"),
    cobrancas: contar((c) => c.caminho.cobranca),
  };
}
