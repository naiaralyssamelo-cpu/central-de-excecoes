// =============================================================
// ABA DIAGNÓSTICO (para a liderança)
// Tudo vem do motor (dados/processado/resumo.json), nada digitado à mão,
// exceto a matriz e o plano, que são decisões registradas em decisoes_case.md.
// =============================================================

import resumo from "../dados/processado/resumo.json";
import { NOME_TIPO, reais } from "../lib/rotulos.mjs";

const mil = (v) => `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
const n = (v) => v.toLocaleString("pt-BR");

function Cartao({ titulo, subtitulo, children, className = "" }) {
  return (
    <section className={`rounded-2xl bg-white p-6 shadow-sm ${className}`}>
      <h2 className="text-lg font-bold text-azul">{titulo}</h2>
      {subtitulo && <p className="mt-1 text-sm text-stone-600">{subtitulo}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Numero({ rotulo, valor, detalhe }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.15em] text-azul">{rotulo}</p>
      <p className="mt-1 text-2xl font-bold">{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-stone-500">{detalhe}</p>}
    </div>
  );
}

// Barra horizontal de uma cor só (azul), com o valor escrito ao lado.
function Barra({ rotulo, valor, maximo, texto, detalhe }) {
  return (
    <div className="grid grid-cols-[minmax(0,220px)_1fr] items-center gap-3 py-1.5" title={`${rotulo}: ${texto}`}>
      <div className="text-sm">
        <span className="font-medium">{rotulo}</span>
        {detalhe && <span className="block text-xs text-stone-500">{detalhe}</span>}
      </div>
      {/* O texto fica acima da barra para não "espremer" a barra: o tamanho
          precisa ser proporcional ao valor. */}
      <div>
        <span className="block text-sm font-semibold tabular-nums">{texto}</span>
        <div className="mt-1 h-3 rounded-r bg-azul" style={{ width: `${Math.max(1, (valor / maximo) * 100)}%` }} />
      </div>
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

export default function Diagnostico() {
  const t = resumo.totais;
  const q = resumo.qualidade;
  const causas = resumo.causas;
  const maxCausa = Math.max(...causas.map((c) => c.evitaveis));
  const tipos = [...resumo.porTipo].sort((a, b) => b.risco - a.risco);
  const maxRiscoTipo = Math.max(...tipos.map((x) => x.risco));
  const pctEvitavel = Math.round((resumo.totalEvitavel / t.casos) * 100);
  const base = resumo.capacidade.sensibilidade[0];

  return (
    <div className="space-y-6">
      {/* Manchete */}
      <section className="rounded-2xl bg-azul p-8 text-white shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/70">Diagnóstico</p>
        <p className="mt-2 max-w-3xl text-2xl font-bold leading-snug sm:text-3xl">
          {n(t.casos)} pedidos com exceção colocam <span className="text-limao">{mil(t.risco)}</span> em risco.{" "}
          <span className="text-limao">{pctEvitavel}%</span> deles vêm de só 8 causas que dá para corrigir.
        </p>
        <p className="mt-3 max-w-3xl text-sm text-white/80">
          Plano em duas frentes: <strong>Frente 1</strong> resolve a fila de hoje (agente + time priorizado);{" "}
          <strong>Frente 2</strong> fecha a torneira (corrige as causas raiz).
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Numero
          rotulo="Dinheiro em risco"
          valor={mil(t.risco)}
          detalhe={`${mil(t.perdaImediata)} de perda imediata + ${mil(t.perdaFutura)} de compras futuras em risco`}
        />
        <Numero rotulo="Abertos há +30 dias" valor={n(t.abertosMais30Dias)} detalhe={`de ${n(t.casos)} exceções`} />
        <Numero rotulo="O agente resolve sozinho" valor={n(t.soAgente)} detalhe={`${n(t.time)} precisam do time`} />
        <Numero
          rotulo="Datas prometidas certas"
          valor={`${n(q.promessasCorretas)} de ${n(t.casos)}`}
          detalhe={`calculadas em dias corridos; ${n(q.promessasEmFimDeSemana)} caem em fim de semana`}
        />
      </section>

      {/* Mapa dos 100% */}
      <Cartao
        titulo="Mapa dos 100%: de onde vem cada exceção"
        subtitulo="Toda exceção tem um destino no plano. Nenhuma fica sem dono."
      >
        <div className="divide-y divide-stone-100">
          {resumo.mapa100.map((g) => (
            <Barra
              key={g.grupo}
              rotulo={g.grupo}
              detalhe={g.plano}
              valor={g.pct}
              maximo={100}
              texto={`${g.pct}% · ${n(g.casos)} casos`}
            />
          ))}
        </div>
      </Cartao>

      {/* Pareto */}
      <Cartao
        titulo="Pareto: as 8 causas concentradas"
        subtitulo="Exceções que deixariam de existir com cada correção. As 5 primeiras somam ~80%."
      >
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
        <p className="mt-3 text-xs text-stone-500">
          Evitáveis = casos da causa menos o “normal” das demais (teto). Linha amarela: corte dos 80%.
        </p>
      </Cartao>

      {/* Matriz */}
      <Cartao
        titulo="Matriz esforço × impacto"
        subtitulo="Impacto = posição no Pareto. Esforço = decisão interna (dias) ou projeto/negociação (meses)."
      >
        <div className="grid gap-3 sm:grid-cols-[auto_1fr_1fr]">
          <div />
          <p className="text-center text-xs font-bold uppercase tracking-[0.15em] text-azul">Esforço baixo</p>
          <p className="text-center text-xs font-bold uppercase tracking-[0.15em] text-azul">Esforço alto</p>

          <p className="self-center text-xs font-bold uppercase tracking-[0.15em] text-azul sm:[writing-mode:vertical-rl] sm:rotate-180">
            Impacto alto
          </p>
          <Quadrante titulo="Fazer já (semana 1)" itens={MATRIZ.altoBaixo} destaque />
          <Quadrante titulo="Projetos (meses)" itens={MATRIZ.altoAlto} />

          <p className="self-center text-xs font-bold uppercase tracking-[0.15em] text-azul sm:[writing-mode:vertical-rl] sm:rotate-180">
            Impacto baixo
          </p>
          <Quadrante titulo="Ganhos rápidos (semana 1)" itens={MATRIZ.baixoBaixo} />
          <Quadrante titulo="Evitar" itens={[]} />
        </div>
      </Cartao>

      {/* Plano */}
      <Cartao titulo="Plano e cronograma">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-azul-claro p-5">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-azul">Frente 1 · fila de hoje</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              <li><strong>Dia 1:</strong> o agente avisa os {n(t.casos)} clientes e resolve {n(t.soAgente)} casos sozinho.</li>
              <li><strong>Mutirão:</strong> {n(t.time)} casos do time, por SLA e dinheiro em risco. Zera em ~{base.diasParaZerar} dias úteis (premissa: 1 tratativa por caso; com 2,4 tratativas, ~{resumo.capacidade.sensibilidade.at(-1).diasParaZerar}).</li>
              <li><strong>Depois:</strong> SLA de 5 dias úteis; régua de 10 dias úteis para provável extravio.</li>
            </ul>
          </div>
          <div className="rounded-xl bg-azul-claro p-5">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-azul">Frente 2 · fechar a torneira</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              <li><strong>Semana 1:</strong> brinde no CD2 noite, data em dias úteis, CEP, desvio da Rota no NE, bloqueio do lote, IMP-02, regra da Carga Norte.</li>
              <li><strong>Meses:</strong> integrar estoque e site; renegociar ou trocar a Rota Express.</li>
              <li><strong>Teto:</strong> entrada para o time cai de ~44 para ~19 exceções por dia útil.</li>
            </ul>
          </div>
        </div>
      </Cartao>

      {/* Por tipo */}
      <Cartao titulo="Dinheiro em risco por tipo de exceção" subtitulo="Ordenado do maior para o menor.">
        <div className="divide-y divide-stone-100">
          {tipos.map((x) => (
            <Barra
              key={x.tipo}
              rotulo={NOME_TIPO[x.tipo]}
              detalhe={`${n(x.casos)} casos · agente ${n(x.agente)} · time ${n(x.time)}`}
              valor={x.risco}
              maximo={maxRiscoTipo}
              texto={reais(x.risco)}
            />
          ))}
        </div>
      </Cartao>

      <p className="text-xs text-stone-500">
        Base: {n(q.linhasNoArquivo)} linhas, {n(q.duplicados)} pedidos duplicados removidos (mantido o primeiro registro).
        Data de referência: 30/09/2026. Dias úteis sem fins de semana e feriados nacionais.
      </p>
    </div>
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
