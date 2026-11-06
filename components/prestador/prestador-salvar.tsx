"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { PrestadorForm } from "@/components/prestador/prestador-form";
import { Card, CardBody, PageHeader, SkeletonCabecalho, SkeletonFormulario } from "@/components/ui/card";
import { ErroConsulta } from "@/components/estado-erro";
import { usePrestador } from "@/lib/queries";
import { salvarPrestador } from "@/lib/services";
import type { Prestador, PrestadorInput } from "@/types";

function Formulario({ prestador }: { prestador?: Prestador }) {
  const router = useRouter();
  const qc = useQueryClient();
  const salvar = useMutation({
    mutationFn: (v: PrestadorInput) => salvarPrestador(prestador?.id, v),
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ["prestadores"] });
      qc.setQueryData(["prestador", p.id], p);
      router.push(`/prestadores/${p.id}`);
    },
    onError: () => window.scrollTo({ top: 0, behavior: "smooth" }),
    meta: { sucesso: prestador ? "Dados do prestador salvos." : "Prestador cadastrado.", erroInline: true },
  });
  return (
    <Card className="max-w-3xl">
      <CardBody>
        <PrestadorForm
          modo="administradora"
          inicial={prestador}
          onSalvar={(v) => salvar.mutate(v)}
          salvando={salvar.isPending}
          erro={salvar.error}
          rotuloSalvar={prestador ? "Salvar alterações" : "Cadastrar prestador"}
        />
      </CardBody>
    </Card>
  );
}

/** Cadastro pela administradora: já entra aprovado; o prestador recebe o convite para criar a conta. */
export function PrestadorNovo() {
  return (
    <>
      <PageHeader
        title="Cadastrar prestador"
        description="Para quem a administradora já conhece. Entra aprovado e recebe o convite para criar a conta com o e-mail informado."
      />
      <Formulario />
    </>
  );
}

export function PrestadorEditar({ id }: { id: string }) {
  const consulta = usePrestador(id);
  const { data, isLoading } = consulta;
  if (isLoading) return <><SkeletonCabecalho /><SkeletonFormulario campos={5} /></>;
  if (!data)
    return (
      <ErroConsulta
        consulta={consulta}
        naoEncontrado="Prestador não encontrado"
        voltar={{ href: "/prestadores", rotulo: "Voltar aos prestadores" }}
      />
    );
  return (
    <>
      <PageHeader title={`Editar ${data.razaoSocial}`} />
      <Formulario prestador={data} />
    </>
  );
}
