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

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-ink/20 bg-surface px-6 py-12 text-center">
      <p className="font-display text-lg">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-soft">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-control bg-line/70", className)} />;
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
