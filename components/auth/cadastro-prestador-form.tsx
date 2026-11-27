"use client";

import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthHeading } from "@/components/auth/parts";
import { PrestadorForm } from "@/components/prestador/prestador-form";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { IS_MOCK } from "@/lib/env";
import { cadastrarPrestador, getMe } from "@/lib/services";
import type { PrestadorInput } from "@/types";

/** Quem já tem cadastro (GET /me responde) não deve ver o autocadastro: volta para o início. */
function useJaCadastrado(ativo: boolean) {
  const { isLoaded, isSignedIn } = useAuthSeguro();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    enabled: ativo && isLoaded && !!isSignedIn,
    // 404 = sem cadastro (o esperado aqui); outros erros também liberam o formulário.
    retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 2,
    staleTime: 60_000,
  });
  const semCadastro = me.error instanceof ApiError && me.error.status === 404;
  return { verificando: ativo && (!isLoaded || me.isPending) && !me.error, jaCadastrado: !!me.data && !semCadastro };
}

// useAuth só existe dentro do ClerkProvider (ausente no mock); a escolha é estável por build.
const useAuthSeguro = IS_MOCK ? () => ({ isLoaded: true, isSignedIn: true }) : useAuth;

/** Autocadastro: quem criou a conta e ainda não tem cadastro completa os dados de prestador. */
export function CadastroPrestadorForm() {
  const router = useRouter();
  const qc = useQueryClient();

  const enviar = useMutation({
    // O e-mail vem da conta logada; o campo nem aparece no autocadastro.
    mutationFn: (v: PrestadorInput) => cadastrarPrestador(v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });

  const { verificando, jaCadastrado } = useJaCadastrado(!IS_MOCK && !enviar.isSuccess && !enviar.isPending);
  useEffect(() => {
    if (jaCadastrado && !enviar.isSuccess) router.replace("/");
  }, [jaCadastrado, enviar.isSuccess, router]);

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

  if (verificando || jaCadastrado)
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="size-6 animate-spin text-ink-soft" aria-label="Carregando" />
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
