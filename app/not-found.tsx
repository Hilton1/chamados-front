import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Página não encontrada" };

/** Endereço que não existe (link antigo ou digitado errado). */
export default function NaoEncontrada() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6 text-center">
      <p className="mb-6 text-lg font-semibold tracking-tight">{APP_NAME}</p>
      <p className="font-num text-sm text-ink-soft">404</p>
      <h1 className="mt-1 text-2xl sm:text-3xl">Página não encontrada</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-soft">
        O endereço pode estar errado ou a página mudou de lugar. Volte ao início para encontrar o que procura.
      </p>
      <Link href="/" className={buttonVariants({ variant: "accent", size: "lg", className: "mt-6" })}>
        Voltar ao início
      </Link>
    </main>
  );
}
