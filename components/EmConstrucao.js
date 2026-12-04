export default function EmConstrucao({ titulo, texto }) {
  return (
    <section className="rounded-2xl border-2 border-dashed border-azul/30 bg-white p-8">
      <h2 className="text-lg font-bold text-azul">{titulo}</h2>
      <p className="mt-2 text-sm text-stone-600">{texto}</p>
      <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-rosa">Em construção</p>
    </section>
  );
}
