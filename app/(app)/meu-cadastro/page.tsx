"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PrestadorForm } from "@/components/prestador/prestador-form";
import { Card, CardBody, PageHeader, Skeleton } from "@/components/ui/card";
import { useMeuCadastro } from "@/lib/queries";
import { salvarMeuCadastro } from "@/lib/services";
import type { PrestadorInput } from "@/types";

/** O prestador mantém o próprio cadastro: WhatsApp, tipos de serviço, região. */
export default function MeuCadastroPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useMeuCadastro();
  const salvar = useMutation({
    // CPF/CNPJ e e-mail ficam travados no formulário e a API ignora se vierem.
    mutationFn: (v: PrestadorInput) => salvarMeuCadastro(v),
    onSuccess: (p) => {
      qc.setQueryData(["meu-cadastro"], p);
      qc.invalidateQueries({ queryKey: ["me"] });
      qc.invalidateQueries({ queryKey: ["mural"] });
    },
  });
  return (
    <>
      <PageHeader title="Meu cadastro" description="Mantenha o WhatsApp e os tipos de serviço em dia: o mural mostra as ordens de serviço dos tipos que você atende." />
      {isLoading ? (
        <Skeleton className="h-96" />
      ) : (
        <Card className="max-w-3xl">
          <CardBody className="space-y-4">
            {salvar.isSuccess && <p role="status" className="rounded-control bg-st-ok/10 px-3.5 py-2.5 text-sm text-st-ok">Cadastro atualizado.</p>}
            <PrestadorForm
              modo="meu-cadastro"
              inicial={data}
              onSalvar={(v) => salvar.mutate(v)}
              salvando={salvar.isPending}
              erro={salvar.error?.message}
              rotuloSalvar="Salvar"
            />
          </CardBody>
        </Card>
      )}
    </>
  );
}
