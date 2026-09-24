import { EmptyState, PageHeader } from "@/components/ui/card";

export function EmBreve({ titulo, descricao }: { titulo: string; descricao: string }) {
  return (
    <>
      <PageHeader title={titulo} />
      <EmptyState title="Ainda não construímos esta tela" description={descricao} />
    </>
  );
}
