import type { ChecklistSncr, PrescricaoInput } from "./types.js";
/**
 * Checklist SNCR-ready: o que falta para a prescrição eletrônica controlada
 * estar pronta para o regime a partir de 04/03/2027 (RDC 1.000/2025, alt.
 * RDC 1.046/2026, art. 18). Não integra com o SNCR nem obtém numeração.
 */
export declare function checklistSncr(input: PrescricaoInput, dataAlvo?: string): ChecklistSncr;
/** Versão legível do checklist (texto). */
export declare function checklistSncrTexto(checklist: ChecklistSncr): string;
