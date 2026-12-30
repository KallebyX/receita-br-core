import type { PrescricaoFhir, PrescricaoInput } from "./types.js";
/**
 * Construtor tipado de prescrição brasileira -> recursos HL7® FHIR® R4.
 *
 * Perfis de referência declarados (pinados): pacote BR Core
 * `br.gov.saude.br-core.fhir` v1.7.6 (FHIR 4.0.1), conforme levantamento de
 * 2026-12-29. ATENÇÃO: o mapeamento abaixo é um mínimo estrutural inspirado
 * nesses perfis; NÃO foi validado contra o validador oficial do guia de
 * implementação nem contra a RNDS. Os `system` de identificadores são URNs
 * locais desta biblioteca (placeholders declarados) até confirmação dos
 * sistemas canônicos no guia pinado — não trate como conformidade BR Core.
 */
export declare const PERFIS_REFERENCIA: {
    readonly pacote: "br.gov.saude.br-core.fhir";
    readonly versao: "1.7.6";
    readonly fhir: "4.0.1";
    readonly validadoContraGuiaOficial: false;
};
export declare const SISTEMAS: {
    readonly cpf: "urn:receita-br-core:cpf";
    readonly cnpj: "urn:receita-br-core:cnpj";
    readonly crm: "urn:receita-br-core:crm";
    readonly tipoReceita: "urn:receita-br-core:tipo-receita";
    readonly numeroSncr: "urn:receita-br-core:numero-sncr";
};
/**
 * Constrói Patient/Practitioner/Organization mínimos + um MedicationRequest
 * por medicamento + Bundle de coleção. Não valida: use `validarPrescricao`.
 */
export declare function construirPrescricao(input: PrescricaoInput): PrescricaoFhir;
