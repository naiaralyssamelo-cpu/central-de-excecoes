"use client";
// Tabela da fila do time: filtros, "lote de hoje" (capacidade) e paginação.
// Clicar num caso abre a aba Agente com ele selecionado.

import { useMemo, useState } from "react";
import Link from "next/link";
import { NOME_TIPO, reais } from "../lib/rotulos.mjs";

const POR_PAGINA = 50;

export default function FilaDoDia({ linhas, sensibilidade }) {
  const [tipo, setTipo] = useState("");
  const [soSla, setSoSla] = useState(false);
  const [soRevisao, setSoRevisao] = useState(false);
  const [nivel, setNivel] = useState(""); // "" | confirmacao | time
  const [cenario, setCenario] = useState(0); // índice em sensibilidade (1 tratativa/caso)
  const [pagina, setPagina] = useState(0);

  const capacidade = sensibilidade[cenario].casosPorDia;

  const filtradas = useMemo(
    () =>
      linhas.filter(
        (l) =>
          (!tipo || l.tipo === tipo) &&
          (!nivel || l.nivel === nivel) &&
          (!soSla || l.sla) &&
          (!soRevisao || l.revisao)
      ),
    [linhas, tipo, nivel, soSla, soRevisao]
  );

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas - 1);
  const visiveis = filtradas.slice(paginaAtual * POR_PAGINA, (paginaAtual + 1) * POR_PAGINA);
  const filtrar = (fn) => (e) => {
    fn(e.target.type === "checkbox" ? e.target.checked : e.target.value);
    setPagina(0);
  };

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-azul">Fila do time</h2>
          <p className="text-sm text-stone-600">
            Ordem: SLA estourado primeiro, depois maior dinheiro em risco. Clique num pedido para abrir no agente.
          </p>
        </div>
        <label className="text-sm">
          <span className="block text-xs font-semibold text-stone-500">Capacidade de hoje (150 tratativas)</span>
          <select
            value={cenario}
            onChange={(e) => setCenario(Number(e.target.value))}
            className="mt-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            {sensibilidade.map((s, i) => (
              <option key={i} value={i}>
                {s.tratativasPorCaso.toLocaleString("pt-BR")} tratativa(s)/caso → {s.casosPorDia} casos/dia
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <select
          value={tipo}
          onChange={filtrar(setTipo)}
          aria-label="Filtrar por tipo"
          className="rounded-lg border border-stone-300 bg-white px-3 py-2"
        >
          <option value="">Todos os tipos</option>
          {Object.entries(NOME_TIPO).map(([valor, nome]) => (
            <option key={valor} value={valor}>{nome}</option>
          ))}
        </select>
        <select
          value={nivel}
          onChange={filtrar(setNivel)}
          aria-label="Filtrar por grupo"
          className="rounded-lg border border-stone-300 bg-white px-3 py-2"
        >
          <option value="">Todos os grupos</option>
          <option value="confirmacao">Agente + confirmação do time</option>
          <option value="time">Só o time</option>
        </select>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={soSla} onChange={filtrar(setSoSla)} className="accent-azul" />
          Só SLA estourado
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={soRevisao} onChange={filtrar(setSoRevisao)} className="accent-azul" />
          Só revisão humana
        </label>
        <span className="ml-auto text-stone-500">{filtradas.length.toLocaleString("pt-BR")} casos</span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b-2 border-azul text-xs uppercase tracking-wider text-azul">
              <th className="py-2 pr-3">#</th>
              <th className="py-2 pr-3">Pedido</th>
              <th className="py-2 pr-3">Situação</th>
              <th className="py-2 pr-3">O que o time faz</th>
              <th className="py-2 pr-3 text-right">Espera</th>
              <th className="py-2 text-right">Em risco</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((l) => {
              const hoje = l.posicao <= capacidade;
              return (
                <tr key={l.id} className={`border-b border-stone-100 align-top ${hoje ? "bg-[#fbfbe0]" : ""}`}>
                  <td className="py-2 pr-3 tabular-nums text-stone-500">{l.posicao}</td>
                  <td className="py-2 pr-3">
                    <Link href={`/agente?pedido=${l.id}`} className="font-mono font-semibold text-azul hover:underline">
                      {l.id}
                    </Link>
                    {hoje && <span className="block text-[11px] font-semibold text-azul">lote de hoje</span>}
                  </td>
                  <td className="py-2 pr-3">
                    <span className="block font-medium">{NOME_TIPO[l.tipo]}</span>
                    <span className="block text-xs text-stone-500">{l.grupo}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {l.nivel === "time" ? (
                        <Selo cor="bg-azul text-white">Só o time</Selo>
                      ) : (
                        <Selo cor="border border-azul/30 text-azul">Confirmar</Selo>
                      )}
                      {l.prioridade && <Selo cor="bg-rosa text-white">Prioridade alta</Selo>}
                      {l.revisao && <Selo cor="bg-limao text-azul">Revisão humana</Selo>}
                      {l.fiel && <Selo cor="bg-azul-claro text-azul">Cliente fiel</Selo>}
                    </span>
                  </td>
                  <td className="max-w-[320px] py-2 pr-3 text-xs text-stone-700" title={l.acao}>
                    <span className="line-clamp-2">{l.acao}</span>
                  </td>
                  <td className={`py-2 pr-3 text-right tabular-nums ${l.sla ? "font-semibold text-rosa" : ""}`}>
                    {l.espera} du
                  </td>
                  <td className="py-2 text-right font-semibold tabular-nums">{reais(l.risco)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <p className="text-xs text-stone-500">
          du = dias úteis esperando. Em rosa: passou do SLA de 5 du. Fundo amarelo: cabe na capacidade de hoje.
        </p>
        <div className="flex items-center gap-2">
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
      </div>
    </section>
  );
}

function Selo({ cor, children }) {
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cor}`}>{children}</span>;
}
