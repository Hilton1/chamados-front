"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  aprovarProposta,
  avaliarOrdem,
  cancelarOrdem,
  concluirOrdem,
  reprovarProposta,
  transferirProposta,
} from "@/lib/services";
import type { Ordem } from "@/types";

/**
 * Ações da ordem de serviço (transferir, aprovar, reprovar, concluir, cancelar, avaliar), compartilhadas pelo detalhe e pelas telas de comparar/avaliar.
 * Sucesso e erro aparecem em aviso (`meta`, ver components/providers.tsx).
 */
export function useAcoes(id: string) {
  const qc = useQueryClient();
  const refrescar = (novo: Ordem) => {
    qc.setQueryData(["ordem", id], novo);
    qc.invalidateQueries({ queryKey: ["ordens"] });
  };
  return {
    transferir: useMutation({
      mutationFn: (pid: string) => transferirProposta(id, pid),
      onSuccess: refrescar,
      meta: { sucesso: "Proposta transferida para aprovação." },
    }),
    aprovar: useMutation({
      mutationFn: (pid: string) => aprovarProposta(id, pid),
      onSuccess: refrescar,
      meta: { sucesso: "Proposta aprovada. O serviço já pode começar." },
    }),
    reprovar: useMutation({
      mutationFn: (v: { pid: string; motivo?: string }) => reprovarProposta(id, v.pid, v.motivo),
      onSuccess: refrescar,
      meta: { sucesso: "Proposta reprovada. A ordem de serviço voltou a receber propostas." },
    }),
    concluir: useMutation({
      mutationFn: (comprovantes: File[]) => concluirOrdem(id, comprovantes),
      onSuccess: refrescar,
      meta: { sucesso: "Ordem de serviço concluída." },
    }),
    cancelar: useMutation({
      mutationFn: () => cancelarOrdem(id),
      onSuccess: refrescar,
      meta: { sucesso: "Ordem de serviço cancelada." },
    }),
    avaliar: useMutation({
      mutationFn: (v: { nota: number; comentario?: string }) => avaliarOrdem(id, v.nota, v.comentario),
      onSuccess: refrescar,
      // A tela de avaliar mostra o erro perto do botão.
      meta: { sucesso: "Avaliação registrada. Obrigado!", erroInline: true },
    }),
  };
}
