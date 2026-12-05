// =============================================================
// REGRAS DO NEGÓCIO
// Todos os números que vêm de parametros.md ou das decisões do
// case ficam aqui, num lugar só. Se um parâmetro mudar, muda aqui.
// =============================================================

export const PARAMETROS = {
  // Data de referência dos dados (parametros.md)
  dataReferencia: "2026-09-30",
  feriados: ["2026-09-07", "2026-10-12"],

  // Capacidade do time (parametros.md)
  capacidadeDiaria: 150,
  minutosPorTratativa: 12,

  // Custos (parametros.md)
  cmvPercentual: 0.24, // custo da mercadoria = 24% do valor do pedido
  custoContatoAtendimento: 9.0,

  // Valor do cliente (parametros.md)
  limiteClienteFiel: 1500, // receita acumulada acima disso = cliente fiel
  recompraClienteFiel: 0.7,
  recompraDemais: 0.28,
  fatorExcecaoMalResolvida: 0.5, // recompra cai pela metade

  // Decisões do case (decisoes_case.md)
  reguaProvavelExtravio: 10, // dias úteis de atraso → tratar como extravio
  slaTime: 5, // dias úteis para o time agir (regime normal)
  esperaRespostaCliente: 5, // dias úteis esperando o cliente responder
  prazoEscolhaReembolso: 2, // dias úteis para o cliente escolher reembolso em vez do reenvio (04/12)
};

// Probabilidade de cancelamento por dias úteis de espera (parametros.md)
export function probabilidadeCancelamento(diasUteis) {
  if (diasUteis <= 0) return 0;
  if (diasUteis <= 2) return 0.04;
  if (diasUteis <= 5) return 0.1;
  if (diasUteis <= 10) return 0.22;
  return 0.4;
}

// Estados do Nordeste (usado na causa "Rota Express no Nordeste")
export const NORDESTE = ["BA", "PE", "CE", "RN", "PB", "MA", "AL", "PI", "SE"];

// -------------------------------------------------------------
// CALENDÁRIO DE DIAS ÚTEIS
// As datas são tratadas como texto "AAAA-MM-DD" e convertidas em
// UTC para não sofrer com fuso horário.
// -------------------------------------------------------------

const UM_DIA = 24 * 60 * 60 * 1000;

export function paraData(texto) {
  const [a, m, d] = texto.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

export function paraTexto(data) {
  return data.toISOString().slice(0, 10);
}

export function ehDiaUtil(data) {
  const diaSemana = data.getUTCDay(); // 0 = domingo, 6 = sábado
  if (diaSemana === 0 || diaSemana === 6) return false;
  return !PARAMETROS.feriados.includes(paraTexto(data));
}

// Soma N dias úteis a partir de uma data (a data inicial não conta)
export function somarDiasUteis(textoInicio, n) {
  let data = paraData(textoInicio);
  let contados = 0;
  while (contados < n) {
    data = new Date(data.getTime() + UM_DIA);
    if (ehDiaUtil(data)) contados++;
  }
  return paraTexto(data);
}

// Quantos dias úteis existem depois de "inicio" até "fim" (inclusive)
export function diasUteisEntre(textoInicio, textoFim) {
  let data = paraData(textoInicio);
  const fim = paraData(textoFim);
  let contados = 0;
  while (data < fim) {
    data = new Date(data.getTime() + UM_DIA);
    if (ehDiaUtil(data)) contados++;
  }
  return contados;
}

export function diasCorridosEntre(textoInicio, textoFim) {
  return Math.round((paraData(textoFim) - paraData(textoInicio)) / UM_DIA);
}

// Prazo CORRETO: 1 dia útil de separação + SLA da transportadora,
// em dias úteis, contando a partir do dia seguinte ao pedido.
// (O sistema atual calcula em dias corridos — esse é o erro achado.)
export function prazoCorreto(dataPedido, slaDiasUteis) {
  return somarDiasUteis(dataPedido, 1 + slaDiasUteis);
}
