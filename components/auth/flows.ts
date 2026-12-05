"use client";

// Fluxos de autenticação. As telas (sign-in-form / sign-up-form / sso-callback) só conhecem estas
// interfaces; a implementação real usa a API "future" do Clerk (@clerk/nextjs v7), a mock só navega.
import { useAuth, useSignIn, useSignUp } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ERRO_GENERICO, jaConectado, mensagemClerk, temCodigo } from "@/components/auth/clerk-errors";
import type { FlowResult } from "@/components/auth/parts";
import { resolverProtecao } from "@/components/auth/protect";
import { IS_MOCK } from "@/lib/env";

export interface SignInFlow {
  entrar(email: string, senha: string): Promise<FlowResult>;
  verificarCodigo(codigo: string): Promise<FlowResult>;
  reenviarCodigo(): Promise<FlowResult>;
  google(): Promise<FlowResult>;
}

export interface SignUpFlow {
  criarConta(d: { nome: string; email: string; senha: string }): Promise<FlowResult>;
  verificarCodigo(codigo: string): Promise<FlowResult>;
  reenviarCodigo(): Promise<FlowResult>;
  google(): Promise<FlowResult>;
}

export interface RecuperarSenhaFlow {
  enviarCodigo(email: string): Promise<FlowResult>;
  reenviarCodigo(): Promise<FlowResult>;
  verificarCodigo(codigo: string): Promise<FlowResult>;
  novaSenha(senha: string): Promise<FlowResult>;
}

export type SignInClerk = ReturnType<typeof useSignIn>["signIn"];
export type SignUpClerk = ReturnType<typeof useSignUp>["signUp"];
export type Navegar = NonNullable<NonNullable<Parameters<SignInClerk["finalize"]>[0]>["navigate"]>;

/** Resultado de um passo: além de FlowResult, o retorno do Google pode pedir a criação de senha. */
export type Passo = Omit<FlowResult, "proximo"> & { proximo?: "codigo" | "senha" };

/** Erro do Clerk → resultado para a tela, com o atalho certo para cada caso. */
export function falha(e: unknown, contexto: "entrar" | "cadastro"): FlowResult {
  const erro = mensagemClerk(e);
  if (contexto === "entrar" && temCodigo(e, "form_identifier_not_found", "external_account_not_found"))
    return { erro, link: { href: "/cadastro", rotulo: "Criar conta" } };
  if (contexto === "cadastro" && temCodigo(e, "form_identifier_exists", "external_account_exists"))
    return { erro, link: { href: "/entrar", rotulo: "Entrar" } };
  return { erro };
}

/** Ir para o início sem passar pelo histórico (usado quando já existe sessão). */
function irParaInicio() {
  window.location.replace("/");
}

/** Navega após finalizar a sessão; `decorateUrl` pode devolver URL absoluta (Safari ITP). */
export function useNavegarApos() {
  const router = useRouter();
  return (destino: string): Navegar =>
    ({ session, decorateUrl }) => {
      if (session?.currentTask) {
        // Tarefas pendentes na conta (ex.: MFA obrigatório) não são usadas hoje.
        console.error("[clerk] sessão com tarefa pendente", session.currentTask);
        return;
      }
      const url = decorateUrl(destino);
      if (url.startsWith("http")) window.location.href = url;
      else router.push(url);
    };
}

/** Se já houver sessão, sai de /entrar e /cadastro (o proxy faz o mesmo no servidor). */
function useRedirecionarSeConectadoClerk() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (isLoaded && isSignedIn) router.replace("/");
  }, [isLoaded, isSignedIn, router]);
}
export const useRedirecionarSeConectado: () => void = IS_MOCK ? () => {} : useRedirecionarSeConectadoClerk;

// ───────────────────────── Passos compartilhados (formulários e retorno do Google) ─────────────────────────

/** Leva um sign-in adiante a partir do status atual. Nunca lança. */
export async function continuarLogin(signIn: SignInClerk, navigate: Navegar): Promise<Passo> {
  // Lê o status por função: o TypeScript estreitaria o tipo, mas ele muda após cada await.
  const status = () => signIn.status as string;
  for (let i = 0; i < 4; i++) {
    switch (status()) {
      case "complete": {
        const { error } = await signIn.finalize({ navigate });
        if (error && jaConectado(error)) irParaInicio();
        return error && !jaConectado(error) ? falha(error, "entrar") : {};
      }
      case "needs_protect_check": {
        const { error } = await resolverProtecao(signIn);
        if (error) return falha(error, "entrar");
        continue;
      }
      case "needs_client_trust":
      case "needs_second_factor": {
        // Dispositivo novo (client trust) ou 2º fator: só oferecemos código por e-mail.
        const porEmail = signIn.supportedSecondFactors?.some((f) => f.strategy === "email_code");
        if (!porEmail) {
          console.error("[clerk] 2º fator sem código por e-mail", signIn.supportedSecondFactors);
          return { erro: "Sua conta pede uma verificação em duas etapas que este app ainda não oferece. Fale com a administradora." };
        }
        const { error } = await signIn.mfa.sendEmailCode();
        return error ? falha(error, "entrar") : { proximo: "codigo" };
      }
      case "needs_new_password":
        return { erro: "Sua senha precisa ser trocada antes de entrar. Fale com a administradora para redefini-la." };
      case "needs_first_factor":
        return { erro: "Essa conta usa outro jeito de entrar. Tente o botão “Continuar com Google”." };
      default:
        console.error("[clerk] login em status inesperado", status());
        return { erro: ERRO_GENERICO };
    }
  }
  return { erro: ERRO_GENERICO };
}

