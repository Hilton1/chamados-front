import { CondominioEditar } from "@/components/admin/condominio-editar";

export default async function CondominioPage({ params }: PageProps<"/admin/condominios/[id]">) {
  const { id } = await params;
  return <CondominioEditar id={id} />;
}
