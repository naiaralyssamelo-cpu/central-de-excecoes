// =============================================================
// FLUXOGRAMA — o caminho de cada exceção
// Estas são as regras decididas no case (decisoes_case.md).
// Elas ficam em código porque precisam dar SEMPRE a mesma resposta.
// A IA não decide o caminho: ela investiga e escreve DENTRO dele.
//
// Cada caminho responde:
//   grupo        → nome curto do caminho
//   agenteFaz    → o que o agente faz sozinho (sempre existe:
//                  "o cliente nunca fica no escuro")
//   timeFaz      → o que precisa de uma pessoa (null = só o agente)
//   destinatarios→ para quem o agente escreve
//   revisaoHumana→ sinal antifraude (o agente sinaliza, a pessoa decide)
//   aguardaCliente→ o time só age depois da resposta do cliente ou do prazo:
//                  { prazo (dias úteis), semResposta (o que fazer se não responder) }
//   porque       → a justificativa, para o manual e para a banca
// =============================================================

import { PARAMETROS, somarDiasUteis } from "./regras.mjs";

const REGUA = PARAMETROS.reguaProvavelExtravio;

// Sinais objetivos para revisão humana (antifraude).
// Premissa: limites definidos no case, ajustáveis.
export const LIMITES_REVISAO = {
  excecoesAbertasDoCliente: 4, // 3+ era comum demais (30% dos casos)
  contatosAtendimento: 3,
  valorPedido: 300,
};

function sinaisDeRisco(caso) {
  const sinais = [];
  if (caso.excecoesDoCliente >= LIMITES_REVISAO.excecoesAbertasDoCliente)
    sinais.push(`cliente com ${caso.excecoesDoCliente} exceções abertas`);
  if (caso.contatosAtendimento >= LIMITES_REVISAO.contatosAtendimento)
    sinais.push(`${caso.contatosAtendimento} contatos com o atendimento em 12 meses`);
  if (caso.valor >= LIMITES_REVISAO.valorPedido)
    sinais.push(`pedido de valor alto (R$ ${caso.valor.toFixed(2)})`);
  return sinais;
}

// Com sinal de fraude, a ação do time começa pela revisão (decidido em 03/12).
const comRevisao = (sinais, acao) =>
  sinais.length ? `Primeiro: revisar os sinais (uma pessoa decide). Depois: ${acao}` : acao;

// Reenvio ou reembolso: o cliente escolhe (CDC art. 35). Decidido em 04/12:
// a mensagem pergunta e dá um prazo curto; o reenvio só sai depois da
// resposta ou do prazo, para não pagar reenvio E reembolso no mesmo pedido.
const PRAZO_ESCOLHA = PARAMETROS.prazoEscolhaReembolso;
const OPCAO_REEMBOLSO = `reenvio ou reembolso, à escolha do cliente (CDC art. 35): com "reembolso", reembolsar; com "reenvio" ou sem resposta em ${PRAZO_ESCOLHA} dias úteis, reenviar`;
const PERGUNTA_ESCOLHA = `perguntar ao cliente: reenvio ou reembolso? (sem resposta em ${PRAZO_ESCOLHA} dias úteis, segue o reenvio)`;
// Caminhos em que o time só age depois da resposta do cliente (ou do prazo).
const ESPERA_ESCOLHA = { prazo: PRAZO_ESCOLHA, semResposta: "reenviar" };
// Com sinal de fraude, a pessoa precisa das fotos (ou da resposta) para decidir:
// o caso espera o cliente e só depois vai para a revisão humana.
const ESPERA_PROVA = {
  prazo: PARAMETROS.esperaRespostaCliente,
  semResposta: "revisão humana decide com os dados disponíveis",
  mesmoComRevisao: true,
};

// O que a Gocase pede à transportadora em cada caminho (decidido em 04/12):
// permite agrupar as cobranças e mandar uma por transportadora, em lote.
export const COBRANCA = {
  prioridade: "Prioridade na entrega",
  rastreio: "Atualização do rastreio",
  provavelExtravio: "Provável extravio",
  indenizacao: "Indenização (extravio)",
  avaria: "Registro de avaria",
};

