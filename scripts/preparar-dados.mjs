// =============================================================
// PREPARAR DADOS
// Lê os CSVs do desafio, aplica as regras e o fluxograma a cada
// exceção e salva dois arquivos que o site usa:
//   dados/processado/casos.json  → os 2.000 casos já analisados
//   dados/processado/resumo.json → os números do diagnóstico
// Rodar com:  npm run dados
// =============================================================

import fs from "node:fs";
import path from "node:path";
import {
  PARAMETROS,
  NORDESTE,
  probabilidadeCancelamento,
  diasUteisEntre,
  diasCorridosEntre,
  prazoCorreto,
  paraData,
  somarDiasUteis,
} from "../lib/regras.mjs";
import {
  decidirCaminho,
  causaRaiz,
  nivelDeResolucao,
  CAUSA_DISPERSA,
  CAUSA_SEM_DADO,
  CAUSA_CLIENTE,
} from "../lib/fluxograma.mjs";

const PASTA = path.resolve("dados");
const SAIDA = path.join(PASTA, "processado");
const REF = PARAMETROS.dataReferencia;

// Os CSVs originais do desafio NÃO vão para o GitHub (regra do desafio:
// "não compartilhe os dados"). Na Vercel eles não existem: o site usa
// os arquivos já processados que estão no repositório.
const ORIGINAIS = ["pedidos_excecao.csv", "clientes.csv", "transportadoras.csv"];
if (!ORIGINAIS.every((a) => fs.existsSync(path.join(PASTA, a)))) {
  if (fs.existsSync(path.join(SAIDA, "casos.json")) && fs.existsSync(path.join(SAIDA, "resumo.json"))) {
    console.log("CSVs originais ausentes: usando os dados já processados (dados/processado).");
    process.exit(0);
  }
  console.error("Faltam os CSVs originais em dados/ e não há dados processados.");
  process.exit(1);
}

