"use client";
// Lista "Aguardando resposta do cliente" (decidido em 04/12).
// O agente já perguntou (reenvio ou reembolso, motivo da devolução, etc.).
// O caso volta sozinho para a fila de ação quando o cliente responde ou
// quando chega a data-limite: a lista fica no sistema, não na memória do time.

import { useMemo, useState } from "react";
import Link from "next/link";
import { NOME_TIPO, reais, dataBR } from "../lib/rotulos.mjs";

const POR_PAGINA = 20;

export default function AguardandoCliente({ linhas }) {
  const datas = useMemo(() => [...new Set(linhas.map((l) => l.ate))].sort(), [linhas]);
  const [data, setData] = useState("");
  const [quem, setQuem] = useState(""); // "" | time | agente
  const [pagina, setPagina] = useState(0);

  const filtradas = linhas.filter((l) => (!data || l.ate === data) && (!quem || l.quemAge === quem));
  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas - 1);
  const visiveis = filtradas.slice(paginaAtual * POR_PAGINA, (paginaAtual + 1) * POR_PAGINA);
  const escolher = (d) => {
    setData(d);
    setPagina(0);
  };

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-azul">Aguardando resposta do cliente</h2>
      <p className="mt-1 max-w-4xl text-sm text-stone-600">
        Todo caso que depende do cliente fica aqui: escolha entre reenvio e reembolso, fotos, qual item faltou, motivo
        da devolução, endereço ou pagamento. O agente já perguntou. Estes casos não entram no lote de hoje: cada um{" "}
        <strong>volta sozinho</strong> assim que o cliente responde, ou na data-limite, com a ação prevista para quem
        não respondeu. Os casos “só o agente” ele mesmo encerra; aparecem aqui para o time acompanhar.
      </p>

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Botao ativo={!data} onClick={() => escolher("")}>
          Todas as datas · {linhas.length.toLocaleString("pt-BR")}
        </Botao>
        {datas.map((d) => (
          <Botao key={d} ativo={data === d} onClick={() => escolher(d)}>
            Voltam em {dataBR(d)} · {linhas.filter((l) => l.ate === d).length.toLocaleString("pt-BR")}
          </Botao>
        ))}
        <select
          value={quem}
          onChange={(e) => {
            setQuem(e.target.value);
            setPagina(0);
          }}
          aria-label="Filtrar por quem age no prazo"
          className="ml-auto rounded-lg border border-stone-300 bg-white px-3 py-1.5"
        >
          <option value="">Time e agente</option>
          <option value="time">Só casos do time</option>
          <option value="agente">Só casos do agente</option>
        </select>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b-2 border-azul text-xs uppercase tracking-wider text-azul">
              <th className="py-2 pr-3">Pedido</th>
              <th className="py-2 pr-3">Situação</th>
              <th className="py-2 pr-3">Volta para a fila</th>
              <th className="py-2 pr-3">Se o cliente não responder</th>
              <th className="py-2 text-right">Em risco</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((l) => (
              <tr key={l.id} className="border-b border-stone-100 align-top">
                <td className="py-2 pr-3">
                  <Link href={`/agente?pedido=${l.id}`} className="font-mono font-semibold text-azul hover:underline">
                    {l.id}
                  </Link>
                </td>
                <td className="py-2 pr-3">
                  <span className="block font-medium">{NOME_TIPO[l.tipo]}</span>
                  <span className="block text-xs text-stone-500">{l.grupo}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    {l.quemAge === "agente" ? (
                      <Selo cor="bg-azul-claro text-azul">Só o agente</Selo>
                    ) : (
                      <Selo cor="border border-azul/30 text-azul">Volta para o time</Selo>
                    )}
                    {l.revisao && <Selo cor="bg-limao text-azul">Revisão humana depois</Selo>}
                  </span>
                </td>
                <td className="py-2 pr-3 tabular-nums">
                  na resposta ou em <strong>{dataBR(l.ate)}</strong>
                  <span className="block text-xs text-stone-500">prazo de {l.prazo} dias úteis</span>
                </td>
                <td className="py-2 pr-3 text-xs text-stone-700">{l.semResposta}</td>
                <td className="py-2 text-right font-semibold tabular-nums">{reais(l.risco)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 text-sm">
        <button
          onClick={() => setPagina(paginaAtual - 1)}
          disabled={paginaAtual === 0}
          className="rounded-lg border border-stone-300 px-3 py-1.5 hover:bg-azul-claro disabled:opacity-40"
        >
          Anterior
        </button>
        <span className="tabular-nums text-stone-600">
          {paginaAtual + 1} / {totalPaginas}
        </span>
        <button
          onClick={() => setPagina(paginaAtual + 1)}
          disabled={paginaAtual >= totalPaginas - 1}
          className="rounded-lg border border-stone-300 px-3 py-1.5 hover:bg-azul-claro disabled:opacity-40"
        >
          Próxima
        </button>
      </div>
    </section>
  );
}

function Selo({ cor, children }) {
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cor}`}>{children}</span>;
}

function Botao({ ativo, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 font-semibold ${
        ativo ? "bg-azul text-white" : "border border-azul/30 text-azul hover:bg-azul-claro"
      }`}
    >
      {children}
    </button>
  );
}
