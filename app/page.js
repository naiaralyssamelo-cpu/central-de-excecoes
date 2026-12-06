// =============================================================
// ABA DIAGNÓSTICO (para a liderança e para a banca)
// Conta a história do case em 8 passos (I a VIII): do primeiro olhar
// na base até o plano de ação. Cada passo traz o que foi feito, o
// número que prova e a decisão tomada; os gráficos ficam em "ver detalhe".
// Texto em estilo impessoal ("foi feito", "foi elaborado").
// Os números vêm do motor (dados/processado); a matriz e o plano são
// decisões registradas no trabalho.
// =============================================================

import Link from "next/link";
import casos from "../dados/processado/casos.json";
import resumo from "../dados/processado/resumo.json";
import { PARAMETROS } from "../lib/regras.mjs";
import { NIVEIS } from "../lib/fluxograma.mjs";
import { NOME_TIPO, reais } from "../lib/rotulos.mjs";
import DetalheBpmn from "../components/DetalheBpmn";
import { PRINCIPIOS } from "../lib/principios.mjs";

const mil = (v) => `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
const n = (v) => v.toLocaleString("pt-BR");
const ROMANOS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

// ---------- peças visuais ----------

// Barra horizontal de uma cor só, com o valor escrito acima (proporcional de verdade).
function Barra({ rotulo, valor, maximo, texto, detalhe }) {
  return (
    <div className="grid grid-cols-[minmax(0,220px)_1fr] items-center gap-3 py-1.5" title={`${rotulo}: ${texto}`}>
      <div className="text-sm">
        <span className="font-medium">{rotulo}</span>
        {detalhe && <span className="block text-xs text-stone-500">{detalhe}</span>}
      </div>
      <div>
        <span className="block text-sm font-semibold tabular-nums">{texto}</span>
        <div className="mt-1 h-3 rounded-r bg-azul" style={{ width: `${Math.max(1, (valor / maximo) * 100)}%` }} />
      </div>
    </div>
  );
}

function Detalhe({ titulo = "Ver detalhe", children }) {
  return (
    <details className="group mt-4 rounded-xl border border-azul/15 bg-white">
      <summary className="cursor-pointer list-none px-4 py-2.5 text-sm font-semibold text-azul">
        <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span> {titulo}
      </summary>
      <div className="border-t border-azul/10 px-4 py-4">{children}</div>
    </details>
  );
}

function Passo({ numero, titulo, feito, prova, decisao, children, ultimo }) {
  return (
    <li className="relative grid grid-cols-[48px_1fr] gap-4">
      {!ultimo && <span className="absolute bottom-[-24px] left-[23px] top-12 w-0.5 bg-azul/20" aria-hidden />}
      <span className="z-10 flex h-12 w-12 items-center justify-center rounded-full bg-limao text-sm font-bold text-azul shadow-sm">
        {ROMANOS[numero - 1]}
      </span>
      <div className="min-w-0 rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-azul">{titulo}</h3>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="grid gap-1 sm:grid-cols-[150px_1fr]">
            <dt className="font-semibold text-stone-500">O que foi feito</dt>
            <dd>{feito}</dd>
          </div>
          <div className="grid gap-1 sm:grid-cols-[150px_1fr]">
            <dt className="font-semibold text-stone-500">O número</dt>
            <dd className="font-semibold">{prova}</dd>
          </div>
          <div className="grid gap-1 sm:grid-cols-[150px_1fr]">
            <dt>
              <span className="rounded-full bg-azul px-2.5 py-0.5 text-xs font-semibold text-white">Decisão</span>
            </dt>
            <dd>{decisao}</dd>
          </div>
        </dl>
        {children}
      </div>
    </li>
  );
}

function Quadrante({ titulo, itens, destaque }) {
  return (
    <div className={`rounded-xl p-4 ${destaque ? "border-2 border-limao bg-[#fbfbe0]" : "bg-azul-claro"}`}>
      <p className="text-sm font-bold text-azul">{titulo}</p>
      {itens.length ? (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {itens.map((i) => <li key={i}>{i}</li>)}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-stone-500">Nenhuma causa aqui.</p>
      )}
    </div>
  );
}

const MATRIZ = {
  altoBaixo: [
    "CD2 noite: conferência do brinde",
    "Fórmula da data em dias úteis",
    "Busca por CEP no checkout",
    "Rota Express NE: desviar o volume (imediato)",
  ],
  altoAlto: ["Integrar estoque e site", "Rota Express NE: renegociar ou trocar (estrutural)"],
  baixoBaixo: [
    "Avaria: frágil fora da Carga Norte + embalagem Lescent",
    "Bloquear o lote L2607-B",
    "Manutenção da IMP-02",
  ],
};

const LinkInterno = ({ href, children }) => (
  <Link href={href} className="font-semibold text-azul underline decoration-limao decoration-2 underline-offset-2 hover:decoration-azul">
    {children}
  </Link>
);

// Situações (caminhos do fluxograma) de cada nível, com a contagem de casos.
function situacoesPorNivel() {
  const mapa = { agente: new Map(), confirmacao: new Map(), time: new Map() };
  for (const c of casos) {
    const rotulo =
      c.caminho.revisaoHumana && c.tipo !== "item_faltante" ? `${c.caminho.grupo} (sinal de fraude)` : c.caminho.grupo;
    mapa[c.nivel].set(rotulo, (mapa[c.nivel].get(rotulo) ?? 0) + 1);
  }
  return Object.fromEntries(
    Object.entries(mapa).map(([k, m]) => [k, [...m.entries()].sort((a, b) => b[1] - a[1])])
  );
}

// Plano de ação: fases, com o que o agente e o time fazem em cada uma.
function planoDeAcao(t, niveis, revisoes, cap) {
  return [
    {
      fase: "Dia 1",
      foco: "Ninguém no escuro",
      agente: [
        `Envia uma mensagem a todos os ${n(t.casos)} clientes com exceção aberta: o que houve e qual é o próximo passo.`,
        `Resolve sozinho os ${n(niveis.agente)} casos que só precisam de informação.`,
        `Prepara as ações dos ${n(niveis.confirmacao)} casos de confirmação (cobranças, reenvios, respostas).`,
        `Pergunta o que depende do cliente (reenvio ou reembolso, fotos, motivo da devolução, endereço, pagamento): ${n(t.aguardandoCliente)} casos aguardam a resposta, numa lista própria, e voltam para a fila na resposta ou no prazo (${PARAMETROS.prazoEscolhaReembolso} dias úteis para reenvio ou reembolso; ${PARAMETROS.esperaRespostaCliente} nos demais).`,
      ],
      time: [
        `Começa pelo topo da fila (SLA estourado e maior dinheiro em risco): ${n(t.paraAgirHoje)} casos podem ser tratados já.`,
        `Separa os ${n(revisoes)} casos com sinal de fraude para revisão.`,
      ],
    },
    {
      fase: `Semanas 1 a ${Math.ceil(cap.sensibilidade[0].diasParaZerar / 5)} · mutirão (~${cap.sensibilidade[0].diasParaZerar} dias úteis)`,
      foco: "Apagar o incêndio",
      agente: [
        "Mantém o cliente informado a cada mudança de status.",
        "Cobra as transportadoras e lembra os clientes que não responderam.",
        "Coleta o motivo das devoluções (dado que hoje não existe).",
      ],
      time: [
        `Confirma em lote as ${n(niveis.confirmacao)} ações já preparadas pelo agente.`,
        `Dedica o tempo de análise aos ${n(niveis.time)} casos que exigem julgamento: fotos, caixas vazias e produção.`,
      ],
    },
    {
      fase: "Semana 1 · Frente 2",
      foco: "Prevenir os próximos (ganhos rápidos)",
      agente: ["Registra a causa raiz de cada exceção nova, para medir se as correções funcionam."],
      time: [
        "Logística: conferência do brinde no CD2 noite; desviar o volume da Rota Express no Nordeste; frágil fora da Carga Norte.",
        "E-commerce/TI: data prometida em dias úteis; busca por CEP no checkout.",
        "Qualidade e Produção: bloquear o lote L2607-B; manutenção da IMP-02.",
      ],
    },
    {
      fase: "Depois do mutirão · regime normal",
      foco: "Não deixar acumular",
      agente: [
        "Trata cada exceção nova no mesmo dia: avisa, resolve o que é informação e prepara o resto.",
      ],
      time: [
        `Todo caso tratado em até ${PARAMETROS.slaTime} dias úteis (SLA).`,
        `Toda semana, auditoria de ${resumo.auditoria.tamanho} casos que o agente resolveu sozinho (regra, dados, tom e resultado); se mais de 1 em 10 precisar de ajuste, revisar a regra ou as instruções.`,
        `Atraso acima de ${PARAMETROS.reguaProvavelExtravio} dias úteis vira provável extravio: o cliente escolhe entre reenvio e reembolso (sem resposta em ${PARAMETROS.prazoEscolhaReembolso} dias úteis, segue o reenvio).`,
      ],
    },
    {
      fase: "Meses seguintes · Frente 2",
      foco: "Correções estruturais",
      agente: ["Acompanha a entrada de exceções por causa, para mostrar o efeito de cada correção."],
      time: ["Integrar o estoque ao site (fim da venda sem estoque).", "Renegociar com multa ou trocar a Rota Express no Nordeste."],
    },
  ];
}

// ---------- página ----------

export default function Diagnostico() {
  const t = resumo.totais;
  const q = resumo.qualidade;
  const a = resumo.atrasos;
  const causas = resumo.causas;
  const cap = resumo.capacidade;
  const niveis = t.niveis;
  const maxCausa = Math.max(...causas.map((c) => c.evitaveis));
  const tipos = [...resumo.porTipo].sort((x, y) => y.risco - x.risco);
  const maxRiscoTipo = Math.max(...tipos.map((x) => x.risco));
  const pctEvitavel = Math.round((resumo.totalEvitavel / t.casos) * 100);
  const atrasosTotal = a.A + a.B + a.C + a.D;
  const revisoes = casos.filter((c) => c.caminho.revisaoHumana).length;
  const top5 = causas[4]?.acumuladoPct;
  const situacoes = situacoesPorNivel();
  const plano = planoDeAcao(t, niveis, revisoes, cap);

  return (
    <div className="space-y-8">
      {/* Manchete: para quem lê só 5 segundos */}
      <section className="rounded-2xl bg-azul p-8 text-white shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/70">Diagnóstico</p>
        <p className="mt-2 max-w-3xl text-2xl font-bold leading-snug sm:text-3xl">
          {n(t.casos)} pedidos com exceção colocam <span className="text-limao">{mil(t.risco)}</span> em risco.{" "}
          <span className="text-limao">{pctEvitavel}%</span> deles vêm de 8 causas que com estratégia podem ser corrigidas.
        </p>
        <p className="mt-3 max-w-3xl text-sm text-white/80">
          Abaixo, o caminho em 8 passos: do primeiro olhar na base até o plano de ação. Cada passo mostra o que foi
          feito, o número que o sustenta e a decisão tomada.
        </p>
      </section>

      {/* Princípios: a linha que guiou todas as decisões */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-azul">Princípios que guiaram as decisões</p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {PRINCIPIOS.map((p) => (
            <li key={p.titulo} className="flex gap-3">
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-limao" aria-hidden />
              <span>
                <span className="block font-bold text-azul">{p.titulo}</span>
                <span className="block text-sm text-stone-600">{p.texto}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <ol className="space-y-6">
        <Passo
          numero={1}
          titulo="Entender e limpar a base"
          feito="Antes de qualquer cálculo, foram conferidos linhas, campos e datas. Nomes de produto com vírgula e pedidos repetidos foram tratados."
          prova={`${n(q.linhasNoArquivo)} linhas → ${n(q.pedidosUnicos)} pedidos únicos (${n(q.duplicados)} duplicados)`}
          decisao="Manter o primeiro registro de cada pedido e contar todos os prazos em dias úteis (sem fins de semana e feriados), com data de referência em 30/09/2026."
        />

        <Passo
          numero={2}
          titulo="Investigar o volume de atrasos: a hipótese do cálculo errado foi confirmada"
          feito={`Atraso era o tipo de exceção mais frequente (${n(atrasosTotal)} casos). A hipótese levantada foi a de que a data prometida ao cliente estava sendo calculada errado. Para testá-la, o prazo de cada pedido foi recalculado: 1 dia útil de separação + prazo da transportadora, em dias úteis. O sistema atual conta dias corridos.`}
          prova={`Só ${n(q.promessasCorretas)} de ${n(t.casos)} datas prometidas estavam certas; ${n(q.promessasEmFimDeSemana)} caíam em fim de semana`}
          decisao={`Hipótese confirmada. Os atrasos foram separados em falsos e reais: dos ${n(atrasosTotal)} "atrasos", ${n(a.B + a.C)} não eram atraso de verdade.`}
        >
          <Detalhe titulo="Ver os 4 grupos de atraso">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["A · entregue com atraso real", a.A, "Mensagem de cuidado e encerramento"],
                ["B · entregue, atraso falso", a.B, "A transportadora cumpriu o prazo contratado"],
                ["C · a caminho, atraso falso", a.C, "Avisar a data correta e acompanhar"],
                ["D · atraso real, a caminho", a.D, `Cobrar a transportadora; ${a.DacimaRegua} já passaram de 10 dias úteis`],
              ].map(([g, v, d]) => (
                <div key={g} className="rounded-xl bg-azul-claro p-4">
                  <p className="text-sm font-bold text-azul">{g}</p>
                  <p className="mt-1 text-2xl font-bold">{n(v)}</p>
                  <p className="text-xs text-stone-600">{d}</p>
                </div>
              ))}
            </div>
          </Detalhe>
        </Passo>

        <Passo
          numero={3}
          titulo="Mensurar em R$ o impacto do problema"
          feito="Foi calculado quanto cada exceção pode custar à empresa. A conta soma duas perdas: o cliente cancelar o pedido de agora e o cliente comprar menos no futuro, depois de uma experiência ruim. Como não dá para saber o que cada cliente vai fazer, a conta usa a chance de isso acontecer."
          prova={`${mil(t.risco)} em risco (${mil(t.perdaImediata)} no pedido atual + ${mil(t.perdaFutura)} em receita futura estimada); ${n(t.abertosMais30Dias)} casos abertos há +30 dias`}
          decisao="Priorizar pelo dinheiro em risco, e não pela ordem de chegada. Também foi identificado que a conta não fecha: a capacidade é de 150 tratativas/dia contra ~62 exceções/dia, mas há 2.000 acumuladas. O problema é de fluxo, não só de volume."
        >
          {/* Quanto a solução recupera (decidido em 04/12): estimativas do motor, sem somar as partes */}
          <div className="mt-4 rounded-xl border-2 border-limao bg-[#fbfbe0] p-4">
            <p className="text-sm font-bold text-azul">Quanto a solução recupera</p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-3">
              <li className="rounded-lg bg-white p-3">
                <p className="text-xl font-bold text-azul">até {mil(resumo.recuperacao.receitaFutura)}</p>
                <p className="mt-1 text-xs">
                  <strong>Receita futura protegida.</strong> Essa perda só acontece quando a exceção é mal resolvida.
                  Resolver bem, com o cliente informado, preserva a chance de ele voltar a comprar.
                </p>
              </li>
              <li className="rounded-lg bg-white p-3">
                <p className="text-xl font-bold text-azul">{mil(resumo.recuperacao.cancelamentosEvitados)}</p>
                <p className="mt-1 text-xs">
                  <strong>Cancelamentos evitados.</strong> {n(resumo.recuperacao.casosAindaNoPrazo)} casos ainda têm até
                  10 dias úteis de espera. Tratados agora, a chance de cancelar não sobe para 40%.
                </p>
              </li>
              <li className="rounded-lg bg-white p-3">
                <p className="text-xl font-bold text-azul">até {mil(resumo.recuperacao.prevencao60Dias / 2)} por mês</p>
                <p className="mt-1 text-xs">
                  <strong>Prevenção.</strong> Nos últimos 60 dias, {n(resumo.totalEvitavel)} exceções vieram das 8 causas
                  do passo IV e colocaram {mil(resumo.recuperacao.prevencao60Dias)} em risco. Corrigidas essas causas,
                  exceções como essas deixam de acontecer, e esse risco deixa de surgir.
                </p>
              </li>
            </ul>
            <p className="mt-3 text-xs text-stone-600">
              São estimativas com a mesma fórmula do risco, e não valores garantidos. As partes não se somam: as duas
              primeiras tratam a fila de hoje e a terceira evita as exceções dos próximos meses.
            </p>
          </div>
          <Detalhe titulo="Ver a fórmula e o risco por tipo">
            <div className="mb-4 space-y-3 rounded-xl bg-azul-claro p-4 text-sm">
              <p>
                <strong>Dinheiro em risco = parte 1 + parte 2.</strong> É uma estimativa média, não uma previsão do que
                um cliente específico vai fazer.
              </p>
              <p>
                <strong>Parte 1 · o pedido atual:</strong> valor do pedido × chance de o cliente cancelar. A chance
                cresce com a espera: 4% até 2 dias úteis, 10% até 5, 22% até 10 e 40% acima disso.
              </p>
              <p>
                <strong>Parte 2 · a receita futura:</strong> não se sabe quanto o cliente compraria depois. Por isso é
                usado o ticket médio dele (o que costuma gastar por pedido), multiplicado pela chance de ele voltar a
                comprar (70% para quem já gastou mais de R$ 1.500 na marca; 28% para os demais) e por 50%, a redução
                assumida nessa chance depois de uma exceção mal resolvida.
              </p>
              <p className="text-xs text-stone-600">
                Exemplo: pedido de R$ 200 parado há 7 dias úteis, cliente com ticket médio de R$ 180 e menos de R$ 1.500
                gastos → 22% × 200 + 28% × 50% × 180 = R$ 44 + R$ 25,20 = R$ 69,20 em risco.
              </p>
            </div>
            <div className="divide-y divide-stone-100">
              {tipos.map((x) => (
                <Barra
                  key={x.tipo}
                  rotulo={NOME_TIPO[x.tipo]}
                  detalhe={`${n(x.casos)} casos`}
                  valor={x.risco}
                  maximo={maxRiscoTipo}
                  texto={reais(x.risco)}
                />
              ))}
            </div>
          </Detalhe>
        </Passo>

        <Passo
          numero={4}
          titulo="Entender de onde vêm as exceções"
          feito="Cada tipo de exceção foi cruzado com máquina, lote, turno, CD, transportadora, região e marca, em busca de concentrações fora do normal."
          prova={`${pctEvitavel}% das exceções vêm de 8 causas concentradas; o restante tem destino definido no plano`}
          decisao="Nenhuma exceção fica sem dono: cada grupo do mapa dos 100% tem um plano."
        >
          <Detalhe titulo="Ver o mapa dos 100%">
            <div className="divide-y divide-stone-100">
              {resumo.mapa100.map((g) => (
                <div key={g.grupo} className="py-3">
                  <Barra rotulo={g.grupo} valor={g.pct} maximo={100} texto={`${g.pct}% · ${n(g.casos)} casos`} />
                  <p className="mt-1 text-sm text-stone-600">{g.explicacao}</p>
                  <p className="mt-1 text-xs font-semibold text-azul">Destino: {g.plano}</p>
                </div>
              ))}
            </div>
          </Detalhe>
        </Passo>

        <Passo
          numero={5}
          titulo="Priorizar com métodos de apoio à decisão"
          feito="Com tantas exceções e causas, era preciso um critério objetivo. Foram usados dois métodos: o Pareto, para ordenar as causas pelo impacto, e a matriz esforço × impacto, para separar o que é rápido do que é projeto."
          prova={`As 5 primeiras causas somam ${top5}% das exceções evitáveis`}
          decisao="Semana 1: tudo o que depende só de decisão interna (brinde no CD2, data em dias úteis, CEP, desvio da Rota no NE, lote, IMP-02, Carga Norte). Projetos de meses: integrar o estoque e renegociar a Rota."
        >
          <Detalhe titulo="Ver o Pareto">
            <div className="divide-y divide-stone-100">
              {causas.map((c, i) => (
                <div key={c.causa} className={i === 4 ? "border-b-2 border-dashed border-limao" : ""}>
                  <Barra
                    rotulo={`${i + 1}. ${c.causa}`}
                    detalhe={c.acao}
                    valor={c.evitaveis}
                    maximo={maxCausa}
                    texto={`${n(c.evitaveis)} · acumulado ${c.acumuladoPct}% · ${mil(c.riscoEvitado)}`}
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-1 rounded-xl bg-azul-claro p-3 text-xs text-stone-700">
              <p>
                <strong>Como ler:</strong> o primeiro número de cada barra é quantas exceções deixariam de acontecer se
                aquela causa fosse corrigida (as “evitáveis”). Para chegar nele, foi descontado o volume que seria
                normal de qualquer jeito. Exemplo: se uma máquina teve 120 falhas e as outras máquinas têm, em média,
                30, as evitáveis são 120 − 30 = 90. É um teto: o máximo que a correção pode evitar.
              </p>
              <p>
                <strong>Acumulado:</strong> a soma das causas até aquela linha, em % do total evitável.{" "}
                <strong>Linha amarela tracejada:</strong> marca onde as 5 primeiras causas chegam a {top5}%, perto dos
                80% do princípio de Pareto. Por isso elas entram primeiro no plano.
              </p>
            </div>
          </Detalhe>
          <Detalhe titulo="Ver a matriz esforço × impacto">
            <div className="grid gap-3 sm:grid-cols-[auto_1fr_1fr]">
              <div />
              <p className="text-center text-xs font-bold uppercase tracking-[0.15em] text-azul">Esforço baixo</p>
              <p className="text-center text-xs font-bold uppercase tracking-[0.15em] text-azul">Esforço alto</p>
              <p className="self-center text-xs font-bold uppercase tracking-[0.15em] text-azul sm:rotate-180 sm:[writing-mode:vertical-rl]">
                Impacto alto
              </p>
              <Quadrante titulo="Fazer já (semana 1)" itens={MATRIZ.altoBaixo} destaque />
              <Quadrante titulo="Projetos (meses)" itens={MATRIZ.altoAlto} />
              <p className="self-center text-xs font-bold uppercase tracking-[0.15em] text-azul sm:rotate-180 sm:[writing-mode:vertical-rl]">
                Impacto baixo
              </p>
              <Quadrante titulo="Ganhos rápidos (semana 1)" itens={MATRIZ.baixoBaixo} />
              <Quadrante titulo="Evitar" itens={[]} />
            </div>
          </Detalhe>
        </Passo>

        <Passo
          numero={6}
          titulo="Mapear os processos para definir o melhor caminho de cada exceção"
          feito="Para cada um dos 11 tipos de exceção, foi mapeado o que acontece, quem faz e por quê. O processo geral e o de transporte foram desenhados em BPMN."
          prova={`Régua de ${PARAMETROS.reguaProvavelExtravio} dias úteis para provável extravio · SLA de ${PARAMETROS.slaTime} dias úteis para o time · ${revisoes} casos com sinal de fraude vão para revisão humana`}
          decisao={
            <>
              Princípio: <strong>o cliente nunca fica no escuro</strong>. Toda exceção gera uma mensagem dizendo o que
              houve, o que está sendo feito e qual é o próximo passo. Consulta rápida em{" "}
              <LinkInterno href="/consultas-rapidas">Consultas rápidas</LinkInterno>.
            </>
          }
        >
          <DetalheBpmn
            titulo="Ver o mapeamento macro (processo geral)"
            arquivo="/bpmn/processo-macro.bpmn"
            legenda="Visão de ponta a ponta: da exceção aberta até o caso encerrado, passando pela decisão do caminho, pelo agente e pelo time."
          />
          <DetalheBpmn
            titulo="Ver o mapeamento micro (exceções de transporte)"
            arquivo="/bpmn/processo-transporte.bpmn"
            legenda="Detalhe de uma família de exceções: atrasos (grupos A a D), extravio, devolução e avaria, com a régua de 10 dias úteis, as cobranças à transportadora e o pedido de foto."
            altura={520}
          />
        </Passo>

        <Passo
          numero={7}
          titulo="Definir quem resolve: só o agente, o agente com confirmação do time, ou só o time"
          feito="Com os processos mapeados, cada caminho foi classificado pelo risco da ação, e não pela dificuldade. Três perguntas definem o grupo: a ação é só informação? Ela mexe com dinheiro, estoque ou terceiros? A decisão depende de algo que a IA não consegue verificar com segurança?"
          prova={`${n(niveis.agente)} só o agente · ${n(niveis.confirmacao)} agente + confirmação do time · ${n(niveis.time)} só o time`}
          decisao={
            <>
              <strong>O código decide o caminho, a IA prepara e escreve, e o time age nas ações com custo ou risco.</strong>{" "}
              O time deixa de tratar {n(t.time)} casos do zero: confere {n(niveis.confirmacao)} ações prontas e dedica o
              tempo de análise aos {n(niveis.time)} que pedem julgamento. Veja na{" "}
              <LinkInterno href="/fila">Fila do dia</LinkInterno> e no <LinkInterno href="/agente">Agente</LinkInterno>.{" "}
              Princípio da <strong>transparência</strong>: a autonomia do agente vem com rastro. Cada decisão mostra os
              dados, a regra e o que ele fez, e toda semana uma pessoa audita uma amostra dos casos que ele resolveu
              sozinho (<LinkInterno href="/agente/auditoria">Auditoria e histórico</LinkInterno>).
            </>
          }
        >
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {[
              ["agente", "1", "bg-azul-claro"],
              ["confirmacao", "2", "border-2 border-limao bg-[#fbfbe0]"],
              ["time", "3", "bg-azul-claro"],
            ].map(([chave, num, estilo]) => {
              const nv = NIVEIS[chave];
              return (
                <div key={chave} className={`flex flex-col rounded-xl p-5 ${estilo}`}>
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-azul">Grupo {num}</p>
                  <p className="mt-1 text-lg font-bold text-azul">{nv.nome}</p>
                  <p className="text-3xl font-bold">{n(niveis[chave])}</p>
                  <p className="text-xs text-stone-500">casos</p>
                  <p className="mt-3 text-xs font-bold uppercase tracking-[0.15em] text-azul">Critério</p>
                  <p className="mt-1 text-sm">{nv.criterio}</p>
                  {nv.naoSoAgente ? (
                    <>
                      <p className="mt-3 text-xs font-bold uppercase tracking-[0.15em] text-azul">Por que não só o agente?</p>
                      <p className="mt-1 text-sm">{nv.naoSoAgente}</p>
                      <p className="mt-3 text-xs font-bold uppercase tracking-[0.15em] text-azul">Por que não só o time?</p>
                      <p className="mt-1 text-sm">{nv.naoSoTime}</p>
                    </>
                  ) : (
                    <>
                      <p className="mt-3 text-xs font-bold uppercase tracking-[0.15em] text-azul">Por que este grupo</p>
                      <p className="mt-1 text-sm">{nv.porque}</p>
                    </>
                  )}
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-azul">Ver as situações</summary>
                    <ul className="mt-2 space-y-1 text-xs">
                      {situacoes[chave].map(([s, qtd]) => (
                        <li key={s} className="flex justify-between gap-2">
                          <span>{s}</span>
                          <span className="tabular-nums text-stone-500">{n(qtd)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </div>
              );
            })}
          </div>
        </Passo>

        <Passo
          numero={8}
          titulo="Plano de ação em duas frentes: apagar o incêndio de hoje e atacar as causas raiz"
          feito="O plano foi organizado em duas frentes que correm em paralelo. A Frente 1 resolve a fila acumulada sem deixar nenhum cliente sem resposta. A Frente 2 corrige as causas raiz, para que os mesmos incêndios não voltem."
          prova={`Fila do time zera em ~${cap.sensibilidade[0].diasParaZerar} dias úteis · entrada para o time cai de ~44 para ~19 exceções por dia útil`}
          decisao="Metas: 100% dos clientes avisados no dia 1; todo caso tratado em até 5 dias úteis depois do mutirão; correções da semana 1 implantadas."
          ultimo
        >
          <div className="mt-5 space-y-3">
            {plano.map((p) => (
              <div key={p.fase} className="rounded-xl border border-azul/15 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-bold text-azul">{p.fase}</p>
                  <span className="rounded-full bg-limao px-3 py-0.5 text-xs font-semibold text-azul">{p.foco}</span>
                </div>
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-azul">Agente</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                      {p.agente.map((x) => <li key={x}>{x}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-azul">Time</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                      {p.time.map((x) => <li key={x}>{x}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Detalhe titulo="E se cada caso precisar de mais de uma tratativa?">
            <p className="mb-3 text-sm">
              A capacidade de 150 tratativas/dia mede contatos, não casos resolvidos. Se cada caso precisar de mais de
              um contato, o mutirão leva mais tempo, mas com o agente a fila ainda zera:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full max-w-md text-sm">
                <thead>
                  <tr className="border-b-2 border-azul text-left text-xs uppercase tracking-wider text-azul">
                    <th className="py-1.5 pr-3">Tratativas por caso</th>
                    <th className="py-1.5 pr-3">Casos por dia</th>
                    <th className="py-1.5">Fila zera em</th>
                  </tr>
                </thead>
                <tbody>
                  {cap.sensibilidade.map((s) => (
                    <tr key={s.tratativasPorCaso} className="border-b border-stone-100">
                      <td className="py-1.5 pr-3 tabular-nums">{s.tratativasPorCaso.toLocaleString("pt-BR")}</td>
                      <td className="py-1.5 pr-3 tabular-nums">{s.casosPorDia}</td>
                      <td className="py-1.5 tabular-nums">{s.diasParaZerar} dias úteis</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Detalhe>
        </Passo>
      </ol>

      {/* Premissas: o que foi assumido, dito com clareza */}
      <section className="rounded-2xl border-2 border-dashed border-azul/30 bg-white p-6">
        <h2 className="text-lg font-bold text-azul">Premissas</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          <li>Data de referência 30/09/2026; dias úteis sem fins de semana e feriados nacionais (07/09 e 12/10).</li>
          <li>Pedidos duplicados: vale o primeiro registro.</li>
          <li>Espera = dias úteis desde a abertura da exceção. Pagamento pendente não tem perda imediata (nada foi pago).</li>
          <li>O valor futuro usa receita, não margem. Uma exceção mal resolvida reduz a chance de recompra pela metade.</li>
          <li>Tratativa de 12 min = um contato, não um caso resolvido. Por isso o plano mostra cenários de 1 a 2,4 tratativas por caso.</li>
          <li>Exceções evitáveis são um teto: supõem que, corrigida, cada causa volta ao nível das demais.</li>
          <li>O esforço da matriz, os limites antifraude e as áreas responsáveis no plano são propostas, ajustáveis com o time.</li>
        </ul>
      </section>

      {/* Observações: cuidados com dados e limites do protótipo (decidido em 04/12) */}
      <section className="rounded-2xl border-2 border-dashed border-azul/30 bg-white p-6">
        <h2 className="text-lg font-bold text-azul">Observações</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong>Dados:</strong> os arquivos originais e o enunciado do desafio não foram publicados. O site usa
            apenas a base já processada, necessária para funcionar. Num ambiente real, ela ficaria num banco com acesso
            controlado.
          </li>
          <li>
            <strong>Modelo de IA:</strong> o enunciado sugeria gerar uma chave gratuita no Groq, mas o acesso ao
            console da Groq apresentou erro repetido. Como o enunciado permite qualquer modelo, foi usado o Google
            Gemini (plano gratuito), com modelos de reserva caso um deles esteja indisponível.
          </li>
          <li>
            <strong>Chave da IA:</strong> fica só no servidor. Quem abre o site não tem acesso a ela.
          </li>
          <li>
            <strong>O mínimo para a IA:</strong> o agente recebe apenas os dados do caso, sem nome nem contato do
            cliente. Em produção, o indicado é um plano contratado em que os dados não são usados para treinar o modelo.
          </li>
          <li>
            <strong>Protótipo:</strong> nenhuma mensagem é enviada de verdade. O histórico do agente fica salvo só no
            navegador, porque o protótipo não tem banco de dados.
          </li>
          <li>
            <strong>Rastreabilidade:</strong> cada decisão foi registrada ao longo do trabalho. Após o processo
            seletivo, o site e o repositório serão retirados do ar.
          </li>
        </ul>
      </section>
    </div>
  );
}
