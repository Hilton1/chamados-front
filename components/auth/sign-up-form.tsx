"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useSignUpFlow, useRedirecionarSeConectado } from "@/components/auth/flows";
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

const schema = z.object({
  nome: z.string().trim().min(3, "Informe seu nome completo."),
  email: z.email("Informe um e-mail válido."),
  senha: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
});
type Dados = z.infer<typeof schema>;

export function SignUpForm() {
  const flow = useSignUpFlow();
  useRedirecionarSeConectado();
  const [etapa, setEtapa] = useState<"dados" | "codigo">("dados");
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
          setEtapa("dados");
        }}
      />
    );

  return (
    <>
      <AuthHeading
        title="Criar conta"
        subtitle="Síndico, fiscal ou zelador: use o e-mail que a administradora cadastrou. Prestador de serviço: crie a conta e complete o cadastro em seguida."
      />

      <GoogleButton
        label="Cadastrar com Google"
        loading={googleCarregando}
        onClick={google}
      />
      <OuDivider />

      <form onSubmit={handleSubmit((d) => executar(() => flow.criarConta(d)))} className="space-y-4" noValidate>
        <FormError link={link}>{erro}</FormError>
        <Field label="Nome completo" htmlFor="nome" error={errors.nome?.message}>
          <Input id="nome" autoComplete="name" aria-invalid={!!errors.nome} {...register("nome")} />
        </Field>
        <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" inputMode="email" aria-invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label="Senha" htmlFor="senha" hint="Mínimo de 8 caracteres." error={errors.senha?.message}>
          <PasswordInput id="senha" autoComplete="new-password" aria-invalid={!!errors.senha} {...register("senha")} />
        </Field>
        {/* Necessário para a verificação anti-bot do Clerk em fluxos customizados */}
        <div id="clerk-captcha" />
        <div id={PROTECT_CONTAINER_ID} />
        <Button type="submit" size="xl" variant="accent" className="w-full" loading={carregando}>
          Criar conta
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-medium text-ink underline underline-offset-2">
          Entrar
        </Link>
      </p>
    </>
  );
}
