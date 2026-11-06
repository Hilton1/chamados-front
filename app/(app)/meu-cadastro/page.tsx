"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PrestadorForm } from "@/components/prestador/prestador-form";
import { Card, CardBody, PageHeader, SkeletonFormulario } from "@/components/ui/card";
import { ErroConsulta } from "@/components/estado-erro";
import { useMeuCadastro } from "@/lib/queries";
import { salvarMeuCadastro } from "@/lib/services";
import type { PrestadorInput } from "@/types";

/** O prestador mantém o próprio cadastro: WhatsApp, tipos de serviço, região. */
export default function MeuCadastroPage() {
  const qc = useQueryClient();
  const consulta = useMeuCadastro();
  const { data, isLoading } = consulta;
  const salvar = useMutation({
    // CPF/CNPJ e e-mail ficam travados no formulário e a API ignora se vierem.
    mutationFn: (v: PrestadorInput) => salvarMeuCadastro(v),
    onSuccess: (p) => {
      qc.setQueryData(["meu-cadastro"], p);
      qc.invalidateQueries({ queryKey: ["me"] });
      qc.invalidateQueries({ queryKey: ["mural"] });
    },
    onError: () => window.scrollTo({ top: 0, behavior: "smooth" }),
    meta: { sucesso: "Cadastro atualizado.", erroInline: true },
  });
  return (
    <>
      <PageHeader title="Meu cadastro" description="Mantenha o WhatsApp e os tipos de serviço em dia: o mural mostra as ordens de serviço dos tipos que você atende." />
      {isLoading ? (
        <SkeletonFormulario campos={5} />
      ) : !data ? (
        <ErroConsulta consulta={consulta} titulo="Não foi possível carregar seu cadastro" />
      ) : (
        <Card className="max-w-3xl">
          <CardBody className="space-y-4">
            <PrestadorForm
              modo="meu-cadastro"
              inicial={data}
              onSalvar={(v) => salvar.mutate(v)}
              salvando={salvar.isPending}
              erro={salvar.error}
              rotuloSalvar="Salvar"
            />
          </CardBody>
        </Card>
      )}
    </>
  );
}
