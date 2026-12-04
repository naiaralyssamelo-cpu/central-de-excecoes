"use client";
// Botão "Rodar agente" + resultado da IA para a pessoa revisar.
// Princípio: a IA escreve, uma pessoa aprova. Nada é enviado de verdade.

import { useState } from "react";

function Mensagem({ titulo, textoInicial }) {
  const [texto, setTexto] = useState(textoInicial);
  const [aprovada, setAprovada] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const temMarcador = /\[[^\]]+\]/.test(texto);

  async function copiar() {
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <div className="rounded-xl border border-azul/20 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-azul">{titulo}</p>
        {aprovada && (
          <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800">
            Aprovada por você
          </span>
        )}
      </div>
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        disabled={aprovada}
        rows={Math.max(5, texto.split("\n").length + Math.ceil(texto.length / 70))}
        className="mt-2 w-full resize-y rounded-lg border border-stone-300 p-3 text-sm leading-relaxed outline-none focus:border-azul disabled:bg-stone-50"
      />
      {temMarcador && !aprovada && (
        <p className="mt-1 text-xs text-amber-800">
          Tem um campo [entre colchetes] para preencher antes de aprovar.
        </p>
      )}
      <div className="mt-2 flex gap-2">
        {aprovada ? (
          <button onClick={() => setAprovada(false)} className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-azul-claro">
            Editar de novo
          </button>
        ) : (
          <button
            onClick={() => setAprovada(true)}
            disabled={temMarcador}
            className="rounded-lg bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            Aprovar
          </button>
        )}
        <button onClick={copiar} className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-azul-claro">
          {copiado ? "Copiado!" : "Copiar"}
        </button>
      </div>
    </div>
  );
}

export default function RodarAgente({ id, temTransportadora }) {
  const [estado, setEstado] = useState("parado"); // parado | rodando | pronto | erro
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState("");
  const [rodada, setRodada] = useState(0);

  async function rodar() {
    setEstado("rodando");
    setErro("");
    try {
      const resposta = await fetch("/api/agente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.erro || "Erro desconhecido.");
      setResultado(dados);
      setRodada((n) => n + 1); // nova rodada = mensagens novas (descarta edições antigas)
      setEstado("pronto");
    } catch (e) {
      setErro(e.message);
      setEstado("erro");
    }
  }

  const a = resultado?.analise;

  return (
    <section className="rounded-2xl bg-white shadow-sm p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-azul">Agente de IA</h2>
          <p className="mt-1 text-sm text-stone-600">
            Investiga o caso e escreve as mensagens dentro do caminho acima.
          </p>
        </div>
        <button
          onClick={rodar}
          disabled={estado === "rodando"}
          className="rounded-lg bg-azul px-4 py-2 text-sm font-medium text-white hover:bg-azul-escuro disabled:bg-azul/50"
        >
          {estado === "rodando" ? "Analisando…" : estado === "pronto" ? "Rodar de novo" : "Rodar agente"}
        </button>
      </div>

      {estado === "erro" && (
        <p className="mt-4 rounded-xl bg-rosa-claro p-3 text-sm text-rosa">{erro}</p>
      )}

      {estado === "pronto" && a && (
        <div key={rodada} className="mt-6 space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-azul">Investigação</p>
            <p className="mt-1 text-sm leading-relaxed">{a.resumo}</p>
          </div>

          {a.alertaParaOTime && (
            <p className="rounded-xl border-l-4 border-limao bg-[#fbfbe0] p-3 text-sm text-foreground">
              <strong>Alerta para o time:</strong> {a.alertaParaOTime}
            </p>
          )}

          {a.mensagemCliente && <Mensagem titulo="Mensagem ao cliente" textoInicial={a.mensagemCliente} />}
          {temTransportadora && a.mensagemTransportadora && (
            <Mensagem titulo="Mensagem à transportadora" textoInicial={a.mensagemTransportadora} />
          )}

          <div className="rounded-xl bg-azul-claro p-4">
            <p className="text-xs font-medium text-stone-500">Próximo passo do time</p>
            <p className="mt-1 text-sm">{a.proximoPassoTime ?? "Nenhum: o agente resolve sozinho."}</p>
          </div>

          <p className="text-xs text-stone-400">
            Modelo: {resultado.modelo}. Protótipo: nenhuma mensagem é enviada de verdade.
          </p>
        </div>
      )}
    </section>
  );
}
