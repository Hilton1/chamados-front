"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRecuperarSenhaFlow, useRedirecionarSeConectado } from "@/components/auth/flows";
import { AuthHeading, CodeStep, FormError, PasswordInput, type FlowResult } from "@/components/auth/parts";
import { PROTECT_CONTAINER_ID } from "@/components/auth/protect";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

const schemaEmail = z.object({ email: z.email("Informe um e-mail válido.") });
const schemaSenha = z
  .object({
    senha: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
    confirmacao: z.string(),
  })
  .refine((d) => d.senha === d.confirmacao, { message: "As senhas não são iguais.", path: ["confirmacao"] });

type Etapa = "email" | "codigo" | "senha";

/** "Esqueci minha senha": código de 6 dígitos por e-mail (Clerk) → nova senha → entra. */
export function RecuperarSenhaForm() {
  const flow = useRecuperarSenhaFlow();
  useRedirecionarSeConectado();
  const [etapa, setEtapa] = useState<Etapa>("email");
  const [erro, setErro] = useState<string>();
  const [link, setLink] = useState<FlowResult["link"]>();
  const [carregando, setCarregando] = useState(false);

  const formEmail = useForm<z.infer<typeof schemaEmail>>({ resolver: zodResolver(schemaEmail) });
  const formSenha = useForm<z.infer<typeof schemaSenha>>({ resolver: zodResolver(schemaSenha) });

  async function executar(fn: () => Promise<FlowResult>, depois?: Etapa) {
    if (carregando) return;
    setErro(undefined);
    setLink(undefined);
    setCarregando(true);
    try {
      const r = await fn();
      setErro(r.erro);
      setLink(r.erro ? r.link : undefined);
      if (!r.erro && depois) setEtapa(depois);
    } catch (e) {
      console.error("[auth] recuperar senha", e);
      setErro("Não foi possível concluir. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  if (etapa === "codigo")
    return (
      <CodeStep
        email={formEmail.getValues("email")}
        erro={erro}
        link={link}
        loading={carregando}
        onSubmit={(c) => executar(() => flow.verificarCodigo(c), "senha")}
        onResend={() => executar(() => flow.reenviarCodigo())}
        onBack={() => {
          setErro(undefined);
          setEtapa("email");
        }}
      />
    );

  if (etapa === "senha") {
    const { register, handleSubmit, formState } = formSenha;
    return (
      <>
        <AuthHeading title="Crie uma nova senha" subtitle="Depois de salvar, você já entra no CondoCheck." />
        <form onSubmit={handleSubmit((d) => executar(() => flow.novaSenha(d.senha)))} className="space-y-4" noValidate>
          <FormError link={link}>{erro}</FormError>
          <Field label="Nova senha" htmlFor="senha" hint="Mínimo de 8 caracteres." error={formState.errors.senha?.message}>
            <PasswordInput id="senha" autoComplete="new-password" aria-invalid={!!formState.errors.senha} {...register("senha")} />
          </Field>
          <Field label="Repita a nova senha" htmlFor="confirmacao" error={formState.errors.confirmacao?.message}>
            <PasswordInput id="confirmacao" autoComplete="new-password" aria-invalid={!!formState.errors.confirmacao} {...register("confirmacao")} />
          </Field>
          <div id="clerk-captcha" />
          <div id={PROTECT_CONTAINER_ID} />
          <Button type="submit" size="xl" variant="accent" className="w-full" loading={carregando}>
            Salvar e entrar
          </Button>
        </form>
      </>
    );
  }

  const { register, handleSubmit, formState } = formEmail;
  return (
    <>
      <AuthHeading title="Esqueci minha senha" subtitle="Informe o e-mail da sua conta. Vamos enviar um código para você criar uma senha nova." />
      <form onSubmit={handleSubmit((d) => executar(() => flow.enviarCodigo(d.email), "codigo"))} className="space-y-4" noValidate>
        <FormError link={link}>{erro}</FormError>
        <Field label="E-mail" htmlFor="email" error={formState.errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="voce@exemplo.com" aria-invalid={!!formState.errors.email} {...register("email")} />
        </Field>
        <div id="clerk-captcha" />
        <div id={PROTECT_CONTAINER_ID} />
        <Button type="submit" size="xl" variant="accent" className="w-full" loading={carregando}>
          Enviar código
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-soft">
        Lembrou a senha?{" "}
        <Link href="/entrar" className="font-medium text-ink underline underline-offset-2">
          Voltar para entrar
        </Link>
      </p>
    </>
  );
}
