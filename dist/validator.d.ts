import type { PrescricaoInput, ResultadoValidacao } from "./types.js";
/**
 * Validador offline de regras brasileiras de prescrição.
 *
 * Fontes verificadas (consulta 2026-12-29):
 * - RDC Anvisa nº 1.000/2025 (DOU 15/12/2025), alterada pela RDC nº
 *   1.046/2026 (DOU 03/11/2026): art. 18 — RCE e receita sujeita à retenção
 *   eletrônicas podem sair sem numeração SNCR até 03/03/2027; a partir de
 *   04/03/2027 a numeração SNCR é obrigatória. Notificação de Receita
 *   eletrônica não tem essa exceção (numeração sempre exigida; art. 4º:
 *   emissão por serviço integrado ao SNCR via API).
 * - Assinatura: Notificação e RCE eletrônicas exigem assinatura qualificada
 *   (ICP-Brasil); receita sujeita à retenção aceita avançada ou qualificada
 *   (RDC 1.000/2025, arts. 8º e 11; Lei 14.063/2020).
 *
 * Regras marcadas `naoVerificado` NÃO foram confirmadas na norma nesta
 * versão (ex.: formato exato do número SNCR, prazos de validade por tipo):
 * geram no máximo "aviso" rotulado, nunca "erro".
 */
export { SNCR_OBRIGATORIO_DESDE } from "./sncr.js";
export declare function validarPrescricao(input: PrescricaoInput): ResultadoValidacao;
