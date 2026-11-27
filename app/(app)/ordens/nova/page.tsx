"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bug, Camera, Check, Droplets, Hammer, Monitor, Sparkles, Trees, Waves, Wrench, X, Zap, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useMe } from "@/components/app-shell/me-gate";
import { EscolherArquivos } from "@/components/ordem/arquivos";
import { ErroConsulta, ErroEnvio } from "@/components/estado-erro";
import { Mapa } from "@/components/mapa";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { SimNao } from "@/components/ui/escolha";
import { BarraAcao } from "@/components/ui/extras";
import { toast } from "@/components/ui/toast";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { errosDeCampo, mensagemErro } from "@/lib/api";
import { validarArquivo } from "@/lib/arquivos";
import { comprimirImagens } from "@/lib/imagem";
import { categoriasPermitidas, podeAbrirOrdem, podeAnexarFormulario } from "@/lib/perfil";
import { useCategorias } from "@/lib/queries";
import { createOrdem } from "@/lib/services";
import { cn } from "@/lib/utils";

const MAX_FOTOS = 6;

// Ícone pelo slug; tipos novos cadastrados pela administradora usam a chave inglesa.
const ICONE: Record<string, LucideIcon> = { eletrica: Zap, hidraulica: Droplets, limpeza: Sparkles, infraestrutura: Hammer, ti: Monitor, piscina: Waves, jardinagem: Trees, dedetizacao: Bug };

const schema = z.object({
  condominioId: z.string().min(1, "Selecione o condomínio."),
  categoriaIds: z.array(z.string()).min(1, "Escolha ao menos um tipo de serviço."),
  exigeNotaFiscal: z.boolean(),
  titulo: z.string().trim().min(5, "Diga qual é o serviço (mín. 5 letras)."),
  local: z.string().trim().min(2, "Informe o local."),
  descricao: z.string().trim().min(10, "Conte um pouco mais (mín. 10 letras)."),
  urgencia: z.enum(["NORMAL", "URGENTE"]),
  prazoUrgenteHoras: z.coerce.number().optional(),
});
type Dados = z.input<typeof schema>;

const PASSO_1 = ["categoriaIds", "titulo", "descricao", "urgencia"] as const;

