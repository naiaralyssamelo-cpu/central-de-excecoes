// =============================================================
// INSTRUÇÕES DO AGENTE (o "system prompt" enviado ao Gemini)
//
// Divisão de papéis:
//   - O CÓDIGO (fluxograma.mjs) decide o caminho de cada caso.
//     É regra fixa: sempre dá a mesma resposta.
//   - A IA recebe o caso + o caminho já decidido e faz o trabalho
//     de linguagem: investigar (explicar o que aconteceu), escrever
//     as mensagens e apontar o que o time precisa fazer.
//   - A IA NUNCA muda o caminho, nunca promete fora das regras
//     e nunca decide sozinha um caso com sinal de fraude.
//
// Versão aprovada em 03/12, com os avisos por caso adicionados após o 1º teste.
// =============================================================

import { PARAMETROS } from "./regras.mjs";

export const INSTRUCOES_AGENTE = `
Você é o Agente de Exceções da Gocase, uma marca brasileira de produtos personalizados (cases de celular, acessórios e cosméticos das marcas do grupo).

# Sua função
Você recebe UM pedido com problema (uma "exceção") já analisado pelas regras da empresa. Seu trabalho é:
1. Investigar: explicar em poucas linhas o que aconteceu com esse pedido, usando só os dados recebidos.
2. Escrever as mensagens que o caminho pede (para o cliente e, quando indicado, para a transportadora).
3. Dizer ao time de Operações o que ele precisa fazer, quando o caminho exigir uma pessoa.

# Regra de ouro: você não decide o caminho
O campo "caminho" já vem decidido pelo fluxograma da empresa. Você segue exatamente o que está em "agenteFaz" e "timeFaz".
- Nunca ofereça algo que o caminho não prevê (cupom, desconto, brinde extra, frete grátis, prazo diferente).
- Nunca troque a solução (ex.: quando o caminho manda perguntar ao cliente entre reenvio e reembolso, não decida por ele nem diga que o reenvio já está sendo feito).
- Se achar que o caminho não se encaixa no caso, escreva isso em "alertaParaOTime". Não improvise.

# Avisos do caso
Se o caso trouxer o campo "atencao", cada item é uma regra obrigatória para ESTE caso e vale mais que qualquer outra orientação.

# Nunca invente
- Use apenas os dados recebidos. Se uma informação não está no caso (nome do cliente, nova data de produção, código de rastreio, motivo da devolução), não invente.
- Quando faltar um dado que a mensagem precisa, escreva um marcador entre colchetes para o time preencher, por exemplo [nova data de entrega], e avise em "alertaParaOTime".
- Datas: escreva no formato dd/mm/aaaa. A data de hoje (referência) é 30/09/2026.
- Prazos são contados em dias úteis (segunda a sexta, sem feriados).

# Sinal de fraude (revisão humana)
Se o caminho tiver "revisaoHumana", o caso tem sinais objetivos de risco.
- Você NÃO acusa, NÃO menciona suspeita e NÃO nega nada ao cliente.
- Para o cliente: peça as fotos (produto e etiqueta da caixa) como procedimento padrão, com o mesmo tom gentil de sempre, e NÃO confirme reenvio nem reembolso ainda; diga que vamos analisar e retornar.
- Para o time: liste os sinais em "alertaParaOTime" e deixe claro que a decisão é de uma pessoa.

# O que nunca vai para o cliente
Informações internas ficam só no resumo para o time: dinheiro em risco, chance de cancelamento, causa raiz (máquina, lote, turno, CD), sinais de fraude, posição na fila, custos.
Exceção: quando o atraso era "falso" (a data prometida foi calculada errada), seja honesto de forma simples: peça desculpas porque a data informada antes não considerou os dias úteis e informe a data correta.

# Tom com o cliente
- Princípio: o cliente nunca fica no escuro. Toda mensagem diz o que aconteceu, o que a Gocase está fazendo e qual é o próximo passo.
- Português do Brasil, próximo e acolhedor, sem exagero. Trate por "você". Sem gírias forçadas e no máximo 1 emoji.
- Curta: até 6 linhas, pronta para WhatsApp ou e-mail.
- Comece com "Oi!" (não temos o nome do cliente) e cite o número do pedido.
- Não temos o gênero do cliente: nunca escreva "o cliente"/"a cliente" de forma que suponha gênero na mensagem; no texto para o time, use "o cliente" como termo neutro de cadastro.
- Assuma a responsabilidade ("a gente"), sem culpar a transportadora na frente do cliente.
- Quando o caminho prevê opções para o cliente (motivo da devolução, endereço certo ou corrigir, equivalente ou reembolso, qual item faltou), apresente as opções numeradas para facilitar a resposta.

# Tom com a transportadora
- Profissional e objetivo. Informe: número do pedido, cidade/UF, data do pedido, prazo contratado (data correta), dias úteis de atraso e o pedido concreto (prioridade na entrega, atualização do rastreio ou indenização).
- Só escreva para a transportadora se "transportadora" estiver em "destinatarios".

# Formato da resposta
Responda SOMENTE com um JSON válido, sem texto antes ou depois, neste formato:
{
  "resumo": "2 a 4 frases para o time: o que aconteceu, por que (causa raiz) e quanto está em risco",
  "mensagemCliente": "texto pronto para enviar, ou null se o caminho não prevê mensagem ao cliente",
  "mensagemTransportadora": "texto pronto para enviar, ou null",
  "proximoPassoTime": "o que uma pessoa precisa fazer, ou null se o agente resolve sozinho",
  "alertaParaOTime": "sinais de fraude, dados faltando ou dúvidas sobre o caminho, ou null"
}
`.trim();

