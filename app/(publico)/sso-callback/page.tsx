"use client";

import { useSignIn, useSignUp } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IS_MOCK } from "@/lib/env";

// Destino do retorno do Google (redirectCallbackUrl). Conclui login ou, se a conta ainda
// não existir, transfere para o cadastro. Só faz sentido com Clerk (fora do modo mock).
function CallbackClerk() {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const router = useRouter();
  const [falhou, setFalhou] = useState(false);
  const [detalhe, setDetalhe] = useState<string | null>(null);
  const executou = useRef(false);

  useEffect(() => {
    if (executou.current) return;
    executou.current = true;

    const navigate = ({ decorateUrl }: { decorateUrl: (u: string) => string }) => {
      const url = decorateUrl("/");
      if (url.startsWith("http")) window.location.href = url;
      else router.push(url);
    };

    // Lê o status por função: o TypeScript estreitaria o tipo após a 1ª checagem, mas ele muda após cada await.
    const completo = (r: { status: string }) => r.status === "complete";

    // Motivo legível da falha (erro do Google/Clerk ou campos que faltaram), para diagnóstico.
    const falhar = () => {
      const erro = signIn.firstFactorVerification?.error ?? signUp.verifications?.externalAccount?.error;
      const partes = [
        erro?.longMessage || erro?.message,
        signUp.missingFields?.length ? `faltando: ${signUp.missingFields.join(", ")}` : null,
        `login: ${signIn.status ?? "-"} · cadastro: ${signUp.status ?? "-"}`,
      ].filter(Boolean);
      console.error("[sso-callback]", { signIn: signIn.status, signUp: signUp.status, erro, faltando: signUp.missingFields });
      setDetalhe(partes.join(" — "));
      setFalhou(true);
    };

    (async () => {
      if (completo(signIn)) {
        await signIn.finalize({ navigate });
      } else if (completo(signUp)) {
        // Cadastro iniciado em /cadastro e concluído pelo Google.
        await signUp.finalize({ navigate });
      } else if (signUp.isTransferable) {
        await signIn.create({ transfer: true });
        if (completo(signIn)) await signIn.finalize({ navigate });
        else falhar();
      } else if (signIn.isTransferable) {
        await signUp.create({ transfer: true });
        if (completo(signUp)) await signUp.finalize({ navigate });
        else falhar();
      } else {
        falhar();
      }
    })().catch((e) => {
      console.error("[sso-callback]", e);
      setDetalhe(e?.errors?.[0]?.longMessage ?? e?.message ?? null);
      setFalhou(true);
    });
  }, [signIn, signUp, router]);

  if (falhou)
    return (
      <div className="text-center">
        <p className="font-medium">Não foi possível concluir o login com o Google.</p>
        {detalhe && <p className="mx-auto mt-2 max-w-sm text-xs text-ink-soft">{detalhe}</p>}
        <Link href="/entrar" className="mt-3 inline-block text-sm font-medium text-ink underline underline-offset-2">
          Voltar para o login
        </Link>
      </div>
    );

  return (
    <div className="flex flex-col items-center gap-3 text-center text-ink-soft">
      <Loader2 className="size-6 animate-spin text-brand-600" aria-hidden />
      <p className="text-sm">Concluindo seu acesso…</p>
      <div id="clerk-captcha" />
    </div>
  );
}

export default function SsoCallbackPage() {
  return IS_MOCK ? <p className="text-center text-sm text-ink-soft">Indisponível no modo mock.</p> : <CallbackClerk />;
}
