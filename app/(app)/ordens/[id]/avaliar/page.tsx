import { AvaliarPrestador } from "@/components/ordem/avaliar-prestador";

export default async function AvaliarPage({ params }: PageProps<"/ordens/[id]/avaliar">) {
  const { id } = await params;
  return <AvaliarPrestador id={id} />;
}
