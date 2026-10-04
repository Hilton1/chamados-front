"use client";

import { CondominioForm } from "@/components/admin/condominio-form";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/card";
import { useCondominio } from "@/lib/queries";

export function CondominioEditar({ id }: { id: string }) {
  const { data, isLoading, error } = useCondominio(id);
  if (isLoading) return <Skeleton className="h-96" />;
  if (error || !data) return <EmptyState title="Condomínio não encontrado" />;
  return (
    <>
      <PageHeader title={data.nome} eyebrow="Condomínio" />
      <CondominioForm key={data.id} condominio={data} />
    </>
  );
}
