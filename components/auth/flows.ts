"use client";

// Fluxos de autenticação. As telas (sign-in-form / sign-up-form) só conhecem estas interfaces;
// a implementação real usa a API "future" do Clerk (@clerk/nextjs v7), a mock só navega.
import { useSignIn, useSignUp } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { mensagemClerk } from "@/components/auth/clerk-errors";
import type { FlowResult } from "@/components/auth/parts";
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

const ERRO_GENERICO = "Não foi possível concluir. Tente novamente.";

/** Navega após finalizar a sessão; `decorateUrl` pode devolver URL absoluta (Safari ITP). */
function useNavegarApos() {
  const router = useRouter();
  return (destino: string) =>
    ({ session, decorateUrl }: { session: { currentTask?: unknown } | null; decorateUrl: (u: string) => string }) => {
      if (session?.currentTask) return; // tarefas pendentes na conta (ex.: MFA obrigatório) — não usadas hoje
      const url = decorateUrl(destino);
      if (url.startsWith("http")) window.location.href = url;
      else router.push(url);
    };
}

// ───────────────────────── Clerk ─────────────────────────

function useClerkSignInFlow(): SignInFlow {
  const { signIn } = useSignIn();
  const navegarApos = useNavegarApos();

  const concluir = async (): Promise<FlowResult> => {
    const { error } = await signIn.finalize({ navigate: navegarApos("/") });
    return error ? { erro: mensagemClerk(error) } : {};
  };

  return {
    async entrar(email, senha) {
      const { error } = await signIn.password({ emailAddress: email, password: senha });
      if (error) return { erro: mensagemClerk(error) };
      if (signIn.status === "complete") return concluir();
      // Dispositivo novo (client trust) ou 2º fator por e-mail: pede código.
      if (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") {
        const { error: e } = await signIn.mfa.sendEmailCode();
        return e ? { erro: mensagemClerk(e) } : { proximo: "codigo" };
      }
      return { erro: ERRO_GENERICO };
    },
    async verificarCodigo(codigo) {
      const { error } = await signIn.mfa.verifyEmailCode({ code: codigo });
      if (error) return { erro: mensagemClerk(error) };
      return signIn.status === "complete" ? concluir() : { erro: ERRO_GENERICO };
    },
    async reenviarCodigo() {
      const { error } = await signIn.mfa.sendEmailCode();
      return error ? { erro: mensagemClerk(error) } : {};
    },
    async google() {
      const { error } = await signIn.sso({
        strategy: "oauth_google",
        redirectUrl: "/",
        redirectCallbackUrl: "/sso-callback",
      });
      return error ? { erro: mensagemClerk(error) } : {};
    },
  };
}

function useClerkSignUpFlow(): SignUpFlow {
  const { signUp } = useSignUp();
  const navegarApos = useNavegarApos();

  return {
    async criarConta({ nome, email, senha }) {
      const [firstName, ...resto] = nome.trim().split(/\s+/);
      const { error } = await signUp.password({
        emailAddress: email,
        password: senha,
        firstName,
        lastName: resto.join(" ") || undefined,
      });
      if (error) return { erro: mensagemClerk(error) };
      const { error: e } = await signUp.verifications.sendEmailCode();
      return e ? { erro: mensagemClerk(e) } : { proximo: "codigo" };
    },
    async verificarCodigo(codigo) {
      const { error } = await signUp.verifications.verifyEmailCode({ code: codigo });
      if (error) return { erro: mensagemClerk(error) };
      if (signUp.status !== "complete") return { erro: ERRO_GENERICO };
      // Quem não estiver pré-cadastrado pela administradora cai no cadastro de fornecedor (via /me → 404).
      const { error: f } = await signUp.finalize({ navigate: navegarApos("/") });
      return f ? { erro: mensagemClerk(f) } : {};
    },
    async reenviarCodigo() {
      const { error } = await signUp.verifications.sendEmailCode();
      return error ? { erro: mensagemClerk(error) } : {};
    },
    async google() {
      const { error } = await signUp.sso({
        strategy: "oauth_google",
        redirectUrl: "/",
        redirectCallbackUrl: "/sso-callback",
      });
      return error ? { erro: mensagemClerk(error) } : {};
    },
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

// Escolha estável por build (IS_MOCK é constante), então a ordem dos hooks não muda entre renders.
export const useSignInFlow: () => SignInFlow = IS_MOCK ? useMockFlow : useClerkSignInFlow;
export const useSignUpFlow: () => SignUpFlow = IS_MOCK ? useMockFlow : useClerkSignUpFlow;
