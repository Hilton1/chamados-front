import { ServicoPrestador } from "@/components/ordem/servico-prestador";

export default async function ServicoPage({ params }: PageProps<"/propostas/[id]">) {
  const { id } = await params;
  return <ServicoPrestador id={id} />;
}
