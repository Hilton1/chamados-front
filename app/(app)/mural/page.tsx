"use client";

import { MuralCard } from "@/components/chamado/mural-card";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/card";
import { useMural } from "@/lib/queries";

export default function MuralPage() {
  const { data, isLoading } = useMural();
  const urgentes = (data ?? []).filter((c) => c.urgencia === "URGENTE").length;
  return (
    <>
      <PageHeader
        title="Mural de chamados"
        description={isLoading ? undefined : data && data.length > 0 ? `${data.length} ${data.length === 1 ? "chamado aberto" : "chamados abertos"} nas suas especialidades${urgentes ? `, ${urgentes} urgente${urgentes > 1 ? "s" : ""}` : ""}.` : undefined}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-72" />)
        ) : data && data.length > 0 ? (
          data.map((c) => <MuralCard key={c.id} chamado={c} />)
        ) : (
          <div className="sm:col-span-2 xl:col-span-3">
            <EmptyState title="Nenhum chamado aberto agora" description="Quando surgir um serviço nas suas especialidades, ele aparece aqui." />
          </div>
        )}
      </div>
    </>
  );
}
