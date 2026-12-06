// =============================================================
// PERGUNTE AO AGENTE (decidido em 06/12)
// Monta o que a IA pode usar para responder às dúvidas do time:
// os princípios, os números do dia, as regras de cada caminho e,
// quando a pergunta cita um pedido, os dados desse caso.
// A IA responde só com isso: não é um chat genérico, e ela não muda
// nenhuma regra (o código decide, a IA explica).
// =============================================================

import { PARAMETROS } from "./regras.mjs";
import { NIVEIS } from "./fluxograma.mjs";
import { PRINCIPIOS } from "./principios.mjs";
import { NOME_TIPO, dataBR, reais } from "./rotulos.mjs";
import { mensagemDoDia, situacaoDepois, placarDoDia } from "./diario.mjs";

export const INSTRUCOES_PERGUNTA = `Você é o agente de IA da Central de Exceções da Gocase e GoBeauté. Quem pergunta é uma pessoa do time de Operações.

# Como responder
- Responda em português do Brasil, de forma curta e direta (no máximo 6 frases ou uma lista curta). Sem markdown pesado: use no máximo listas com "-".
- Use APENAS as informações do bloco CONTEXTO. Se a resposta não estiver lá, diga com clareza que essa informação não está nos dados da Central e, se fizer sentido, diga onde o time pode olhar no site (Diagnóstico, Fila do dia, Agente, Diário do agente, Auditoria, Consultas rápidas).
- Nunca invente números, pedidos, datas, nomes de clientes ou regras.
- Valores em reais no formato brasileiro (R$ 401,01).
- Nunca escreva os nomes técnicos dos campos do contexto (ex.: listaCompletaNoSite, porCaminho): use linguagem natural.
- Quando um número for a soma de várias situações (ex.: os 455 encerrados ou acompanhados = encerrados + acompanhando a entrega + cancelados), responda com TODAS as partes, cada uma com seu link.
- Quando perguntarem "quais são" os casos de um grupo (ex.: os encerrados, os que aguardam o cliente), responda com a divisão por caminho, cite até 5 pedidos de exemplo e indique a lista completa escrevendo o link desse grupo exatamente como está no contexto (ex.: "Lista completa: /agente/diario?situacao=..."). Não diga que a informação não existe se ela estiver no contexto.
- Ao indicar uma página, escreva o caminho dela (ex.: /fila) para virar link.
- Quando a resposta está no contexto, apenas responda: não comente de onde veio a informação. Cite datas e prazos concretos quando existirem (ex.: "até 07/10").
- Você não decide nem muda regras: o caminho de cada caso é decidido pelo código. Se o time quiser fazer diferente da regra, explique a regra e diga que mudanças passam pela liderança.
- Hoje é o Dia 1 do plano (${dataBR(PARAMETROS.dataReferencia)}). O agente começou a trabalhar hoje: não existe histórico de dias anteriores. Se perguntarem sobre a semana passada ou dias anteriores, explique isso e conte o que foi feito hoje.
- Fale do que "eu fiz" quando a pergunta for sobre as ações do agente (ex.: "Hoje eu avisei os 2.000 clientes...").
- Para ações com custo ou risco (reenvio, reembolso, cobrança), lembre que quem confirma é o time.
- Dias úteis não contam fins de semana nem feriados nacionais.`;

// Regras de cada caminho, agrupadas (um caminho por linha).
function regrasPorCaminho(casos) {
  const mapa = new Map();
  for (const c of casos) {
    const cam = c.caminho;
    const chave = cam.grupo + (c.aguardandoCliente ? " [aguarda o cliente]" : "");
    const atual = mapa.get(chave);
    if (atual) {
      atual.casos++;
      continue;
    }
    mapa.set(chave, {
      caminho: chave,
      tipo: NOME_TIPO[c.tipo],
      casos: 1,
      grupoDeResolucao: NIVEIS[c.nivel].nome,
      porque: cam.porque,
      agenteFaz: cam.agenteFaz,
      timeFaz: cam.timeFaz ?? "nada: o agente resolve sozinho",
      esperaDoCliente: c.aguardandoCliente
        ? `${c.aguardandoCliente.prazo} dias úteis; sem resposta: ${c.aguardandoCliente.semResposta}`
        : null,
      cobrancaATransportadora: cam.cobranca ?? null,
      revisaoHumana: cam.revisaoHumana ? "sim, quando há sinais de fraude" : null,
      mensagemDoDia1: mensagemDoDia(c),
    });
  }
  return [...mapa.values()];
}

