"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useSignInFlow, useRedirecionarSeConectado } from "@/components/auth/flows";
import {
  AuthHeading,
  CodeStep,
  FormError,
  GoogleButton,
  OuDivider,
  PasswordInput,
  type FlowResult,
} from "@/components/auth/parts";
import { PROTECT_CONTAINER_ID } from "@/components/auth/protect";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { IS_DEMO } from "@/lib/env";

const schema = z.object({
  email: z.email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe sua senha."),
});
type Dados = z.infer<typeof schema>;

export function SignInForm() {
  const flow = useSignInFlow();
  useRedirecionarSeConectado();
  const [etapa, setEtapa] = useState<"credenciais" | "codigo">("credenciais");
  const [erro, setErro] = useState<string>();
  const [link, setLink] = useState<FlowResult["link"]>();
  const [carregando, setCarregando] = useState(false);
  const [googleCarregando, setGoogleCarregando] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<Dados>({ resolver: zodResolver(schema) });

  function mostrar(r: FlowResult) {
    setErro(r.erro);
    setLink(r.erro ? r.link : undefined);
  }

  async function executar(fn: () => Promise<FlowResult>) {
    if (carregando) return;
    mostrar({});
    setCarregando(true);
    try {
      const r = await fn();
      mostrar(r);
      if (r.proximo === "codigo") setEtapa("codigo");
    } catch (e) {
      console.error("[auth]", e);
      mostrar({ erro: "Não foi possível concluir. Tente novamente." });
    } finally {
      setCarregando(false);
    }
  }

  async function google() {
    mostrar({});
    setGoogleCarregando(true);
    try {
      const r = await flow.google();
      // Sucesso = o navegador vai para o Google; só voltamos o botão ao normal se houver erro.
      if (r.erro) {
        mostrar(r);
        setGoogleCarregando(false);
      }
    } catch (e) {
      console.error("[auth] google", e);
      mostrar({ erro: "Não foi possível abrir o login do Google. Tente novamente." });
      setGoogleCarregando(false);
    }
  }

  if (etapa === "codigo")
    return (
      <CodeStep
        email={getValues("email")}
        erro={erro}
        link={link}
        loading={carregando}
        onSubmit={(c) => executar(() => flow.verificarCodigo(c))}
        onResend={() => executar(() => flow.reenviarCodigo())}
        onBack={() => {
          mostrar({});
          setEtapa("credenciais");
        }}
      />
    );

  return (
    <>
      <AuthHeading title="Entrar" subtitle="Use seu e-mail e senha, ou entre com a conta Google." />

      {IS_DEMO && (
        <p className="mb-5 rounded-control bg-accent-soft px-3.5 py-2.5 text-sm">
          Demonstração: entre com qualquer e-mail e senha, ou toque em “Continuar com Google”.
        </p>
      )}

      <GoogleButton
        loading={googleCarregando}
        onClick={google}
      />
      <OuDivider />

      <form onSubmit={handleSubmit((d) => executar(() => flow.entrar(d.email, d.senha)))} className="space-y-4" noValidate>
        <FormError link={link}>{erro}</FormError>
        <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="voce@exemplo.com" aria-invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label="Senha" htmlFor="senha" error={errors.senha?.message}>
          <PasswordInput id="senha" autoComplete="current-password" aria-invalid={!!errors.senha} {...register("senha")} />
        </Field>
        <div className="-mt-1 text-right text-sm">
          <Link href="/entrar/esqueci-senha" className="text-ink-soft underline underline-offset-2 hover:text-ink">
            Esqueci minha senha
          </Link>
        </div>
        {/* Verificações anti-robô do Clerk (CAPTCHA e Protect) em fluxos customizados */}
        <div id="clerk-captcha" />
        <div id={PROTECT_CONTAINER_ID} />
        <Button type="submit" size="xl" variant="accent" className="w-full" loading={carregando}>
          Entrar
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-ink underline underline-offset-2">
          Criar conta
        </Link>
      </p>
    </>
  );
}
