"use client";
// Auditoria semanal por amostra (decidido em 04/12): 10 casos que o agente
// resolveu sozinho, sorteados por caminho. Uma pessoa responde 4 perguntas
// em cada caso. Se mais de 1 em 10 precisar de ajuste, revisa-se a regra ou
// as instruções do agente. As respostas ficam salvas neste navegador.

import { useEffect, useState } from "react";
import Link from "next/link";
import MensagemDoAgente from "./MensagemDoAgente";
import { lerAuditoria, salvarAuditoria } from "../lib/historico-local";
import { NOME_TIPO } from "../lib/rotulos.mjs";

const PERGUNTAS = [
  ["regra", "Regra", "O caminho estava certo para este caso?"],
  ["dados", "Dados", "A mensagem só usou informações verdadeiras, sem inventar?"],
  ["tom", "Tom", "Acolhedora, clara e sem prometer o que não pode?"],
  ["resultado", "Resultado", "O cliente sabe o que aconteceu e o que vem depois?"],
];

const situacao = (av) => {
  const respostas = PERGUNTAS.map(([k]) => av?.[k]);
  if (respostas.some((r) => r === false)) return "ajuste";
  if (respostas.every((r) => r === true)) return "ok";
  return "pendente";
};

export default function AuditoriaAgente({ semana, rotuloSemana, casos }) {
  const [avaliacoes, setAvaliacoes] = useState({});
  useEffect(() => setAvaliacoes(lerAuditoria(semana)), [semana]);

  // Lê sempre a versão mais recente (cliques rápidos não apagam a resposta anterior).
  function responder(id, campo, valor) {
    setAvaliacoes((a) => {
      const nova = { ...(a[id] || {}), [campo]: valor };
      salvarAuditoria(semana, id, nova);
      return { ...a, [id]: nova };
    });
  }

  const ok = casos.filter((c) => situacao(avaliacoes[c.id]) === "ok").length;
  const ajuste = casos.filter((c) => situacao(avaliacoes[c.id]) === "ajuste").length;
  const feitos = ok + ajuste;

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-azul">Auditoria da semana · {rotuloSemana}</p>
          <h2 className="mt-1 text-lg font-bold text-azul">10 casos para conferir</h2>
          <p className="mt-1 max-w-3xl text-sm text-stone-600">
            Sorteados entre os casos que o agente resolve sozinho, passando por todos os caminhos. Para cada caso: leia o
            caminho e a mensagem e responda às 4 perguntas. <strong>Se mais de 1 em 10 precisar de ajuste</strong>, a
            regra ou as instruções do agente são revisadas, e a próxima amostra mostra se o ajuste funcionou.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Placar rotulo="auditados" valor={`${feitos}/10`} />
          <Placar rotulo="aprovados" valor={ok} />
          <Placar rotulo="ajustar" valor={ajuste} destaque={ajuste > 1} />
        </div>
      </div>

      {ajuste > 1 && (
        <p className="mt-4 rounded-xl bg-rosa-claro p-3 text-sm text-rosa">
          Mais de 1 em 10 precisa de ajuste: revisar a regra ou as instruções do agente antes da próxima amostra.
        </p>
      )}

      <ol className="mt-5 space-y-4">
        {casos.map((c, i) => {
          const av = avaliacoes[c.id] || {};
          const s = situacao(av);
          return (
            <li key={c.id} className="rounded-xl border border-azul/15 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-limao text-xs font-bold text-azul">
                  {i + 1}
                </span>
                <Link href={`/agente?pedido=${c.id}`} className="font-mono font-semibold text-azul hover:underline">
                  {c.id}
                </Link>
                <span className="text-sm">{NOME_TIPO[c.tipo]} · {c.grupo}</span>
                <span
                  className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    s === "ok" ? "bg-emerald-100 text-emerald-800" : s === "ajuste" ? "bg-rosa text-white" : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {s === "ok" ? "Aprovado" : s === "ajuste" ? "Precisa de ajuste" : "A auditar"}
                </span>
              </div>

              <div className="mt-3 grid gap-4 lg:grid-cols-2">
                <div className="space-y-2 text-sm">
                  <p><strong>Dados:</strong> {c.rastro}</p>
                  <p><strong>Regra aplicada:</strong> {c.porque}</p>
                  <p><strong>O agente fez:</strong> {c.agenteFaz}</p>
                  <MensagemDoAgente id={c.id} />
                </div>
                <div className="space-y-2">
                  {PERGUNTAS.map(([k, rotulo, pergunta]) => (
                    <div key={k} className="flex items-center justify-between gap-3 rounded-lg bg-azul-claro px-3 py-2">
                      <p className="text-sm">
                        <strong className="text-azul">{rotulo}:</strong> {pergunta}
                      </p>
                      <div className="flex shrink-0 gap-1">
                        <Escolha ativo={av[k] === true} onClick={() => responder(c.id, k, true)} cor="bg-emerald-600">
                          Sim
                        </Escolha>
                        <Escolha ativo={av[k] === false} onClick={() => responder(c.id, k, false)} cor="bg-rosa">
                          Não
                        </Escolha>
                      </div>
                    </div>
                  ))}
                  <textarea
                    value={av.nota || ""}
                    onChange={(e) => responder(c.id, "nota", e.target.value)}
                    placeholder="O que ajustar? (opcional)"
                    rows={2}
                    className="w-full rounded-lg border border-stone-300 p-2 text-sm outline-none focus:border-azul"
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-xs text-stone-500">
        Protótipo: as respostas ficam salvas só neste navegador. Numa versão real, iriam para um registro do time.
      </p>
    </section>
  );
}

function Placar({ rotulo, valor, destaque }) {
  return (
    <div className={`rounded-xl px-3 py-2 ${destaque ? "bg-rosa text-white" : "bg-azul-claro text-azul"}`}>
      <p className="text-xl font-bold tabular-nums">{valor}</p>
      <p className="text-[11px] font-semibold uppercase tracking-wider">{rotulo}</p>
    </div>
  );
}

function Escolha({ ativo, onClick, cor, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
        ativo ? `${cor} text-white` : "border border-stone-300 bg-white text-stone-600 hover:bg-stone-50"
      }`}
    >
      {children}
    </button>
  );
}
