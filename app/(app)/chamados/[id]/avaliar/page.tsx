import { AvaliarFornecedor } from "@/components/chamado/avaliar-fornecedor";

export default async function AvaliarPage({ params }: PageProps<"/chamados/[id]/avaliar">) {
  const { id } = await params;
  return <AvaliarFornecedor id={id} />;
}
