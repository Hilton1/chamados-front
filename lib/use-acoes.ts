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

/** Ações da ordem de serviço (transferir, aprovar, reprovar, concluir, cancelar, avaliar), compartilhadas pelo detalhe e pelas telas de comparar/avaliar. */
export function useAcoes(id: string) {
  const qc = useQueryClient();
  const refrescar = (novo: Ordem) => {
    qc.setQueryData(["ordem", id], novo);
    qc.invalidateQueries({ queryKey: ["ordens"] });
  };
  return {
    transferir: useMutation({ mutationFn: (pid: string) => transferirProposta(id, pid), onSuccess: refrescar }),
    aprovar: useMutation({ mutationFn: (pid: string) => aprovarProposta(id, pid), onSuccess: refrescar }),
    reprovar: useMutation({
      mutationFn: (v: { pid: string; motivo?: string }) => reprovarProposta(id, v.pid, v.motivo),
      onSuccess: refrescar,
    }),
    concluir: useMutation({ mutationFn: (comprovantes: File[]) => concluirOrdem(id, comprovantes), onSuccess: refrescar }),
    cancelar: useMutation({ mutationFn: () => cancelarOrdem(id), onSuccess: refrescar }),
    avaliar: useMutation({
      mutationFn: (v: { nota: number; comentario?: string }) => avaliarOrdem(id, v.nota, v.comentario),
      onSuccess: refrescar,
    }),
  };
}
