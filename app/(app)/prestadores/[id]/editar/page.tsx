import { PrestadorEditar } from "@/components/prestador/prestador-salvar";

export default async function EditarPrestadorPage({ params }: PageProps<"/prestadores/[id]/editar">) {
  const { id } = await params;
  return <PrestadorEditar id={id} />;
}
