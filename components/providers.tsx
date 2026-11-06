"use client";

import { useAuth, useClerk } from "@clerk/nextjs";
import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import { mensagemErro, setAoExpirarSessao, setTokenGetter, tipoErro } from "@/lib/api";

/** Entrega o token da sessão Clerk ao cliente HTTP e trata a sessão expirada (só existe em modo real). */
export function ApiAuthBridge() {
  const { getToken } = useAuth();
  const { signOut } = useClerk();
  const router = useRouter();
  const saindo = useRef(false);
  useEffect(() => {
    setTokenGetter((o) => getToken(o?.renovar ? { skipCache: true } : undefined));
  }, [getToken]);
  useEffect(() => {
    setAoExpirarSessao(() => {
      if (saindo.current) return;
      saindo.current = true;
      toast.info("Sua sessão expirou. Entre novamente para continuar.");
      signOut({ redirectUrl: "/entrar" }).catch(() => router.replace("/entrar"));
    });
  }, [signOut, router]);
  return null;
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        // Avisos das mutações: `meta.sucesso` vira aviso verde; erro vira aviso vermelho, salvo quando o
        // formulário já mostra a mensagem (`meta.erroInline`). Sessão expirada já tem aviso próprio.
        mutationCache: new MutationCache({
          onSuccess: (_d, _v, _c, m) => {
            if (m.meta?.sucesso) toast.sucesso(m.meta.sucesso);
          },
          onError: (erro, _v, _c, m) => {
            if (m.meta?.erroInline || tipoErro(erro) === "sessao") return;
            toast.erro(mensagemErro(erro));
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            // O cliente HTTP já repete GETs em falha de rede/servidor acordando (lib/api.ts), e erro 4xx
            // não melhora tentando de novo. Só repete uma vez o que for inesperado.
            retry: (falhas, erro) => falhas < 1 && tipoErro(erro) === "desconhecido",
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
