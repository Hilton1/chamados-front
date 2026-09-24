"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { Loader2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { IS_MOCK } from "@/lib/env";
import { getMe } from "@/lib/services";
import type { Me } from "@/types";

const MeContext = createContext<Me | null>(null);

export function useMe() {
  const me = useContext(MeContext);
  if (!me) throw new Error("useMe fora do MeGate");
  return me;
}

function FullScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      {children}
    </div>
  );
}

function MeGateInner({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const router = useRouter();
  const { data: me, error, refetch, isFetching } = useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    enabled,
    retry: false,
    staleTime: 60_000,
  });

  const semCadastro = error instanceof ApiError && error.status === 404;
  useEffect(() => {
    if (semCadastro) router.replace("/cadastro/fornecedor");
  }, [semCadastro, router]);

  if (me?.fornecedor?.status === "PENDENTE")
    return (
      <FullScreen>
        <h1 className="font-display text-2xl">Cadastro em análise</h1>
        <p className="max-w-sm text-sm text-ink-soft">
          A administradora precisa aprovar seu cadastro antes de você ver os chamados. Assim que for aprovado, o acesso é liberado.
        </p>
      </FullScreen>
    );

  if (me?.fornecedor?.status === "BLOQUEADO")
    return (
      <FullScreen>
        <ShieldAlert className="size-10 text-urgent" />
        <h1 className="font-display text-2xl">Acesso bloqueado</h1>
        <p className="max-w-sm text-sm text-ink-soft">Entre em contato com a administradora para saber mais.</p>
      </FullScreen>
    );

  if (me) return <MeContext.Provider value={me}>{children}</MeContext.Provider>;

  if (error && !semCadastro)
    return (
      <FullScreen>
        <h1 className="font-display text-2xl">Não foi possível carregar seu perfil</h1>
        <p className="max-w-sm text-sm text-ink-soft">
          Se o servidor estava inativo, a primeira conexão pode levar cerca de 1 minuto.
        </p>
        <Button onClick={() => refetch()} loading={isFetching}>Tentar novamente</Button>
      </FullScreen>
    );

  return (
    <FullScreen>
      <Loader2 className="size-6 animate-spin text-brand-600" aria-label="Carregando" />
    </FullScreen>
  );
}

function ClerkMeGate({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  return <MeGateInner enabled={isLoaded && !!isSignedIn}>{children}</MeGateInner>;
}

function MockMeGate({ children }: { children: ReactNode }) {
  return <MeGateInner enabled>{children}</MeGateInner>;
}

export const MeGate = IS_MOCK ? MockMeGate : ClerkMeGate;