function dadosDoCaso(c) {
  return {
    pedido: c.id,
    marca: c.marca,
    produto: c.produto,
    valor: c.valor,
    tipo: NOME_TIPO[c.tipo],
    status: c.status,
    dataPedido: dataBR(c.dataPedido),
    dataPrometidaAoCliente: dataBR(c.dataPrometida),
    prazoCorreto: dataBR(c.prazoCorreto),
    entregue: c.entregue,
    dataEntrega: c.dataEntrega ? dataBR(c.dataEntrega) : null,
    diasUteisDeAtrasoReal: c.diasAtrasoReal,
    transportadora: c.transportadora,
    cidadeUF: `${c.cidade}/${c.uf}`,
    diasUteisEsperando: c.esperaDias,
    clienteFiel: c.clienteFiel,
    causaRaiz: c.causa,
    dinheiroEmRisco: c.risco.total,
    grupoDeResolucao: NIVEIS[c.nivel].nome,
    caminho: c.caminho.grupo,
    porque: c.caminho.porque,
    agenteFaz: c.caminho.agenteFaz,
    timeFaz: c.caminho.timeFaz ?? "nada: o agente resolve sozinho",
    sinaisDeFraude: c.caminho.revisaoHumana ?? null,
    cobrancaATransportadora: c.caminho.cobranca ?? null,
    mensagemEnviadaNoDia1: mensagemDoDia(c),
    situacaoAgora: situacaoDepois(c),
    aguardandoCliente: c.aguardandoCliente
      ? { ate: dataBR(c.aguardandoCliente.ate), semResposta: c.aguardandoCliente.semResposta }
      : null,
    posicaoNaFilaDoTime: c.executor === "time" && !c.aguardandoCliente ? c.posicaoFila : null,
    slaDoTimeEstourado: c.slaEstourado,
  };
}

const ID_PEDIDO = /\bG[BC]\d{7}\b/gi;

