"use client";

import { useState } from "react";
import type { ButtonProps } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/extras";
import { Textarea } from "@/components/ui/field";
import type { useAcoes } from "@/lib/use-acoes";
import type { Chamado, Proposta } from "@/types";

type Acoes = ReturnType<typeof useAcoes>;
type Base = Omit<ButtonProps, "onClick"> & { c: Chamado; p: Proposta; ir: Acoes };

/** Quantas propostas ainda em disputa serão recusadas junto com a aprovação desta. */
const outrasEmDisputa = (c: Chamado, p: Proposta) =>
  c.propostas.filter((x) => x.id !== p.id && x.status !== "CANCELADA" && x.status !== "RECUSADA").length;

/** Aprovar a proposta transferida: as demais são recusadas de uma vez (o síndico não reprova uma por uma). */
export function AprovarProposta({ c, p, ir, children = "Aprovar proposta", ...btn }: Base & { children?: React.ReactNode }) {
  const n = outrasEmDisputa(c, p);
  return (
    <ConfirmButton
      variant="accent"
      {...btn}
      loading={ir.aprovar.isPending && ir.aprovar.variables === p.id}
      confirmTitle={`Aprovar a proposta de ${p.prestador.razaoSocial}?`}
      confirmText={
        n > 0
          ? `As outras ${n} ${n === 1 ? "proposta será recusada" : "propostas serão recusadas"} automaticamente e o chamado passa para execução.`
          : "O chamado passa para execução."
      }
      confirmLabel="Sim, aprovar"
      onConfirm={() => ir.aprovar.mutate(p.id)}
    >
      {children}
    </ConfirmButton>
  );
}

/** Reprovar a proposta transferida: volta para a administradora escolher outra. */
export function ReprovarProposta({ p, ir, children = "Reprovar", ...btn }: Base & { children?: React.ReactNode }) {
  const [motivo, setMotivo] = useState("");
  return (
    <ConfirmButton
      variant="dangerOutline"
      {...btn}
      loading={ir.reprovar.isPending}
      confirmTitle={`Reprovar a proposta de ${p.prestador.razaoSocial}?`}
      confirmText="O chamado volta para a administradora, que pode transferir outra proposta. As demais continuam valendo."
      confirmLabel="Sim, reprovar"
      extra={
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">
            Motivo <span className="font-normal text-ink-soft">(opcional)</span>
          </span>
          <Textarea className="min-h-20" placeholder="Ex.: prazo de início muito longe" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </label>
      }
      onConfirm={() => ir.reprovar.mutate({ pid: p.id, motivo: motivo.trim() || undefined })}
    >
      {children}
    </ConfirmButton>
  );
}
