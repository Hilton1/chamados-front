"use client";

import { useClerk, useSignIn, useSignUp } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ERRO_GENERICO, jaConectado, mensagemClerk, temCodigo } from "@/components/auth/clerk-errors";
import { continuarCadastro, continuarLogin, useNavegarApos, type Passo } from "@/components/auth/flows";
import { AuthHeading, CodeStep, FormError, PasswordInput } from "@/components/auth/parts";
import { PROTECT_CONTAINER_ID } from "@/components/auth/protect";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { IS_MOCK } from "@/lib/env";

type Estado =
  | { tipo: "carregando" }
  | { tipo: "codigo"; erro?: string; enviando?: boolean }
  | { tipo: "senha"; erro?: string; enviando?: boolean }
  | { tipo: "erro"; mensagem: string };

const FALHA_PADRAO = "Não conseguimos concluir seu acesso com o Google. Tente novamente ou entre com e-mail e senha.";

// Destino do retorno do Google (redirectCallbackUrl). Conclui o login ou, se a conta ainda não
// existir, transfere o login para um cadastro (e vice-versa). Só faz sentido com Clerk (fora do mock).
function CallbackClerk() {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const clerk = useClerk();
  const router = useRouter();
  const navegarApos = useNavegarApos();
  const [estado, setEstado] = useState<Estado>({ tipo: "carregando" });
  const [senha, setSenha] = useState("");
  const [tentandoDeNovo, setTentandoDeNovo] = useState(false);
  const executou = useRef(false);
  const nav = navegarApos("/");

  /** Diagnóstico só no console; a tela mostra uma mensagem amigável. */
  const registrar = useCallback(
    (motivo: string, extra?: unknown) =>
      console.error("[sso-callback]", motivo, {
        login: signIn.status,
        cadastro: signUp.status,
        faltando: signUp.missingFields,
        naoVerificados: signUp.unverifiedFields,
        erroLogin: signIn.firstFactorVerification?.error,
        erroCadastro: signUp.verifications?.externalAccount?.error,
        extra,
      }),
    [signIn, signUp],
  );

  const falhar = useCallback(
    (motivo: string, erro?: unknown) => {
      registrar(motivo, erro);
      if (erro && jaConectado(erro)) {
        window.location.replace("/");
        return;
      }
      const mensagem = erro ? mensagemClerk(erro) : FALHA_PADRAO;
      setEstado({ tipo: "erro", mensagem: mensagem === ERRO_GENERICO ? FALHA_PADRAO : mensagem });
    },
    [registrar],
  );

  /** Aplica o resultado de um passo (login ou cadastro) na tela. */
  const aplicar = useCallback(
    (p: Passo, motivo: string) => {
      if (p.erro) {
        registrar(motivo, p.erro);
        setEstado({ tipo: "erro", mensagem: p.erro === ERRO_GENERICO ? FALHA_PADRAO : p.erro });
      } else if (p.proximo === "codigo") setEstado({ tipo: "codigo" });
      else if (p.proximo === "senha") setEstado({ tipo: "senha" });
      // Sem erro e sem próximo passo: finalize() já navegou; mantém o "Concluindo…".
    },
    [registrar],
  );

  useEffect(() => {
    if (executou.current) return;
    executou.current = true;

    const completo = (r: { status: string | null }) => r.status === "complete";

    (async () => {
      // Erro devolvido pelo Google/Clerk no retorno (ex.: acesso negado na tela do Google).
      const erroRetorno = signIn.firstFactorVerification?.error ?? signUp.verifications?.externalAccount?.error;
      if (erroRetorno && jaConectado(erroRetorno)) return window.location.replace("/");

      if (completo(signIn)) return aplicar(await continuarLogin(signIn, nav), "finalizar login");
      if (completo(signUp)) return aplicar(await continuarCadastro(signUp, nav, { enviarCodigo: false }), "finalizar cadastro");

      // Em transferências o Clerk também preenche `error` (ex.: external_account_not_found); só é falha se não houver transferência.
      if (erroRetorno && !signIn.isTransferable && !signUp.isTransferable) return falhar("erro no retorno do Google", erroRetorno);

      if (signUp.isTransferable) {
        // Começou em /cadastro, mas a conta Google já existe: vira login.
        const { error } = await signIn.create({ transfer: true });
        if (error) return falhar("transferir cadastro → login", error);
        return aplicar(await continuarLogin(signIn, nav), "login após transferência");
      }

      if (signIn.isTransferable) {
        // Começou em /entrar, mas ainda não há conta: vira cadastro.
        const { error } = await signUp.create({ transfer: true });
        if (error) return falhar("transferir login → cadastro", error);
        return aplicar(await continuarCadastro(signUp, nav, { enviarCodigo: true }), "cadastro após transferência");
      }

      // Cadastro iniciado pelo Google que voltou com pendências (ex.: verificação anti-robô).
      if (signUp.id && signUp.status === "missing_requirements")
        return aplicar(await continuarCadastro(signUp, nav, { enviarCodigo: true }), "cadastro pendente");

      // Login que voltou pedindo outro passo (2º fator, dispositivo novo, anti-robô).
      if (signIn.id && signIn.status && signIn.status !== "needs_identifier")
        return aplicar(await continuarLogin(signIn, nav), "login pendente");

      falhar("retorno sem tentativa reconhecível", erroRetorno);
    })().catch((e) => falhar("exceção", e));
  }, [signIn, signUp, nav, aplicar, falhar]);

  const tentarDeNovo = async () => {
    setTentandoDeNovo(true);
    try {
      const { error } = await signIn.sso({ strategy: "oauth_google", redirectUrl: "/", redirectCallbackUrl: "/sso-callback" });
      if (error) {
        falhar("tentar novamente", error);
        setTentandoDeNovo(false);
      }
    } catch (e) {
      falhar("tentar novamente (exceção)", e);
      setTentandoDeNovo(false);
    }
  };

  if (estado.tipo === "erro")
    return (
      <div className="text-center">
        <AuthHeading title="Não deu para entrar com o Google" subtitle={estado.mensagem} />
        <div className="space-y-3">
          <Button size="xl" variant="accent" className="w-full" onClick={tentarDeNovo} loading={tentandoDeNovo}>
            Tentar novamente
          </Button>
          <Link href="/entrar" className="inline-block text-sm font-medium text-ink underline underline-offset-2">
            Voltar para o login
          </Link>
        </div>
      </div>
    );

  if (estado.tipo === "codigo") {
    const enviar = async (fn: () => Promise<Passo>) => {
      setEstado({ tipo: "codigo", enviando: true });
      try {
        const p = await fn();
        if (p.erro) setEstado({ tipo: "codigo", erro: p.erro });
        else if (p.proximo === "senha") setEstado({ tipo: "senha" });
        else if (p.proximo !== "codigo") return; // finalize() navegou
        else setEstado({ tipo: "codigo" });
      } catch (e) {
        registrar("código (exceção)", e);
        setEstado({ tipo: "codigo", erro: mensagemClerk(e) });
      }
    };
    // O código pode ser do login (2º fator / dispositivo novo) ou do cadastro (confirmar e-mail).
    const doCadastro = !!signUp.id && signUp.status === "missing_requirements";
    return (
      <CodeStep
        email={(doCadastro ? signUp.emailAddress : signIn.identifier) ?? "seu e-mail"}
        erro={estado.erro}
        loading={estado.enviando}
        onSubmit={(code) =>
          enviar(async () => {
            if (doCadastro) {
              const { error } = await signUp.verifications.verifyEmailCode({ code });
              return error ? { erro: mensagemClerk(error) } : continuarCadastro(signUp, nav, { enviarCodigo: false });
            }
            const { error } = await signIn.mfa.verifyEmailCode({ code });
            return error ? { erro: mensagemClerk(error) } : continuarLogin(signIn, nav);
          })
        }
        onResend={() =>
          enviar(async () => {
            const { error } = doCadastro ? await signUp.verifications.sendEmailCode() : await signIn.mfa.sendEmailCode();
            return error ? { erro: mensagemClerk(error) } : { proximo: "codigo" };
          })
        }
        onBack={() => router.push("/entrar")}
      />
    );
  }

  if (estado.tipo === "senha")
    return (
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (estado.enviando) return;
          setEstado({ tipo: "senha", enviando: true });
          try {
            // A API "future" não aceita senha em update(); o recurso clássico aceita (PATCH /sign_ups).
            const atual = clerk.client?.signUp;
            if (!atual) throw new Error("sign-up ausente");
            const r = await atual.update({ password: senha });
            if (r.status === "complete" && r.createdSessionId) {
              await clerk.setActive({ session: r.createdSessionId, navigate: nav });
              return;
            }
            const p = await continuarCadastro(signUp, nav, { enviarCodigo: true });
            if (p.erro) setEstado({ tipo: "senha", erro: p.erro });
            else if (p.proximo === "codigo") setEstado({ tipo: "codigo" });
            else if (p.proximo === "senha") setEstado({ tipo: "senha", erro: "Não foi possível salvar a senha. Tente outra." });
          } catch (err) {
            registrar("criar senha", err);
            if (temCodigo(err, "session_exists")) return window.location.replace("/");
            setEstado({ tipo: "senha", erro: mensagemClerk(err) });
          }
        }}
      >
        <AuthHeading title="Crie uma senha" subtitle="Falta pouco: defina uma senha para concluir sua conta. Você continua podendo entrar com o Google." />
        <FormError>{estado.erro}</FormError>
        <Field label="Senha" htmlFor="senha">
          <PasswordInput id="senha" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </Field>
        <Button type="submit" size="xl" variant="accent" className="w-full" loading={estado.enviando} disabled={!senha}>
          Concluir cadastro
        </Button>
        <div id={PROTECT_CONTAINER_ID} />
      </form>
    );

  return (
    <div className="flex flex-col items-center gap-3 text-center text-ink-soft">
      <Loader2 className="size-6 animate-spin text-brand-600" aria-hidden />
      <p className="text-sm">Concluindo seu acesso…</p>
      <div id="clerk-captcha" />
      <div id={PROTECT_CONTAINER_ID} />
    </div>
  );
}

export default function SsoCallbackPage() {
  return IS_MOCK ? <p className="text-center text-sm text-ink-soft">Indisponível no modo mock.</p> : <CallbackClerk />;
}
