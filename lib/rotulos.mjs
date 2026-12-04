// Nomes e formatos usados nas telas (só apresentação, nenhuma regra aqui).

export const NOME_TIPO = {
  atraso_entrega: "Atraso de entrega",
  rastreio_parado: "Rastreio parado",
  extravio: "Extravio",
  devolvido_transportadora: "Devolvido pela transportadora",
  avaria_transporte: "Avaria no transporte",
  item_faltante: "Item faltante",
  falha_personalizacao: "Falha de personalização",
  vazamento_produto: "Vazamento",
  ruptura_pos_venda: "Ruptura pós-venda",
  pagamento_pendente: "Pagamento pendente",
  endereco_divergente: "Endereço divergente",
};

export function reais(valor) {
  return (valor ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// "2026-09-30" → "30/09/2026"
export function dataBR(texto) {
  if (!texto) return "—";
  const [a, m, d] = texto.split("-");
  return `${d}/${m}/${a}`;
}
