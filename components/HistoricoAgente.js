"use client";
// Histórico do agente (transparência, decidido em 04/12): para cada caso,
// o rastro da decisão (dados → regra → caminho), o que o agente fez e a
// mensagem que escreveu. Começa mostrando só o que ele faz sozinho.

import { useMemo, useState } from "react";
import Link from "next/link";
import MensagemDoAgente, { useHistorico } from "./MensagemDoAgente";
import { NOME_TIPO, dataBR } from "../lib/rotulos.mjs";

const POR_PAGINA = 15;
const NOME_NIVEL = { agente: "Só o agente", confirmacao: "Agente + confirmação", time: "Só o time" };

export default function HistoricoAgente({ linhas, dataAcao }) {
  const historico = useHistorico();
  const [nivel, setNivel] = useState("agente");
  const [grupo, setGrupo] = useState("");
  const [busca, setBusca] = useState("");
  const [soComMensagem, setSoComMensagem] = useState(false);
  const [aberto, setAberto] = useState(null);
  const [pagina, setPagina] = useState(0);

  const grupos = useMemo(
    () => [...new Set(linhas.filter((l) => !nivel || l.nivel === nivel).map((l) => l.grupo))].sort(),
    [linhas, nivel]
  );
  const filtradas = linhas.filter(
    (l) =>
      (!nivel || l.nivel === nivel) &&
      (!grupo || l.grupo === grupo) &&
      (!busca || l.id.toLowerCase().includes(busca.toLowerCase())) &&
      (!soComMensagem || historico[l.id])
  );
  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas - 1);
  const visiveis = filtradas.slice(paginaAtual * POR_PAGINA, (paginaAtual + 1) * POR_PAGINA);
  const mudar = (fn) => (e) => {
    fn(e.target.type === "checkbox" ? e.target.checked : e.target.value);
    setPagina(0);
  };
  const comMensagem = Object.keys(historico).length;

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-azul">Histórico: tudo o que o agente fez</h2>
      <p className="mt-1 max-w-4xl text-sm text-stone-600">
        Para cada caso, o rastro completo: os <strong>dados</strong> que levaram à decisão, a <strong>regra</strong>{" "}
        aplicada, o <strong>caminho</strong>, o que o agente fez e a mensagem que escreveu. Começa pelos casos que ele
        resolve sozinho; o filtro mostra também os demais.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <select
          value={nivel}
          onChange={(e) => {
            setNivel(e.target.value);
            setGrupo("");
            setPagina(0);
          }}
          aria-label="Filtrar por grupo de resolução"
          className="rounded-lg border border-stone-300 bg-white px-3 py-2"
        >
          <option value="agente">Só o agente (autônomos)</option>
          <option value="confirmacao">Agente + confirmação do time</option>
          <option value="time">Só o time</option>
          <option value="">Todos os casos</option>
        </select>
        <select
          value={grupo}
          onChange={mudar(setGrupo)}
          aria-label="Filtrar por caminho"
          className="rounded-lg border border-stone-300 bg-white px-3 py-2"
        >
          <option value="">Todos os caminhos</option>
          {grupos.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <input
          value={busca}
          onChange={mudar(setBusca)}
          placeholder="Buscar pedido"
          aria-label="Buscar pedido"
          className="rounded-lg border border-stone-300 px-3 py-2"
        />
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={soComMensagem} onChange={mudar(setSoComMensagem)} className="accent-azul" />
          Só com mensagem gerada ({comMensagem})
        </label>
        <span className="ml-auto text-stone-500">{filtradas.length.toLocaleString("pt-BR")} casos</span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b-2 border-azul text-xs uppercase tracking-wider text-azul">
              <th className="py-2 pr-3">Data</th>
              <th className="py-2 pr-3">Pedido</th>
              <th className="py-2 pr-3">Dados → caminho</th>
              <th className="py-2 pr-3">O que o agente fez</th>
              <th className="py-2">Mensagem</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((l) => (
              <FragmentoLinha
                key={l.id}
                l={l}
                dataAcao={dataAcao}
                temMensagem={Boolean(historico[l.id])}
                aberto={aberto === l.id}
                alternar={() => setAberto(aberto === l.id ? null : l.id)}
              />
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 text-sm">
        <p className="text-xs text-stone-500">
          Protótipo: as mensagens são geradas na hora e ficam gravadas neste navegador. Numa versão real, cada mensagem
          enviada ficaria registrada aqui automaticamente.
        </p>
        <div className="flex shrink-0 items-center gap-2">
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

function FragmentoLinha({ l, dataAcao, temMensagem, aberto, alternar }) {
  return (
    <>
      <tr className="border-b border-stone-100 align-top">
        <td className="py-2 pr-3 tabular-nums text-stone-500">{dataBR(dataAcao)}</td>
        <td className="py-2 pr-3">
          <Link href={`/agente?pedido=${l.id}`} className="font-mono font-semibold text-azul hover:underline">
            {l.id}
          </Link>
          <span className="block text-[11px] text-stone-500">{NOME_NIVEL[l.nivel]}</span>
        </td>
        <td className="max-w-[340px] py-2 pr-3">
          <span className="block text-xs text-stone-600">{l.rastro}</span>
          <span className="mt-0.5 block font-medium">
            → {NOME_TIPO[l.tipo]} · {l.grupo}
          </span>
        </td>
        <td className="max-w-[300px] py-2 pr-3 text-xs text-stone-700">{l.agenteFaz}</td>
        <td className="py-2">
          <button onClick={alternar} className="text-xs font-semibold text-azul hover:underline">
            {aberto ? "fechar" : temMensagem ? "ver mensagem" : "ver / gerar"}
          </button>
        </td>
      </tr>
      {aberto && (
        <tr className="border-b border-stone-100">
          <td colSpan={5} className="bg-azul-claro/50 px-3 py-3">
            <p className="mb-2 text-xs text-stone-600">
              <strong>Regra aplicada:</strong> {l.porque}
            </p>
            <MensagemDoAgente id={l.id} />
          </td>
        </tr>
      )}
    </>
  );
}
