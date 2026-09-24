import { formatDataHora } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Evento } from "@/types";

/** Marcos (abertura, mínimo de propostas, aprovação, conclusão) ganham destaque; o resto fica discreto. */
export function LinhaDoTempo({ eventos }: { eventos: Evento[] }) {
  const ordenados = [...eventos].sort((a, b) => +new Date(a.em) - +new Date(b.em));
  return (
    <ol className="relative ml-2 border-l border-line">
      {ordenados.map((e) => (
        <li key={e.id} className="relative pb-5 pl-6 last:pb-0">
          <span
            className={cn(
              "absolute top-1 rounded-full",
              e.marco ? "-left-[6px] size-[11px] bg-ink ring-4 ring-accent/60" : "-left-[4.5px] size-[8px] border border-ink-soft/60 bg-surface",
            )}
            aria-hidden
          />
          <p className={cn("text-sm leading-snug", e.marco ? "font-semibold text-ink" : "text-ink-soft")}>{e.texto}</p>
          <time dateTime={e.em} className="font-num text-xs text-ink-soft">{formatDataHora(e.em)}</time>
        </li>
      ))}
    </ol>
  );
}
