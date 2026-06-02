/**
 * Máscaras e validações para formulários — BrandFlow Propostas
 * CPF, CNPJ, Celular, CEP com busca automática ViaCEP
 */

// ── MÁSCARAS ────────────────────────────────────────────────────────────────

export function mascaraCPF(v: string): string {
  return v.replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function mascaraCNPJ(v: string): string {
  return v.replace(/\D/g, "")
    .slice(0, 14)
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

export function mascaraCelular(v: string): string {
  const nums = v.replace(/\D/g, "").slice(0, 11);
  if (nums.length <= 2) return nums.replace(/(\d{0,2})/, "($1");
  if (nums.length <= 6) return nums.replace(/(\d{2})(\d{0,4})/, "($1) $2");
  if (nums.length <= 10) return nums.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
  return nums.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
}

export function mascaraCEP(v: string): string {
  return v.replace(/\D/g, "")
    .slice(0, 8)
    .replace(/(\d{5})(\d{1,3})$/, "$1-$2");
}

export function mascaraData(v: string): string {
  return v.replace(/\D/g, "")
    .slice(0, 8)
    .replace(/(\d{2})(\d)/, "$1/$2")
    .replace(/(\d{2})(\d)/, "$1/$2");
}

export function mascaraMoeda(v: string): string {
  const nums = v.replace(/\D/g, "");
  if (!nums) return "";
  const val = parseInt(nums, 10) / 100;
  return val.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ── VALIDAÇÕES ───────────────────────────────────────────────────────────────

export function validarCPF(cpf: string): boolean {
  const n = cpf.replace(/\D/g, "");
  if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(n[i]) * (10 - i);
  let d1 = 11 - (sum % 11);
  if (d1 >= 10) d1 = 0;
  if (d1 !== parseInt(n[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(n[i]) * (11 - i);
  let d2 = 11 - (sum % 11);
  if (d2 >= 10) d2 = 0;
  return d2 === parseInt(n[10]);
}

export function validarCNPJ(cnpj: string): boolean {
  const n = cnpj.replace(/\D/g, "");
  if (n.length !== 14 || /^(\d)\1+$/.test(n)) return false;
  const calc = (size: number) => {
    let sum = 0, pos = size - 7;
    for (let i = size; i >= 1; i--) {
      sum += parseInt(n[size - i]) * pos--;
      if (pos < 2) pos = 9;
    }
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === parseInt(n[12]) && calc(13) === parseInt(n[13]);
}

// ── BUSCA DE CEP (ViaCEP) ────────────────────────────────────────────────────

export interface EnderecoViaCEP {
  logradouro: string;
  bairro: string;
  localidade: string;  // cidade
  uf: string;
  erro?: boolean;
}

export async function buscarCEP(cep: string): Promise<EnderecoViaCEP | null> {
  const nums = cep.replace(/\D/g, "");
  if (nums.length !== 8) return null;
  try {
    const r = await fetch(`https://viacep.com.br/ws/${nums}/json/`);
    const data = await r.json();
    if (data.erro) return null;
    return data;
  } catch {
    return null;
  }
}

// ── COMPONENTE DE INPUT COM MÁSCARA ──────────────────────────────────────────
// Usado como hook — chame aplicarMascara(tipo, valor)

export type TipoMascara = "cpf" | "cnpj" | "celular" | "cep" | "data" | "moeda" | "none";

export function aplicarMascara(tipo: TipoMascara, v: string): string {
  switch (tipo) {
    case "cpf":     return mascaraCPF(v);
    case "cnpj":    return mascaraCNPJ(v);
    case "celular": return mascaraCelular(v);
    case "cep":     return mascaraCEP(v);
    case "data":    return mascaraData(v);
    case "moeda":   return mascaraMoeda(v);
    default:        return v;
  }
}