export function decidirCaminho(caso) {
  switch (caso.tipo) {
    // ---------------- FAMÍLIA 1: TRANSPORTE ----------------
    case "atraso_entrega": {
      if (caso.entregue && caso.atrasoReal)
        return {
          grupo: "A · entregue com atraso real",
          agenteFaz: "mensagem de cuidado ao cliente e encerramento do caso",
          timeFaz: null,
          destinatarios: ["cliente"],
          porque:
            "O produto já chegou. Basta mostrar ao cliente que a marca se importa. O atraso fica registrado contra a transportadora (evidência para a Frente 2).",
        };
      if (caso.entregue && !caso.atrasoReal)
        return {
          grupo: "B · entregue, atraso falso",
          agenteFaz: "mensagem de cuidado ao cliente e encerramento do caso",
          timeFaz: null,
          destinatarios: ["cliente"],
          porque:
            "A transportadora cumpriu o prazo contratado; o 'atraso' veio da data prometida calculada em dias corridos. Evidência para corrigir a fórmula (Frente 2).",
        };
      if (!caso.atrasoReal)
        return {
          grupo: "C · a caminho, atraso falso",
          agenteFaz: `avisar o cliente com a data correta (${caso.prazoCorreto}) e vigiar`,
          timeFaz: null,
          destinatarios: ["cliente"],
          porque:
            "O pedido ainda está dentro do prazo correto. Se a data correta passar sem entrega, o caso vira grupo D.",
        };
      if (caso.diasAtrasoReal <= REGUA)
        return {
          grupo: "D · atraso real até 10 dias úteis",
          agenteFaz: "escrever a cobrança para a transportadora e depois avisar o cliente",
          timeFaz: "acionar a transportadora pedindo prioridade na entrega",
          destinatarios: ["transportadora", "cliente"],
          cobranca: COBRANCA.prioridade,
          porque:
            "Primeiro a transportadora, depois o cliente: assim a mensagem já diz que a transportadora foi acionada.",
        };
      return {
        grupo: "D · atraso real acima de 10 dias úteis",
        agenteFaz: `${PERGUNTA_ESCOLHA}; escrever a cobrança à transportadora`,
        timeFaz: `tratar como provável extravio: ${OPCAO_REEMBOLSO}; cobrar a transportadora`,
        aguardaCliente: ESPERA_ESCOLHA,
        cobranca: COBRANCA.provavelExtravio,
        destinatarios: ["cliente", "transportadora"],
        porque:
          "Régua de 10 dias úteis: política pública da Gocase (5 du de tolerância + 5 du de apuração) e salto da chance de cancelamento de 22% para 40%.",
      };
    }

    case "rastreio_parado": {
      if (!caso.atrasoReal)
        return {
          grupo: "Rastreio parado · ainda no prazo",
          agenteFaz: "avisar o cliente com a data correta e vigiar",
          timeFaz: null,
          destinatarios: ["cliente"],
          porque: "Ainda dentro do prazo contratado. Mesma régua do atraso.",
        };
      if (caso.diasAtrasoReal <= REGUA)
        return {
          grupo: "Rastreio parado · até 10 dias úteis",
          agenteFaz: "escrever a cobrança de atualização à transportadora e avisar o cliente",
          timeFaz: "cobrar atualização do rastreio da transportadora",
          destinatarios: ["transportadora", "cliente"],
          cobranca: COBRANCA.rastreio,
          porque: "Rastreio parado é um atraso sem notícia: mesma régua do grupo D.",
        };
      return {
        grupo: "Rastreio parado · acima de 10 dias úteis",
        agenteFaz: `${PERGUNTA_ESCOLHA}; escrever a cobrança à transportadora`,
        timeFaz: `tratar como provável extravio: ${OPCAO_REEMBOLSO}; cobrar a transportadora`,
        aguardaCliente: ESPERA_ESCOLHA,
        cobranca: COBRANCA.provavelExtravio,
        destinatarios: ["cliente", "transportadora"],
        porque: "Passou da régua de 10 dias úteis.",
      };
    }

    case "extravio":
      return {
        grupo: "Extravio",
        agenteFaz: `${PERGUNTA_ESCOLHA}; escrever o pedido de indenização`,
        timeFaz: `${OPCAO_REEMBOLSO}; pedir indenização à transportadora`,
        aguardaCliente: ESPERA_ESCOLHA,
        cobranca: COBRANCA.indenizacao,
        destinatarios: ["cliente", "transportadora"],
        porque:
          "A transportadora já confirmou a perda: não há o que esperar. Reenviar custa ~40% de um reembolso.",
      };

    case "devolvido_transportadora":
      return {
        grupo: "Devolvido",
        agenteFaz:
          "mostrar o endereço cadastrado e perguntar o motivo: endereço errado / ninguém em casa / não quero mais / outro",
        timeFaz:
          "conforme a resposta: reenviar, cancelar e reembolsar, ou analisar. Sem resposta em 5 dias úteis: cancelar e reembolsar",
        destinatarios: ["cliente"],
        aguardaCliente: { prazo: PARAMETROS.esperaRespostaCliente, semResposta: "cancelar e reembolsar" },
        porque:
          "Os dados não registram o motivo da devolução. O agente passa a coletá-lo: a solução cria o dado que falta.",
      };

    case "avaria_transporte": {
      const sinais = sinaisDeRisco(caso);
      return {
        grupo: "Avaria",
        agenteFaz: sinais.length
          ? "pedir foto do produto e da etiqueta da caixa"
          : `pedir foto do produto e da etiqueta da caixa; ${PERGUNTA_ESCOLHA}`,
        timeFaz: comRevisao(sinais, `${OPCAO_REEMBOLSO}; registrar a avaria contra a transportadora`),
        destinatarios: ["cliente"],
        aguardaCliente: sinais.length ? ESPERA_PROVA : ESPERA_ESCOLHA,
        revisaoHumana: sinais.length ? sinais : null,
        cobranca: COBRANCA.avaria,
        porque:
          "Foto protege contra fraude e serve de prova para cobrar a transportadora. O agente não julga a foto: sinaliza e uma pessoa decide.",
      };
    }

    // ---------------- FAMÍLIA 2: PRODUTO E PRODUÇÃO ----------------
    case "item_faltante": {
      const soUmItem = caso.qtdItens === 1;
      if (soUmItem && !caso.brinde)
        return {
          grupo: "Item faltante · caixa vazia?",
          agenteFaz: "perguntar o que aconteceu e registrar",
          timeFaz: "Primeiro: revisar os sinais (uma pessoa decide). Depois: reenviar ou não, conforme a análise",
          destinatarios: ["cliente"],
          aguardaCliente: ESPERA_PROVA,
          revisaoHumana: ["pedido de 1 item, sem brinde: a caixa teria chegado vazia"],
          porque: "Pode ser erro de registro ou fraude.",
        };
      return {
        grupo: soUmItem ? "Item faltante · provável brinde" : "Item faltante",
        agenteFaz: soUmItem
          ? "avisar que o brinde que faltou será enviado (não precisa perguntar: o pedido tem 1 item, então só pode ter faltado o brinde)"
          : `perguntar qual item faltou (lista do pedido em opções) e se prefere receber o item ou o reembolso dele (sem resposta em ${PRAZO_ESCOLHA} dias úteis, o time confere a separação no CD e envia o item)`,
        timeFaz: soUmItem
          ? "enviar só o brinde"
          : `enviar só o item faltante (brinde, se for o caso) ou reembolsar o item, à escolha do cliente (CDC art. 35). Sem resposta em ${PRAZO_ESCOLHA} dias úteis: conferir a separação no CD e enviar o item`,
        destinatarios: ["cliente"],
        aguardaCliente: soUmItem ? null : { prazo: PRAZO_ESCOLHA, semResposta: "conferir a separação no CD e enviar o item" },
        porque: soUmItem
          ? "Pedido de 1 item com brinde: o item faltante só pode ser o brinde."
          : "Enviar apenas o que faltou é o caminho mais barato.",
      };
    }

    case "falha_personalizacao":
      return {
        grupo: "Falha de personalização",
        // Decidido em 06/12: duas mensagens. A 1ª sai no Dia 1, sem data (só o
        // time sabe quando a peça fica pronta); a 2ª leva a data definida pelo time.
        agenteFaz:
          "avisar o cliente já no Dia 1 que o produto está sendo produzido de novo (sem data); quando o time definir a nova data, enviar a 2ª mensagem com ela",
        timeFaz: "produzir de novo em outra máquina (nunca na IMP-02), definir a nova data para o agente avisar o cliente e enviar",
        destinatarios: ["cliente"],
        prioridadeAlta: true,
        porque:
          "A falha é pega dentro de casa, antes do envio: o cliente provavelmente não sabe e está esperando no escuro.",
      };

    case "vazamento_produto": {
      if (caso.loteDefeituoso)
        return {
          grupo: "Vazamento · lote L2607-B",
          agenteFaz: `${PERGUNTA_ESCOLHA} (o reenvio sai de outro lote)`,
          timeFaz: `reenviar de OUTRO lote, sem pedir foto; ${OPCAO_REEMBOLSO}`,
          destinatarios: ["cliente"],
          aguardaCliente: ESPERA_ESCOLHA,
          porque: "Defeito conhecido do lote: não faz sentido pedir prova ao cliente.",
        };
      const sinais = sinaisDeRisco(caso);
      return {
        grupo: "Vazamento · outros lotes",
        agenteFaz: sinais.length
          ? "pedir foto do produto e da etiqueta"
          : `pedir foto do produto e da etiqueta; ${PERGUNTA_ESCOLHA}`,
        timeFaz: comRevisao(sinais, OPCAO_REEMBOLSO),
        destinatarios: ["cliente"],
        aguardaCliente: sinais.length ? ESPERA_PROVA : ESPERA_ESCOLHA,
        revisaoHumana: sinais.length ? sinais : null,
        porque: "Mesmo caminho da avaria.",
      };
    }

    case "ruptura_pos_venda":
      return {
        grupo: "Ruptura pós-venda",
        agenteFaz:
          "oferecer produto equivalente ou reembolso (aguardar reposição só se o time confirmar o prazo, e mesmo assim avisar a data)",
        timeFaz: "executar a escolha do cliente. Sem resposta em 5 dias úteis: reembolsar",
        destinatarios: ["cliente"],
        aguardaCliente: { prazo: PARAMETROS.esperaRespostaCliente, semResposta: "reembolsar" },
        porque:
          "O site vendeu sem estoque e os dados não informam quando o estoque volta. CDC art. 35: o cliente escolhe.",
      };

    // ---------------- FAMÍLIA 3: CLIENTE E CADASTRO ----------------
    case "pagamento_pendente":
      return {
        grupo: "Pagamento pendente",
        agenteFaz:
          caso.diasUteisDesdePedido > PARAMETROS.esperaRespostaCliente
            ? "cancelar o pedido e avisar: 'se ainda quiser, é só comprar por aqui'"
            : "enviar lembrete com novo link de pagamento (1º e 3º dia útil)",
        timeFaz: null,
        destinatarios: ["cliente"],
        // O prazo conta da data do pedido; quem já passou dele é cancelado agora.
        aguardaCliente:
          caso.diasUteisDesdePedido > PARAMETROS.esperaRespostaCliente
            ? null
            : {
                ate: somarDiasUteis(caso.dataPedido, PARAMETROS.esperaRespostaCliente),
                prazo: PARAMETROS.esperaRespostaCliente,
                semResposta: "cancelar o pedido (nada foi pago)",
              },
        porque:
          "Nada foi pago, então não há reembolso. Sem pagamento em 5 dias úteis, cancela automaticamente.",
      };

    case "endereco_divergente":
      return {
        grupo: "Endereço divergente",
        agenteFaz:
          "mostrar o endereço cadastrado: 'está certo' ou 'corrigir'. Confirmado ou corrigido, o pedido segue. Sem resposta em 5 dias úteis: preparar o cancelamento e o reembolso para o time confirmar",
        // Decidido em 04/12: reembolso é ação com custo, então passa por uma pessoa.
        timeFaz: "só se o cliente não responder em 5 dias úteis: confirmar o cancelamento e o reembolso preparados pelo agente",
        destinatarios: ["cliente"],
        aguardaCliente: { prazo: PARAMETROS.esperaRespostaCliente, semResposta: "cancelar e reembolsar" },
        prioridadeAlta: caso.diasDesdePedido > 30,
        porque: "Detectado antes do envio e o cliente já pagou: precisa de resposta rápida.",
      };

    default:
      return {
        grupo: "Não mapeado",
        agenteFaz: "encaminhar para o time",
        timeFaz: "analisar",
        destinatarios: [],
        porque: "Tipo de exceção fora do fluxograma.",
      };
  }
}

