// =============================================================
// DIÁRIO DO AGENTE · DIA 1 (decidido em 06/12)
// O que o agente fez no primeiro dia do plano: avisou todos os
// clientes com exceção aberta, encerrou o que só precisava de
// informação, fez as perguntas que dependem do cliente e preparou
// as ações e cobranças para o time confirmar. Tudo sai das regras
// (lib/diario.mjs); a IA só escreve o texto das mensagens.
// =============================================================

import Link from "next/link";
import casos from "../../../dados/processado/casos.json";
import { PARAMETROS } from "../../../lib/regras.mjs";
import { dataBR } from "../../../lib/rotulos.mjs";
import { linhaDoDiario, placarDoDia } from "../../../lib/diario.mjs";
import DiarioAgente from "../../../components/DiarioAgente";

export const metadata = { title: "Diário do agente · Central de Exceções" };

const n = (v) => v.toLocaleString("pt-BR");

export default async function Diario({ searchParams }) {
  // Filtro vindo de um link (ex.: do "Pergunte ao agente"): /agente/diario?situacao=...
  const { situacao, mensagem } = await searchParams;
  const p = placarDoDia(casos);
  const ordem = { agente: 0, confirmacao: 1, time: 2 };
  const linhas = [...casos]
    .sort((x, y) => ordem[x.nivel] - ordem[y.nivel] || x.id.localeCompare(y.id))
    .map(linhaDoDiario);

  const cartoes = [
    { valor: p.mensagens, texto: "clientes avisados", detalhe: "Todos os pedidos com exceção aberta receberam mensagem." },
    {
      valor: p.soAgente,
      texto: "casos conduzidos só pelo agente",
      detalhe: `${n(p.encerrados)} encerrados ou acompanhados por ele; o restante espera o pagamento.`,
    },
    {
      valor: p.aguardando,
      texto: "perguntas aguardando o cliente",
      detalhe: "Reenvio ou reembolso, fotos, endereço, motivo da devolução, item que faltou.",
    },
    {
      valor: p.paraConfirmar,
      texto: "ações preparadas para o time confirmar",
      detalhe: "Reenvios, reembolsos e envios que mexem com dinheiro ou estoque.",
    },
    { valor: p.cobrancas, texto: "cobranças às transportadoras", detalhe: "Escritas e prontas para o time enviar." },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-azul p-6 text-white shadow-sm">
        <Link href="/agente" className="text-sm font-semibold text-limao hover:underline">
          ← Voltar ao agente
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Diário do agente · Dia 1 ({dataBR(PARAMETROS.dataReferencia)})</h1>
        <p className="mt-2 max-w-3xl text-sm text-white/85">
          O que o agente fez no primeiro dia do plano, para que{" "}
          <strong className="text-limao">nenhum cliente fique no escuro</strong>. As regras decidem o que fazer em cada
          caso; a IA escreve as mensagens.
        </p>
      </section>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cartoes.map((c) => (
          <li key={c.texto} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-3xl font-bold text-azul">{n(c.valor)}</p>
            <p className="mt-1 text-sm font-semibold">{c.texto}</p>
            <p className="mt-1 text-xs text-stone-500">{c.detalhe}</p>
          </li>
        ))}
      </ul>

      <DiarioAgente
        key={`${situacao ?? ""}|${mensagem ?? ""}`}
        linhas={linhas}
        filtroInicial={{ situacao: typeof situacao === "string" ? situacao : "", mensagem: typeof mensagem === "string" ? mensagem : "" }}
      />
    </div>
  );
}
