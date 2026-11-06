"use client";

import { useSearchParams } from "next/navigation";
import { PessoaForm } from "@/components/admin/pessoa-form";
import { PageHeader, SkeletonCabecalho, SkeletonFormulario } from "@/components/ui/card";
import { ErroConsulta } from "@/components/estado-erro";
import { usePessoa } from "@/lib/queries";

export function PessoaEditar({ id }: { id: string }) {
  const consulta = usePessoa(id);
  const { data, isLoading } = consulta;
  if (isLoading) return <><SkeletonCabecalho /><SkeletonFormulario campos={5} /></>;
  if (!data)
    return (
      <ErroConsulta
        consulta={consulta}
        naoEncontrado="Pessoa não encontrada"
        textoNaoEncontrado="O cadastro pode ter sido removido ou o link está errado."
        voltar={{ href: "/admin/pessoas", rotulo: "Voltar às pessoas" }}
      />
    );
  return (
    <>
      <PageHeader title={data.nome} eyebrow="Pessoa" />
      <PessoaForm key={data.id} pessoa={data} />
    </>
  );
}

export function PessoaNova() {
  const params = useSearchParams();
  return (
    <>
      <PageHeader title="Nova pessoa" />
      <PessoaForm condominioInicial={params.get("condominio") ?? undefined} />
    </>
  );
}
