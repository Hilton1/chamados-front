"use client";

import { FileText, ImageIcon, Paperclip, X } from "lucide-react";
import { useState } from "react";
import { acceptPara, ARQUIVOS, validarArquivo } from "@/lib/arquivos";
import { comprimirImagens } from "@/lib/imagem";
import { formatDataHora, formatTamanho } from "@/lib/format";
import type { Anexo, TipoAnexo } from "@/types";

/** Arquivos já enviados (comprovação, formulário, arquivos da proposta). */
export function ListaArquivos({ anexos, vazio = "Nenhum arquivo enviado até agora." }: { anexos: Anexo[]; vazio?: string }) {
  if (anexos.length === 0) return <p className="text-sm text-ink-soft">{vazio}</p>;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {anexos.map((a) => {
        const Icone = a.mime.startsWith("image/") ? ImageIcon : FileText;
        return (
          <li key={a.id} className="flex items-center gap-3 py-2.5">
            <Icone className="size-4 shrink-0 text-ink-soft" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium" title={a.nome}>{a.nome}</p>
              <p className="truncate text-xs text-ink-soft">
                {a.enviadoPor} · <span className="font-num">{formatDataHora(a.createdAt)}</span> · <span className="font-num">{formatTamanho(a.tamanhoBytes)}</span>
              </p>
            </div>
            {a.url ? (
              <a href={a.url} target="_blank" rel="noopener noreferrer" download={a.nome} className="shrink-0 text-sm font-medium text-ink underline underline-offset-2">Abrir</a>
            ) : (
              <span className="shrink-0 text-xs text-ink-soft" title="Arquivo de exemplo: só abre no modo real">exemplo</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Seleção de arquivos ainda não enviados: área de toque + lista com remover. Valida tipo e tamanho
 * pelo `tipo` do anexo (lib/arquivos.ts); o envio fica com quem usa.
 */
export function EscolherArquivos({
  tipo,
  arquivos,
  onChange,
  max = 10,
  rotulo = "Adicionar arquivos",
  dica,
  erro: erroExterno,
  disabled,
}: {
  tipo: TipoAnexo;
  arquivos: File[];
  onChange: (arquivos: File[]) => void;
  max?: number;
  rotulo?: string;
  dica?: string;
  erro?: string;
  disabled?: boolean;
}) {
  const [erro, setErro] = useState<string>();
  const [preparando, setPreparando] = useState(false);

  async function adicionar(lista: File[]) {
    if (lista.length === 0) return;
    setPreparando(true);
    const escolhidos = await comprimirImagens(lista);
    setPreparando(false);
    const problemas: string[] = [];
    const validos: File[] = [];
    for (const f of escolhidos) {
      const problema = validarArquivo(f, tipo);
      if (problema) problemas.push(problema);
      else validos.push(f);
    }
    const todos = [...arquivos, ...validos];
    if (todos.length > max) {
      const fora = todos.length - max;
      problemas.push(
        `Dá para anexar até ${max} ${max === 1 ? "arquivo" : "arquivos"}; ${fora === 1 ? "1 ficou" : `${fora} ficaram`} de fora.`,
      );
    }
    setErro(problemas.length ? problemas.join(" ") : undefined);
    onChange(todos.slice(0, max));
  }

  const mensagem = erro ?? erroExterno;

  return (
    <div className="space-y-2">
      <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-control border border-dashed border-ink/30 px-4 py-4 text-sm font-medium hover:bg-brand-50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
        <Paperclip className="size-4" aria-hidden />
        {preparando ? "Preparando arquivos…" : rotulo}
        <input
          type="file"
          accept={acceptPara(tipo)}
          multiple={max > 1}
          disabled={disabled || preparando}
          className="sr-only"
          onChange={(e) => {
            const lista = e.target.files ? Array.from(e.target.files) : [];
            e.target.value = "";
            void adicionar(lista);
          }}
        />
      </label>
      <p className="text-xs text-ink-soft">{dica ?? `${ARQUIVOS[tipo].descricao}, até 5 MB cada.`}</p>
      {mensagem && <p role="alert" className="text-sm text-urgent">{mensagem}</p>}

      {arquivos.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {arquivos.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1 truncate text-sm">{f.name}</span>
              <span className="font-num text-xs text-ink-soft">{formatTamanho(f.size)}</span>
              <button type="button" aria-label={`Remover ${f.name}`} onClick={() => {
                  setErro(undefined);
                  onChange(arquivos.filter((_, j) => j !== i));
                }} className="grid size-8 place-items-center rounded-tag text-ink-soft hover:bg-brand-50">
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
