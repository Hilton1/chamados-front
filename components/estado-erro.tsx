"use client";

import { AlertCircle, RotateCw } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { mensagemErro, tipoErro } from "@/lib/api";
import { cn } from "@/lib/utils";

/** O mínimo de uma consulta do TanStack Query para mostrar o erro e tentar de novo. */
interface Consulta {
  error: unknown;
  refetch: () => unknown;
  isFetching: boolean;
}

interface Voltar {
  href: string;
  rotulo: string;
}

/**
 * Estado de erro de uma consulta, no lugar do conteúdo da tela ou da lista.
 * - 404 com `naoEncontrado` → "… não encontrada" + link de volta;
 * - 403 → sem acesso com o perfil atual;
 * - o resto (rede, servidor acordando, 500…) → mensagem amigável + "Tentar novamente".
 */
export function ErroConsulta({
  consulta,
  naoEncontrado,
  textoNaoEncontrado = "Confira o link ou volte à lista. Pode ter sido removido ou não estar disponível para o seu perfil atual.",
  voltar,
  titulo = "Não foi possível carregar",
  compacto,
  className,
}: {
  consulta: Consulta;
  /** Título para 404 ("Ordem de serviço não encontrada"). Sem ele, 404 cai no estado genérico. */
  naoEncontrado?: string;
  textoNaoEncontrado?: string;
  voltar?: Voltar;
  titulo?: string;
  /** Dentro de um cartão ou acima de dados antigos: faixa curta em vez do bloco grande. */
  compacto?: boolean;
  className?: string;
}) {
  const tipo = tipoErro(consulta.error);
  const linkVoltar = voltar && (
    <Link href={voltar.href} className={buttonVariants({ variant: tipo === "nao_encontrado" ? "primary" : "outline" })}>
      {voltar.rotulo}
    </Link>
  );

  if (tipo === "nao_encontrado" && naoEncontrado)
    return (
      <Bloco className={className} titulo={naoEncontrado} texto={textoNaoEncontrado}>
        {linkVoltar}
      </Bloco>
    );

  if (tipo === "permissao")
    return (
      <Bloco className={className} titulo="Sem acesso" texto={mensagemErro(consulta.error)}>
        {linkVoltar}
      </Bloco>
    );

  const tentar = (
    <Button
      variant={compacto ? "outline" : "primary"}
      size={compacto ? "sm" : "md"}
      loading={consulta.isFetching}
      onClick={() => consulta.refetch()}
    >
      {!consulta.isFetching && <RotateCw className="size-4" aria-hidden />}
      Tentar novamente
    </Button>
  );

  if (compacto)
    return (
      <div role="alert" className={cn("flex flex-wrap items-center gap-3 rounded-control bg-urgent/10 px-3.5 py-2.5 text-sm", className)}>
        <AlertCircle className="size-4 shrink-0 text-urgent" aria-hidden />
        <p className="min-w-0 flex-1 text-urgent">{mensagemErro(consulta.error)}</p>
        {tentar}
      </div>
    );

  return (
    <Bloco className={className} titulo={titulo} texto={mensagemErro(consulta.error)} alerta>
      {tentar}
      {linkVoltar}
    </Bloco>
  );
}

function Bloco({
  titulo,
  texto,
  alerta,
  className,
  children,
}: {
  titulo: string;
  texto: string;
  alerta?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div role={alerta ? "alert" : undefined} className={cn("rounded-card border border-dashed border-ink/20 bg-surface px-6 py-12 text-center", className)}>
      {alerta && <AlertCircle className="mx-auto mb-3 size-8 text-urgent" aria-hidden />}
      <p className="font-display text-lg">{titulo}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-soft">{texto}</p>
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

/** Erro de envio de formulário, perto do botão. Aceita qualquer erro e mostra o texto amigável. */
export function ErroEnvio({ erro, className }: { erro: unknown; className?: string }) {
  if (!erro) return null;
  return (
    <div role="alert" className={cn("flex items-start gap-2 rounded-control bg-urgent/10 px-3.5 py-2.5 text-sm text-urgent", className)}>
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{typeof erro === "string" ? erro : mensagemErro(erro)}</p>
    </div>
  );
}
