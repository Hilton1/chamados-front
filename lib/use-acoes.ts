"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  aprovarProposta,
  avaliarChamado,
  cancelarChamado,
  concluirChamado,
  indicarProposta,
} from "@/lib/services";
import type { Chamado } from "@/types";

/** Ações do chamado (indicar, aprovar, concluir, cancelar, avaliar), compartilhadas pelo detalhe e pelas telas de comparar/avaliar. */
export function useAcoes(id: string) {
  const qc = useQueryClient();
  const refrescar = (novo: Chamado) => {
    qc.setQueryData(["chamado", id], novo);
    qc.invalidateQueries({ queryKey: ["chamados"] });
  };
  return {
    indicar: useMutation({ mutationFn: (pid: string) => indicarProposta(id, pid), onSuccess: refrescar }),
    aprovar: useMutation({ mutationFn: (pid: string) => aprovarProposta(id, pid), onSuccess: refrescar }),
    concluir: useMutation({ mutationFn: () => concluirChamado(id), onSuccess: refrescar }),
    cancelar: useMutation({ mutationFn: () => cancelarChamado(id), onSuccess: refrescar }),
    avaliar: useMutation({
      mutationFn: (v: { nota: number; comentario?: string }) => avaliarChamado(id, v.nota, v.comentario),
      onSuccess: refrescar,
    }),
  };
}
