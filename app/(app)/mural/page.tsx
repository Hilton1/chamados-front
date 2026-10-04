"use client";

import { useMe } from "@/components/app-shell/me-gate";
import { MuralItem } from "@/components/ordem/mural-item";
import { EmptyState, Skeleton } from "@/components/ui/card";
import { saudacao } from "@/lib/format";
import { useCategorias, useMural } from "@/lib/queries";

/** Mural do prestador (layout aprovado pela PO): faixa de saudação com as especialidades e cards bem espaçados. */
export default function MuralPage() {
  const me = useMe();
  const { data, isLoading } = useMural();
  const { data: categorias = [] } = useCategorias();
  const minhas = categorias.filter((c) => me.prestador?.categoriaIds.includes(c.id));
  const total = data?.length ?? 0;

  return (
    <div className="mx-auto max-w-4xl">
      <header className="rounded-card bg-ink p-5 text-on-brand sm:p-6">
        <p className="text-sm text-on-brand/60">{saudacao()},</p>
        <h1 className="mt-0.5 text-2xl">{me.nome}</h1>
        {minhas.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {minhas.map((c, i) => (
              <span key={c.id} className={i === 0 ? "rounded-full bg-on-brand/15 px-3 py-1 text-xs font-medium" : "rounded-full bg-on-brand/10 px-3 py-1 text-xs text-on-brand/70"}>
                {c.nome}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="mb-4 mt-8 flex items-baseline justify-between gap-3">
        <h2 className="text-2xl">Ordens de serviço abertas</h2>
        {!isLoading && <span className="text-sm text-ink-soft">{total} na sua área</span>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44" />)
        ) : total > 0 ? (
          data!.map((c) => <MuralItem key={c.id} ordem={c} />)
        ) : (
          <div className="md:col-span-2">
            <EmptyState title="Nenhuma ordem de serviço aberta agora" description="Quando surgir um serviço nas suas especialidades, ele aparece aqui." />
          </div>
        )}
      </div>
    </div>
  );
}
