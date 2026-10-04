import { CompararPropostas } from "@/components/ordem/comparar-propostas";

export default async function CompararPage({ params }: PageProps<"/ordens/[id]/comparar">) {
  const { id } = await params;
  return <CompararPropostas id={id} />;
}
