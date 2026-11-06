import type { LucideIcon } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Superfície plana: branco, borda fina cinza-fria, sem sombra. */
export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card border border-line bg-surface", className)} {...p} />;
}

export function CardHeader({ title, action, className }: { title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5", className)}>
      <h2 className="text-base">{title}</h2>
      {action}
    </div>
  );
}

export const CardBody = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("p-4 sm:p-5", className)} {...p} />
);

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-sm text-ink-soft">{eyebrow}</p>}
        <h1 className="text-[1.75rem] leading-tight sm:text-4xl">{title}</h1>
        {description && <div className="mt-2 max-w-prose text-[15px] text-ink-soft">{description}</div>}
      </div>
      {actions}
    </div>
  );
}

/** Estado vazio: ícone (opcional), uma frase e, quando houver, a ação que resolve. */
export function EmptyState({
  title,
  description,
  action,
  icon: Icon,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="animate-entrar rounded-card border border-dashed border-ink/20 bg-surface px-6 py-12 text-center">
      {Icon && (
        <span className="mx-auto mb-4 grid size-12 place-items-center rounded-card bg-brand-100 text-ink-soft" aria-hidden>
          <Icon className="size-6" strokeWidth={1.75} />
        </span>
      )}
      <p className="font-display text-lg">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-soft">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-brilho rounded-control bg-line/70", className)} aria-hidden />;
}

/*
 * Esqueletos com a forma da tela que vai entrar (em vez de um bloco cinza): o olho já encontra título,
 * cards e linhas no lugar certo, e a troca para o conteúdo real não "pula".
 */

/** Anúncio único para leitores de tela enquanto o esqueleto está na tela. */
const Carregando = () => <span className="sr-only" role="status">Carregando…</span>;

export function SkeletonCabecalho({ descricao = true }: { descricao?: boolean }) {
  return (
    <div className="mb-6 space-y-3 sm:mb-8">
      <Skeleton className="h-9 w-2/3 max-w-sm sm:h-10" />
      {descricao && <Skeleton className="h-4 w-1/2 max-w-xs" />}
    </div>
  );
}

/** Cards de ordem de serviço (lista, painel e mural). */
export function SkeletonCards({ quantidade = 3, grade }: { quantidade?: number; grade?: boolean }) {
  return (
    <div className={cn("gap-3", grade ? "grid gap-4 md:grid-cols-2" : "flex flex-col")}>
      <Carregando />
      {Array.from({ length: quantidade }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-card border border-line bg-surface p-5">
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-40" />
          </div>
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <div className="flex items-center justify-between border-t border-line pt-4">
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-11 w-[7.5rem]" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Linhas de cadastro (`Linhas`). */
export function SkeletonLinhas({ quantidade = 5 }: { quantidade?: number }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
      <Carregando />
      {Array.from({ length: quantidade }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3 min-w-32" />
            <Skeleton className="h-3.5 w-1/2 min-w-40" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Detalhe com coluna lateral (ordem de serviço, prestador, serviço aprovado). */
export function SkeletonDetalhe() {
  return (
    <div>
      <Carregando />
      <Skeleton className="mb-4 h-9 w-40 rounded-full" />
      <div className="mb-6 space-y-3 border-b border-line pb-5">
        <div className="flex gap-2">
          <Skeleton className="h-5 w-12" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-9 w-3/4 max-w-xl" />
        <Skeleton className="h-4 w-1/2 max-w-sm" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="order-first space-y-3 rounded-card border border-line bg-surface p-5 lg:order-last">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="mt-2 h-12 w-full" />
        </div>
        <div className="space-y-6">
          {[0, 1].map((i) => (
            <div key={i} className="overflow-hidden rounded-card border border-line bg-surface">
              <div className="border-b border-line px-5 py-4"><Skeleton className="h-5 w-40" /></div>
              <div className="space-y-2.5 p-5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Formulário em cartão (cadastros e edição). */
export function SkeletonFormulario({ campos = 4 }: { campos?: number }) {
  return (
    <div className="space-y-5 rounded-card border border-line bg-surface p-5">
      <Carregando />
      {Array.from({ length: campos }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-11 w-full" />
        </div>
      ))}
      <Skeleton className="h-12 w-40" />
    </div>
  );
}

/** Título de faixa em listas ("Urgentes 2"). */
export function SectionLabel({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <h2 className="flex items-center gap-2 border-b border-line bg-canvas/70 px-4 py-2.5 text-xs font-semibold text-ink-soft">
      {children}
      {count !== undefined && <span className="font-num rounded-full bg-brand-100 px-1.5 py-px font-medium text-ink">{count}</span>}
    </h2>
  );
}