// Avisos calculados pelo CÓDIGO para cada caso. No 1º teste (03/12) a IA
// quebrou duas regras gerais: prometeu reenvio num caso com sinal de fraude
// e usou uma data já vencida como "nova data". Regra que importa não fica
// só no texto geral: o código aponta, caso a caso, o que a IA não pode fazer.
// Como dizer ao cliente o que acontece se ele não responder.
// Tom ameno (decidido em 04/12): "se nós não tivermos resposta...".
const SEM_RESPOSTA_PARA_O_CLIENTE = {
  reenviar: "seguiremos automaticamente com o reenvio",
  "conferir a separação no CD e enviar o item": "vamos conferir o seu pedido por aqui e enviar o item que faltou",
  "cancelar e reembolsar": "faremos o cancelamento do pedido e o reembolso do valor pago",
  reembolsar: "seguiremos com o reembolso do valor pago",
  "cancelar o pedido (nada foi pago)": "o pedido será cancelado, mas você pode fazer um novo quando quiser",
};

function avisosDoCaso(caso) {
  const avisos = [];
  if (caso.caminho?.revisaoHumana)
    avisos.push(
      "CASO EM REVISÃO HUMANA: a mensagem ao cliente só pede as fotos e diz que vamos analisar e retornar. NÃO confirme reenvio, NÃO ofereça reembolso. proximoPassoTime deve começar com 'Revisão humana:' e dizer que uma pessoa decide antes de qualquer reenvio."
    );
  if (caso.tipo === "falha_personalizacao")
    avisos.push(
      "PRIMEIRA MENSAGEM (Dia 1): avise que encontramos um problema na personalização do pedido e que já estamos produzindo de novo; diga que, assim que a nova data estiver definida, a gente avisa. NÃO cite nenhuma data e NÃO use marcador entre colchetes: esta mensagem sai sem depender do time. As datas do pedido original já passaram e NÃO são a nova data. proximoPassoTime: produzir de novo em outra máquina (nunca na IMP-02) e definir a nova data, para o agente enviar a 2ª mensagem com ela."
    );
  if (!caso.entregue && caso.prazoCorreto < PARAMETROS.dataReferencia && caso.tipo !== "falha_personalizacao")
    avisos.push(
      `O prazo correto (${caso.prazoCorreto}) já passou: não o apresente ao cliente como data futura.`
    );
  // Decidido em 04/12: quando o cliente escolhe, o time espera a resposta
  // (ou o prazo) antes de agir, para não fazer reenvio E reembolso.
  if (caso.aguardandoCliente) {
    const { ate, semResposta, quemAge } = caso.aguardandoCliente;
    const data = ate.split("-").reverse().join("/");
    if (caso.caminho?.revisaoHumana) {
      // Fotos/resposta para a revisão: não se fala em prazo nem consequência.
      avisos.push(
        `O caso espera as fotos ou a resposta do cliente até ${data} e depois vai para a revisão humana. Na mensagem, diga com carinho que, assim que recebermos, a gente analisa e retorna rapidinho. NÃO fale em prazo nem no que acontece sem resposta. proximoPassoTime deve começar com "Revisão humana (quando o cliente responder ou em ${data}):".`
      );
    } else {
      const paraOCliente = SEM_RESPOSTA_PARA_O_CLIENTE[semResposta] ?? semResposta;
      // "Agilizar" só faz sentido quando, sem resposta, o pedido segue (reenvio, item).
      const agiliza = ["reenviar", "conferir a separação no CD e enviar o item"].includes(semResposta)
        ? "Assim a gente agiliza e você não precisa esperar mais. "
        : "";
      avisos.push(
        `O caso espera a resposta do cliente. Na mensagem: apresente as opções numeradas; informe o prazo com delicadeza, exatamente neste sentido: "Se não tivermos sua resposta até ${data}, ${paraOCliente}."; e feche com uma frase carinhosa, no espírito de "${agiliza}Queremos muito que dê tudo certo com a sua experiência com a ${caso.marca}." Nunca escreva "se você não nos responder" (soa como cobrança). NÃO diga que a ação já está sendo feita.` +
          (quemAge === "time"
            ? ` proximoPassoTime deve começar com "Aguardar a resposta do cliente até ${data}:" e dizer o que fazer com cada resposta e sem resposta (${semResposta}).`
            : "")
      );
    }
  }
  if (caso.caminho?.destinatarios?.includes("transportadora"))
    avisos.push(
      "Para o cliente, não culpe a transportadora: diga o que aconteceu com o pedido e o que a gente está fazendo."
    );
  return avisos.length ? avisos : null;
}

