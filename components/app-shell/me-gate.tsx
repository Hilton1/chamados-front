"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { gravarPerfilAtivo, lerPerfilAtivo, resolverMe } from "@/lib/contexto";
import { IS_MOCK } from "@/lib/env";
import { homePara } from "@/lib/perfil";
import { getMe } from "@/lib/services";
import type { Me, Perfil } from "@/types";

const MeContext = createContext<{ me: Me; trocarPerfil: (p: Perfil) => void } | null>(null);

/** Usuário com o perfil ativo resolvido (ver lib/contexto.ts). */
export function useMe() {
  const ctx = useContext(MeContext);
  if (!ctx) throw new Error("useMe fora do MeGate");
  return ctx.me;
}

/** Troca o perfil ativo: limpa o cache (os dados mudam de escopo) e volta para o início do novo perfil. */
export function useTrocarPerfil() {
  const ctx = useContext(MeContext);
  if (!ctx) throw new Error("useTrocarPerfil fora do MeGate");
  return ctx.trocarPerfil;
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
  const qc = useQueryClient();
  const [preferido, setPreferido] = useState<Perfil | null>(lerPerfilAtivo);
  const { data: meApi, error, refetch, isFetching } = useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    enabled,
    retry: false,
    staleTime: 60_000,
  });

  // Conta trocada (só no mock): o perfil preferido da conta anterior não vale mais.
  const [contaAnterior, setContaAnterior] = useState<string>();
  if (meApi && meApi.id !== contaAnterior) {
    setContaAnterior(meApi.id);
    if (contaAnterior !== undefined) setPreferido(lerPerfilAtivo());
  }
  const me = useMemo(() => (meApi ? resolverMe(meApi, preferido) : undefined), [meApi, preferido]);
  // Guarda o perfil efetivo (o preferido pode ter deixado de existir, ex.: vínculo removido).
  useEffect(() => {
    if (me) gravarPerfilAtivo(me.perfil);
  }, [me]);
  const trocarPerfil = useCallback(
    (p: Perfil) => {
      gravarPerfilAtivo(p);
      setPreferido(p);
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
      router.replace(homePara(p));
    },
    [qc, router],
  );
  const ctx = useMemo(() => (me ? { me, trocarPerfil } : null), [me, trocarPerfil]);

  const semCadastro = error instanceof ApiError && error.status === 404;
  const desativado = error instanceof ApiError && error.status === 403;
  useEffect(() => {
    if (semCadastro) router.replace("/cadastro/prestador");
  }, [semCadastro, router]);

  if (me?.prestador?.status === "PENDENTE")
    return (
      <FullScreen>
        <h1 className="font-display text-2xl">Cadastro em análise</h1>
        <p className="max-w-sm text-sm text-ink-soft">
          A administradora precisa aprovar seu cadastro antes de você ver as ordens de serviço. Assim que for aprovado, o acesso é liberado.
        </p>
      </FullScreen>
    );

  if (desativado || me?.prestador?.ativo === false || (me && me.perfisDisponiveis.length === 0))
    return (
      <FullScreen>
        <ShieldAlert className="size-10 text-urgent" />
        <h1 className="font-display text-2xl">Acesso desativado</h1>
        <p className="max-w-sm text-sm text-ink-soft">
          Seu cadastro está inativo ou sem condomínio vinculado. Fale com a administradora para reativar.
        </p>
      </FullScreen>
    );

  if (ctx) return <MeContext.Provider value={ctx}>{children}</MeContext.Provider>;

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
