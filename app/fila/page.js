// =============================================================
// ABA FILA DO DIA (ferramenta do time de Operações)
// Ordem: SLA estourado primeiro, depois dinheiro em risco
// (calculada no motor: scripts/preparar-dados.mjs → posicaoFila).
// =============================================================

import casos from "../../dados/processado/casos.json";
import resumo from "../../dados/processado/resumo.json";
import FilaDoDia from "../../components/FilaDoDia";
import AguardandoCliente from "../../components/AguardandoCliente";
import CobrancasTransportadoras from "../../components/CobrancasTransportadoras";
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
  // Fila de ação = casos do time que dá para tratar hoje. Os que aguardam a
  // resposta do cliente ficam numa lista à parte (posicaoFila = null).
  const doTime = casos
    .filter((c) => c.executor === "time" && c.posicaoFila)
    .sort((a, b) => a.posicaoFila - b.posicaoFila);
  // Casos com cobrança à transportadora (seção própria, agrupada por transportadora).
  const cobrancas = casos
    .filter((c) => c.caminho.cobranca)
    .sort((a, b) => b.risco.total - a.risco.total)
    .map((c) => ({
      id: c.id,
      transportadora: c.transportadora,
      cobranca: c.caminho.cobranca,
      grupo: c.caminho.grupo,
      destino: `${c.cidade}/${c.uf}`,
      posicao: c.posicaoFila,
      aguardandoAte: c.aguardandoCliente?.ate ?? null,
      risco: c.risco.total,
    }));

  // Todos os casos que esperam o cliente, do time e só do agente.
  const aguardando = casos
    .filter((c) => c.aguardandoCliente)
    .sort((a, b) => a.aguardandoCliente.ate.localeCompare(b.aguardandoCliente.ate) || b.risco.total - a.risco.total)
    .map((c) => ({
      id: c.id,
      tipo: c.tipo,
      grupo: c.caminho.grupo,
      ate: c.aguardandoCliente.ate,
      prazo: c.aguardandoCliente.prazo,
      semResposta: c.aguardandoCliente.semResposta,
      quemAge: c.aguardandoCliente.quemAge,
      revisao: Boolean(c.caminho.revisaoHumana),
      risco: c.risco.total,
    }));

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
  const riscoTime = casos.filter((c) => c.executor === "time").reduce((s, c) => s + c.risco.total, 0);
  // Todos os casos com sinal de fraude, inclusive os que ainda esperam as fotos.
  const revisoes = casos.filter((c) => c.caminho.revisaoHumana).length;
  const revisoesEsperandoFotos = aguardando.filter((l) => l.revisao).length;

  return (
    <div className="space-y-6">
      {/* Para quem é a aba e como usar */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-azul">Para quem é e como usar</p>
        <p className="mt-2 max-w-4xl text-sm">
          Ferramenta de trabalho do <strong>time de Operações</strong>. É aberta no início do expediente e mostra, em
          ordem, o que cada pessoa precisa fazer no dia. O <strong>líder do time</strong> usa a mesma tela para dividir o
          trabalho e acompanhar se a fila está diminuindo.
        </p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [
              "Começar pelo lote de hoje",
              "As linhas com fundo amarelo são os casos que cabem na capacidade do dia. A fila já vem ordenada: SLA estourado primeiro, depois maior dinheiro em risco. Basta seguir de cima para baixo. Casos que aguardam a resposta do cliente ficam numa lista à parte e voltam sozinhos.",
            ],
            [
              "Abrir o caso",
              "Clicar no número do pedido abre a aba Agente com o caso e o caminho já decidido. Com um clique, o agente analisa o caso e escreve as mensagens para revisar.",
            ],
            [
              "Agir conforme o selo",
              "“Confirmar”: conferir a ação que o agente preparou, ajustar se preciso e aprovar. “Só o time”: analisar (fotos, caixa vazia, produção) e decidir. Revisão humana: decidir antes de qualquer reenvio ou reembolso.",
            ],
            [
              "Dividir e acompanhar",
              "Os filtros separam o trabalho por tipo, grupo, SLA ou revisão humana, para cada pessoa ficar com uma parte. Uma pessoa pode cuidar só das cobranças às transportadoras, no fim da página. O líder usa o seletor de capacidade para ver quantos casos cabem no dia e acompanha os números abaixo.",
            ],
          ].map(([titulo, texto], i) => (
            <li key={titulo} className="rounded-xl bg-azul-claro p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-azul">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-limao text-xs">{i + 1}</span>
                {titulo}
              </p>
              <p className="mt-2 text-sm text-stone-700">{texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Numero
          rotulo="Casos do time"
          valor={t.time.toLocaleString("pt-BR")}
          detalhe={`${t.paraAgirHoje.toLocaleString("pt-BR")} para agir já · ${t.aguardandoTime.toLocaleString("pt-BR")} aguardando o cliente`}
        />
        <Numero
          rotulo="SLA estourado"
          valor={t.slaEstourado.toLocaleString("pt-BR")}
          detalhe="mais de 5 dias úteis esperando o time"
          destaque
        />
        <Numero rotulo="Dinheiro em risco" valor={reais(riscoTime)} detalhe="só nos casos do time" />
        <Numero rotulo="Revisão humana" valor={revisoes} detalhe={`sinais antifraude: uma pessoa decide · ${revisoesEsperandoFotos} esperando as fotos`} />
      </section>

      <p className="rounded-xl border-l-4 border-limao bg-white p-4 text-sm shadow-sm">
        <strong>Antes de o time entrar:</strong> o agente já avisou os {t.casos.toLocaleString("pt-BR")} clientes
        (o cliente nunca fica no escuro) e resolveu sozinho {t.soAgente} casos. Dos{" "}
        {t.time.toLocaleString("pt-BR")} casos do time, <strong>{t.paraAgirHoje} podem ser tratados já</strong> (fila
        abaixo) e <strong>{t.aguardandoTime.toLocaleString("pt-BR")} aguardam uma resposta do cliente</strong> (escolha
        entre reenvio e reembolso, fotos, motivo da devolução). Esses voltam sozinhos para a fila na resposta ou na
        data-limite (lista no fim da página).
      </p>

      <FilaDoDia linhas={linhas} sensibilidade={resumo.capacidade.sensibilidade} />

      <AguardandoCliente linhas={aguardando} />

      <CobrancasTransportadoras resumo={resumo.transportadoras} linhas={cobrancas} />
    </div>
  );
}
