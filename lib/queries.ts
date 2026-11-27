"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  contarPrestadoresPorCategoria,
  getCondominio,
  getMeuCadastro,
  getOrdem,
  getPessoa,
  getPrestador,
  listCategorias,
  listCondominios,
  listMinhasPropostas,
  listMural,
  listOrdens,
  listOrdensPaginada,
  listPessoas,
  listPrestadores,
} from "@/lib/services";
import type { FiltroOrdens, FiltroOrdensPaginado, FiltroPrestadores } from "@/types";

declare module "@tanstack/react-query" {
  interface Register {
    /** Lido pelo MutationCache em components/providers.tsx. */
    mutationMeta: {
      /** Aviso curto depois de dar certo ("Proposta enviada."). */
      sucesso?: string;
      /** O formulário já mostra o erro perto dos campos: não repete em aviso. */
      erroInline?: boolean;
    };
  }
}

export const useOrdens = (f: FiltroOrdens = {}) =>
  useQuery({
    queryKey: ["ordens", f],
    queryFn: () => listOrdens(f),
    placeholderData: keepPreviousData,
  });

export const useOrdensPaginadas = (f: FiltroOrdensPaginado) =>
  useQuery({
    queryKey: ["ordens", "pagina", f],
    queryFn: () => listOrdensPaginada(f),
    placeholderData: keepPreviousData,
  });

export const useOrdem = (id: string) =>
  useQuery({ queryKey: ["ordem", id], queryFn: () => getOrdem(id) });

export const useMural = () => useQuery({ queryKey: ["mural"], queryFn: listMural });

export const useMinhasPropostas = () =>
  useQuery({ queryKey: ["minhas-propostas"], queryFn: listMinhasPropostas });

/** Tipos de serviço ativos (escolha na ordem de serviço e no cadastro do prestador). */
export const useCategorias = () =>
  useQuery({ queryKey: ["categorias"], queryFn: () => listCategorias(), staleTime: 60_000 });

/** Todos os tipos, inclusive inativos (tela de gestão e nomes em ordens de serviço antigas). */
export const useTodasCategorias = () =>
  useQuery({ queryKey: ["categorias", "todas"], queryFn: () => listCategorias({ incluirInativas: true }) });

export const useUsoCategorias = () =>
  useQuery({ queryKey: ["categorias", "uso"], queryFn: contarPrestadoresPorCategoria });

export const useCondominios = () => useQuery({ queryKey: ["condominios"], queryFn: listCondominios });

export const useCondominio = (id: string) =>
  useQuery({ queryKey: ["condominio", id], queryFn: () => getCondominio(id) });

export const usePessoas = () => useQuery({ queryKey: ["pessoas"], queryFn: listPessoas });

export const usePessoa = (id: string) => useQuery({ queryKey: ["pessoa", id], queryFn: () => getPessoa(id) });

export const usePrestadores = (f: FiltroPrestadores = {}, opts: { enabled?: boolean } = {}) =>
  useQuery({ queryKey: ["prestadores", f], queryFn: () => listPrestadores(f), placeholderData: keepPreviousData, enabled: opts.enabled ?? true });

export const usePrestador = (id: string) =>
  useQuery({ queryKey: ["prestador", id], queryFn: () => getPrestador(id) });

export const useMeuCadastro = () => useQuery({ queryKey: ["meu-cadastro"], queryFn: getMeuCadastro });
