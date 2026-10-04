import { OrdemDetalhe } from "@/components/ordem/ordem-detalhe";

export default async function OrdemPage({ params }: PageProps<"/ordens/[id]">) {
  const { id } = await params;
  return <OrdemDetalhe id={id} />;
}
