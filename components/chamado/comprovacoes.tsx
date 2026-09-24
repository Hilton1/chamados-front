"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, ImageIcon, Paperclip, X } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/auth/parts";
import { Button } from "@/components/ui/button";
import { formatDataHora, formatTamanho } from "@/lib/format";
import { COMPROVACAO_MAX_BYTES, COMPROVACAO_TIPOS, enviarComprovacao } from "@/lib/services";
import type { Anexo } from "@/types";

export function ListaArquivos({ anexos }: { anexos: Anexo[] }) {
  if (anexos.length === 0) return <p className="text-sm text-ink-soft">Nenhum arquivo enviado até agora.</p>;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {anexos.map((a) => {
        const Icone = a.mime.startsWith("image/") ? ImageIcon : FileText;
        return (
          <li key={a.id} className="flex items-center gap-3 py-2.5">
            <Icone className="size-4 shrink-0 text-ink-soft" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{a.nome}</p>
              <p className="text-xs text-ink-soft">
                {a.enviadoPor} · <span className="font-num">{formatDataHora(a.createdAt)}</span> · <span className="font-num">{formatTamanho(a.tamanhoBytes)}</span>
              </p>
            </div>
            {a.url ? (
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-ink underline underline-offset-2">Abrir</a>
            ) : (
              <span className="text-xs text-ink-soft">pré-visualização indisponível no mock</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Envio opcional de fotos/arquivos por quem atendeu, para comprovar o serviço. */
export function EnviarComprovacao({ chamadoId }: { chamadoId: string }) {
  const qc = useQueryClient();
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [erro, setErro] = useState<string>();

  const enviar = useMutation({
    mutationFn: () => enviarComprovacao(chamadoId, arquivos),
    onSuccess: () => {
      setArquivos([]);
      qc.invalidateQueries({ queryKey: ["chamado", chamadoId] });
    },
  });

  function adicionar(lista: FileList | null) {
    if (!lista) return;
    setErro(undefined);
    const validos: File[] = [];
    for (const f of Array.from(lista)) {
      if (!COMPROVACAO_TIPOS.includes(f.type)) setErro("Use fotos JPG/PNG ou arquivos PDF.");
      else if (f.size > COMPROVACAO_MAX_BYTES) setErro(`"${f.name}" passa de 5 MB.`);
      else validos.push(f);
    }
    setArquivos((a) => [...a, ...validos].slice(0, 10));
  }

  return (
    <div className="space-y-3">
      <FormError>{erro ?? enviar.error?.message}</FormError>

      <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-control border border-dashed border-ink/30 px-4 py-4 text-sm font-medium hover:bg-brand-50">
        <Paperclip className="size-4" aria-hidden />
        Adicionar fotos ou arquivos
        <input
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          multiple
          className="sr-only"
          onChange={(e) => {
            adicionar(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      <p className="text-xs text-ink-soft">JPG, PNG ou PDF, até 5 MB cada. É opcional, mas ajuda o condomínio a confirmar que o serviço foi feito.</p>

      {arquivos.length > 0 && (
        <>
          <ul className="divide-y divide-line border-y border-line">
            {arquivos.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 truncate text-sm">{f.name}</span>
                <span className="font-num text-xs text-ink-soft">{formatTamanho(f.size)}</span>
                <button type="button" aria-label={`Remover ${f.name}`} onClick={() => setArquivos((a) => a.filter((_, j) => j !== i))} className="grid size-8 place-items-center rounded-tag text-ink-soft hover:bg-brand-50">
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <Button className="w-full" variant="accent" size="lg" loading={enviar.isPending} onClick={() => enviar.mutate()}>
            Enviar {arquivos.length} {arquivos.length === 1 ? "arquivo" : "arquivos"}
          </Button>
        </>
      )}
    </div>
  );
}