// -------------------------------------------------------------
// NÍVEL DE RESOLUÇÃO (decidido em 04/12)
// Quem resolve cada caso. O critério é o RISCO DA AÇÃO, não a dificuldade:
//   1. agente      → só informação (avisar, lembrar, cancelar o que não foi pago).
//                    Nada sai do caixa nem do estoque; um erro custa pouco.
//   2. confirmacao → a ação mexe com dinheiro, estoque ou terceiros (reenvio,
//                    reembolso, cobrança), MAS a regra já decidiu com dados
//                    objetivos. O agente prepara tudo; uma pessoa confere e confirma.
//   3. time        → a decisão depende de algo que a IA não consegue verificar com
//                    segurança (foto que pode ter sido gerada por IA, caixa vazia
//                    para investigar) ou exige produção (personalizar de novo).
// -------------------------------------------------------------
export const NIVEIS = {
  agente: {
    nome: "Só o agente",
    criterio: "Só informação: avisar, lembrar ou cancelar o que não foi pago.",
    porque: "Nada sai do caixa nem do estoque e a regra é objetiva. Um erro custa pouco e pode ser corrigido com outra mensagem.",
  },
  confirmacao: {
    nome: "Agente + confirmação do time",
    criterio: "A ação mexe com dinheiro, estoque ou terceiros, mas a regra já decidiu com dados objetivos (datas, status, resposta do cliente).",
    porque: "A ação tem custo, mas a decisão já foi tomada pela regra.",
    naoSoAgente:
      "É uma ação com custo e difícil de desfazer: o produto sai do estoque, o dinheiro volta ao cliente, a empresa se compromete com a transportadora. Alguém da empresa precisa responder por ela, e a confirmação também protege contra um erro da IA.",
    naoSoTime:
      "Não há o que decidir: a regra já definiu a ação e o agente deixa tudo pronto (mensagem, cobrança, reenvio). A pessoa só confere e confirma, em segundos, em vez de tratar o caso do zero.",
  },
  time: {
    nome: "Só o time",
    criterio: "A decisão depende de algo que a IA não consegue verificar com segurança, ou exige produção.",
    porque: "Avaliar se uma foto é real (ela pode ter sido gerada por IA), investigar uma caixa que chegou vazia ou produzir de novo um produto personalizado pedem julgamento humano ou trabalho físico. Usar IA para julgar a prova seria trocar um risco por outro.",
  },
};

