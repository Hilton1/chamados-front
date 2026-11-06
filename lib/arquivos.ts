// Tipos de arquivo aceitos em cada uso. Espelha o CHECK `anexos_mime_por_tipo_chk` do back;
// a API valida de novo pelo conteúdo, aqui é só para avisar cedo.
import type { TipoAnexo } from "@/types";

export const ARQUIVO_MAX_BYTES = 5 * 1024 * 1024;

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

interface Regra {
  mimes: string[];
  extensoes: string[]; // alguns sistemas entregam .docx/.xlsx sem `type`
  descricao: string;
}

export const ARQUIVOS: Record<TipoAnexo, Regra> = {
  ABERTURA: { mimes: ["image/jpeg", "image/png"], extensoes: ["jpg", "jpeg", "png"], descricao: "JPG ou PNG" },
  COMPROVACAO: { mimes: ["image/jpeg", "image/png", "application/pdf"], extensoes: ["jpg", "jpeg", "png", "pdf"], descricao: "JPG, PNG ou PDF" },
  FORMULARIO: { mimes: ["application/pdf", DOCX, XLSX], extensoes: ["pdf", "docx", "xlsx"], descricao: "PDF, Word (.docx) ou Excel (.xlsx)" },
  PROPOSTA: {
    mimes: ["image/jpeg", "image/png", "application/pdf", DOCX, XLSX],
    extensoes: ["jpg", "jpeg", "png", "pdf", "docx", "xlsx"],
    descricao: "PDF, Word, Excel ou foto",
  },
  NOTA_FISCAL: { mimes: ["application/pdf", "image/jpeg", "image/png"], extensoes: ["pdf", "jpg", "jpeg", "png"], descricao: "PDF ou foto da nota" },
  PAGAMENTO: { mimes: ["application/pdf", "image/jpeg", "image/png"], extensoes: ["pdf", "jpg", "jpeg", "png"], descricao: "PDF ou foto do comprovante" },
};

/** Valor do atributo `accept` do <input type="file">. */
export const acceptPara = (tipo: TipoAnexo) =>
  [...ARQUIVOS[tipo].mimes, ...ARQUIVOS[tipo].extensoes.map((e) => `.${e}`)].join(",");

/** Mensagem de erro, ou undefined se o arquivo serve. */
export function validarArquivo(f: File, tipo: TipoAnexo): string | undefined {
  const r = ARQUIVOS[tipo];
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (!r.mimes.includes(f.type) && !r.extensoes.includes(ext))
    return `"${f.name}" não é aceito aqui. Use ${r.descricao}.`;
  if (f.size === 0) return `"${f.name}" está vazio ou não pôde ser lido. Escolha o arquivo de novo.`;
  if (f.size > ARQUIVO_MAX_BYTES)
    return `"${f.name}" tem ${(f.size / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB e o limite é 5 MB. Reduza o arquivo (ou tire a foto em resolução menor).`;
}

/** Tipo MIME para exibir/gravar quando o navegador não informou. */
export function mimeDe(f: File) {
  if (f.type) return f.type;
  const ext = f.name.split(".").pop()?.toLowerCase();
  return ext === "docx" ? DOCX : ext === "xlsx" ? XLSX : ext === "pdf" ? "application/pdf" : "application/octet-stream";
}
