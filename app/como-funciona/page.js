// =============================================================
// ABA COMO FUNCIONA (manual de operação; ideia da Lyssa)
// Para o colaborador: o que o agente faz, por quê, qual é a meta e
// quem faz o quê. Para a banca: a solução explicada sem apresentação.
// A tabela de caminhos é montada a partir do próprio motor, então
// nunca fica desatualizada em relação às regras.
// =============================================================

import casos from "../../dados/processado/casos.json";
import resumo from "../../dados/processado/resumo.json";
import { PARAMETROS } from "../../lib/regras.mjs";
import { LIMITES_REVISAO } from "../../lib/fluxograma.mjs";
import { NOME_TIPO } from "../../lib/rotulos.mjs";
import VisualizadorBpmn from "../../components/VisualizadorBpmn";

const n = (v) => v.toLocaleString("pt-BR");
const pct = (v) => `${Math.round(v * 100)}%`;

// Agrupa os casos por caminho e pega a descrição de um caso "típico" (sem
// sinal de fraude, quando existir) para a tabela do manual.
function caminhosDoManual() {
  const grupos = new Map();
  for (const c of casos) {
    const g = grupos.get(c.caminho.grupo) ?? {
      tipo: c.tipo, casos: 0, revisao: 0, prioridade: 0, exemplo: null, acoesAgente: new Set(),
    };
    g.casos++;
    if (c.caminho.prioridadeAlta) g.prioridade++;
    g.acoesAgente.add(generico(c.caminho.agenteFaz));
    if (c.caminho.revisaoHumana) g.revisao++;
    else if (!g.exemplo) g.exemplo = c.caminho;
    grupos.set(c.caminho.grupo, g);
  }
  const ordemTipos = Object.keys(NOME_TIPO);
  // Dentro do tipo: "no prazo" → "até 10 du" → "acima de 10 du"; o resto em ordem alfabética.
  const chave = (grupo) =>
    grupo.replace("ainda no prazo", "0").replace("atraso real até", "1").replace("atraso real acima", "2")
      .replace("até 10", "1").replace("acima de 10", "2");
  return [...grupos.entries()]
    .map(([grupo, g]) => ({
      grupo,
      ...g,
      // Pagamento pendente tem duas etapas (lembrete e, depois, cancelamento).
      acoesAgente: [...g.acoesAgente].sort((a, b) => a.startsWith("cancelar") - b.startsWith("cancelar")),
      exemplo: g.exemplo ?? casos.find((c) => c.caminho.grupo === grupo).caminho,
    }))
    .sort(
      (a, b) =>
        ordemTipos.indexOf(a.tipo) - ordemTipos.indexOf(b.tipo) ||
        chave(a.grupo).localeCompare(chave(b.grupo), "pt-BR")
    );
}

// Tira a data específica de um caso (ex.: "(2026-09-18)") do texto genérico.
const generico = (texto) =>
  texto?.replace(/\s*\(\d{4}-\d{2}-\d{2}\)/g, "").replace(/^Primeiro: revisar.*?Depois: /, "");

