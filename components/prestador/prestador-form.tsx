"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { ErroConsulta, ErroEnvio } from "@/components/estado-erro";
import { Button } from "@/components/ui/button";
import { ChipsMulti, SimNao } from "@/components/ui/escolha";
import { Field, Input } from "@/components/ui/field";
import { errosDeCampo } from "@/lib/api";
import { formatDocumento, formatTelefone, telefoneParaE164 } from "@/lib/format";
import { useCategorias } from "@/lib/queries";
import type { PrestadorInput } from "@/types";

/**
 * Formulário único do prestador de serviço, em três situações:
 * - `autocadastro`: o próprio prestador, depois de criar a conta (o e-mail vem da conta);
 * - `administradora`: cadastro/edição pela administradora (todos os campos);
 * - `meu-cadastro`: o prestador edita os próprios dados (CPF/CNPJ e e-mail ficam travados).
 */
export type ModoPrestadorForm = "autocadastro" | "administradora" | "meu-cadastro";

const schema = z.object({
  razaoSocial: z.string().trim().min(3, "Informe o nome da empresa ou profissional."),
  documento: z.string().refine((v) => [11, 14].includes(v.replace(/\D/g, "").length), "Informe um CPF ou CNPJ válido."),
  nomeContato: z.string().trim().min(3, "Informe o nome de quem atende."),
  email: z.string().trim(),
  telefoneWhatsapp: z.string().refine((v) => [10, 11].includes(v.replace(/\D/g, "").replace(/^55/, "").length), "Informe um celular com DDD."),
  areaAtuacao: z.string().trim().min(2, "Informe a região onde atende."),
  categoriaIds: z.array(z.string()).min(1, "Escolha ao menos um tipo de serviço."),
  emiteNotaFiscal: z.boolean({ error: "Informe se emite nota fiscal." }),
});
type Dados = z.input<typeof schema>;

