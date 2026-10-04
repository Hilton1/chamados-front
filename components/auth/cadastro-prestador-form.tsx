"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { AuthHeading } from "@/components/auth/parts";
import { PrestadorForm } from "@/components/prestador/prestador-form";
import { Button } from "@/components/ui/button";
import { cadastrarPrestador } from "@/lib/services";
import type { PrestadorInput } from "@/types";

/** Autocadastro: quem criou a conta e ainda não tem cadastro completa os dados de prestador. */
export function CadastroPrestadorForm() {
  const router = useRouter();
  const qc = useQueryClient();

  const enviar = useMutation({
    // O e-mail vem da conta logada; o campo nem aparece no autocadastro.
    mutationFn: (v: PrestadorInput) => cadastrarPrestador(v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });

  if (enviar.isSuccess)
    return (
      <div className="text-center">
        <h1 className="text-[1.9rem]">Cadastro enviado!</h1>
        <p className="mt-2 text-sm text-ink-soft">
          A administradora vai analisar seus dados. Assim que for aprovado, você poderá ver as ordens de serviço e enviar propostas.
        </p>
        <Button className="mt-6 w-full" size="lg" onClick={() => router.replace("/")}>Continuar</Button>
      </div>
    );

  return (
    <>
      <AuthHeading
        title="Cadastro de prestador de serviço"
        subtitle="Só prestadores aprovados pela administradora enviam propostas. A análise costuma ser rápida."
      />
      <PrestadorForm
        modo="autocadastro"
        onSalvar={(v) => enviar.mutate(v)}
        salvando={enviar.isPending}
        erro={enviar.error?.message}
        rotuloSalvar="Enviar cadastro"
      />
    </>
  );
}
