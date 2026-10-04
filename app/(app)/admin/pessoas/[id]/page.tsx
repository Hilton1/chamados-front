import { PessoaEditar } from "@/components/admin/pessoa-editar";

export default async function PessoaPage({ params }: PageProps<"/admin/pessoas/[id]">) {
  const { id } = await params;
  return <PessoaEditar id={id} />;
}