// ---------- leitor de CSV (trata campos entre aspas com vírgula) ----------
function lerCSV(arquivo) {
  const texto = fs.readFileSync(path.join(PASTA, arquivo), "utf8").replace(/^﻿/, "");
  const linhas = [];
  let campo = "";
  let linha = [];
  let entreAspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (entreAspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') entreAspas = false;
      else campo += c;
    } else if (c === '"') entreAspas = true;
    else if (c === ",") { linha.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      linha.push(campo); campo = "";
      if (linha.some((v) => v !== "")) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  if (campo !== "" || linha.length) { linha.push(campo); linhas.push(linha); }
  const [cabecalho, ...dados] = linhas;
  return dados.map((l) => Object.fromEntries(cabecalho.map((h, i) => [h, l[i] ?? ""])));
}

const pedidosBrutos = lerCSV("pedidos_excecao.csv");
const clientes = new Map(lerCSV("clientes.csv").map((c) => [c.customer_id, c]));
const transportadoras = new Map(
  lerCSV("transportadoras.csv").map((t) => [`${t.transportadora}|${t.uf_atendida}`, t])
);

// ---------- 1. remover duplicados (mesmo pedido, status diferente) ----------
// Premissa: mantemos o primeiro registro de cada pedido.
const vistos = new Set();
const pedidos = [];
for (const p of pedidosBrutos) {
  if (vistos.has(p.order_id)) continue;
  vistos.add(p.order_id);
  pedidos.push(p);
}
const duplicados = pedidosBrutos.length - pedidos.length;

const excecoesPorCliente = new Map();
for (const p of pedidos)
  excecoesPorCliente.set(p.customer_id, (excecoesPorCliente.get(p.customer_id) || 0) + 1);

// ---------- 2. enriquecer cada caso ----------
const casos = pedidos.map((p) => {
  const t = transportadoras.get(`${p.transportadora}|${p.uf}`);
  const cli = clientes.get(p.customer_id);
  const valor = Number(p.valor);
  const sla = Number(t.sla_contratado_dias_uteis);
  const frete = Number(t.custo_medio_frete);
  const receita = Number(cli.receita_acumulada);
  const nPedidos = Math.max(1, Number(cli.n_pedidos));

  const prazo = prazoCorreto(p.data_pedido, sla);
  const entregue = p.data_entrega !== "";
  const fim = entregue ? p.data_entrega : REF;
  const diasAtrasoReal = diasUteisEntre(prazo, fim);
  const esperaDias = diasUteisEntre(p.data_abertura_excecao, REF);

  const caso = {
    id: p.order_id,
    cliente: p.customer_id,
    marca: p.marca,
    dataPedido: p.data_pedido,
    valor,
    sku: p.sku,
    produto: p.descricao_produto,
    qtdItens: Number(p.qtd_itens),
    brinde: p.brinde_no_pedido === "True",
    tipo: p.tipo_excecao,
    status: p.status,
    transportadora: p.transportadora,
    uf: p.uf,
    cidade: p.cidade,
    nordeste: NORDESTE.includes(p.uf),
    dataPrometida: p.data_prometida,
    prazoCorreto: prazo,
    promessaErrada: p.data_prometida !== prazo,
    dataEntrega: p.data_entrega || null,
    entregue,
    maquina: p.maquina || null,
    turno: p.turno,
    cd: p.cd,
    lote: p.lote_produto,
    loteDefeituoso:
      p.tipo_excecao === "vazamento_produto" && p.lote_produto === "L2607-B" && p.sku === "APC-1067",
    dataAbertura: p.data_abertura_excecao,
    esperaDias,
    diasDesdePedido: diasCorridosEntre(p.data_pedido, REF),
    diasUteisDesdePedido: diasUteisEntre(p.data_pedido, REF),
    atrasoReal: diasAtrasoReal > 0,
    diasAtrasoReal,
    receitaCliente: receita,
    pedidosCliente: Number(cli.n_pedidos),
    contatosAtendimento: Number(cli.n_contatos_atendimento),
    clienteFiel: receita > PARAMETROS.limiteClienteFiel,
    excecoesDoCliente: excecoesPorCliente.get(p.customer_id),
    frete,
  };

  // ---------- 3. dinheiro em risco (fórmula aprovada) ----------
  const pCancelar = probabilidadeCancelamento(esperaDias);
  const perdaImediata = caso.tipo === "pagamento_pendente" ? 0 : pCancelar * valor;
  const pRecompra = caso.clienteFiel ? PARAMETROS.recompraClienteFiel : PARAMETROS.recompraDemais;
  const ticketMedio = receita / nPedidos;
  const perdaFutura = pRecompra * PARAMETROS.fatorExcecaoMalResolvida * ticketMedio;

  caso.risco = {
    chanceCancelar: pCancelar,
    perdaImediata: arred(perdaImediata),
    perdaFutura: arred(perdaFutura),
    total: arred(perdaImediata + perdaFutura),
  };
  caso.custoReenvio = arred(PARAMETROS.cmvPercentual * valor + frete);
  caso.custoReembolso = valor;

  // ---------- 4. caminho do fluxograma e causa raiz ----------
  caso.caminho = decidirCaminho(caso);
  caso.executor = caso.caminho.timeFaz ? "time" : "agente";
  caso.nivel = nivelDeResolucao(caso, caso.caminho); // agente | confirmacao | time
  caso.causa = causaRaiz(caso);
  caso.slaEstourado = caso.executor === "time" && esperaDias > PARAMETROS.slaTime;
  // Aguardando o cliente (decidido em 04/12): no Dia 1 o agente envia a
  // pergunta; o caso sai da fila de ação e volta sozinho na resposta ou no
  // prazo. Casos em revisão humana esperam a pessoa decidir antes de perguntar.
  const espera = caso.caminho.aguardaCliente;
  // Exceção: com sinal de fraude, o caso espera as fotos/resposta e depois vai
  // para a revisão (mesmoComRevisao). Pagamento pendente traz a data pronta.
  caso.aguardandoCliente =
    espera && (!caso.caminho.revisaoHumana || espera.mesmoComRevisao)
      ? {
          ate: espera.ate ?? somarDiasUteis(REF, espera.prazo),
          prazo: espera.prazo,
          semResposta: espera.semResposta,
          quemAge: caso.executor, // agente | time
        }
      : null;
  return caso;
});

// ---------- 5. fila do time: SLA estourado primeiro, depois dinheiro em risco ----------
// filaTime = todo o trabalho do time; a posição na fila só vale para os casos
// que dá para tratar hoje (os que aguardam o cliente ficam numa lista à parte).
const filaTime = casos
  .filter((c) => c.executor === "time")
  .sort((a, b) => b.slaEstourado - a.slaEstourado || b.risco.total - a.risco.total);
const aguardandoCliente = filaTime.filter((c) => c.aguardandoCliente);
filaTime
  .filter((c) => !c.aguardandoCliente)
  .forEach((c, i) => (c.posicaoFila = i + 1));
aguardandoCliente.forEach((c) => (c.posicaoFila = null));
const filaAgente = casos
  .filter((c) => c.executor === "agente")
  .sort((a, b) => b.risco.total - a.risco.total);
filaAgente.forEach((c, i) => (c.posicaoFila = i + 1));

// ---------- 5b. auditoria do agente (decidido em 04/12) ----------
// Toda semana, 10 casos que o agente resolveu sozinho são sorteados para uma
// pessoa conferir regra, dados, tom e resultado. A amostra passa por todos os
// caminhos (proporcional, no mínimo 1 de cada). Sorteio com semente fixa por
// semana: a mesma semana sempre gera a mesma amostra.
const TAMANHO_AMOSTRA = 10;
function sortear(lista, n, semente) {
  let s = semente;
  const aleatorio = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  return [...lista]
    .map((x) => [aleatorio(), x])
    .sort((a, b) => a[0] - b[0])
    .slice(0, n)
    .map((p) => p[1]);
}
const doAgente = casos.filter((c) => c.nivel === "agente");
const caminhosAgente = [...new Set(doAgente.map((c) => c.caminho.grupo))];
const cotas = caminhosAgente.map((g) => {
  const n = contarSimples(doAgente, (c) => c.caminho.grupo === g);
  return { g, n, cota: Math.max(1, Math.floor((n / doAgente.length) * TAMANHO_AMOSTRA)) };
});
// Ajusta para somar 10: tira dos maiores ou dá aos maiores.
while (cotas.reduce((s, c) => s + c.cota, 0) > TAMANHO_AMOSTRA) cotas.sort((a, b) => b.cota - a.cota)[0].cota--;
while (cotas.reduce((s, c) => s + c.cota, 0) < TAMANHO_AMOSTRA)
  cotas.sort((a, b) => b.n / doAgente.length - b.cota / 10 - (a.n / doAgente.length - a.cota / 10))[0].cota++;
const semanaAuditoria = { inicio: "2026-09-28", fim: "2026-10-02" };
const amostraAuditoria = cotas.flatMap(({ g, cota }, i) =>
  sortear(
    doAgente.filter((c) => c.caminho.grupo === g),
    cota,
    20260928 + i
  ).map((c) => c.id)
);
function contarSimples(lista, f) {
  return lista.filter(f).length;
}

// ---------- 6. resumo para o diagnóstico ----------
const soma = (lista, f) => lista.reduce((s, x) => s + f(x), 0);
const media = (lista, f) => (lista.length ? soma(lista, f) / lista.length : 0);
const contar = (lista, f) => lista.filter(f).length;

const tipos = [...new Set(casos.map((c) => c.tipo))];
const porTipo = tipos
  .map((tipo) => {
    const g = casos.filter((c) => c.tipo === tipo);
    return {
      tipo,
      casos: g.length,
      valor: arred(soma(g, (c) => c.valor)),
      risco: arred(soma(g, (c) => c.risco.total)),
      riscoMedio: arred(media(g, (c) => c.risco.total)),
      agente: contar(g, (c) => c.executor === "agente"),
      time: contar(g, (c) => c.executor === "time"),
      niveis: {
        agente: contar(g, (c) => c.nivel === "agente"),
        confirmacao: contar(g, (c) => c.nivel === "confirmacao"),
        time: contar(g, (c) => c.nivel === "time"),
      },
      abertosMais30Dias: contar(g, (c) => diasCorridosEntre(c.dataAbertura, REF) > 30),
    };
  })
  .sort((a, b) => b.risco - a.risco);

// Entrada de exceções: abertas em setembro / dias úteis de setembro
const abertasSetembro = contar(casos, (c) => c.dataAbertura >= "2026-09-01");
const diasUteisSetembro = diasUteisEntre("2026-08-31", "2026-09-30");
const entradaDia = abertasSetembro / diasUteisSetembro;
const fracaoTime = filaTime.length / casos.length;
const entradaTimeDia = entradaDia * fracaoTime;

function simularMutirao(tratativasPorCaso, entrada) {
  const casosDia = PARAMETROS.capacidadeDiaria / tratativasPorCaso;
  if (casosDia <= entrada) return null; // nunca zera
  return Math.ceil(filaTime.length / (casosDia - entrada));
}
const sensibilidade = [1, 1.5, 2, 2.4].map((k) => ({
  tratativasPorCaso: k,
  casosPorDia: Math.round(PARAMETROS.capacidadeDiaria / k),
  diasParaZerar: simularMutirao(k, entradaTimeDia),
}));

// ---------- 7. impacto das causas raiz (exceções evitáveis) ----------
// Evitáveis = casos da causa − o "normal" (média dos demais).
function causaComExcesso(nome, conjunto, excesso, acao) {
  const evitaveis = Math.max(0, Math.round(excesso));
  return {
    causa: nome,
    casosNaCausa: conjunto.length,
    evitaveis,
    riscoEvitado: arred(evitaveis * media(conjunto, (c) => c.risco.total)),
    acao,
  };
}
const falhas = casos.filter((c) => c.tipo === "falha_personalizacao");
const imp02 = falhas.filter((c) => c.maquina === "IMP-02");
const faltantes = casos.filter((c) => c.tipo === "item_faltante");
const cd2noite = faltantes.filter((c) => c.cd === "CD2" && c.turno === "noite");
const rotaNE = casos.filter((c) => c.transportadora === "Rota Express" && c.nordeste);
const outrasNE = casos.filter((c) => c.transportadora !== "Rota Express" && c.nordeste);
const ehAtrasoOuRastreio = (c) =>
  (c.tipo === "atraso_entrega" && c.atrasoReal) || c.tipo === "rastreio_parado";
const rotaNEproblema = rotaNE.filter(ehAtrasoOuRastreio);
const avarias = casos.filter((c) => c.tipo === "avaria_transporte");
const ehCargaOuLescent = (c) => c.transportadora === "Carga Norte" || c.marca === "Lescent";
const avariaCL = avarias.filter(ehCargaOuLescent);
const falsos = casos.filter((c) => c.tipo === "atraso_entrega" && !c.atrasoReal);
const enderecos = casos.filter((c) => c.tipo === "endereco_divergente");
const rupturas = casos.filter((c) => c.tipo === "ruptura_pos_venda");
const lote = casos.filter((c) => c.loteDefeituoso);

const causas = [
  causaComExcesso(
    "Rota Express no Nordeste", rotaNEproblema,
    rotaNEproblema.length - rotaNE.length * (contar(outrasNE, ehAtrasoOuRastreio) / outrasNE.length),
    "Desviar o volume do NE (imediato) e renegociar ou trocar (estrutural)"
  ),
  causaComExcesso(
    "CD2 noite (brinde)", cd2noite,
    cd2noite.length - (faltantes.length - cd2noite.length) / 5,
    "Conferência do brinde na separação"
  ),
  causaComExcesso("Fórmula da data prometida", falsos, falsos.length, "Calcular a data em dias úteis"),
  causaComExcesso("Validação de endereço (CEP)", enderecos, enderecos.length, "Busca por CEP no checkout"),
  causaComExcesso("Estoque integrado ao site", rupturas, rupturas.length, "Integrar estoque e site"),
  causaComExcesso(
    "Avaria: Carga Norte + Lescent", avariaCL,
    avariaCL.length - avarias.length * (contar(casos, ehCargaOuLescent) / casos.length),
    "Frágil não vai pela Carga Norte + embalagem reforçada"
  ),
  causaComExcesso("Lote L2607-B", lote, lote.length, "Bloquear o lote e acionar o fornecedor"),
  causaComExcesso(
    "IMP-02", imp02, imp02.length - (falhas.length - imp02.length) / 5,
    "Manutenção ou troca da impressora"
  ),
].sort((a, b) => b.evitaveis - a.evitaveis);

let acumulado = 0;
const totalEvitavel = soma(causas, (c) => c.evitaveis);
for (const c of causas) {
  acumulado += c.evitaveis;
  c.acumuladoPct = arred((acumulado / totalEvitavel) * 100, 0);
}

const semDado = contar(casos, (c) => c.causa === CAUSA_SEM_DADO);
const doCliente = contar(casos, (c) => c.causa === CAUSA_CLIENTE);
const mapa100 = [
  {
    grupo: "Causas concentradas",
    casos: totalEvitavel,
    plano: "Frente 2: corrigir a causa",
    explicacao:
      "Exceções que se acumulam num mesmo ponto (uma máquina, um lote, um turno, uma transportadora numa região). Corrigida a causa, elas deixam de acontecer.",
  },
  {
    grupo: CAUSA_DISPERSA,
    casos: casos.length - totalEvitavel - semDado - doCliente,
    plano: "Frente 1: o agente e a fila tratam cada caso",
    explicacao:
      "Exceções que acontecem em volume normal, espalhadas por todas as máquinas, turnos e transportadoras, sem um ponto que concentre o problema. Toda operação tem esse nível mínimo de falhas: não há uma causa única para corrigir, então cada caso é tratado pelo agente e pela fila.",
  },
  {
    grupo: CAUSA_SEM_DADO,
    casos: semDado,
    plano: "O agente coleta o dado que falta",
    explicacao:
      "Devolvidos e extravios: a base não registra o motivo. O agente entra em contato com o cliente (endereço errado? ninguém em casa? desistiu?) e registra a resposta. Com esse dado, a causa passa a aparecer e pode virar uma correção da Frente 2.",
  },
  {
    grupo: CAUSA_CLIENTE,
    casos: doCliente,
    plano: "O agente automatiza",
    explicacao:
      "Pagamentos pendentes: não é uma falha da operação, e sim um pagamento que o cliente não concluiu. O agente envia lembretes com um novo link e, sem pagamento em 5 dias úteis, cancela o pedido.",
  },
].map((g) => ({ ...g, pct: arred((g.casos / casos.length) * 100, 0) }));

// ---------- 6b. quanto a solução recupera (decidido em 04/12) ----------
// Estimativas com a mesma fórmula do risco, em três partes:
//  1. receita futura: a perda futura só existe se a exceção for mal resolvida;
//     resolver bem e com o cliente informado protege esse valor (teto).
//  2. cancelamentos evitados: casos ainda com até 10 dias úteis de espera;
//     tratados agora, a chance de cancelar não sobe ao patamar máximo (40%).
//  3. prevenção: risco que deixa de surgir com as 8 causas corrigidas, a cada
//     60 dias (o período da base). Também é teto.
const CHANCE_MAXIMA = probabilidadeCancelamento(Infinity);
const aindaNoPrazo = casos.filter(
  (c) => c.tipo !== "pagamento_pendente" && c.risco.chanceCancelar < CHANCE_MAXIMA
);
const recuperacao = {
  receitaFutura: arred(soma(casos, (c) => c.risco.perdaFutura)),
  cancelamentosEvitados: arred(soma(aindaNoPrazo, (c) => c.valor * (CHANCE_MAXIMA - c.risco.chanceCancelar))),
  casosAindaNoPrazo: aindaNoPrazo.length,
  prevencao60Dias: arred(soma(causas, (c) => c.riscoEvitado)),
};

const resumo = {
  geradoEm: new Date().toISOString(),
  dataReferencia: REF,
  parametros: PARAMETROS,
  qualidade: {
    linhasNoArquivo: pedidosBrutos.length,
    pedidosUnicos: casos.length,
    duplicados,
    promessasCorretas: contar(casos, (c) => !c.promessaErrada),
    promessasEmFimDeSemana: contar(casos, (c) => [0, 6].includes(paraData(c.dataPrometida).getUTCDay())),
  },
  totais: {
    casos: casos.length,
    valor: arred(soma(casos, (c) => c.valor)),
    perdaImediata: arred(soma(casos, (c) => c.risco.perdaImediata)),
    perdaFutura: arred(soma(casos, (c) => c.risco.perdaFutura)),
    risco: arred(soma(casos, (c) => c.risco.total)),
    abertosMais30Dias: contar(casos, (c) => diasCorridosEntre(c.dataAbertura, REF) > 30),
    clientesComMaisDeUmaExcecao: [...excecoesPorCliente.values()].filter((n) => n > 1).length,
    soAgente: filaAgente.length,
    time: filaTime.length,
    slaEstourado: contar(filaTime, (c) => c.slaEstourado),
    paraAgirHoje: filaTime.length - aguardandoCliente.length,
    aguardandoTime: aguardandoCliente.length, // casos do time esperando o cliente
    aguardandoCliente: contar(casos, (c) => c.aguardandoCliente), // todos (time + só o agente)
    aguardandoPorData: Object.fromEntries(
      [...new Set(casos.filter((c) => c.aguardandoCliente).map((c) => c.aguardandoCliente.ate))]
        .sort()
        .map((d) => [d, contar(casos, (c) => c.aguardandoCliente?.ate === d)])
    ),
    niveis: {
      agente: contar(casos, (c) => c.nivel === "agente"),
      confirmacao: contar(casos, (c) => c.nivel === "confirmacao"),
      time: contar(casos, (c) => c.nivel === "time"),
    },
  },
  atrasos: {
    A: contar(casos, (c) => c.tipo === "atraso_entrega" && c.entregue && c.atrasoReal),
    B: contar(casos, (c) => c.tipo === "atraso_entrega" && c.entregue && !c.atrasoReal),
    C: contar(casos, (c) => c.tipo === "atraso_entrega" && !c.entregue && !c.atrasoReal),
    D: contar(casos, (c) => c.tipo === "atraso_entrega" && !c.entregue && c.atrasoReal),
    DacimaRegua: contar(
      casos,
      (c) => c.tipo === "atraso_entrega" && !c.entregue && c.diasAtrasoReal > PARAMETROS.reguaProvavelExtravio
    ),
  },
  porTipo,
  capacidade: {
    entradaPorDiaUtil: arred(entradaDia, 1),
    entradaTimePorDiaUtil: arred(entradaTimeDia, 1),
    sensibilidade,
  },
  causas,
  totalEvitavel,
  recuperacao,
  mapa100,
  auditoria: {
    semana: semanaAuditoria,
    tamanho: TAMANHO_AMOSTRA,
    universo: doAgente.length,
    casos: amostraAuditoria,
    porCaminho: Object.fromEntries(cotas.map((c) => [c.g, { casos: c.n, amostra: c.cota }])),
  },
  // Cobranças às transportadoras (04/12): uma cobrança por transportadora, em lote.
  transportadoras: [...new Set(casos.filter((c) => c.caminho.cobranca).map((c) => c.transportadora))]
    .map((nome) => {
      const g = casos.filter((c) => c.caminho.cobranca && c.transportadora === nome);
      return {
        transportadora: nome,
        casos: g.length,
        risco: arred(soma(g, (c) => c.risco.total)),
        porCobranca: Object.fromEntries(
          [...new Set(g.map((c) => c.caminho.cobranca))].map((k) => [k, contar(g, (c) => c.caminho.cobranca === k)])
        ),
      };
    })
    .sort((a, b) => b.casos - a.casos),
};

fs.mkdirSync(SAIDA, { recursive: true });
fs.writeFileSync(path.join(SAIDA, "casos.json"), JSON.stringify(casos));
fs.writeFileSync(path.join(SAIDA, "resumo.json"), JSON.stringify(resumo, null, 2));

console.log(`OK: ${casos.length} casos (${duplicados} duplicados removidos)`);
console.log(`Agente sozinho: ${filaAgente.length} | Time: ${filaTime.length}`);
console.log(
  `Aguardando o cliente: ${resumo.totais.aguardandoCliente} (time: ${aguardandoCliente.length}) ${JSON.stringify(resumo.totais.aguardandoPorData)}`
);
console.log(`Dinheiro em risco: R$ ${resumo.totais.risco.toLocaleString("pt-BR")}`);

function arred(n, casas = 2) {
  const f = 10 ** casas;
  return Math.round(n * f) / f;
}
