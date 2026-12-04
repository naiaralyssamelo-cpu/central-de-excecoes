"use client";
// Mostra um arquivo .bpmn (de public/bpmn) com o bpmn-js, o mesmo motor
// do bpmn.io. Só leitura: dá para arrastar e dar zoom (roda do mouse).

import { useEffect, useRef, useState } from "react";
import "bpmn-js/dist/assets/diagram-js.css";
import "bpmn-js/dist/assets/bpmn-js.css";

export default function VisualizadorBpmn({ arquivo, altura = 460 }) {
  const caixa = useRef(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let visualizador;
    let cancelado = false;
    (async () => {
      try {
        // Carregado só no navegador (a biblioteca não roda no servidor).
        const { default: NavigatedViewer } = await import("bpmn-js/lib/NavigatedViewer");
        const xml = await fetch(arquivo).then((r) => r.text());
        if (cancelado) return;
        visualizador = new NavigatedViewer({ container: caixa.current });
        await visualizador.importXML(xml);
        visualizador.get("canvas").zoom("fit-viewport");
      } catch (e) {
        if (!cancelado) setErro("Não foi possível carregar o fluxograma.");
        console.error(e);
      }
    })();
    return () => {
      cancelado = true;
      visualizador?.destroy();
    };
  }, [arquivo]);

  return (
    <div>
      <div ref={caixa} style={{ height: altura }} className="rounded-xl border border-azul/20 bg-white" />
      {erro && <p className="mt-2 text-sm text-rosa">{erro}</p>}
      <p className="mt-2 text-xs text-stone-500">
        Arraste para mover e use a roda do mouse para dar zoom. Arquivo original:{" "}
        <a href={arquivo} download className="font-semibold text-azul hover:underline">
          baixar .bpmn
        </a>{" "}
        (abre no bpmn.io ou no Bizagi).
      </p>
    </div>
  );
}