export function nivelDeResolucao(caso, caminho = decidirCaminho(caso)) {
  if (!caminho.timeFaz) return "agente";
  if (
    caminho.revisaoHumana ||
    caso.tipo === "falha_personalizacao" ||
    caso.tipo === "avaria_transporte" ||
    (caso.tipo === "vazamento_produto" && !caso.loteDefeituoso)
  )
    return "time";
  return "confirmacao";
}

// -------------------------------------------------------------
// CAUSA RAIZ (Frente 2) — a qual grupo do "mapa dos 100%" o caso pertence
// Nomes revistos em 04/12 ("Ruído de base" não era claro).
// -------------------------------------------------------------
export const CAUSA_DISPERSA = "Exceções dispersas (sem padrão)";
export const CAUSA_SEM_DADO = "Causa sem registro (falta o dado)";
export const CAUSA_CLIENTE = "Pagamento não concluído pelo cliente";

export function causaRaiz(caso) {
  if (caso.tipo === "falha_personalizacao" && caso.maquina === "IMP-02") return "IMP-02";
  if (caso.loteDefeituoso) return "Lote L2607-B";
  if (caso.tipo === "item_faltante" && caso.cd === "CD2" && caso.turno === "noite")
    return "CD2 noite (brinde)";
  if (
    caso.transportadora === "Rota Express" &&
    caso.nordeste &&
    ((caso.tipo === "atraso_entrega" && caso.atrasoReal) || caso.tipo === "rastreio_parado")
  )
    return "Rota Express no Nordeste";
  if (
    caso.tipo === "avaria_transporte" &&
    (caso.transportadora === "Carga Norte" || caso.marca === "Lescent")
  )
    return "Avaria: Carga Norte + Lescent";
  if (caso.tipo === "atraso_entrega" && !caso.atrasoReal) return "Fórmula da data prometida";
  if (caso.tipo === "endereco_divergente") return "Validação de endereço (CEP)";
  if (caso.tipo === "ruptura_pos_venda") return "Estoque integrado ao site";
  if (caso.tipo === "devolvido_transportadora" || caso.tipo === "extravio") return CAUSA_SEM_DADO;
  if (caso.tipo === "pagamento_pendente") return CAUSA_CLIENTE;
  return CAUSA_DISPERSA;
}
