"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getChamado,
  listCategorias,
  listChamados,
  listMinhasPropostas,
  listMural,
} from "@/lib/services";
import type { FiltroChamados } from "@/types";

export const useChamados = (f: FiltroChamados = {}) =>
  useQuery({
    queryKey: ["chamados", f],
    queryFn: () => listChamados(f),
    placeholderData: keepPreviousData,
  });

export const useChamado = (id: string) =>
  useQuery({ queryKey: ["chamado", id], queryFn: () => getChamado(id) });

export const useMural = () => useQuery({ queryKey: ["mural"], queryFn: listMural });

export const useMinhasPropostas = () =>
  useQuery({ queryKey: ["minhas-propostas"], queryFn: listMinhasPropostas });

export const useCategorias = () =>
  useQuery({ queryKey: ["categorias"], queryFn: listCategorias, staleTime: Infinity });
