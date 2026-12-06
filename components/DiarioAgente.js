"use client";
// Diário do agente · Dia 1 (decidido em 06/12): a lista do que o agente
// fez em cada caso no dia, com filtros. A mensagem de cada caso abre
// na hora (protótipo: o texto é gerado pela IA ao abrir e fica gravado
// neste navegador; numa operação real, seria gerado e enviado em lote).

import { useMemo, useState } from "react";
import Link from "next/link";
import MensagemDoAgente from "./MensagemDoAgente";
import { NOME_TIPO } from "../lib/rotulos.mjs";

const POR_PAGINA = 15;
const NOME_NIVEL = { agente: "Só o agente", confirmacao: "Agente + confirmação", time: "Só o time" };

// Agrupa as situações (sem a data) para o filtro.
const tipoSituacao = (depois) => (depois.startsWith("Aguardando") ? "Aguardando o cliente" : depois);

// Conta as linhas por um campo, da maior quantidade para a menor.
const contarPor = (linhas, f) =>
  Object.entries(linhas.reduce((m, l) => ((m[f(l)] = (m[f(l)] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);

export default function DiarioAgente({ linhas, filtroInicial = {} }) {
  const [mensagem, setMensagem] = useState(filtroInicial.mensagem ?? "");
  const [situacao, setSituacao] = useState(filtroInicial.situacao ?? "");
  const [soCobranca, setSoCobranca] = useState(false);
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(null);
  const [pagina, setPagina] = useState(0);

  const mensagens = useMemo(() => contarPor(linhas, (l) => l.mensagem), [linhas]);
  const situacoes = useMemo(() => contarPor(linhas, (l) => tipoSituacao(l.depois)), [linhas]);

  const filtradas = linhas.filter(
    (l) =>
      (!mensagem || l.mensagem === mensagem) &&
      (!situacao || tipoSituacao(l.depois) === situacao) &&
      (!soCobranca || l.cobranca) &&
      (!busca || l.id.toLowerCase().includes(busca.toLowerCase()))
  );
  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas - 1);
  const visiveis = filtradas.slice(paginaAtual * POR_PAGINA, (paginaAtual + 1) * POR_PAGINA);
  const mudar = (fn) => (e) => {
    fn(e.target.type === "checkbox" ? e.target.checked : e.target.value);
    setPagina(0);
  };

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-azul">Tudo o que o agente fez hoje</h2>
      <p className="mt-1 max-w-4xl text-sm text-stone-600">
        Uma linha por cliente: a mensagem enviada, como o caso ficou e a cobrança à transportadora preparada, quando
        houver. Clique em <strong>ver mensagem</strong> para ler o texto.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <select
          value={mensagem}
          onChange={mudar(setMensagem)}
          aria-label="Filtrar pela mensagem enviada"
          className="rounded-lg border border-stone-300 bg-white px-3 py-2"
        >
          <option value="">Todas as mensagens</option>
          {mensagens.map(([m, q]) => (
            <option key={m} value={m}>
              {m} ({q.toLocaleString("pt-BR")})
            </option>
          ))}
        </select>
        <select
          value={situacao}
          onChange={mudar(setSituacao)}
          aria-label="Filtrar pela situação depois"
          className="rounded-lg border border-stone-300 bg-white px-3 py-2"
        >
          <option value="">Todas as situações</option>
          {situacoes.map(([s, q]) => (
            <option key={s} value={s}>
              {s} ({q.toLocaleString("pt-BR")})
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={soCobranca} onChange={mudar(setSoCobranca)} className="accent-azul" />
          Só com cobrança à transportadora
        </label>
        <input
          value={busca}
          onChange={mudar(setBusca)}
          placeholder="Buscar pedido"
          aria-label="Buscar pedido"
          className="rounded-lg border border-stone-300 px-3 py-2"
        />
        <span className="ml-auto text-stone-500">{filtradas.length.toLocaleString("pt-BR")} casos</span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b-2 border-azul text-xs uppercase tracking-wider text-azul">
              <th className="py-2 pr-3">Pedido</th>
              <th className="py-2 pr-3">Caso</th>
              <th className="py-2 pr-3">Mensagem enviada</th>
              <th className="py-2 pr-3">Como ficou</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((l) => (
              <Linha key={l.id} l={l} aberto={aberto === l.id} alternar={() => setAberto(aberto === l.id ? null : l.id)} />
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 text-sm">
        <p className="text-xs text-stone-500">
          Protótipo: o texto de cada mensagem é escrito pela IA ao abrir o caso e fica gravado neste navegador (o plano
          gratuito da IA não gera 2.000 mensagens de uma vez). Numa operação real, as mensagens seriam geradas e
          enviadas em lote, e cada envio ficaria registrado aqui.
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

function Linha({ l, aberto, alternar }) {
  const aguardando = l.depois.startsWith("Aguardando");
  return (
    <>
      <tr className="border-b border-stone-100 align-top">
        <td className="py-2 pr-3">
          <Link href={`/agente?pedido=${l.id}`} className="font-mono font-semibold text-azul hover:underline">
            {l.id}
          </Link>
          <span className="block text-[11px] text-stone-500">{NOME_NIVEL[l.nivel]}</span>
        </td>
        <td className="max-w-[260px] py-2 pr-3">
          <span className="block font-medium">{NOME_TIPO[l.tipo]}</span>
          <span className="block text-xs text-stone-500">{l.grupo}</span>
        </td>
        <td className="py-2 pr-3">{l.mensagem}</td>
        <td className="py-2 pr-3">
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
              aguardando ? "bg-azul-claro text-azul" : l.nivel === "agente" ? "bg-[#eef6d0] text-azul" : "bg-stone-100 text-stone-700"
            }`}
          >
            {l.depois}
          </span>
          {l.cobranca && <span className="mt-1 block text-xs text-stone-600">+ cobrança: {l.cobranca}</span>}
        </td>
        <td className="py-2 text-right">
          <button onClick={alternar} className="text-xs font-semibold text-azul hover:underline">
            {aberto ? "fechar" : "ver mensagem"}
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
