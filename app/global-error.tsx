"use client";

import Link from "next/link";
import { useEffect } from "react";
import { APP_NAME } from "@/lib/brand";
import "./globals.css";

/**
 * Último recurso: o próprio layout raiz falhou. Substitui o documento inteiro, por isso traz <html>,
 * <body> e os estilos globais. Sem providers (Clerk, React Query): só tentar de novo ou recarregar.
 */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-dvh bg-canvas font-sans text-ink">
        <title>{`Algo deu errado · ${APP_NAME}`}</title>
        <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
          <p className="mb-6 text-lg font-semibold tracking-tight">{APP_NAME}</p>
          <h1 className="text-2xl">Algo deu errado</h1>
          <p className="mt-2 max-w-sm text-sm text-ink-soft">
            Não conseguimos carregar o {APP_NAME}. Tente de novo em instantes; se o servidor estava parado, ele pode levar até 1 minuto para acordar.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex h-11 items-center rounded-control bg-brand-600 px-4 text-sm font-medium text-on-brand hover:bg-brand-700"
            >
              Tentar novamente
            </button>
            <Link
              href="/"
              className="inline-flex h-11 items-center rounded-control border border-ink/15 bg-surface px-4 text-sm font-medium text-ink hover:bg-brand-50"
            >
              Voltar ao início
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
