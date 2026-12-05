// =============================================================
// ABA FILA DO DIA (ferramenta do time de Operações)
// Ordem: SLA estourado primeiro, depois dinheiro em risco
// (calculada no motor: scripts/preparar-dados.mjs → posicaoFila).
// =============================================================

import casos from "../../dados/processado/casos.json";
import resumo from "../../dados/processado/resumo.json";
import FilaDoDia from "../../components/FilaDoDia";
import { reais } from "../../lib/rotulos.mjs";

function Numero({ rotulo, valor, detalhe, destaque }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.15em] text-azul">{rotulo}</p>
      <p className={`mt-1 text-2xl font-bold ${destaque ? "text-rosa" : "text-foreground"}`}>{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-stone-500">{detalhe}</p>}
    </div>
  );
}

export default function Fila() {
  const doTime = casos
    .filter((c) => c.executor === "time")
    .sort((a, b) => a.posicaoFila - b.posicaoFila);

  // Só o que a tabela precisa (a lista completa pesaria demais na página).
  const linhas = doTime.map((c) => ({
    posicao: c.posicaoFila,
    id: c.id,
    tipo: c.tipo,
    grupo: c.caminho.grupo,
    acao: c.caminho.timeFaz,
    espera: c.esperaDias,
    sla: c.slaEstourado,
    risco: c.risco.total,
    nivel: c.nivel, // confirmacao | time
    revisao: Boolean(c.caminho.revisaoHumana),
    prioridade: Boolean(c.caminho.prioridadeAlta),
    fiel: c.clienteFiel,
  }));

  const t = resumo.totais;
  const riscoTime = doTime.reduce((s, c) => s + c.risco.total, 0);
  const revisoes = linhas.filter((l) => l.revisao).length;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Numero
          rotulo="Casos do time"
          valor={t.time.toLocaleString("pt-BR")}
          detalhe={`${t.niveis.confirmacao.toLocaleString("pt-BR")} para confirmar · ${t.niveis.time} só do time`}
        />
        <Numero
          rotulo="SLA estourado"
          valor={t.slaEstourado.toLocaleString("pt-BR")}
          detalhe="mais de 5 dias úteis esperando o time"
          destaque
        />
        <Numero rotulo="Dinheiro em risco" valor={reais(riscoTime)} detalhe="só nos casos do time" />
        <Numero rotulo="Revisão humana" valor={revisoes} detalhe="sinais antifraude: uma pessoa decide" />
      </section>

      <p className="rounded-xl border-l-4 border-limao bg-white p-4 text-sm shadow-sm">
        <strong>Antes de o time entrar:</strong> o agente já avisou os {t.casos.toLocaleString("pt-BR")} clientes
        (o cliente nunca fica no escuro) e resolveu sozinho {t.soAgente} casos. Esta fila contém só o que precisa de
        uma pessoa: <strong>{t.niveis.confirmacao.toLocaleString("pt-BR")} ações já preparadas pelo agente</strong>, que
        só precisam ser conferidas e confirmadas, e <strong>{t.niveis.time} casos que pedem julgamento</strong> (fotos,
        caixas vazias e produção).
      </p>

      <FilaDoDia linhas={linhas} sensibilidade={resumo.capacidade.sensibilidade} />
    </div>
  );
}
