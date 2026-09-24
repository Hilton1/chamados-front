import { CompararPropostas } from "@/components/chamado/comparar-propostas";

export default async function CompararPage({ params }: PageProps<"/chamados/[id]/comparar">) {
  const { id } = await params;
  return <CompararPropostas id={id} />;
}