export function PrestadorForm({
  modo,
  inicial,
  emailDaConta,
  onSalvar,
  salvando,
  erro,
  rotuloSalvar,
}: {
  modo: ModoPrestadorForm;
  inicial?: Partial<PrestadorInput>;
  emailDaConta?: string;
  onSalvar: (v: PrestadorInput) => void;
  salvando?: boolean;
  /** Erro do envio (texto ou o próprio erro da API, que também marca os campos que ela apontar). */
  erro?: unknown;
  rotuloSalvar: string;
}) {
  const consultaCategorias = useCategorias();
  const categorias = consultaCategorias.data ?? [];
  const disponiveis = categorias.filter((c) => !c.interna);
  const travado = modo === "meu-cadastro";

  const exigeEmail = modo === "administradora";
  const resolver = zodResolver(
    exigeEmail ? schema.extend({ email: z.email("Informe um e-mail válido.") }) : schema,
  );

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<Dados>({
    resolver,
    defaultValues: {
      razaoSocial: inicial?.razaoSocial ?? "",
      documento: inicial?.documento ? formatDocumento(inicial.documento) : "",
      nomeContato: inicial?.nomeContato ?? "",
      email: inicial?.email ?? emailDaConta ?? "",
      telefoneWhatsapp: inicial?.telefoneWhatsapp ? formatTelefone(inicial.telefoneWhatsapp) : "",
      areaAtuacao: inicial?.areaAtuacao ?? "",
      categoriaIds: inicial?.categoriaIds ?? [],
      emiteNotaFiscal: inicial?.emiteNotaFiscal,
    },
  });

  // Campos apontados pela API (ex.: CPF/CNPJ inválido) aparecem no próprio campo; o que foi digitado fica.
  useEffect(() => {
    for (const [campo, msg] of Object.entries(errosDeCampo(erro)))
      if (campo in schema.shape) setError(campo as keyof Dados, { message: msg });
  }, [erro, setError]);

  const enviar = (d: Dados) => {
    const v = schema.parse({ ...d, email: d.email || emailDaConta || "" });
    onSalvar({
      ...v,
      email: v.email.toLowerCase(),
      documento: v.documento.replace(/\D/g, ""),
      telefoneWhatsapp: telefoneParaE164(v.telefoneWhatsapp),
    });
  };

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-4">
      <ErroEnvio erro={erro} />

      <Field label="Empresa ou profissional" htmlFor="razaoSocial" required error={errors.razaoSocial?.message}>
        <Input id="razaoSocial" autoComplete="organization" aria-invalid={!!errors.razaoSocial} {...register("razaoSocial")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CPF ou CNPJ" htmlFor="documento" required error={errors.documento?.message} hint={travado ? "Para mudar, fale com a administradora." : undefined}>
          <Controller control={control} name="documento" render={({ field }) => (
            <Input id="documento" inputMode="numeric" disabled={travado} value={field.value ?? ""} onChange={(e) => field.onChange(formatDocumento(e.target.value))} aria-invalid={!!errors.documento} />
          )} />
        </Field>
        <Field label="Nome de quem atende" htmlFor="nomeContato" required error={errors.nomeContato?.message}>
          <Input id="nomeContato" autoComplete="name" aria-invalid={!!errors.nomeContato} {...register("nomeContato")} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="WhatsApp (celular)"
          htmlFor="telefoneWhatsapp"
          required
          error={errors.telefoneWhatsapp?.message}
          hint="É por aqui que o condomínio fala com o prestador depois da aprovação."
        >
          <Controller control={control} name="telefoneWhatsapp" render={({ field }) => (
            <Input id="telefoneWhatsapp" type="tel" inputMode="tel" autoComplete="tel" placeholder="(82) 99999-9999" value={field.value ?? ""} onChange={(e) => field.onChange(formatTelefone(e.target.value))} aria-invalid={!!errors.telefoneWhatsapp} />
          )} />
        </Field>
        {modo !== "autocadastro" && (
          <Field
            label="E-mail"
            htmlFor="email"
            required={exigeEmail}
            error={errors.email?.message}
            hint={travado ? "É o e-mail da sua conta." : "O prestador entra no sistema com este e-mail (ele recebe o convite)."}
          >
            <Input id="email" type="email" autoComplete="email" disabled={travado} aria-invalid={!!errors.email} {...register("email")} />
          </Field>
        )}
      </div>

      <Field label="Região de atuação" htmlFor="areaAtuacao" required error={errors.areaAtuacao?.message}>
        <Input id="areaAtuacao" placeholder="Ex.: Maceió e região metropolitana" aria-invalid={!!errors.areaAtuacao} {...register("areaAtuacao")} />
      </Field>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Tipos de serviço que atende <span className="text-urgent">*</span></legend>
        {consultaCategorias.isError && <ErroConsulta compacto consulta={consultaCategorias} className="mb-2" />}
        <Controller control={control} name="categoriaIds" render={({ field }) => (
          <ChipsMulti rotulo="Tipos de serviço" opcoes={disponiveis} valor={field.value} onChange={field.onChange} />
        )} />
        {errors.categoriaIds ? (
          <p role="alert" className="mt-1.5 text-sm text-urgent">{errors.categoriaIds.message}</p>
        ) : (
          <p className="mt-1.5 text-sm text-ink-soft">O mural mostra as ordens de serviço destes tipos.</p>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Emite nota fiscal? <span className="text-urgent">*</span></legend>
        <Controller control={control} name="emiteNotaFiscal" render={({ field }) => <SimNao valor={field.value} onChange={field.onChange} />} />
        {errors.emiteNotaFiscal ? (
          <p role="alert" className="mt-1.5 text-sm text-urgent">{errors.emiteNotaFiscal.message}</p>
        ) : (
          <p className="mt-1.5 text-sm text-ink-soft">A administradora só aprova prestadores que emitem nota fiscal.</p>
        )}
      </fieldset>

      <Button type="submit" size="xl" variant="accent" className="w-full sm:w-auto" loading={salvando}>
        {rotuloSalvar}
      </Button>
    </form>
  );
}
