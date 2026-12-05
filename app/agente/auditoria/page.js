// =============================================================
// AUDITORIA E HISTÓRICO DO AGENTE (decidido em 04/12)
// Princípio da transparência: dá para ver o que o agente fez em cada
// caso e por quê. Duas partes:
//   1. Auditoria da semana: 10 casos sorteados entre os que ele resolve
//      sozinho, com 4 perguntas (regra, dados, tom, resultado).
//   2. Histórico: todos os casos, com o rastro dados → regra → caminho.
// =============================================================

import Link from "next/link";
import casos from "../../../dados/processado/casos.json";
import resumo from "../../../dados/processado/resumo.json";
import { PARAMETROS } from "../../../lib/regras.mjs";
import { dataBR } from "../../../lib/rotulos.mjs";
import AuditoriaAgente from "../../../components/AuditoriaAgente";
import HistoricoAgente from "../../../components/HistoricoAgente";

export const metadata = { title: "Auditoria do agente · Central de Exceções" };

// Os dados do caso que levaram ao caminho, em uma linha.
function rastro(c) {
  const p = [];
  if (["atraso_entrega", "rastreio_parado"].includes(c.tipo)) {
    p.push(c.entregue ? `entregue em ${dataBR(c.dataEntrega)}` : "ainda não entregue");
    p.push(`prazo correto ${dataBR(c.prazoCorreto)}`);
    p.push(c.atrasoReal ? `${c.diasAtrasoReal} dias úteis de atraso real` : "sem atraso real");
    if (c.promessaErrada) p.push("data prometida calculada errada");
  } else if (c.tipo === "pagamento_pendente") {
    p.push(`pedido em ${dataBR(c.dataPedido)}`, `${c.diasUteisDesdePedido} dias úteis sem pagamento`);
  } else if (c.tipo === "endereco_divergente") {
    p.push(`${c.diasDesdePedido} dias desde o pedido`);
  } else if (c.tipo === "item_faltante") {
    p.push(`pedido de ${c.qtdItens} ${c.qtdItens === 1 ? "item" : "itens"}`, c.brinde ? "com brinde" : "sem brinde");
  } else {
    p.push(`${c.transportadora}, ${c.cidade}/${c.uf}`);
  }
  if (c.caminho.revisaoHumana) p.push(`sinais: ${c.caminho.revisaoHumana.join("; ")}`);
  p.push(`esperando há ${c.esperaDias} ${c.esperaDias === 1 ? "dia útil" : "dias úteis"}`);
  const texto = p.join(" · ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default function Auditoria() {
  const linha = (c) => ({
    id: c.id,
    tipo: c.tipo,
    nivel: c.nivel,
    grupo: c.caminho.grupo,
    agenteFaz: c.caminho.agenteFaz,
    porque: c.caminho.porque,
    rastro: rastro(c),
  });
  const a = resumo.auditoria;
  const amostra = a.casos.map((id) => linha(casos.find((c) => c.id === id)));
  const ordem = { agente: 0, confirmacao: 1, time: 2 };
  const todas = [...casos].sort((x, y) => ordem[x.nivel] - ordem[y.nivel] || x.id.localeCompare(y.id)).map(linha);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-azul p-6 text-white shadow-sm">
        <Link href="/agente" className="text-sm font-semibold text-limao hover:underline">
          ← Voltar ao agente
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Auditoria e histórico do agente</h1>
        <p className="mt-2 max-w-3xl text-sm text-white/85">
          Princípio da <strong className="text-limao">transparência</strong>: dá para ver o que o agente fez em cada
          caso e por quê. O agente resolve sozinho {a.universo} casos; uma vez por semana, uma pessoa confere uma
          amostra de {a.tamanho} e ajusta regras, tom ou linguagem quando precisar.
        </p>
      </section>

      <AuditoriaAgente
        semana={a.semana.inicio}
        rotuloSemana={`${dataBR(a.semana.inicio).slice(0, 5)} a ${dataBR(a.semana.fim)}`}
        casos={amostra}
      />

      <HistoricoAgente linhas={todas} dataAcao={PARAMETROS.dataReferencia} />
    </div>
  );
}