function Cartao({ id, titulo, subtitulo, children }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-azul">{titulo}</h2>
      {subtitulo && <p className="mt-1 text-sm text-stone-600">{subtitulo}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const FAMILIAS = [
  { nome: "Família 1 · Transporte", tipos: ["atraso_entrega", "rastreio_parado", "extravio", "devolvido_transportadora", "avaria_transporte"] },
  { nome: "Família 2 · Produto e produção", tipos: ["item_faltante", "falha_personalizacao", "vazamento_produto", "ruptura_pos_venda"] },
  { nome: "Família 3 · Cliente e cadastro", tipos: ["pagamento_pendente", "endereco_divergente"] },
];

const PERGUNTAS = [
  {
    p: "E se a IA errar ou inventar alguma coisa?",
    r: "A IA não decide nada: o caminho de cada caso vem das regras no código, que dão sempre a mesma resposta. A IA só investiga e escreve. Mesmo assim, toda mensagem passa por uma pessoa, que edita e aprova. No primeiro teste a IA quebrou 2 regras em 4 casos; por isso o código passou a mandar avisos específicos para cada caso, e o botão Aprovar fica travado enquanto houver um [campo] sem preencher.",
  },
  {
    p: "Por que o agente não resolve tudo sozinho?",
    r: `Ele resolve sozinho ${n(resumo.totais.soAgente)} casos em que só falta informar o cliente (atrasos falsos, entregas já feitas, pagamento pendente, endereço). Reenviar, reembolsar e cobrar a transportadora mexem com dinheiro e com terceiros: ficam com o time.`,
  },
  {
    p: "Por que 10 dias úteis para tratar como extravio?",
    r: "É a política pública da Gocase (5 dias úteis de tolerância + 5 de apuração com a transportadora) e o ponto em que a chance de cancelar salta de 22% para 40%.",
  },
  {
    p: "E se o cliente mandar uma foto falsa?",
    r: `O agente não julga a foto. Casos com sinais objetivos (cliente com ${LIMITES_REVISAO.excecoesAbertasDoCliente}+ exceções abertas, ${LIMITES_REVISAO.contatosAtendimento}+ contatos no atendimento ou pedido acima de R$ ${LIMITES_REVISAO.valorPedido}) vão para revisão humana antes de qualquer reenvio, e a mensagem ao cliente não acusa nem promete nada.`,
  },
  {
    p: "E se os 12 minutos por tratativa estiverem errados?",
    r: "Uma tratativa é um contato, não um caso resolvido. Por isso a Fila do dia tem um seletor de 1 a 2,4 tratativas por caso: o lote de hoje e o prazo do mutirão mudam na hora. Mesmo no pior cenário, com o agente a fila zera.",
  },
  {
    p: "O que acontece com os dados que faltam?",
    r: "Os devolvidos não têm o motivo registrado. O agente passa a perguntar ao cliente (endereço errado, ninguém em casa, desistência, outro). A própria solução cria o dado que falta para a Frente 2 atacar essa causa no futuro.",
  },
];

export default function ComoFunciona() {
  const caminhos = caminhosDoManual();
  const cap = resumo.capacidade.sensibilidade[0];

  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-2 text-sm" aria-label="Seções do manual">
        {[
          ["principios", "Princípios"],
          ["caminhos", "Quem faz o quê"],
          ["regras", "Regras e números"],
          ["metas", "Metas"],
          ["fluxogramas", "Fluxogramas BPMN"],
          ["perguntas", "Perguntas frequentes"],
        ].map(([id, rotulo]) => (
          <a key={id} href={`#${id}`} className="rounded-full border border-azul/30 bg-white px-3 py-1 font-medium text-azul hover:border-azul">
            {rotulo}
          </a>
        ))}
      </nav>

      <Cartao id="principios" titulo="Princípios">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["O cliente nunca fica no escuro", "Toda mensagem diz o que aconteceu, o que a Gocase está fazendo e qual é o próximo passo. No dia 1, o agente avisa todos os clientes, inclusive quem vai esperar o time."],
            ["O código decide, a IA escreve, uma pessoa aprova", "As regras (fluxograma) escolhem o caminho. A IA investiga e redige. O time revisa, edita e aprova antes de enviar."],
            ["Resolver hoje e fechar a torneira", "Frente 1 trata a fila (agente + time priorizado). Frente 2 corrige as causas que geram as exceções."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl bg-azul-claro p-5">
              <span className="mb-3 flex gap-1" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-limao" />
                <span className="h-2.5 w-2.5 rounded-full bg-limao" />
                <span className="h-2.5 w-2.5 rounded-full bg-limao" />
              </span>
              <p className="font-bold text-azul">{t}</p>
              <p className="mt-2 text-sm">{d}</p>
            </div>
          ))}
        </div>
      </Cartao>

      <Cartao
        id="caminhos"
        titulo="Quem faz o quê, em cada tipo de exceção"
        subtitulo="Tabela gerada a partir das regras do sistema: se uma regra mudar, o manual muda junto."
      >
        <div className="space-y-8">
          {FAMILIAS.map((f) => (
            <div key={f.nome}>
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-azul">{f.nome}</h3>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-azul text-xs uppercase tracking-wider text-azul">
                      <th className="w-[22%] py-2 pr-3">Situação</th>
                      <th className="w-[26%] py-2 pr-3">O agente faz</th>
                      <th className="w-[26%] py-2 pr-3">O time faz</th>
                      <th className="py-2">Por quê</th>
                    </tr>
                  </thead>
                  <tbody>
                    {caminhos
                      .filter((c) => f.tipos.includes(c.tipo))
                      .map((c) => (
                        <tr key={c.grupo} className="border-b border-stone-100 align-top">
                          <td className="py-3 pr-3">
                            <span className="block font-semibold">{NOME_TIPO[c.tipo]}</span>
                            <span className="block text-xs text-stone-500">{c.grupo}</span>
                            <span className="block text-xs text-stone-500">{n(c.casos)} casos</span>
                            {c.prioridade > 0 && (
                              <span className="mt-1 inline-block rounded-full bg-rosa px-2 py-0.5 text-[11px] font-semibold text-white">
                                Prioridade alta{c.prioridade < c.casos ? `: ${n(c.prioridade)} com +30 dias` : ""}
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-3">
                            {c.acoesAgente.length > 1
                              ? c.acoesAgente.map((a, i) => (
                                  <span key={a} className="block">
                                    {i > 0 && <strong className="text-azul">Depois de 5 dias úteis sem pagamento: </strong>}
                                    {a}
                                  </span>
                                ))
                              : c.acoesAgente[0]}
                          </td>
                          <td className="py-3 pr-3">
                            {c.exemplo.timeFaz ? generico(c.exemplo.timeFaz) : <span className="text-stone-500">Nada: o agente resolve sozinho.</span>}
                            {c.revisao > 0 && (
                              <span className="mt-1 block text-xs font-semibold text-azul">
                                {n(c.revisao)} com sinal de fraude: primeiro uma pessoa revisa.
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-stone-700">{c.exemplo.porque}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </Cartao>

      <Cartao id="regras" titulo="Regras e números">
        <dl className="grid gap-4 md:grid-cols-2">
          {[
            ["Prazo correto da entrega", "1 dia útil de separação + prazo da transportadora, em dias úteis, contando do dia seguinte ao pedido. O sistema atual conta dias corridos: por isso só 178 de 2.000 datas prometidas estavam certas."],
            ["Régua de provável extravio", `${PARAMETROS.reguaProvavelExtravio} dias úteis de atraso real: reenviar e oferecer reembolso (CDC art. 35).`],
            ["SLA do time", `${PARAMETROS.slaTime} dias úteis para agir, contados da abertura da exceção.`],
            ["Espera pela resposta do cliente", `${PARAMETROS.esperaRespostaCliente} dias úteis. Sem resposta: cancelar e reembolsar (ou cancelar, se não houve pagamento).`],
            ["Ordem da fila", "SLA estourado primeiro; depois, maior dinheiro em risco."],
            ["Dinheiro em risco", `Chance de cancelar (4% até 2 du; 10% até 5; 22% até 10; 40% acima) × valor do pedido + chance de recompra (${pct(PARAMETROS.recompraClienteFiel)} se o cliente já gastou mais de R$ ${n(PARAMETROS.limiteClienteFiel)}; ${pct(PARAMETROS.recompraDemais)} nos demais) × ${pct(PARAMETROS.fatorExcecaoMalResolvida)} × ticket médio.`],
            ["Revisão humana (antifraude)", `Cliente com ${LIMITES_REVISAO.excecoesAbertasDoCliente}+ exceções abertas, ${LIMITES_REVISAO.contatosAtendimento}+ contatos no atendimento ou pedido acima de R$ ${LIMITES_REVISAO.valorPedido}.`],
            ["Capacidade", `${PARAMETROS.capacidadeDiaria} tratativas por dia (${PARAMETROS.minutosPorTratativa} min cada).`],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl border border-azul/15 p-4">
              <dt className="font-bold text-azul">{t}</dt>
              <dd className="mt-1 text-sm">{d}</dd>
            </div>
          ))}
        </dl>
      </Cartao>

      <Cartao id="metas" titulo="Metas">
        <ul className="grid gap-3 md:grid-cols-2">
          {[
            ["Nenhum cliente sem mensagem", "100% avisados no dia 1."],
            ["Zerar a fila acumulada", `~${cap.diasParaZerar} dias úteis de mutirão (premissa: 1 tratativa por caso).`],
            ["Regime normal", `Todo caso tratado em até ${PARAMETROS.slaTime} dias úteis.`],
            ["Fechar a torneira", "Entrada para o time de ~44 para ~19 exceções por dia útil com a Frente 2 (teto)."],
          ].map(([t, d]) => (
            <li key={t} className="rounded-xl border-l-4 border-limao bg-[#fbfbe0] p-4">
              <p className="font-bold text-azul">{t}</p>
              <p className="mt-1 text-sm">{d}</p>
            </li>
          ))}
        </ul>
      </Cartao>

      <Cartao
        id="fluxogramas"
        titulo="Fluxogramas BPMN"
        subtitulo="Cliente e transportadora aparecem como participantes externos; agente de IA e time de Operações são raias da Gocase."
      >
        <div className="space-y-8">
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-azul">Processo geral (todas as exceções)</h3>
            <VisualizadorBpmn arquivo="/bpmn/processo-macro.bpmn" />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-azul">Detalhe: família de transporte</h3>
            <VisualizadorBpmn arquivo="/bpmn/processo-transporte.bpmn" altura={520} />
          </div>
        </div>
      </Cartao>

      <Cartao id="perguntas" titulo="Perguntas frequentes">
        <div className="divide-y divide-stone-100">
          {PERGUNTAS.map(({ p, r }) => (
            <details key={p} className="group py-3">
              <summary className="cursor-pointer list-none font-semibold text-azul">
                <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-limao text-xs text-azul">?</span>
                {p}
              </summary>
              <p className="mt-2 pl-7 text-sm">{r}</p>
            </details>
          ))}
        </div>
      </Cartao>
    </div>
  );
}
