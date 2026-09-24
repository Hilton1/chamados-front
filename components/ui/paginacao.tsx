"use client";

import { cn } from "@/lib/utils";

/** Paginação: "Mostrando 1–5 de 8", anterior/próxima e números (no celular só "Página 1 de 2"). */
export function Paginacao({
  pagina,
  total,
  porPagina,
  onChange,
  substantivo = "chamados",
}: {
  pagina: number;
  total: number;
  porPagina: number;
  onChange: (n: number) => void;
  substantivo?: string;
}) {
  const paginas = Math.ceil(total / porPagina);
  if (paginas <= 1) return null;

  const de = (pagina - 1) * porPagina + 1;
  const ate = Math.min(pagina * porPagina, total);
  const btn = "grid h-10 min-w-10 place-items-center rounded-control border px-3 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40";

  return (
    <nav aria-label="Paginação" className="mt-6 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-soft">
        Mostrando <span className="font-num font-medium text-ink">{de}–{ate}</span> de <span className="font-num font-medium text-ink">{total}</span> {substantivo}
      </p>
      <div className="flex items-center gap-1.5">
        <button type="button" className={cn(btn, "border-ink/15 bg-surface hover:bg-brand-50")} disabled={pagina === 1} onClick={() => onChange(pagina - 1)}>
          Anterior
        </button>
        <span className="px-2 text-sm text-ink-soft sm:hidden">Página {pagina} de {paginas}</span>
        <div className="hidden gap-1.5 sm:flex">
          {Array.from({ length: paginas }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`Página ${n}`}
              aria-current={n === pagina ? "page" : undefined}
              className={cn(btn, "font-num", n === pagina ? "border-ink bg-ink text-on-brand" : "border-ink/15 bg-surface hover:bg-brand-50")}
              onClick={() => onChange(n)}
            >
              {n}
            </button>
          ))}
        </div>
        <button type="button" className={cn(btn, "border-ink/15 bg-surface hover:bg-brand-50")} disabled={pagina === paginas} onClick={() => onChange(pagina + 1)}>
          Próxima
        </button>
      </div>
    </nav>
  );
}
