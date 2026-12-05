"use client";
// "Ver detalhe" que abre um fluxograma BPMN. O visualizador só é montado
// quando a pessoa abre o bloco: fechado, o espaço tem tamanho zero e o
// zoom "caber na tela" do bpmn-js não funcionaria.

import { useState } from "react";
import VisualizadorBpmn from "./VisualizadorBpmn";

export default function DetalheBpmn({ titulo, arquivo, legenda, altura = 460 }) {
  const [aberto, setAberto] = useState(false);
  return (
    <details
      className="group mt-4 rounded-xl border border-azul/15 bg-white"
      onToggle={(e) => setAberto(e.currentTarget.open)}
    >
      <summary className="cursor-pointer list-none px-4 py-2.5 text-sm font-semibold text-azul">
        <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span> {titulo}
      </summary>
      <div className="border-t border-azul/10 px-4 py-4">
        {legenda && <p className="mb-3 text-sm text-stone-600">{legenda}</p>}
        {aberto && <VisualizadorBpmn arquivo={arquivo} altura={altura} />}
      </div>
    </details>
  );
}
