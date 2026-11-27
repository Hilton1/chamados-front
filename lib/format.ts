const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export const formatBRL = (v: number) => brl.format(v);

export const formatData = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(iso));

export const formatDataHora = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

export function formatDuracao(horas: number) {
  if (horas < 24) return `${horas} h`;
  const d = Math.floor(horas / 24);
  const h = horas % 24;
  return h ? `${d} d ${h} h` : `${d} d`;
}

/** "há 2 h", "em 3 h" etc. */
export function tempoRelativo(iso: string, agora = Date.now()) {
  const diffMin = Math.round((new Date(iso).getTime() - agora) / 60000);
  const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
  const abs = Math.abs(diffMin);
  if (abs < 60) return rtf.format(diffMin, "minute");
  if (abs < 60 * 24) return rtf.format(Math.round(diffMin / 60), "hour");
  return rtf.format(Math.round(diffMin / 1440), "day");
}

/** "Prazo termina em 2 dias" / "Prazo de propostas encerrado há 3 dias". */
export function textoPrazo(iso: string, agora = Date.now()) {
  const rel = tempoRelativo(iso, agora);
  return new Date(iso).getTime() > agora ? `Prazo termina ${rel}` : `Prazo de propostas encerrado ${rel}`;
}

export function formatTelefone(v: string) {
  const d = v.replace(/\D/g, "").replace(/^55/, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10)
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** (82) 99999-9999 -> +5582999999999 (E.164) */
export const telefoneParaE164 = (v: string) =>
  `+55${v.replace(/\D/g, "").replace(/^55/, "")}`;

export function formatDocumento(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 14);
  if (d.length <= 11)
    return d
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  return d
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

/** "30 min", "8 h", "4 d" — para colunas estreitas. */
export function idadeCurta(iso: string, agora = Date.now()) {
  const min = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 60000));
  if (min < 60) return `${min} min`;
  if (min < 60 * 24) return `${Math.round(min / 60)} h`;
  return `${Math.round(min / 1440)} d`;
}

export function formatTamanho(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

export const formatDataLonga = (d = new Date()) => {
  const t = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(d);
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function saudacao(d = new Date()) {
  const h = d.getHours();
  return h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 18 ? "Boa tarde" : "Boa noite";
}

export function minutosDesde(iso: string, agora = Date.now()) {
  return (agora - new Date(iso).getTime()) / 60000;
}

/** "há 30 min", "há 2 horas", "há 2 dias" */
export function haQuanto(iso: string, agora = Date.now()) {
  const min = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  if (min < 1440) {
    const h = Math.round(min / 60);
    return `há ${h} ${h === 1 ? "hora" : "horas"}`;
  }
  const d = Math.round(min / 1440);
  return `há ${d} ${d === 1 ? "dia" : "dias"}`;
}

/** R$ 2.480 (sem centavos quando são zero) */
export const formatBRLCompacto = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: Number.isInteger(v) ? 0 : 2 }).format(v);

/** "22/set, 8h" */
export function formatDispCurta(iso: string) {
  const d = new Date(iso);
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(d).replace(".", "");
  const min = d.getMinutes();
  return `${String(d.getDate()).padStart(2, "0")}/${mes}, ${d.getHours()}h${min ? String(min).padStart(2, "0") : ""}`;
}

/** 1 dia, 2 dias, 5 h */
export function formatDuracaoLonga(horas: number) {
  if (horas < 24) return `${horas} h`;
  const d = Math.floor(horas / 24);
  const h = horas % 24;
  return `${d} ${d === 1 ? "dia" : "dias"}${h ? ` e ${h} h` : ""}`;
}

/** "ago/2026" */
export function formatMesAno(iso: string) {
  const d = new Date(iso);
  return `${new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(d).replace(".", "")}/${d.getFullYear()}`;
}
