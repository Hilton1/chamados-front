import { ChamadoDetalhe } from "@/components/chamado/chamado-detalhe";

export default async function ChamadoPage({ params }: PageProps<"/chamados/[id]">) {
  const { id } = await params;
  return <ChamadoDetalhe id={id} />;
}
