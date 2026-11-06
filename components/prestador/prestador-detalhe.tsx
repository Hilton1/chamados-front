"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useMe } from "@/components/app-shell/me-gate";
import { SeloPrestador } from "@/components/prestador/selo-prestador";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader, SkeletonDetalhe } from "@/components/ui/card";
import { Convite } from "@/components/ui/convite";
import { ConfirmButton } from "@/components/ui/extras";
import { Textarea } from "@/components/ui/field";
import { ErroConsulta } from "@/components/estado-erro";
import { linkWhatsapp } from "@/lib/convite";
import { formatData, formatDocumento, formatMesAno, formatTelefone } from "@/lib/format";
import { usePrestador, useTodasCategorias } from "@/lib/queries";
import { aprovarPrestador, desativarPrestador, getHistoricoPrestador, reativarPrestador } from "@/lib/services";
import { cn } from "@/lib/utils";
import type { Prestador } from "@/types";

const Item = ({ rotulo, children }: { rotulo: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-xs text-ink-soft">{rotulo}</dt>
    <dd className="mt-0.5 text-[15px]">{children}</dd>
  </div>
);

export function PrestadorDetalhe({ id }: { id: string }) {
  const me = useMe();
  const admin = me.perfil === "ADMIN";
  const qc = useQueryClient();
  const consulta = usePrestador(id);
  const { data: p, isLoading } = consulta;
  const { data: categorias = [] } = useTodasCategorias();
  const historico = useQuery({ queryKey: ["historico", id], queryFn: () => getHistoricoPrestador(id) });
  const hist = historico.data;
  const [motivo, setMotivo] = useState("");

  const atualizar = (novo: Prestador) => {
    qc.setQueryData(["prestador", id], novo);
    qc.invalidateQueries({ queryKey: ["prestadores"] });
    qc.invalidateQueries({ queryKey: ["categorias", "uso"] });
  };
  const aprovar = useMutation({ mutationFn: () => aprovarPrestador(id), onSuccess: atualizar, meta: { sucesso: "Cadastro aprovado. O prestador já vê o mural." } });
  const desativar = useMutation({
    mutationFn: () => desativarPrestador(id, motivo.trim() || undefined),
    onSuccess: (novo) => {
      atualizar(novo);
      setMotivo("");
    },
    meta: { sucesso: "Prestador desativado." },
  });
  const reativar = useMutation({ mutationFn: () => reativarPrestador(id), onSuccess: atualizar, meta: { sucesso: "Prestador reativado." } });

  if (isLoading) return <SkeletonDetalhe />;
  if (!p)
    return (
      <ErroConsulta
        consulta={consulta}
        naoEncontrado="Prestador não encontrado"
        textoNaoEncontrado="O cadastro pode ter sido removido ou o link está errado."
        voltar={{ href: "/prestadores", rotulo: "Voltar aos prestadores" }}
      />
    );

  const tipos = p.categoriaIds.map((cid) => categorias.find((c) => c.id === cid)?.nome).filter(Boolean);

  return (
    <>
      <Link href="/prestadores" className="mb-4 inline-flex h-9 items-center rounded-full bg-brand-100 px-3.5 text-sm font-medium text-ink hover:bg-brand-50">← Prestadores</Link>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div className="min-w-0">
          <div className="mb-2"><SeloPrestador p={p} /></div>
          <h1 className="text-[1.65rem] leading-tight sm:text-4xl">{p.razaoSocial}</h1>
          <p className="mt-2 text-sm text-ink-soft">
            {p.origem === "ADMINISTRADORA" ? "Cadastrado pela administradora" : "Autocadastro"} em {formatData(p.createdAt)}
          </p>
        </div>
        {admin && (
          <Link href={`/prestadores/${p.id}/editar`} className={buttonVariants({ variant: "outline" })}>
            <Pencil className="size-4" aria-hidden /> Editar dados
          </Link>
        )}
      </header>

      {consulta.isError && <ErroConsulta compacto consulta={consulta} className="mb-4" />}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        <div className="space-y-6">
          {admin && p.ativo && p.status === "PENDENTE" && (
            <Card className="border-st-espera/40">
              <CardHeader title="Autocadastro aguardando aprovação" />
              <CardBody className="space-y-3">
                <p className="text-sm text-ink-soft">
                  Confira os dados. Aprovado, o prestador passa a ver no mural as ordens de serviço dos tipos de serviço que atende.
                  {!p.emiteNotaFiscal && " Ele informou que não emite nota fiscal: a aprovação fica bloqueada."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="accent" onClick={() => aprovar.mutate()} loading={aprovar.isPending} disabled={!p.emiteNotaFiscal}>Aprovar cadastro</Button>
                </div>
              </CardBody>
            </Card>
          )}
          {admin && p.status === "APROVADO" && p.ativo && !p.contaCriada && (
            <Convite nome={p.nomeContato} email={p.email} telefone={p.telefoneWhatsapp} />
          )}

          <Card>
            <CardHeader title="Contato" />
            <CardBody>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Item rotulo="Quem atende">{p.nomeContato}</Item>
                <Item rotulo="WhatsApp">
                  <a href={linkWhatsapp(p.telefoneWhatsapp, `Olá, ${p.nomeContato.split(" ")[0]}!`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-num underline underline-offset-2">
                    <MessageCircle className="size-4" aria-hidden /> {formatTelefone(p.telefoneWhatsapp)}
                  </a>
                </Item>
                <Item rotulo="E-mail">{p.email}</Item>
                <Item rotulo="CPF/CNPJ"><span className="font-num">{formatDocumento(p.documento)}</span></Item>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Atuação" />
            <CardBody>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Item rotulo="Tipos de serviço">{tipos.join(" · ") || "—"}</Item>
                <Item rotulo="Região">{p.areaAtuacao}</Item>
                <Item rotulo="Nota fiscal">
                  <span className={cn(!p.emiteNotaFiscal && "font-medium text-urgent")}>{p.emiteNotaFiscal ? "Emite nota fiscal" : "Não emite nota fiscal"}</span>
                </Item>
              </dl>
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-6">
          <Card>
            <CardHeader title="Desempenho" />
            <CardBody>
              {hist && hist.totalServicos > 0 ? (
                <dl className="grid grid-cols-2 gap-4">
                  <Item rotulo="Nota média"><span className="font-num text-2xl font-semibold"><span className="text-st-espera">★</span> {hist.media.toFixed(1).replace(".", ",")}</span></Item>
                  <Item rotulo="Serviços"><span className="font-num text-2xl font-semibold">{hist.totalServicos}</span></Item>
                  <Item rotulo="Prazo cumprido"><span className="font-num">{hist.prazoCumprido.cumpridos} de {hist.prazoCumprido.total}</span></Item>
                  {hist.ultimoServicoEm && <Item rotulo="Último serviço">{formatMesAno(hist.ultimoServicoEm)}</Item>}
                </dl>
              ) : historico.isError ? (
                <ErroConsulta compacto consulta={historico} />
              ) : hist ? (
                <p className="text-sm text-ink-soft">Ainda sem serviços concluídos na plataforma.</p>
              ) : (
                <p className="text-sm text-ink-soft">Carregando histórico…</p>
              )}
            </CardBody>
          </Card>

          {admin && p.ativo && (
            <ConfirmButton
              variant="dangerOutline"
              className="w-full"
              loading={desativar.isPending}
              confirmTitle={`Desativar ${p.razaoSocial}?`}
              confirmText="Ele deixa de ver o mural e de aparecer nas buscas. Propostas em andamento e o histórico continuam. Dá para reativar depois."
              confirmLabel="Sim, desativar"
              extra={
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">Motivo <span className="font-normal text-ink-soft">(opcional, só a administradora vê)</span></span>
                  <Textarea className="min-h-20" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: deixou de emitir nota fiscal" />
                </label>
              }
              onConfirm={() => desativar.mutate()}
            >
              {p.status === "PENDENTE" ? "Recusar cadastro" : "Desativar prestador"}
            </ConfirmButton>
          )}
          {admin && !p.ativo && (
            <div className="space-y-2 rounded-control border border-line bg-surface p-4">
              <p className="text-sm"><strong>Inativo.</strong> {p.motivoInativacao ? `Motivo: ${p.motivoInativacao}` : "Sem motivo registrado."}</p>
              <Button variant="outline" className="w-full" onClick={() => reativar.mutate()} loading={reativar.isPending}>Reativar prestador</Button>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
