// =============================================================
// ABA AGENTE
// 1. a pessoa escolhe um caso (exemplos prontos, busca ou filtro)
// 2. a tela mostra os dados e o CAMINHO decidido pelo código
// 3. "Rodar agente" chama a IA, que investiga e escreve as mensagens
// 4. a pessoa revisa, edita e aprova (nada é enviado de verdade)
// =============================================================

import Link from "next/link";
import casos from "../../dados/processado/casos.json";
import SeletorCaso from "../../components/SeletorCaso";
import DetalheCaso from "../../components/DetalheCaso";
import RodarAgente from "../../components/RodarAgente";
import { placarDoDia } from "../../lib/diario.mjs";
import PergunteAoAgente from "../../components/PergunteAoAgente";

const n = (v) => v.toLocaleString("pt-BR");
const placar = placarDoDia(casos);

// Um exemplo de cada situação importante (os mesmos casos testados em 03/12).
const EXEMPLOS = [
  { id: "GB7024903", rotulo: "Atraso falso" },
  { id: "GB7024669", rotulo: "Atraso real" },
  { id: "GB7005020", rotulo: "Extravio" },
  { id: "GB7014042", rotulo: "Avaria com sinal de fraude" },
  { id: "GC7004826", rotulo: "Falha de personalização" },
  { id: "GB7013605", rotulo: "Devolvido" },
];

export default async function Agente({ searchParams }) {
  const { pedido } = await searchParams;
  const caso = pedido ? casos.find((c) => c.id === pedido) : null;

  // Para a busca vai só o essencial de cada caso (a lista completa pesaria demais).
  const lista = casos.map((c) => ({
    id: c.id,
    tipo: c.tipo,
    grupo: c.caminho.grupo,
    risco: c.risco.total,
    executor: c.executor,
    revisao: Boolean(c.caminho.revisaoHumana),
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <SeletorCaso
        lista={lista}
        exemplos={EXEMPLOS.filter((e) => casos.some((c) => c.id === e.id))}
        selecionado={caso?.id}
      />

      <div className="space-y-6">
        <Link
          href="/agente/diario"
          className="block rounded-2xl bg-azul p-5 text-white shadow-sm hover:opacity-95"
        >
          <span className="flex items-center justify-between gap-4">
            <span className="font-bold">Diário do agente · o que foi feito hoje (Dia 1)</span>
            <span className="text-xl font-bold text-limao">→</span>
          </span>
          <span className="mt-3 grid grid-cols-3 gap-3 text-center">
            <span>
              <span className="block text-2xl font-bold text-limao">{n(placar.mensagens)}</span>
              <span className="block text-xs text-white/80">clientes avisados</span>
            </span>
            <span>
              <span className="block text-2xl font-bold text-limao">{n(placar.soAgente)}</span>
              <span className="block text-xs text-white/80">casos só do agente</span>
            </span>
            <span>
              <span className="block text-2xl font-bold text-limao">{n(placar.aguardando)}</span>
              <span className="block text-xs text-white/80">perguntas aguardando o cliente</span>
            </span>
          </span>
        </Link>
        <Link
          href="/agente/auditoria"
          className="flex items-center justify-between gap-4 rounded-2xl border-2 border-limao bg-white p-4 shadow-sm hover:bg-[#fbfbe0]"
        >
          <span>
            <span className="block font-bold text-azul">Auditoria e histórico do agente</span>
            <span className="block text-sm text-stone-600">
              Os 10 casos da semana para conferir e tudo o que o agente fez, com o porquê de cada decisão.
            </span>
          </span>
          <span className="text-xl font-bold text-azul">→</span>
        </Link>

        {!caso && (
          <section className="rounded-2xl bg-white shadow-sm p-8">
            <h2 className="text-lg font-bold text-azul">Como usar</h2>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-stone-700">
              <li>Escolha um caso ao lado (comece pelos exemplos).</li>
              <li>Veja o caminho que as regras da empresa já decidiram.</li>
              <li>Clique em <strong>Rodar agente</strong>: a IA investiga e escreve as mensagens.</li>
              <li>Revise, edite se precisar e aprove.</li>
            </ol>
            <p className="mt-4 text-sm text-stone-500">
              {pedido
                ? `Pedido ${pedido} não encontrado.`
                : "Protótipo: nenhuma mensagem é enviada de verdade."}
            </p>
          </section>
        )}

        {caso && (
          <>
            <DetalheCaso caso={caso} />
            <RodarAgente key={caso.id} id={caso.id} temTransportadora={caso.caminho.destinatarios.includes("transportadora")} />
          </>
        )}

        <PergunteAoAgente key={caso?.id ?? "geral"} casoAtual={caso?.id ?? null} />
      </div>
    </div>
  );
}