/** Leva um sign-up adiante: desafio anti-robô, código por e-mail e finalização. Nunca lança. */
export async function continuarCadastro(
  signUp: SignUpClerk,
  navigate: Navegar,
  { enviarCodigo }: { enviarCodigo: boolean },
): Promise<Passo> {
  const faltando = () => (signUp.missingFields ?? []) as string[];

  if (signUp.protectCheck || faltando().includes("protect_check")) {
    if (!signUp.protectCheck) {
      console.error("[clerk] protect_check exigido sem desafio", { faltando: faltando() });
      return { erro: "Não conseguimos concluir a verificação de segurança. Recarregue a página e tente novamente." };
    }
    const { error } = await resolverProtecao(signUp);
    if (error) return falha(error, "cadastro");
  }

  if ((signUp.status as string) === "complete") {
    // Quem não estiver pré-cadastrado pela administradora cai no cadastro de prestador (via /me → 404).
    const { error } = await signUp.finalize({ navigate });
    if (error && jaConectado(error)) irParaInicio();
    return error && !jaConectado(error) ? falha(error, "cadastro") : {};
  }

  const naoVerificados = (signUp.unverifiedFields ?? []) as string[];
  if (enviarCodigo && naoVerificados.includes("email_address")) {
    const { error } = await signUp.verifications.sendEmailCode();
    return error ? falha(error, "cadastro") : { proximo: "codigo" };
  }

  if (faltando().includes("password")) return { proximo: "senha" };

  console.error("[clerk] cadastro incompleto", { status: signUp.status, faltando: faltando(), naoVerificados });
  return { erro: ERRO_GENERICO };
}

/** Executa um passo do Clerk sem deixar exceções escaparem (botão nunca fica preso carregando). */
async function seguro<T extends Passo>(contexto: "entrar" | "cadastro", fn: () => Promise<T>): Promise<T | FlowResult> {
  try {
    return await fn();
  } catch (e) {
    if (jaConectado(e)) {
      irParaInicio();
      return {};
    }
    console.error("[clerk] exceção", e);
    return falha(e, contexto);
  }
}

/** Erro devolvido em `{ error }` → resultado; sessão já existente vai direto para o início. */
function tratar(error: unknown, contexto: "entrar" | "cadastro"): FlowResult {
  if (jaConectado(error)) {
    irParaInicio();
    return {};
  }
  return falha(error, contexto);
}

const asFlow = (p: Passo | FlowResult): FlowResult =>
  p.proximo === "senha" ? { erro: ERRO_GENERICO } : (p as FlowResult);

// ───────────────────────── Clerk ─────────────────────────

function useClerkSignInFlow(): SignInFlow {
  const { signIn } = useSignIn();
  const navegarApos = useNavegarApos();
  const nav = navegarApos("/");

  return {
    entrar: (email, senha) =>
      seguro("entrar", async () => {
        const { error } = await signIn.password({ emailAddress: email, password: senha });
        if (error) return tratar(error, "entrar");
        return asFlow(await continuarLogin(signIn, nav));
      }),
    verificarCodigo: (codigo) =>
      seguro("entrar", async () => {
        const { error } = await signIn.mfa.verifyEmailCode({ code: codigo });
        if (error) return tratar(error, "entrar");
        return asFlow(await continuarLogin(signIn, nav));
      }),
    reenviarCodigo: () =>
      seguro("entrar", async () => {
        const { error } = await signIn.mfa.sendEmailCode();
        return error ? tratar(error, "entrar") : {};
      }),
    google: () =>
      seguro("entrar", async () => {
        const error = await irParaGoogle(signIn);
        return error ? tratar(error, "entrar") : semRedirecionar();
      }),
  };
}

const SSO = { strategy: "oauth_google", redirectUrl: "/", redirectCallbackUrl: "/sso-callback" } as const;

