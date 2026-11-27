"use client";

import { useAuth, useClerk } from "@clerk/nextjs";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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

/** "Sair" nas telas de bloqueio (cadastro em análise, acesso desativado, erro): sem isso a pessoa fica presa na conta. */
function SairClerk() {
  const { signOut } = useClerk();
  return (
    <Button variant="ghost" onClick={() => signOut({ redirectUrl: "/entrar" })}>
      Sair e entrar com outra conta
    </Button>
  );
}
function SairMock() {
  const router = useRouter();
  return <Button variant="ghost" onClick={() => router.push("/entrar")}>Sair e entrar com outra conta</Button>;
}
const Sair = IS_MOCK ? SairMock : SairClerk;

function FullScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      {children}
    </div>
  );
}

// A API no Render (plano gratuito) leva ~50 s para acordar e responde 502/erro de rede enquanto isso.
const ESPERA_MAXIMA_MS = 90_000;
const PREVISAO_MS = 60_000; // só para a barra de progresso

/** Erro que vale tentar de novo: rede, 5xx, 408 e 429. 401/403/404 são respostas definitivas. */
function transitorio(e: unknown) {
  if (!(e instanceof ApiError)) return true;
  return e.status >= 500 || e.status === 408 || e.status === 429;
}

const TICK_MS = 500;

/** Montado a cada rodada de tentativas; conta o tempo desde que apareceu. */
function Conectando() {
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTicks((n) => n + 1), TICK_MS);
    return () => clearInterval(t);
  }, []);
  const passou = ticks * TICK_MS;
  // Avança rápido no começo e desacelera, sem nunca chegar a 100% antes de responder.
  const progresso = Math.min(0.95, 1 - Math.exp(-passou / (PREVISAO_MS / 2.5)));
  return (
    <FullScreen>
      <Loader2 className="size-6 animate-spin text-brand-600" aria-hidden />
      <h1 className="font-display text-2xl">Conectando ao servidor…</h1>
      <p className="max-w-sm text-sm text-ink-soft" aria-live="polite">
        {passou < 15_000
          ? "O servidor estava em repouso e está acordando. Isso costuma levar menos de 1 minuto."
          : passou < 45_000
            ? "Quase lá. Continuamos tentando automaticamente."
            : "Está demorando mais que o normal, mas ainda estamos tentando."}
      </p>
      <div
        className="h-1.5 w-56 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-label="Conectando ao servidor"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progresso * 100)}
      >
        <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${progresso * 100}%` }} />
      </div>
    </FullScreen>
  );
}

function MeGateInner({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [preferido, setPreferido] = useState<Perfil | null>(lerPerfilAtivo);
  // Momento da 1ª falha transitória; zerado em "Tentar novamente" para ganhar mais 90 s.
  const primeiraFalha = useRef<number | null>(null);
  const { data: meApi, error, refetch, isFetching, fetchStatus, failureCount } = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const r = await getMe();
      primeiraFalha.current = null; // respondeu: a próxima instabilidade ganha 90 s inteiros
      return r;
    },
    enabled,
    retry: (_n, e) => {
      if (!transitorio(e)) return false;
      primeiraFalha.current ??= Date.now();
      return Date.now() - primeiraFalha.current < ESPERA_MAXIMA_MS;
    },
    retryDelay: (n) => Math.min(1_500 * 2 ** n, 8_000),
    staleTime: 60_000,
  });
  // "Conectando…" a partir da 1ª falha transitória, enquanto a rodada de tentativas continua
  // (inclui "paused", quando o navegador está sem internet).
  // A própria requisição já repete por ~1 min (lib/api.ts): sem resposta em 3 s, mostra o "Conectando…".
  const [demorando, setDemorando] = useState(false);
  const carregando = fetchStatus !== "idle" && !meApi;
  useEffect(() => {
    if (!carregando) return;
    const t = setTimeout(() => setDemorando(true), 3_000);
    return () => {
      clearTimeout(t);
      setDemorando(false);
    };
  }, [carregando]);
  const tentando = carregando && (failureCount > 0 || demorando);
  const tentarNovamente = () => {
    primeiraFalha.current = null;
    void refetch();
  };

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
        <Button variant="outline" onClick={tentarNovamente} loading={isFetching}>Já fui aprovado? Verificar de novo</Button>
        <Sair />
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
        <Sair />
      </FullScreen>
    );

  if (ctx) return <MeContext.Provider value={ctx}>{children}</MeContext.Provider>;

  if (tentando && !meApi) return <Conectando />;

  if (error && !semCadastro)
    return (
      <FullScreen>
        <h1 className="font-display text-2xl">Não foi possível carregar seu perfil</h1>
        <p className="max-w-sm text-sm text-ink-soft">
          O servidor não respondeu a tempo. Confira sua internet e tente de novo; se ele estava em repouso, a próxima tentativa costuma funcionar.
        </p>
        <Button variant="accent" onClick={tentarNovamente} loading={isFetching}>Tentar novamente</Button>
        <Sair />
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
