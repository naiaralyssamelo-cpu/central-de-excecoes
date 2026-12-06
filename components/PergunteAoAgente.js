"use client";
// Pergunte ao agente (decidido em 06/12): o time tira dúvidas com o agente
// sobre o que ele fez hoje, sobre um caso ou sobre as regras. Ele responde
// só com os dados e as regras da Central (rota /api/perguntar) e não muda
// nenhuma decisão. A conversa fica só nesta tela.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const SUGESTOES_GERAIS = [
  "O que você fez hoje?",
  "Quantos clientes ainda não responderam, e até quando?",
  "Quais são os primeiros casos da fila do time?",
  "Quando eu preciso confirmar um reembolso?",
];

// Caminhos do site (/agente/diario?situacao=...) e números de pedido viram links.
const LINKS = /(\/(?:agente\/diario|agente\/auditoria|agente|fila|consultas-rapidas)(?:\?[^\s).,;]+)?|\bG[BC]\d{7}\b)/g;

function TextoComLinks({ texto }) {
  return texto.split(LINKS).map((parte, i) => {
    if (i % 2 === 0) return parte;
    const href = parte.startsWith("/") ? parte : `/agente?pedido=${parte}`;
    let rotulo = parte;
    if (parte.startsWith("/agente/diario?")) {
      const filtro = new URLSearchParams(parte.split("?")[1]);
      rotulo = `Diário: ${filtro.get("situacao") || filtro.get("mensagem") || "lista"}`;
    }
    return (
      <Link key={i} href={href} className="font-semibold text-azul underline">
        {rotulo}
      </Link>
    );
  });
}

export default function PergunteAoAgente({ casoAtual = null }) {
  const [mensagens, setMensagens] = useState([]);
  const [texto, setTexto] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const fim = useRef(null);

  const sugestoes = casoAtual
    ? [`Por que o pedido ${casoAtual} seguiu esse caminho?`, `O que o time precisa fazer no pedido ${casoAtual}?`, "O que você fez hoje?"]
    : SUGESTOES_GERAIS;

  useEffect(() => {
    if (mensagens.length) fim.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [mensagens, carregando]);

  async function perguntar(pergunta) {
    const p = pergunta.trim();
    if (!p || carregando) return;
    const anteriores = mensagens;
    setMensagens([...anteriores, { quem: "time", texto: p }]);
    setTexto("");
    setErro("");
    setCarregando(true);
    try {
      const r = await fetch("/api/perguntar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pergunta: p, historico: anteriores, casoAtual }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro || "Erro ao perguntar.");
      setMensagens((atual) => [...atual, { quem: "agente", texto: j.resposta }]);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-azul">Pergunte ao agente</h2>
      <p className="mt-1 text-sm text-stone-600">
        Tire dúvidas sobre o que o agente fez, sobre um caso ou sobre as regras. Ele responde só com os dados e as
        regras da Central e não muda nenhuma decisão: o código decide, a IA explica.
      </p>

      {mensagens.length > 0 && (
        <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto rounded-xl bg-azul-claro/50 p-3">
          {mensagens.map((m, i) => (
            <div key={i} className={m.quem === "time" ? "flex justify-end" : "flex justify-start"}>
              <p
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                  m.quem === "time" ? "bg-azul text-white" : "bg-white text-foreground shadow-sm"
                }`}
              >
                {m.quem === "agente" ? <TextoComLinks texto={m.texto} /> : m.texto}
              </p>
            </div>
          ))}
          {carregando && <p className="text-sm text-stone-500">O agente está consultando os dados…</p>}
          <div ref={fim} />
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {sugestoes.map((s) => (
          <button
            key={s}
            onClick={() => perguntar(s)}
            disabled={carregando}
            className="rounded-full border border-azul/30 px-3 py-1 text-xs font-semibold text-azul hover:bg-azul-claro disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          perguntar(texto);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={500}
          placeholder={casoAtual ? `Pergunte sobre o pedido ${casoAtual} ou qualquer regra` : "Escreva sua pergunta"}
          aria-label="Sua pergunta ao agente"
          className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={carregando || !texto.trim()}
          className="rounded-lg bg-azul px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          Perguntar
        </button>
      </form>
      {erro && <p className="mt-2 text-sm text-rosa">{erro}</p>}
    </section>
  );
}
