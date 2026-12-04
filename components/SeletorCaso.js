"use client";
// Coluna da esquerda: exemplos prontos, busca por número e filtro por tipo.

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { NOME_TIPO, reais } from "../lib/rotulos.mjs";

const LIMITE = 40;

export default function SeletorCaso({ lista, exemplos, selecionado }) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");

  const abrir = (id) => router.push(`/agente?pedido=${id}`);

  // Maior dinheiro em risco primeiro: os casos mais importantes aparecem antes.
  const filtrados = useMemo(() => {
    const termo = busca.trim().toUpperCase();
    return lista
      .filter((c) => (!tipo || c.tipo === tipo) && (!termo || c.id.includes(termo)))
      .sort((a, b) => b.risco - a.risco);
  }, [lista, busca, tipo]);

  return (
    <aside className="space-y-5">
      <section>
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-azul">Exemplos</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {exemplos.map((e) => (
            <button
              key={e.id}
              onClick={() => abrir(e.id)}
              className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                selecionado === e.id
                  ? "border-azul bg-azul text-white"
                  : "border-stone-300 bg-white hover:border-azul"
              }`}
            >
              {e.rotulo}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white shadow-sm p-4">
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-azul">Todos os casos</h2>
        <label className="mt-3 block text-sm">
          <span className="sr-only">Buscar pedido</span>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar pedido (ex.: GB7011007)"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-azul"
          />
        </label>
        <label className="mt-2 block text-sm">
          <span className="sr-only">Filtrar por tipo</span>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Todos os tipos</option>
            {Object.entries(NOME_TIPO).map(([valor, nome]) => (
              <option key={valor} value={valor}>{nome}</option>
            ))}
          </select>
        </label>

        <p className="mt-3 text-xs text-stone-500">
          {filtrados.length.toLocaleString("pt-BR")} casos · ordenados por dinheiro em risco
        </p>
        <ul className="mt-2 max-h-[420px] divide-y divide-stone-100 overflow-y-auto">
          {filtrados.slice(0, LIMITE).map((c) => (
            <li key={c.id}>
              <button
                onClick={() => abrir(c.id)}
                className={`w-full px-2 py-2 text-left text-sm hover:bg-azul-claro ${
                  selecionado === c.id ? "bg-azul-claro" : ""
                }`}
              >
                <span className="flex justify-between gap-2">
                  <span className="font-mono font-medium">{c.id}</span>
                  <span className="tabular-nums text-stone-600">{reais(c.risco)}</span>
                </span>
                <span className="block truncate text-xs text-stone-500">
                  {c.grupo}
                  {c.revisao && " · revisão humana"}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {filtrados.length > LIMITE && (
          <p className="mt-2 text-xs text-stone-400">Mostrando os {LIMITE} primeiros. Use a busca.</p>
        )}
      </section>
    </aside>
  );
}
