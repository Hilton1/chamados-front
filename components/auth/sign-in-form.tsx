"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useSignInFlow } from "@/components/auth/flows";
import {
  AuthHeading,
  CodeStep,
  FormError,
  GoogleButton,
  OuDivider,
  PasswordInput,
  type FlowResult,
} from "@/components/auth/parts";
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
  const [etapa, setEtapa] = useState<"credenciais" | "codigo">("credenciais");
  const [erro, setErro] = useState<string>();
  const [carregando, setCarregando] = useState(false);
  const [googleCarregando, setGoogleCarregando] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<Dados>({ resolver: zodResolver(schema) });

  async function executar(fn: () => Promise<FlowResult>) {
    setErro(undefined);
    setCarregando(true);
    try {
      const r = await fn();
      if (r.erro) setErro(r.erro);
      if (r.proximo === "codigo") setEtapa("codigo");
    } finally {
      setCarregando(false);
    }
  }

  if (etapa === "codigo")
    return (
      <CodeStep
        email={getValues("email")}
        erro={erro}
        loading={carregando}
        onSubmit={(c) => executar(() => flow.verificarCodigo(c))}
        onResend={() => executar(() => flow.reenviarCodigo())}
        onBack={() => {
          setErro(undefined);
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
        onClick={async () => {
          setErro(undefined);
          setGoogleCarregando(true);
          const r = await flow.google();
          if (r.erro) setErro(r.erro);
          setGoogleCarregando(false);
        }}
      />
      <OuDivider />

      <form onSubmit={handleSubmit((d) => executar(() => flow.entrar(d.email, d.senha)))} className="space-y-4" noValidate>
        <FormError>{erro}</FormError>
        <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="voce@exemplo.com" aria-invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label="Senha" htmlFor="senha" error={errors.senha?.message}>
          <PasswordInput id="senha" autoComplete="current-password" aria-invalid={!!errors.senha} {...register("senha")} />
        </Field>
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
