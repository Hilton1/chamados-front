import { MuralDetalhe } from "@/components/chamado/mural-detalhe";

export default async function MuralItemPage({ params }: PageProps<"/mural/[id]">) {
  const { id } = await params;
  return <MuralDetalhe id={id} />;
}
