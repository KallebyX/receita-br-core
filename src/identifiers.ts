/**
 * Validação de identificadores brasileiros.
 *
 * CPF/CNPJ: dígitos verificadores pelo algoritmo módulo 11 amplamente
 * documentado (Receita Federal). CRM: apenas formato (número + UF);
 * não há dígito verificador público conhecido — NÃO VERIFICADO, portanto
 * formato de CRM nunca é tratado como prova de registro ativo.
 */

export const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
] as const;

export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

function digitoMod11(digitos: string, pesos: number[]): number {
  const soma = pesos.reduce((acc, peso, i) => acc + peso * Number(digitos[i]), 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/** CPF válido por formato + dígitos verificadores. Não consulta base oficial. */
export function cpfValido(cpf: string): boolean {
  const d = somenteDigitos(cpf ?? "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const d1 = digitoMod11(d, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  if (d1 !== Number(d[9])) return false;
  const d2 = digitoMod11(d, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d2 === Number(d[10]);
}

/** CNPJ válido por formato + dígitos verificadores. Não consulta base oficial. */
export function cnpjValido(cnpj: string): boolean {
  const d = somenteDigitos(cnpj ?? "");
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const d1 = digitoMod11(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  if (d1 !== Number(d[12])) return false;
  const d2 = digitoMod11(d, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d2 === Number(d[13]);
}

/** Formato de CRM: 4–8 dígitos + UF válida. Não prova registro ativo. */
export function crmFormatoValido(crm: string, uf: string): boolean {
  const d = somenteDigitos(crm ?? "");
  return /^\d{4,8}$/.test(d) && (UFS as readonly string[]).includes((uf ?? "").toUpperCase());
}
