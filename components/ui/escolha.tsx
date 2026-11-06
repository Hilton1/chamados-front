"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Seleção múltipla em pílulas (tipos de serviço, perfis…). */
export function ChipsMulti({
  opcoes,
  valor,
  onChange,
  rotulo,
}: {
  opcoes: { id: string; nome: string; detalhe?: string }[];
  valor: string[];
  onChange: (v: string[]) => void;
  rotulo: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={rotulo}>
      {opcoes.map((o) => {
        const on = valor.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            title={o.detalhe}
            onClick={() => onChange(on ? valor.filter((x) => x !== o.id) : [...valor, o.id])}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] motion-reduce:active:scale-100",
              on ? "border-ink bg-ink text-on-brand" : "border-ink/15 bg-surface text-ink hover:border-ink/25 hover:bg-brand-50",
            )}
          >
            {on && <Check className="size-3.5 animate-surgir" aria-hidden />}
            {o.nome}
          </button>
        );
      })}
    </div>
  );
}

/** Controle segmentado Sim / Não. `undefined` = ainda não respondido. */
export function SimNao({
  valor,
  onChange,
  rotulos = ["Sim", "Não"],
}: {
  valor: boolean | undefined;
  onChange: (v: boolean) => void;
  rotulos?: [string, string];
}) {
  return (
    <div className="relative flex rounded-full bg-brand-100 p-1" role="radiogroup">
      {/* Indicador que desliza entre as opções (some enquanto nada foi escolhido). */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-surface shadow-sm transition-[transform,opacity] duration-200 ease-out",
          valor === undefined ? "opacity-0" : "opacity-100",
          valor === false && "translate-x-full",
        )}
      />
      {([true, false] as const).map((v, i) => {
        const on = valor === v;
        return (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(v)}
            className={cn("relative h-10 flex-1 rounded-full text-sm font-medium transition-colors duration-200", on ? "text-ink" : "text-ink-soft hover:text-ink")}
          >
            {rotulos[i]}
          </button>
        );
      })}
    </div>
  );
}

/** Liga/desliga com rótulo e explicação (formulários de cadastro). */
export function Alternar({
  id,
  rotulo,
  descricao,
  valor,
  onChange,
}: {
  id: string;
  rotulo: string;
  descricao?: string;
  valor: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-4 rounded-control border border-ink/15 bg-surface px-3.5 py-3">
      <span>
        <span className="block text-sm font-medium">{rotulo}</span>
        {descricao && <span className="mt-0.5 block text-sm text-ink-soft">{descricao}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input id={id} type="checkbox" role="switch" checked={valor} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-ink peer-focus-visible:ring-2 peer-focus-visible:ring-ink/30" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-surface transition-transform duration-200 ease-out peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
