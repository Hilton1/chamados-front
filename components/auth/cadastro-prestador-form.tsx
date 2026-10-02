"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { AuthHeading, FormError } from "@/components/auth/parts";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { formatDocumento, formatTelefone, telefoneParaE164 } from "@/lib/format";
import { listCategorias, cadastrarPrestador } from "@/lib/services";
import { cn } from "@/lib/utils";

const schema = z.object({
  razaoSocial: z.string().trim().min(3, "Informe o nome da empresa ou profissional."),
  documento: z.string().refine((v) => [11, 14].includes(v.replace(/\D/g, "").length), "Informe um CPF ou CNPJ válido."),
  telefoneWhatsapp: z.string().refine((v) => v.replace(/\D/g, "").length >= 10, "Informe um WhatsApp com DDD."),
  areaAtuacao: z.string().trim().min(2, "Informe a região onde atende."),
  categoriaIds: z.array(z.string()).min(1, "Escolha ao menos uma especialidade."),
  emiteNotaFiscal: z.boolean({ error: "Informe se você emite nota fiscal." }),
});
type Dados = z.input<typeof schema>;

export function CadastroPrestadorForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: categorias = [] } = useQuery({ queryKey: ["categorias"], queryFn: listCategorias });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<Dados>({ resolver: zodResolver(schema), defaultValues: { categoriaIds: [] } });

  const enviar = useMutation({
    mutationFn: (d: Dados) => {
      const v = schema.parse(d);
      return cadastrarPrestador({ ...v, telefoneWhatsapp: telefoneParaE164(v.telefoneWhatsapp), documento: v.documento.replace(/\D/g, "") });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });

  if (enviar.isSuccess)
    return (
      <div className="text-center">
        <h1 className="text-[1.9rem]">Cadastro enviado!</h1>
        <p className="mt-2 text-sm text-ink-soft">
          A administradora vai analisar seus dados. Assim que for aprovado, você poderá ver os chamados e enviar propostas.
        </p>
        <Button className="mt-6 w-full" size="lg" onClick={() => router.replace("/")}>Continuar</Button>
      </div>
    );

  const disponiveis = categorias.filter((c) => !c.interna);

  return (
    <>
      <AuthHeading title="Cadastro de prestador de serviço" subtitle="Só prestadores aprovados pela administradora enviam propostas. A análise costuma ser rápida." />
      <form onSubmit={handleSubmit((d) => enviar.mutate(d))} noValidate className="space-y-4">
        <FormError>{enviar.error?.message}</FormError>

        <Field label="Empresa ou profissional" htmlFor="razaoSocial" required error={errors.razaoSocial?.message}>
          <Input id="razaoSocial" autoComplete="organization" aria-invalid={!!errors.razaoSocial} {...register("razaoSocial")} />
        </Field>

        <Field label="CPF ou CNPJ" htmlFor="documento" required error={errors.documento?.message}>
          <Controller control={control} name="documento" render={({ field }) => (
            <Input id="documento" inputMode="numeric" value={field.value ?? ""} onChange={(e) => field.onChange(formatDocumento(e.target.value))} aria-invalid={!!errors.documento} />
          )} />
        </Field>

        <Field label="WhatsApp" htmlFor="telefoneWhatsapp" required error={errors.telefoneWhatsapp?.message} hint="É por aqui que o condomínio vai falar com você.">
          <Controller control={control} name="telefoneWhatsapp" render={({ field }) => (
            <Input id="telefoneWhatsapp" type="tel" inputMode="tel" autoComplete="tel" placeholder="(82) 99999-9999" value={field.value ?? ""} onChange={(e) => field.onChange(formatTelefone(e.target.value))} aria-invalid={!!errors.telefoneWhatsapp} />
          )} />
        </Field>

        <Field label="Região de atuação" htmlFor="areaAtuacao" required error={errors.areaAtuacao?.message}>
          <Input id="areaAtuacao" placeholder="Ex.: Maceió e região metropolitana" aria-invalid={!!errors.areaAtuacao} {...register("areaAtuacao")} />
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Especialidades <span className="text-urgent">*</span></legend>
          <Controller control={control} name="categoriaIds" render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {disponiveis.map((c) => {
                const on = field.value.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => field.onChange(on ? field.value.filter((x) => x !== c.id) : [...field.value, c.id])}
                    className={cn("h-10 rounded-full border px-4 text-sm font-medium transition-colors", on ? "border-ink bg-ink text-on-brand" : "border-ink/15 bg-surface text-ink hover:bg-brand-50")}
                  >
                    {c.nome}
                  </button>
                );
              })}
            </div>
          )} />
          {errors.categoriaIds && <p role="alert" className="mt-1.5 text-sm text-urgent">{errors.categoriaIds.message}</p>}
        </fieldset>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Emite nota fiscal? <span className="text-urgent">*</span></legend>
          <Controller control={control} name="emiteNotaFiscal" render={({ field }) => (
            <div className="grid grid-cols-2 gap-3" role="radiogroup">
              {([[true, "Sim"], [false, "Não"]] as const).map(([v, label]) => (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={field.value === v}
                  onClick={() => field.onChange(v)}
                  className={cn("h-11 rounded-full border text-sm font-medium transition-colors", field.value === v ? "border-ink bg-ink text-on-brand font-semibold" : "border-ink/15 hover:bg-brand-50")}
                >
                  {label}
                </button>
              ))}
            </div>
          )} />
          {errors.emiteNotaFiscal ? (
            <p role="alert" className="mt-1.5 text-sm text-urgent">{errors.emiteNotaFiscal.message}</p>
          ) : (
            <p className="mt-1.5 text-sm text-ink-soft">A administradora só aprova prestadores que emitem nota fiscal.</p>
          )}
        </fieldset>

        <Button type="submit" size="xl" variant="accent" className="w-full" loading={enviar.isPending}>Enviar cadastro</Button>
      </form>
    </>
  );
}
