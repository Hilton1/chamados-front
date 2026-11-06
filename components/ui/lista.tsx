"use client";

import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/** Filtro em pílula (situação, tipo de serviço…). */
export function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={cn(
        "h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] motion-reduce:active:scale-100",
        ativo ? "border-ink bg-ink text-on-brand" : "border-ink/10 bg-surface text-ink-soft hover:border-ink/20 hover:bg-brand-50 hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

const TOM = {
  ok: "text-st-ok bg-st-ok/10",
  espera: "text-st-espera bg-st-espera/10",
  inativo: "text-st-cancel bg-st-cancel/10",
  info: "text-st-aberto bg-st-aberto/10",
} as const;

/** Selo de situação de cadastro (Ativo, Pendente, Inativo, Convite pendente). */
export function Selo({ tom, children }: { tom: keyof typeof TOM; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", TOM[tom])}>
      {children}
    </span>
  );
}

export function Busca({ valor, onChange, placeholder }: { valor: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
      <Input type="search" value={valor} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="pl-10" />
    </div>
  );
}

/**
 * Linhas de cadastro dentro de um cartão (sem tabela: funciona igual no celular).
 * As linhas entram em sequência e o link de cada uma ganha hover/pressionado sem precisar repetir classes.
 */
export function Linhas({ children }: { children: ReactNode }) {
  return (
    <ul
      className={cn(
        "divide-y divide-line overflow-hidden rounded-card border border-line bg-surface",
        "[&>li]:entra-escalonado [&>li>a]:transition-colors [&>li>a]:duration-150 [&>li>a:active]:bg-brand-100",
      )}
    >
      {children}
    </ul>
  );
}
