"use client";

import { CondominioForm } from "@/components/admin/condominio-form";
import { PageHeader, SkeletonCabecalho, SkeletonFormulario } from "@/components/ui/card";
import { ErroConsulta } from "@/components/estado-erro";
import { useCondominio } from "@/lib/queries";

export function CondominioEditar({ id }: { id: string }) {
  const consulta = useCondominio(id);
  const { data, isLoading } = consulta;
  if (isLoading) return <><SkeletonCabecalho /><SkeletonFormulario campos={5} /></>;
  if (!data)
    return (
      <ErroConsulta
        consulta={consulta}
        naoEncontrado="Condomínio não encontrado"
        voltar={{ href: "/admin/condominios", rotulo: "Voltar aos condomínios" }}
      />
    );
  return (
    <>
      <PageHeader title={data.nome} eyebrow="Condomínio" />
      <CondominioForm key={data.id} condominio={data} />
    </>
  );
}
