"use client";
// Mostra o que o agente escreveu num caso (última rodada gravada no histórico).
// Se ainda não há rodada, oferece gerar agora (protótipo: a mensagem é gerada
// na hora; numa versão real, cada mensagem enviada já estaria gravada aqui).

import { useEffect, useState } from "react";
import { lerHistorico, rodarAgente } from "../lib/historico-local";

export function useHistorico() {
  const [historico, setHistorico] = useState({});
  useEffect(() => {
    const atualizar = () => setHistorico(lerHistorico());
    atualizar();
    window.addEventListener("historico-agente", atualizar);
    window.addEventListener("storage", atualizar);
    return () => {
      window.removeEventListener("historico-agente", atualizar);
      window.removeEventListener("storage", atualizar);
    };
  }, []);
  return historico;
}

const quandoBR = (iso) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default function MensagemDoAgente({ id }) {
  const historico = useHistorico();
  const rodadas = historico[id] || [];
  const ultima = rodadas.at(-1);
  const [estado, setEstado] = useState("parado"); // parado | rodando | erro
  const [erro, setErro] = useState("");

  async function gerar() {
    setEstado("rodando");
    setErro("");
    try {
      await rodarAgente(id);
      setEstado("parado");
    } catch (e) {
      setErro(e.message);
      setEstado("erro");
    }
  }

  return (
    <div className="rounded-xl border border-azul/15 bg-white p-3">
      {ultima ? (
        <>
          <p className="text-xs text-stone-500">
            Mensagem ao cliente · gerada em {quandoBR(ultima.quando)} · {ultima.modelo}
            {rodadas.length > 1 && ` · ${rodadas.length} rodadas no histórico`}
          </p>
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">
            {ultima.analise?.mensagemCliente ?? "(sem mensagem ao cliente)"}
          </p>
        </>
      ) : (
        <p className="text-sm text-stone-500">Mensagem ainda não gerada neste navegador.</p>
      )}
      <button
        onClick={gerar}
        disabled={estado === "rodando"}
        className="mt-2 rounded-lg border border-azul/30 px-3 py-1 text-xs font-semibold text-azul hover:bg-azul-claro disabled:opacity-50"
      >
        {estado === "rodando" ? "Gerando…" : ultima ? "Gerar de novo" : "Gerar e ver a mensagem"}
      </button>
      {erro && <p className="mt-1 text-xs text-rosa">{erro}</p>}
    </div>
  );
}
