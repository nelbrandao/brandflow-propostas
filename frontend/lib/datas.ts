/**
 * Utilitários de data/hora padronizados para o BrandFlow Propostas.
 * Todas as datas exibidas no padrão brasileiro: DD/MM/AAAA
 * Fuso horário: América/São_Paulo (UTC-3)
 */

const TZ = "America/Sao_Paulo";
const LOCALE = "pt-BR";

/** Data curta: DD/MM/AAAA */
export function fmtData(d: string | Date | null | undefined): string {
  if (!d) return "—";
  try {
    const dt = typeof d === "string"
      ? new Date(d.includes("T") ? d : d + "T12:00:00")
      : d;
    return dt.toLocaleDateString(LOCALE, { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
  } catch { return "—"; }
}

/** Data + hora: DD/MM/AAAA às HH:MM */
export function fmtDataHora(d: string | Date | null | undefined): string {
  if (!d) return "—";
  try {
    const dt = typeof d === "string" ? new Date(d) : d;
    const data = dt.toLocaleDateString(LOCALE, { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
    const hora = dt.toLocaleTimeString(LOCALE, { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
    return `${data} às ${hora}`;
  } catch { return "—"; }
}

/** Data relativa: "há 2 dias", "em 3 dias", "hoje" */
export function fmtRelativa(d: string | Date | null | undefined): string {
  if (!d) return "—";
  try {
    const dt = typeof d === "string"
      ? new Date(d.includes("T") ? d : d + "T12:00:00")
      : d;
    const hoje = new Date();
    const diff = Math.round((dt.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return "Hoje";
    if (diff === 1) return "Amanhã";
    if (diff === -1) return "Ontem";
    if (diff > 0 && diff <= 30) return `Em ${diff} dias`;
    if (diff < 0 && diff >= -30) return `Há ${Math.abs(diff)} dias`;
    return fmtData(d);
  } catch { return "—"; }
}

/** Moeda brasileira: R$ 1.500,00 */
export function fmtBRL(v: number | null | undefined): string {
  if (v == null) return "R$ 0,00";
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format(v);
}

/** Percentual: 30,0% */
export function fmtPct(v: number | null | undefined): string {
  if (v == null) return "0,0%";
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(v) + "%";
}