/**
 * Leva ao Google. Antes, descarta a tentativa anterior guardada no navegador: uma ida ao Google
 * que voltou sem concluir (ex.: conta Google sem cadastro, status "transferable") faz o clerk-js
 * ignorar o próximo `sso()` em silêncio, sem requisição, sem erro e sem redirecionar.
 */
export async function irParaGoogle(recurso: SignInClerk | SignUpClerk): Promise<unknown> {
  if (recurso.id) await recurso.reset();
  const { error } = await recurso.sso(SSO);
  return error;
}

/** O `sso()` deveria ter saído da página; se em 8 s ainda estamos aqui, devolve um erro em vez de girar para sempre. */
async function semRedirecionar(): Promise<FlowResult> {
  await new Promise((r) => setTimeout(r, 8000));
  return { erro: "Não conseguimos abrir o Google. Recarregue a página e tente de novo, ou entre com e-mail e senha." };
}

function useClerkSignUpFlow(): SignUpFlow {
  const { signUp } = useSignUp();
  const navegarApos = useNavegarApos();
  const nav = navegarApos("/");

  return {
    criarConta: ({ nome, email, senha }) =>
      seguro("cadastro", async () => {
        const [firstName, ...resto] = nome.trim().split(/\s+/);
        const { error } = await signUp.password({
          emailAddress: email,
          password: senha,
          firstName,
          lastName: resto.join(" ") || undefined,
        });
        if (error) return tratar(error, "cadastro");
        return asFlow(await continuarCadastro(signUp, nav, { enviarCodigo: true }));
      }),
    verificarCodigo: (codigo) =>
      seguro("cadastro", async () => {
        const { error } = await signUp.verifications.verifyEmailCode({ code: codigo });
        if (error) return tratar(error, "cadastro");
        return asFlow(await continuarCadastro(signUp, nav, { enviarCodigo: false }));
      }),
    reenviarCodigo: () =>
      seguro("cadastro", async () => {
        const { error } = await signUp.verifications.sendEmailCode();
        return error ? tratar(error, "cadastro") : {};
      }),
    google: () =>
      seguro("cadastro", async () => {
        const error = await irParaGoogle(signUp);
        return error ? tratar(error, "cadastro") : semRedirecionar();
      }),
  };
}

function useClerkRecuperarSenhaFlow(): RecuperarSenhaFlow {
  const { signIn } = useSignIn();
  const navegarApos = useNavegarApos();
  const nav = navegarApos("/");

  return {
    enviarCodigo: (email) =>
      seguro("entrar", async () => {
        const { error } = await signIn.create({ identifier: email });
        if (error) return tratar(error, "entrar");
        const r = await signIn.resetPasswordEmailCode.sendCode();
        return r.error ? tratar(r.error, "entrar") : { proximo: "codigo" };
      }),
    reenviarCodigo: () =>
      seguro("entrar", async () => {
        const { error } = await signIn.resetPasswordEmailCode.sendCode();
        return error ? tratar(error, "entrar") : {};
      }),
    verificarCodigo: (codigo) =>
      seguro("entrar", async () => {
        const { error } = await signIn.resetPasswordEmailCode.verifyCode({ code: codigo });
        return error ? tratar(error, "entrar") : {};
      }),
    novaSenha: (senha) =>
      seguro("entrar", async () => {
        const { error } = await signIn.resetPasswordEmailCode.submitPassword({ password: senha, signOutOfOtherSessions: true });
        if (error) return tratar(error, "entrar");
        return asFlow(await continuarLogin(signIn, nav));
      }),
  };
}

// ───────────────────────── Mock ─────────────────────────

function useMockFlow(): SignInFlow & SignUpFlow {
  const router = useRouter();
  const entrar = async (): Promise<FlowResult> => {
    router.push("/");
    return {};
  };
  return {
    entrar,
    criarConta: async () => ({ proximo: "codigo" }),
    verificarCodigo: entrar,
    reenviarCodigo: async () => ({}),
    google: entrar,
  };
}

function useMockRecuperarSenhaFlow(): RecuperarSenhaFlow {
  const router = useRouter();
  return {
    enviarCodigo: async () => ({ proximo: "codigo" }),
    reenviarCodigo: async () => ({}),
    verificarCodigo: async () => ({}),
    novaSenha: async () => {
      router.push("/");
      return {};
    },
  };
}

// Escolha estável por build (IS_MOCK é constante), então a ordem dos hooks não muda entre renders.
export const useSignInFlow: () => SignInFlow = IS_MOCK ? useMockFlow : useClerkSignInFlow;
export const useSignUpFlow: () => SignUpFlow = IS_MOCK ? useMockFlow : useClerkSignUpFlow;
export const useRecuperarSenhaFlow: () => RecuperarSenhaFlow = IS_MOCK ? useMockRecuperarSenhaFlow : useClerkRecuperarSenhaFlow;
