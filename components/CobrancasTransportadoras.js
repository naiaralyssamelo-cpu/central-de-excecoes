"use client";
// Seção "Cobranças às transportadoras" (decidido em 04/12).
// Junta tudo o que a Gocase pede a cada transportadora, para uma pessoa do
// time mandar UMA cobrança por transportadora com a lista de pedidos (lote),
// em vez de centenas de mensagens soltas. Também é evidência para a Frente 2.

import { useState } from "react";
import Link from "next/link";
import { COBRANCA } from "../lib/fluxograma.mjs";
import { reais, dataBR } from "../lib/rotulos.mjs";

const TIPOS = Object.values(COBRANCA);
const POR_PAGINA = 20;

export default function CobrancasTransportadoras({ resumo, linhas }) {
  const [escolhida, setEscolhida] = useState(resumo[0]?.transportadora ?? "");
  const [tipo, setTipo] = useState("");
  const [pagina, setPagina] = useState(0);

  const total = resumo.reduce((s, t) => s + t.casos, 0);
  const pedidos = linhas.filter((l) => l.transportadora === escolhida && (!tipo || l.cobranca === tipo));
  const totalPaginas = Math.max(1, Math.ceil(pedidos.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas - 1);
  const visiveis = pedidos.slice(paginaAtual * POR_PAGINA, (paginaAtual + 1) * POR_PAGINA);
  const escolher = (nome, t = "") => {
    setEscolhida(nome);
    setTipo(t);
    setPagina(0);
  };

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-azul">Cobranças às transportadoras</h2>
      <p className="mt-1 max-w-4xl text-sm text-stone-600">
        {total.toLocaleString("pt-BR")} casos pedem algo a uma transportadora. O agente escreve cada cobrança; uma
        pessoa do time envia <strong>uma cobrança por transportadora, com a lista de pedidos</strong>, em vez de
        mensagens soltas. Os números também mostram onde está o problema de cada parceira (evidência para a Frente 2).
        Clique num número para ver os pedidos.
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b-2 border-azul text-xs uppercase tracking-wider text-azul">
              <th className="py-2 pr-3">Transportadora</th>
              {TIPOS.map((t) => (
                <th key={t} className="py-2 pr-3 text-right">
                  {t}
                </th>
              ))}
              <th className="py-2 pr-3 text-right">Total</th>
              <th className="py-2 text-right">Em risco</th>
            </tr>
          </thead>
          <tbody>
            {resumo.map((t) => {
              const ativa = t.transportadora === escolhida;
              const maior = Math.max(...TIPOS.map((k) => t.porCobranca[k] ?? 0));
              return (
                <tr key={t.transportadora} className={`border-b border-stone-100 ${ativa ? "bg-azul-claro" : ""}`}>
                  <td className="py-2 pr-3">
                    <button
                      onClick={() => escolher(t.transportadora)}
                      className="font-semibold text-azul hover:underline"
                    >
                      {t.transportadora}
                    </button>
                    <span className="block text-xs text-stone-500">
                      {Math.round((t.casos / total) * 100)}% das cobranças
                    </span>
                  </td>
                  {TIPOS.map((k) => {
                    const v = t.porCobranca[k] ?? 0;
                    return (
                      <td key={k} className="py-2 pr-3 text-right tabular-nums">
                        {v ? (
                          <button
                            onClick={() => escolher(t.transportadora, k)}
                            className={`rounded px-1.5 hover:bg-limao ${v === maior ? "font-bold text-rosa" : ""}`}
                            title={`Ver os pedidos: ${t.transportadora} · ${k}`}
                          >
                            {v}
                          </button>
                        ) : (
                          <span className="text-stone-300">0</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="py-2 pr-3 text-right font-semibold tabular-nums">{t.casos}</td>
                  <td className="py-2 text-right tabular-nums">{reais(t.risco)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-stone-500">Em rosa: a principal cobrança de cada transportadora.</p>
      </div>

      {escolhida && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="font-bold text-azul">
              Lote para a {escolhida}
              {tipo && ` · ${tipo}`} · {pedidos.length.toLocaleString("pt-BR")} pedidos
            </h3>
            {tipo && (
              <button onClick={() => escolher(escolhida)} className="text-sm font-semibold text-azul hover:underline">
                ver todas as cobranças
              </button>
            )}
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b-2 border-azul text-xs uppercase tracking-wider text-azul">
                  <th className="py-2 pr-3">Pedido</th>
                  <th className="py-2 pr-3">Cobrança</th>
                  <th className="py-2 pr-3">Destino</th>
                  <th className="py-2 pr-3">Situação do caso</th>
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
                      <span className="block font-medium">{l.cobranca}</span>
                      <span className="block text-xs text-stone-500">{l.grupo}</span>
                    </td>
                    <td className="py-2 pr-3">{l.destino}</td>
                    <td className="py-2 pr-3 text-xs text-stone-700">
                      {l.aguardandoAte
                        ? `Aguardando o cliente até ${dataBR(l.aguardandoAte)}`
                        : l.posicao
                          ? `#${l.posicao} na fila do time`
                          : "—"}
                    </td>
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
        </div>
      )}
    </section>
  );
}
