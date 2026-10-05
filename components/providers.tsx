"use client";

import { useAuth } from "@clerk/nextjs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { ApiError, setTokenGetter } from "@/lib/api";

/** Entrega o token da sessão Clerk ao cliente HTTP (só existe em modo real). */
export function ApiAuthBridge() {
  const { getToken } = useAuth();
  useEffect(() => {
    setTokenGetter(() => getToken());
  }, [getToken]);
  return null;
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            // Erro 4xx (não encontrado, sem permissão…) não melhora tentando de novo.
            retry: (falhas, erro) => !(erro instanceof ApiError && erro.status < 500) && falhas < 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
