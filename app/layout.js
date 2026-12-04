import { Poppins, Geist_Mono } from "next/font/google";
import "./globals.css";
import MenuAbas from "../components/MenuAbas";

// Poppins: a fonte usada no material da GoGroup.
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata = {
  title: "Central de Exceções · Case Operações",
  description: "Diagnóstico, fila priorizada e agente de IA para pedidos com exceção.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body className={`${poppins.variable} ${geistMono.variable} antialiased min-h-screen`}>
        <header className="bg-azul text-white">
          <div className="mx-auto max-w-6xl px-6 pt-6">
            <div className="flex items-center justify-between gap-4">
              <span className="flex gap-1.5" aria-hidden>
                <span className="h-3 w-3 rounded-full bg-limao" />
                <span className="h-3 w-3 rounded-full bg-limao" />
                <span className="h-3 w-3 rounded-full bg-limao" />
              </span>
              <span className="rounded-full bg-limao px-4 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-azul">
                Case de seleção · protótipo
              </span>
            </div>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-white/70">
              Problema 2 · Operações
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              Central de <span className="text-limao">Exceções</span>
            </h1>
            <MenuAbas />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