export function montarContexto({ casos, resumo, pergunta, casoAtual }) {
  const t = resumo.totais;
  const placar = placarDoDia(casos);
  const contarPor = (f) => casos.reduce((m, c) => ((m[f(c)] = (m[f(c)] || 0) + 1), m), {});

  const ids = [...new Set([...(pergunta.match(ID_PEDIDO) || []), ...(casoAtual ? [casoAtual] : [])].map((i) => i.toUpperCase()))];
  const citados = ids.slice(0, 3).map((id) => casos.find((c) => c.id === id) || { naoEncontrado: id });

  const topoFila = casos
    .filter((c) => c.executor === "time" && !c.aguardandoCliente && c.posicaoFila)
    .sort((a, b) => a.posicaoFila - b.posicaoFila)
    .slice(0, 10)
    .map((c) => `#${c.posicaoFila} ${c.id} · ${c.caminho.grupo} · ${reais(c.risco.total)} em risco`);

  // Detalhe de cada situação do Dia 1: quantos casos, de quais caminhos,
  // exemplos (maior risco primeiro) e o link do Diário já filtrado.
  const situacao = (c) => situacaoDepois(c).replace(/ até .*/, "");
  const detalhePorSituacao = Object.fromEntries(
    [...new Set(casos.map(situacao))].map((s) => {
      const doGrupo = casos.filter((c) => situacao(c) === s).sort((a, b) => b.risco.total - a.risco.total);
      return [
        s,
        {
          casos: doGrupo.length,
          porCaminho: doGrupo.reduce((m, c) => ((m[c.caminho.grupo] = (m[c.caminho.grupo] || 0) + 1), m), {}),
          exemplosDeMaiorRisco: doGrupo.slice(0, 5).map((c) => `${c.id} (${c.caminho.grupo}, ${reais(c.risco.total)} em risco)`),
          listaCompletaNoSite: `/agente/diario?situacao=${encodeURIComponent(s)}`,
        },
      ];
    })
  );

  const contexto = {
    hoje: `Dia 1 do plano · ${dataBR(PARAMETROS.dataReferencia)}`,
    ondeVerNoSite: {
      "Diário do agente (lista caso a caso do que o agente fez hoje, com filtros por mensagem e situação)": "/agente/diario",
      "Fila do dia (casos do time em ordem, lista de quem aguarda o cliente, cobranças às transportadoras)": "/fila",
      "Auditoria e histórico do agente": "/agente/auditoria",
      "Consultas rápidas (regras, quem resolve, perguntas frequentes)": "/consultas-rapidas",
    },
    principios: PRINCIPIOS.map((p) => `${p.titulo}: ${p.texto}`),
    gruposDeResolucao: NIVEIS,
    oQueOAgenteFezHoje: {
      clientesAvisados: placar.mensagens,
      casosSoDoAgente: {
        total: placar.soAgente,
        dentroDesteTotal_encerradosOuAcompanhados: placar.encerrados,
        composicaoDosEncerradosOuAcompanhados: Object.fromEntries(
          ["Caso encerrado pelo agente", "Agente acompanha a entrega", "Pedido cancelado pelo agente"].map((s) => [
            s,
            `${casos.filter((c) => situacao(c) === s).length} casos (detalhe em situacaoDosCasosDepois)`,
          ])
        ),
        dentroDesteTotal_aguardandoPagamento: placar.soAgente - placar.encerrados,
      },
      perguntasAguardandoOCliente: placar.aguardando,
      acoesPreparadasParaOTimeConfirmar: placar.paraConfirmar,
      cobrancasAsTransportadorasPreparadas: placar.cobrancas,
      mensagensPorTipo: contarPor(mensagemDoDia),
      situacaoDosCasosDepois: detalhePorSituacao,
      respostasEsperadasPorData: Object.fromEntries(
        Object.entries(t.aguardandoPorData).map(([d, q]) => [dataBR(d), q])
      ),
    },
    filaDoTime: {
      paraAgirJa: t.paraAgirHoje,
      aguardandoOCliente: t.aguardandoTime,
      slaEstourado: t.slaEstourado,
      capacidadeDiaria: `${PARAMETROS.capacidadeDiaria} tratativas de ${PARAMETROS.minutosPorTratativa} min`,
      ordem: "SLA estourado primeiro, depois maior dinheiro em risco",
      topo10: topoFila,
    },
    numerosGerais: {
      casos: t.casos,
      dinheiroEmRisco: t.risco,
      revisaoHumanaPorSinalDeFraude: casos.filter((c) => c.caminho.revisaoHumana).length,
      porTipo: contarPor((c) => NOME_TIPO[c.tipo]),
    },
    transportadoras: resumo.transportadoras,
    auditoriaSemanal: `Toda semana, ${resumo.auditoria.tamanho} casos que o agente resolveu sozinho são sorteados para uma pessoa conferir regra, dados, tom e resultado (página Auditoria).`,
    parametros: {
      slaDoTimeDiasUteis: PARAMETROS.slaTime,
      prazoParaOClienteEscolherReenvioOuReembolso: PARAMETROS.prazoEscolhaReembolso,
      prazoDeEsperaDasDemaisRespostas: PARAMETROS.esperaRespostaCliente,
      reguaDeProvavelExtravioDiasUteis: PARAMETROS.reguaProvavelExtravio,
    },
    regrasPorCaminho: regrasPorCaminho(casos),
    casosCitados: citados.map((c) => (c.naoEncontrado ? { pedido: c.naoEncontrado, erro: "não existe na base" } : dadosDoCaso(c))),
  };

  return `CONTEXTO (dados da Central de Exceções):\n${JSON.stringify(contexto)}`;
}