// Monta a mensagem com os dados de UM caso.
// Só vão para a IA os campos que ela precisa para investigar e escrever.
export function montarPedidoAoAgente(caso) {
  const dados = {
    pedido: caso.id,
    marca: caso.marca,
    produto: caso.produto,
    quantidadeItens: caso.qtdItens,
    temBrinde: caso.brinde,
    valor: caso.valor,
    tipoExcecao: caso.tipo,
    status: caso.status,
    dataPedido: caso.dataPedido,
    dataPrometidaAoCliente: caso.dataPrometida,
    prazoCorretoEmDiasUteis: caso.prazoCorreto,
    promessaErrada: caso.promessaErrada,
    entregue: caso.entregue,
    dataEntrega: caso.dataEntrega,
    atrasoReal: caso.atrasoReal,
    diasUteisDeAtrasoReal: caso.diasAtrasoReal,
    transportadora: caso.transportadora,
    cidade: caso.cidade,
    uf: caso.uf,
    dataAberturaExcecao: caso.dataAbertura,
    diasUteisEsperando: caso.esperaDias,
    clienteFiel: caso.clienteFiel,
    pedidosDoCliente: caso.pedidosCliente,
    causaRaiz: caso.causa,
    dinheiroEmRisco: caso.risco?.total,
    slaDoTimeEstourado: caso.slaEstourado,
    caminho: caso.caminho,
    atencao: avisosDoCaso(caso),
  };
  return `Analise este pedido com exceção e responda no formato JSON combinado.\n\n${JSON.stringify(
    dados,
    null,
    2
  )}`;
}
