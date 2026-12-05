// Dados do pedido + o caminho que o CÓDIGO decidiu (antes de chamar a IA).

import { NOME_TIPO, reais, dataBR } from "../lib/rotulos.mjs";
import { NIVEIS } from "../lib/fluxograma.mjs";

function Dado({ rotulo, children }) {
  return (
    <div>
      <dt className="text-xs text-stone-500">{rotulo}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}

export default function DetalheCaso({ caso }) {
  const c = caso.caminho;
  return (
    <>
      <section className="rounded-2xl bg-white shadow-sm p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-azul">
            <span className="font-mono">{caso.id}</span> · {NOME_TIPO[caso.tipo] ?? caso.tipo}
          </h2>
          <span className="text-sm text-stone-500">
            {caso.aguardandoCliente
              ? `Aguardando o cliente até ${dataBR(caso.aguardandoCliente.ate)}`
              : caso.executor !== "time"
                ? "Resolvido só pelo agente"
                : `#${caso.posicaoFila} na fila do time`}
          </span>
        </div>
        <p className="mt-1 text-sm text-stone-600">{caso.produto} · {caso.marca}</p>

        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Dado rotulo="Valor do pedido">{reais(caso.valor)}</Dado>
          <Dado rotulo="Dinheiro em risco">{reais(caso.risco.total)}</Dado>
          <Dado rotulo="Data do pedido">{dataBR(caso.dataPedido)}</Dado>
          <Dado rotulo="Esperando há">{caso.esperaDias} {caso.esperaDias === 1 ? "dia útil" : "dias úteis"}</Dado>
          <Dado rotulo="Data prometida">
            {dataBR(caso.dataPrometida)}
            {caso.promessaErrada && <span className="ml-1 text-xs font-normal text-amber-700">(errada)</span>}
          </Dado>
          <Dado rotulo="Prazo correto">{dataBR(caso.prazoCorreto)}</Dado>
          <Dado rotulo="Transportadora">{caso.transportadora}</Dado>
          <Dado rotulo="Destino">{caso.cidade}/{caso.uf}</Dado>
          <Dado rotulo="Causa raiz">{caso.causa}</Dado>
          <Dado rotulo="Cliente">
            {caso.clienteFiel ? "Fiel" : "Regular"} · {caso.pedidosCliente} pedidos
          </Dado>
          <Dado rotulo="SLA do time">
            {caso.slaEstourado ? <span className="text-rosa">Estourado</span> : "Em dia"}
          </Dado>
          <Dado rotulo="Status">{caso.status}</Dado>
        </dl>
      </section>

      <section className="rounded-2xl bg-white shadow-sm p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-azul">
            Caminho decidido pelas regras de negócio
          </h2>
          {c.prioridadeAlta && (
            <span className="rounded-full bg-rosa px-3 py-0.5 text-xs font-semibold text-white">Prioridade alta</span>
          )}
          {c.revisaoHumana && (
            <span className="rounded-full bg-limao px-3 py-0.5 text-xs font-semibold text-azul">Revisão humana</span>
          )}
        </div>
        <p className="mt-2 text-base font-bold text-azul">{c.grupo}</p>
        {NIVEIS[caso.nivel] && (
          <p className="mt-2 text-sm">
            <span className="mr-2 rounded-full bg-azul px-3 py-0.5 text-xs font-semibold text-white">
              {NIVEIS[caso.nivel].nome}
            </span>
            {NIVEIS[caso.nivel].criterio}
          </p>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-azul-claro p-4">
            <p className="text-xs font-medium text-stone-500">O agente faz</p>
            <p className="mt-1 text-sm">{c.agenteFaz}</p>
          </div>
          <div className="rounded-xl bg-azul-claro p-4">
            <p className="text-xs font-medium text-stone-500">O time faz</p>
            <p className="mt-1 text-sm">{c.timeFaz ?? "Nada: o agente resolve sozinho."}</p>
          </div>
        </div>

        {caso.aguardandoCliente && (
          <p className="mt-4 rounded-xl border-l-4 border-azul bg-azul-claro p-3 text-sm text-foreground">
            <strong>Aguardando a resposta do cliente até {dataBR(caso.aguardandoCliente.ate)}</strong> (
            {caso.aguardandoCliente.prazo} dias úteis).{" "}
            {caso.aguardandoCliente.quemAge === "time"
              ? "O caso volta sozinho para a fila na resposta ou nessa data."
              : "O agente acompanha e encerra o caso na resposta ou nessa data."}{" "}
            Sem resposta: {caso.aguardandoCliente.semResposta}.
          </p>
        )}
        {c.revisaoHumana && (
          <p className="mt-4 rounded-xl border-l-4 border-limao bg-[#fbfbe0] p-3 text-sm text-foreground">
            <strong>Sinais para revisão:</strong> {c.revisaoHumana.join("; ")}. Uma pessoa decide antes de qualquer reenvio.
          </p>
        )}
        <p className="mt-4 text-sm text-stone-600"><strong>Por quê:</strong> {c.porque}</p>
      </section>
    </>
  );
}
