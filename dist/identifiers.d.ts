/**
 * Validação de identificadores brasileiros.
 *
 * CPF/CNPJ: dígitos verificadores pelo algoritmo módulo 11 amplamente
 * documentado (Receita Federal). CRM: apenas formato (número + UF);
 * não há dígito verificador público conhecido — NÃO VERIFICADO, portanto
 * formato de CRM nunca é tratado como prova de registro ativo.
 */
export declare const UFS: readonly ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
export declare function somenteDigitos(valor: string): string;
/** CPF válido por formato + dígitos verificadores. Não consulta base oficial. */
export declare function cpfValido(cpf: string): boolean;
/** CNPJ válido por formato + dígitos verificadores. Não consulta base oficial. */
export declare function cnpjValido(cnpj: string): boolean;
/** Formato de CRM: 4–8 dígitos + UF válida. Não prova registro ativo. */
export declare function crmFormatoValido(crm: string, uf: string): boolean;
