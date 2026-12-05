"use client";
// Menu das 4 abas. Fica "use client" porque precisa saber em qual página
// a pessoa está para destacar a aba certa.

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/", rotulo: "Diagnóstico" },
  { href: "/fila", rotulo: "Fila do dia" },
  { href: "/agente", rotulo: "Agente" },
  { href: "/consultas-rapidas", rotulo: "Consultas rápidas" },
];

export default function MenuAbas() {
  const atual = usePathname();
  return (
    <nav className="mt-6 flex flex-wrap gap-2 pb-5" aria-label="Abas">
      {ABAS.map((aba) => {
        const ativa = aba.href === "/" ? atual === "/" : atual.startsWith(aba.href);
        return (
          <Link
            key={aba.href}
            href={aba.href}
            aria-current={ativa ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
              ativa
                ? "border-limao bg-limao text-azul"
                : "border-white/40 text-white hover:border-white hover:bg-white/10"
            }`}
          >
            {aba.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
