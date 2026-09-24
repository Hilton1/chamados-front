import { ServicoFornecedor } from "@/components/chamado/servico-fornecedor";

export default async function ServicoPage({ params }: PageProps<"/propostas/[id]">) {
  const { id } = await params;
  return <ServicoFornecedor id={id} />;
}
