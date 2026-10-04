"use client";

import { useSearchParams } from "next/navigation";
import { PessoaForm } from "@/components/admin/pessoa-form";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/card";
import { usePessoa } from "@/lib/queries";

export function PessoaEditar({ id }: { id: string }) {
  const { data, isLoading, error } = usePessoa(id);
  if (isLoading) return <Skeleton className="h-96" />;
  if (error || !data) return <EmptyState title="Pessoa não encontrada" />;
  return (
    <>
      <PageHeader title={data.nome} eyebrow="Pessoa" />
      <PessoaForm key={data.id} pessoa={data} />
    </>
  );
}

export function PessoaNova() {
  const params = useSearchParams();
  return (
    <>
      <PageHeader title="Nova pessoa" />
      <PessoaForm condominioInicial={params.get("condominio") ?? undefined} />
    </>
  );
}
