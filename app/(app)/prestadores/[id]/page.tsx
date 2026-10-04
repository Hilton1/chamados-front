import { PrestadorDetalhe } from "@/components/prestador/prestador-detalhe";

export default async function PrestadorPage({ params }: PageProps<"/prestadores/[id]">) {
  const { id } = await params;
  return <PrestadorDetalhe id={id} />;
}
