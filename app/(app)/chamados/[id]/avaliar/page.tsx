import { AvaliarPrestador } from "@/components/chamado/avaliar-prestador";

export default async function AvaliarPage({ params }: PageProps<"/chamados/[id]/avaliar">) {
  const { id } = await params;
  return <AvaliarPrestador id={id} />;
}
