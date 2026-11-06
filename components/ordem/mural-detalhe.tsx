"use client";

import { FotosOrdem } from "@/components/ordem/fotos-ordem";
import { zodResolver } from "@hookform/resolvers/zod";
import { nomesCategorias } from "@/lib/perfil";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ErroConsulta, ErroEnvio } from "@/components/estado-erro";
import { EscolherArquivos, ListaArquivos } from "@/components/ordem/arquivos";
import { PropostaTag, UrgenciaTag } from "@/components/ordem/badges";
import { Mapa } from "@/components/mapa";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, SkeletonDetalhe } from "@/components/ui/card";
import { BarraAcao, ConfirmButton } from "@/components/ui/extras";
import { Field, Input, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { errosDeCampo } from "@/lib/api";
import { formatBRL, formatDataHora, formatDuracao, tempoRelativo } from "@/lib/format";
import { useOrdem } from "@/lib/queries";
import { cancelarProposta, enviarProposta } from "@/lib/services";
import { cn } from "@/lib/utils";

/** "1.850,50" -> 1850.5 */
const parseBRL = (v: string) => Number(v.replace(/\./g, "").replace(",", "."));

const schema = z.object({
  valor: z.string().refine((v) => parseBRL(v) > 0, "Informe o valor da proposta."),
  disponivelEm: z.string().min(1, "Informe quando você pode começar."),
  tempoExecucaoHoras: z.coerce.number().int().min(1, "Informe o tempo de execução em horas."),
  observacao: z.string().optional(),
});
type Dados = z.input<typeof schema>;

/** yyyy-MM-ddTHH:mm no fuso local, como o input datetime-local espera */
const paraInputLocal = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export function MuralDetalhe({ id }: { id: string }) {
  const consulta = useOrdem(id);
  const { data: c, isLoading } = consulta;
  const qc = useQueryClient();
  const router = useRouter();

  const propostaAtiva = c?.minhaProposta && c.minhaProposta.status !== "CANCELADA" ? c.minhaProposta : undefined;
  // Reprovada pelo aprovador do condomínio: não dá para editar nem reenviar nesta ordem de serviço.
  const reprovada = c?.minhaProposta?.status === "RECUSADA" ? c.minhaProposta : undefined;
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [erroArquivo, setErroArquivo] = useState<string>();
  // Com formulário na ordem, a proposta precisa de pelo menos um arquivo (novo ou já enviado).
  const exigeArquivo = !!c && c.formularios.length > 0 && !propostaAtiva?.arquivos.length;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Dados>({
    resolver: zodResolver(schema),
    values: propostaAtiva
      ? {
          valor: propostaAtiva.valor.toFixed(2).replace(".", ","),
          disponivelEm: paraInputLocal(propostaAtiva.disponivelEm),
          tempoExecucaoHoras: propostaAtiva.tempoExecucaoHoras,
          observacao: propostaAtiva.observacao ?? "",
        }
      : undefined,
  });

  const enviar = useMutation({
    mutationFn: (d: Dados) => {
      const v = schema.parse(d);
      return enviarProposta(id, { ...v, valor: parseBRL(v.valor), arquivos });
    },
    onSuccess: () => {
      setArquivos([]);
      qc.invalidateQueries({ queryKey: ["ordem", id] });
      qc.invalidateQueries({ queryKey: ["mural"] });
      qc.invalidateQueries({ queryKey: ["minhas-propostas"] });
      toast.sucesso(propostaAtiva ? "Proposta atualizada." : "Proposta enviada.");
      router.push("/mural");
    },
    onError: (e) => {
      for (const [campo, msg] of Object.entries(errosDeCampo(e)))
        if (campo in schema.shape) setError(campo as keyof Dados, { message: msg });
    },
    meta: { erroInline: true },
  });

  const cancelar = useMutation({
    mutationFn: () => cancelarProposta(id, propostaAtiva!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ordem", id] });
      qc.invalidateQueries({ queryKey: ["mural"] });
      qc.invalidateQueries({ queryKey: ["minhas-propostas"] });
    },
    meta: { sucesso: "Proposta cancelada." },
  });

  if (isLoading) return <SkeletonDetalhe />;

  if (!c)
    return (
      <ErroConsulta
        consulta={consulta}
        naoEncontrado="Ordem de serviço não encontrada"
        textoNaoEncontrado="Ela pode ter sido cancelada ou já não aceita propostas da sua área."
        voltar={{ href: "/mural", rotulo: "Voltar ao mural" }}
      />
    );

  const encerrado = c.status !== "ABERTO" || new Date(c.prazoPropostasAte) < new Date();
  const urgente = c.urgencia === "URGENTE";

  return (
    <>
      <Link href="/mural" className="mb-4 inline-flex h-9 items-center rounded-full bg-brand-100 px-3.5 text-sm font-medium text-ink hover:bg-brand-50">← Mural</Link>

      <header className="mb-6 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-sm text-ink-soft">#{c.numero}</span>
          <UrgenciaTag urgencia={c.urgencia} />
          {c.minhaProposta && <PropostaTag status={c.minhaProposta.status} />}
        </div>
        <h1 className="mt-3 max-w-3xl text-[1.65rem] leading-tight sm:text-4xl">{c.titulo}</h1>
        <p className={cn("mt-2 text-sm", urgente && !encerrado ? "font-medium text-urgent" : "text-ink-soft")}>
          {encerrado ? "O prazo para propostas já acabou." : <>Propostas até <span className="font-num">{formatDataHora(c.prazoPropostasAte)}</span> ({tempoRelativo(c.prazoPropostasAte)}).</>}
        </p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <Card className="order-first lg:sticky lg:top-6 lg:order-last">
          <CardHeader title={propostaAtiva ? "Sua proposta" : "Enviar proposta"} />
          <CardBody>
            {reprovada ? (
              <div className="space-y-2 text-sm">
                <p><strong>Sua proposta não foi aprovada.</strong> A administradora pode escolher outra proposta desta ordem de serviço.</p>
                {reprovada.motivoRecusa && <p className="text-ink-soft">Motivo informado: “{reprovada.motivoRecusa}”</p>}
              </div>
            ) : encerrado && !propostaAtiva ? (
              <p className="text-sm text-ink-soft">Esta ordem de serviço não recebe mais propostas.</p>
            ) : (
              <form
                id="form-proposta"
                onSubmit={handleSubmit((d) => {
                  if (exigeArquivo && arquivos.length === 0) return setErroArquivo("Anexe o formulário preenchido para enviar a proposta.");
                  enviar.mutate(d);
                })}
                noValidate
                className="space-y-3"
              >
                <ErroEnvio erro={enviar.error} />

                <Field box label="Valor (R$)" htmlFor="valor" required error={errors.valor?.message}>
                  <Input id="valor" inputMode="decimal" placeholder="0,00" disabled={encerrado} aria-invalid={!!errors.valor} className="font-num" {...register("valor")} />
                </Field>

                <Field
                  box
                  label="Quando você consegue começar?"
                  htmlFor="disponivelEm"
                  required
                  error={errors.disponivelEm?.message}
                  hint={urgente ? "Ordem de serviço urgente: diga com precisão a hora em que consegue chegar." : "Se estiver com a agenda cheia, informe a data real."}
                >
                  <Input id="disponivelEm" type="datetime-local" disabled={encerrado} aria-invalid={!!errors.disponivelEm} className="font-num" {...register("disponivelEm")} />
                </Field>

                <Field box label="Quanto tempo leva o serviço? (horas)" htmlFor="tempo" required error={errors.tempoExecucaoHoras?.message}>
                  <Input id="tempo" type="number" min={1} inputMode="numeric" disabled={encerrado} aria-invalid={!!errors.tempoExecucaoHoras} className="font-num" {...register("tempoExecucaoHoras")} />
                </Field>

                <Field box label="Observações" htmlFor="observacao">
                  <Textarea id="observacao" className="min-h-20" placeholder="Material incluso, garantia…" disabled={encerrado} {...register("observacao")} />
                </Field>

                {c.formularios.length > 0 && (
                  <div className="space-y-2.5 rounded-control border border-line p-3.5">
                    <p className="text-sm font-medium">
                      Formulário do condomínio <span className="text-urgent">*</span>
                    </p>
                    <p className="text-sm text-ink-soft">Baixe, preencha e anexe aqui. A proposta só é enviada com ele.</p>
                    <ListaArquivos anexos={c.formularios} />
                    {propostaAtiva && propostaAtiva.arquivos.length > 0 && (
                      <>
                        <p className="pt-1 text-xs font-medium text-ink-soft">Você já enviou</p>
                        <ListaArquivos anexos={propostaAtiva.arquivos} />
                      </>
                    )}
                    <EscolherArquivos
                      tipo="PROPOSTA"
                      arquivos={arquivos}
                      onChange={(a) => {
                        setArquivos(a);
                        setErroArquivo(undefined);
                      }}
                      max={5}
                      rotulo={propostaAtiva?.arquivos.length ? "Enviar outra versão" : "Anexar formulário preenchido"}
                      erro={erroArquivo}
                      disabled={encerrado}
                    />
                  </div>
                )}

                {!encerrado && (
                  <div className="hidden md:block">
                    <Button type="submit" size="lg" variant="accent" className="w-full" loading={enviar.isPending}>
                      {propostaAtiva ? "Atualizar proposta" : "Enviar proposta"}
                    </Button>
                  </div>
                )}

                {propostaAtiva && propostaAtiva.status === "ENVIADA" && (
                  <ConfirmButton
                    variant="dangerOutline"
                    className="w-full"
                    confirmTitle="Cancelar sua proposta?"
                    confirmText="Você poderá enviar outra enquanto o prazo estiver aberto."
                    confirmLabel="Sim, cancelar proposta"
                    onConfirm={() => cancelar.mutate()}
                    loading={cancelar.isPending}
                  >
                    Cancelar proposta
                  </ConfirmButton>
                )}
                {propostaAtiva && (
                  <p className="text-xs text-ink-soft">
                    Enviada: <span className="font-num">{formatBRL(propostaAtiva.valor)}</span> · <span className="font-num">{formatDuracao(propostaAtiva.tempoExecucaoHoras)}</span>
                  </p>
                )}
              </form>
            )}
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="O serviço" />
            <CardBody className="space-y-4">
              <p className="whitespace-pre-line leading-relaxed">{c.descricao}</p>
              <p className="text-sm text-ink-soft">{nomesCategorias(c)} · {c.condominio.bairro}, {c.condominio.cidade}</p>
              {c.exigeNotaFiscal && (
                <p className="rounded-control bg-brand-100 px-3.5 py-2.5 text-sm">
                  <strong>Exige nota fiscal.</strong> Se a sua proposta for aprovada, anexe a nota antes da conclusão do serviço.
                </p>
              )}
              <FotosOrdem fotos={c.fotos} />
            </CardBody>
          </Card>

          {c.localizacao && (
            <Card>
              <CardHeader title="Região" />
              <CardBody>
                <Mapa loc={c.localizacao} />
              </CardBody>
            </Card>
          )}
        </div>
      </div>

      {!encerrado && !reprovada && (
        <BarraAcao>
          <Button type="submit" form="form-proposta" size="xl" variant="accent" className="w-full" loading={enviar.isPending}>
            {propostaAtiva ? "Atualizar proposta" : "Enviar proposta"}
          </Button>
        </BarraAcao>
      )}
    </>
  );
}