export default function NovoOrdemPage() {
  const me = useMe();
  const router = useRouter();
  const qc = useQueryClient();
  const consultaCategorias = useCategorias();
  const todas = consultaCategorias.data ?? [];
  const categorias = categoriasPermitidas(me.perfil, todas);

  const [passo, setPasso] = useState<1 | 2>(1);
  const [fotos, setFotos] = useState<File[]>([]);
  const [preparandoFotos, setPreparandoFotos] = useState(false);
  const [formularios, setFormularios] = useState<File[]>([]);
  const [erroFotos, setErroFotos] = useState<string>();
  const previews = useMemo(() => fotos.map((f) => URL.createObjectURL(f)), [fotos]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const {
    register,
    handleSubmit,
    control,
    trigger,
    setError,
    formState: { errors },
  } = useForm<Dados>({
    resolver: zodResolver(schema),
    defaultValues: {
      condominioId: me.condominios.length === 1 ? me.condominios[0].id : "",
      urgencia: "NORMAL",
      prazoUrgenteHoras: 2,
      categoriaIds: [],
      exigeNotaFiscal: true,
    },
  });
  const urgencia = useWatch({ control, name: "urgencia" });
  const condominioId = useWatch({ control, name: "condominioId" });
  const condominio = me.condominios.find((c) => c.id === condominioId);

  const criar = useMutation({
    mutationFn: (d: Dados) => createOrdem({ ...schema.parse(d), fotos, formularios }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ["ordens"] });
      if (c.anexosNaoEnviados) {
        const n = c.anexosNaoEnviados.total;
        toast.erro(
          `A ordem de serviço foi aberta, mas ${n === 1 ? "1 arquivo não foi enviado" : `${n} arquivos não foram enviados`}. ${mensagemErro(c.anexosNaoEnviados.erro)}`,
        );
      } else toast.sucesso("Ordem de serviço aberta.");
      router.push(`/ordens/${c.id}`);
    },
    onError: (e) => {
      // Erros de campo vindos da API vão para os campos; a mensagem geral fica no topo do formulário.
      for (const [campo, msg] of Object.entries(errosDeCampo(e)))
        if (campo in schema.shape) setError(campo as keyof Dados, { message: msg });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    meta: { erroInline: true },
  });

  async function adicionarFotos(lista: File[]) {
    if (lista.length === 0) return;
    setPreparandoFotos(true);
    const escolhidas = await comprimirImagens(lista);
    setPreparandoFotos(false);
    const problemas: string[] = [];
    const validas: File[] = [];
    for (const f of escolhidas) {
      const problema = validarArquivo(f, "ABERTURA");
      if (problema) problemas.push(problema);
      else validas.push(f);
    }
    const sobra = fotos.length + validas.length - MAX_FOTOS;
    if (sobra > 0) problemas.push(`Dá para anexar até ${MAX_FOTOS} fotos; ${sobra === 1 ? "1 ficou" : `${sobra} ficaram`} de fora.`);
    setErroFotos(problemas.length ? problemas.join(" ") : undefined);
    setFotos((atual) => [...atual, ...validas].slice(0, MAX_FOTOS));
  }

  async function avancar() {
    if (await trigger([...PASSO_1])) {
      setPasso(2);
      window.scrollTo({ top: 0 });
    }
  }

  if (!podeAbrirOrdem(me.perfil)) return null;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        eyebrow={`Passo ${passo} de 2`}
        title={passo === 1 ? "O que aconteceu?" : "Onde fica, fotos e anexos"}
        description={passo === 1 ? "Quanto mais claro, mais rápido chegam as propostas." : "A foto é opcional, mas o prestador acha o problema bem mais rápido."}
      />
      <div className="mb-6 flex gap-1.5" aria-hidden>
        {[1, 2].map((n) => <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= passo ? "bg-ink" : "bg-line")} />)}
      </div>

      <form id="form-ordem" onSubmit={handleSubmit((d) => criar.mutate(d))} noValidate className="space-y-6">
        <ErroEnvio erro={criar.error} />

        <div className={cn("space-y-6", passo !== 1 && "hidden")}>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Tipos de serviço <span className="text-urgent">*</span></legend>
            <p className="mb-2.5 text-sm text-ink-soft">Marque todos que a ordem de serviço envolve. Prestadores de qualquer um deles veem a ordem de serviço no mural.</p>
            {consultaCategorias.isError && (
              <ErroConsulta compacto consulta={consultaCategorias} className="mb-2.5" />
            )}
            <Controller
              control={control}
              name="categoriaIds"
              render={({ field }) => (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="group" aria-label="Tipos de serviço">
                  {categorias.map((c) => {
                    const Icone = ICONE[c.slug] ?? Wrench;
                    const on = field.value.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => field.onChange(on ? field.value.filter((x) => x !== c.id) : [...field.value, c.id])}
                        className={cn(
                          "relative flex items-center gap-3 rounded-card border bg-surface p-3.5 text-left transition-colors",
                          on ? "border-ink ring-2 ring-ink/10" : "border-ink/10 hover:bg-brand-50",
                        )}
                      >
                        <span className={cn("grid size-9 shrink-0 place-items-center rounded-control", on ? "bg-accent text-ink" : "bg-brand-100 text-ink")}>
                          <Icone className="size-[18px]" aria-hidden />
                        </span>
                        <span className="text-sm font-medium leading-tight">{c.nome}</span>
                        {on && <Check className="absolute right-2.5 top-2.5 size-4" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              )}
            />
            {errors.categoriaIds && <p role="alert" className="mt-2 text-sm text-urgent">{errors.categoriaIds.message}</p>}
            {me.perfil === "ZELADOR" && <p className="mt-2 text-sm text-ink-soft">O zelador abre ordens de serviço só dos tipos liberados pela administradora (ex.: limpeza).</p>}
          </fieldset>

          <div className="space-y-3">
            <Field box label="Resumo" htmlFor="titulo" required error={errors.titulo?.message}>
              <Input id="titulo" placeholder="Ex.: Vazamento na garagem do bloco B" aria-invalid={!!errors.titulo} {...register("titulo")} />
            </Field>
            <Field box label="Conte o que está acontecendo" htmlFor="descricao" required error={errors.descricao?.message}>
              <Textarea id="descricao" placeholder="Desde quando? Tem risco para os moradores?" aria-invalid={!!errors.descricao} {...register("descricao")} />
            </Field>
          </div>

          <fieldset>
            <legend className="mb-2.5 text-sm font-medium">Precisa ser resolvido quando?</legend>
            <Controller
              control={control}
              name="urgencia"
              render={({ field }) => (
                <div className="flex rounded-full bg-brand-100 p-1" role="radiogroup">
                  {([["NORMAL", "Pode esperar"], ["URGENTE", "Urgente"]] as const).map(([valor, rotulo]) => {
                    const on = field.value === valor;
                    return (
                      <button
                        key={valor}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => field.onChange(valor)}
                        className={cn(
                          "h-11 flex-1 rounded-full text-sm font-medium transition-colors",
                          on ? (valor === "URGENTE" ? "bg-urgent text-white" : "bg-surface text-ink shadow-sm") : "text-ink-soft",
                        )}
                      >
                        {rotulo}
                      </button>
                    );
                  })}
                </div>
              )}
            />
            <p className="mt-2 text-sm text-ink-soft">
              {urgencia === "URGENTE"
                ? "Atendimento imediato. Ex.: cano estourado, quadro elétrico desarmando."
                : "Recebe propostas por até 48 horas. Ex.: lâmpada queimada."}
            </p>
          </fieldset>

          {urgencia === "URGENTE" && (
            <Field box label="Receber propostas por quanto tempo?" htmlFor="prazo" hint="Depois desse prazo a ordem de serviço deixa de aceitar propostas.">
              <Select id="prazo" {...register("prazoUrgenteHoras")}>
                {[1, 2, 4, 8].map((h) => <option key={h} value={h}>{h} {h === 1 ? "hora" : "horas"}</option>)}
              </Select>
            </Field>
          )}

          <div className="hidden md:block">
            <Button type="button" size="lg" variant="accent" onClick={avancar}>Continuar</Button>
          </div>
        </div>

        <div className={cn("space-y-6", passo !== 2 && "hidden")}>
          {me.condominios.length > 1 && (
            <Field box label="Condomínio" htmlFor="condominioId" required error={errors.condominioId?.message}>
              <Select id="condominioId" aria-invalid={!!errors.condominioId} {...register("condominioId")}>
                <option value="">Escolha…</option>
                {me.condominios.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </Select>
            </Field>
          )}

          <Field box label="Local dentro do condomínio" htmlFor="local" required error={errors.local?.message} hint="Bloco, andar, unidade ou área comum.">
            <Input id="local" placeholder="Ex.: Torre B, hall térreo" aria-invalid={!!errors.local} {...register("local")} />
          </Field>

          {condominio && (
            <div>
              <p className="mb-2.5 text-sm font-medium">Endereço do condomínio</p>
              <Mapa semAcoes loc={{ precisao: "EXATA", latitude: condominio.latitude, longitude: condominio.longitude, endereco: `${condominio.endereco} — ${condominio.bairro}, ${condominio.cidade}` }} />
            </div>
          )}

          <div>
            <p className="mb-2.5 text-sm font-medium">Fotos <span className="font-normal text-ink-soft">(opcional)</span></p>
            <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-card border border-dashed border-ink/30 bg-surface px-4 py-6 text-center transition-colors hover:bg-brand-50">
              <span className="grid size-10 place-items-center rounded-full bg-accent text-ink"><Camera className="size-5" aria-hidden /></span>
              <span className="text-[15px] font-medium">{preparandoFotos ? "Preparando fotos…" : "Tirar ou escolher foto"}</span>
              <span className="text-xs text-ink-soft">JPG ou PNG, máx. {MAX_FOTOS}. Fotos grandes são reduzidas automaticamente.</span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                multiple
                capture="environment"
                disabled={preparandoFotos}
                className="sr-only"
                onChange={(e) => { const l = e.target.files ? Array.from(e.target.files) : []; e.target.value = ""; void adicionarFotos(l); }}
              />
            </label>
            {erroFotos && <p role="alert" className="mt-2 text-sm text-urgent">{erroFotos}</p>}

            {previews.length > 0 && (
              <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {previews.map((src, i) => (
                  <li key={src} className="relative aspect-square overflow-hidden rounded-control border border-line bg-canvas">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Foto ${i + 1}`} className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setErroFotos(undefined);
                        setFotos((f) => f.filter((_, j) => j !== i));
                      }}
                      aria-label={`Remover foto ${i + 1}`}
                      className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-ink/75 text-white"
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <fieldset>
            <legend className="mb-1 text-sm font-medium">Exigir nota fiscal do prestador?</legend>
            <p className="mb-2.5 text-sm text-ink-soft">
              Se sim, o prestador aprovado precisa anexar a nota fiscal, e a ordem de serviço só pode ser concluída depois disso.
            </p>
            <Controller control={control} name="exigeNotaFiscal" render={({ field }) => (
              <SimNao valor={field.value} onChange={field.onChange} rotulos={["Sim, exigir nota", "Não precisa"]} />
            )} />
          </fieldset>

          {podeAnexarFormulario(me.perfil) && (
            <div>
              <p className="mb-1 text-sm font-medium">Formulário para o prestador <span className="font-normal text-ink-soft">(opcional)</span></p>
              <p className="mb-2.5 text-sm text-ink-soft">
                Ex.: ficha de vistoria ou planilha de orçamento. O prestador baixa, preenche e só consegue enviar a proposta com ele anexado.
              </p>
              <EscolherArquivos
                tipo="FORMULARIO"
                arquivos={formularios}
                onChange={setFormularios}
                max={3}
                rotulo="Anexar formulário"
                dica="PDF, Word (.docx) ou Excel (.xlsx), até 5 MB cada (máx. 3)."
              />
            </div>
          )}

          <div className="hidden justify-between md:flex">
            <Button type="button" variant="ghost" size="lg" onClick={() => setPasso(1)}>Voltar</Button>
            <Button type="submit" size="lg" variant="accent" loading={criar.isPending}>Abrir ordem</Button>
          </div>
        </div>
      </form>

      {/* Ação principal fixa no celular */}
      <BarraAcao>
        {passo === 1 ? (
          <Button type="button" size="xl" variant="accent" className="w-full" onClick={avancar}>Continuar</Button>
        ) : (
          <div className="flex gap-2">
            <Button type="button" size="xl" variant="secondary" onClick={() => setPasso(1)}>Voltar</Button>
            <Button type="submit" form="form-ordem" size="xl" variant="accent" className="flex-1" loading={criar.isPending}>Abrir ordem</Button>
          </div>
        )}
      </BarraAcao>

      <p className="mt-8 text-center text-sm text-ink-soft">
        <Link href="/ordens" className="underline underline-offset-2">Cancelar e voltar</Link>
      </p>
    </div>
  );
}
