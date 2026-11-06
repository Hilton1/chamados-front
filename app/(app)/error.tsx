"use client";

import { AlertCircle, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { mensagemErro, tipoErro } from "@/lib/api";

/**
 * Falha inesperada ao montar uma tela da área logada. O menu continua na tela (o layout do grupo
 * fica fora deste limite), então a pessoa pode tentar de novo ou ir para outra parte.
 */
export default function ErroTela({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Erro da API que escapou de uma tela: mostra o texto amigável; qualquer outro, a mensagem padrão.
  const texto =
    tipoErro(error) === "desconhecido"
      ? "Algo deu errado ao abrir esta tela. Tente de novo; se continuar, volte ao início e abra a tela outra vez."
      : mensagemErro(error);

  return (
    <div role="alert" className="mx-auto max-w-md rounded-card border border-dashed border-ink/20 bg-surface px-6 py-12 text-center">
      <AlertCircle className="mx-auto mb-3 size-8 text-urgent" aria-hidden />
      <h1 className="text-xl">Não foi possível abrir esta tela</h1>
      <p className="mt-1.5 text-sm text-ink-soft">{texto}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button onClick={() => retry()}>
          <RotateCw className="size-4" aria-hidden /> Tentar novamente
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>Voltar ao início</Link>
      </div>
    </div>
  );
}
