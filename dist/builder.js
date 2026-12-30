import { somenteDigitos } from "./identifiers.js";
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
export const PERFIS_REFERENCIA = {
    pacote: "br.gov.saude.br-core.fhir",
    versao: "1.7.6",
    fhir: "4.0.1",
    validadoContraGuiaOficial: false,
};
export const SISTEMAS = {
    cpf: "urn:receita-br-core:cpf",
    cnpj: "urn:receita-br-core:cnpj",
    crm: "urn:receita-br-core:crm",
    tipoReceita: "urn:receita-br-core:tipo-receita",
    numeroSncr: "urn:receita-br-core:numero-sncr",
};
function nomeHumano(nome) {
    const partes = nome.trim().split(/\s+/);
    const familia = partes.length > 1 ? partes[partes.length - 1] : undefined;
    const dados = familia ? partes.slice(0, -1) : partes;
    return [{ use: "official", text: nome, ...(familia ? { family: familia } : {}), given: dados }];
}
/**
 * Constrói Patient/Practitioner/Organization mínimos + um MedicationRequest
 * por medicamento + Bundle de coleção. Não valida: use `validarPrescricao`.
 */
export function construirPrescricao(input) {
    const patient = {
        resourceType: "Patient",
        id: "paciente",
        identifier: [{ system: SISTEMAS.cpf, value: somenteDigitos(input.paciente.cpf) }],
        name: nomeHumano(input.paciente.nome),
        ...(input.paciente.dataNascimento ? { birthDate: input.paciente.dataNascimento } : {}),
    };
    const practitioner = {
        resourceType: "Practitioner",
        id: "prescritor",
        identifier: [
            {
                system: SISTEMAS.crm,
                value: `${somenteDigitos(input.prescritor.crm)}/${input.prescritor.crmUf.toUpperCase()}`,
            },
            ...(input.prescritor.cpf
                ? [{ system: SISTEMAS.cpf, value: somenteDigitos(input.prescritor.cpf) }]
                : []),
        ],
        name: nomeHumano(input.prescritor.nome),
    };
    const organization = input.organizacao
        ? {
            resourceType: "Organization",
            id: "organizacao",
            identifier: [{ system: SISTEMAS.cnpj, value: somenteDigitos(input.organizacao.cnpj) }],
            name: input.organizacao.nome,
            active: true,
        }
        : undefined;
    const medicationRequests = input.medicamentos.map((med, i) => ({
        resourceType: "MedicationRequest",
        id: `prescricao-${i + 1}`,
        identifier: [
            { system: SISTEMAS.tipoReceita, value: input.tipo },
            ...(input.numeroSncr ? [{ system: SISTEMAS.numeroSncr, value: input.numeroSncr }] : []),
        ],
        status: "active",
        intent: "order",
        medicationCodeableConcept: {
            ...(med.codigo
                ? { coding: [{ system: med.sistemaCodigo ?? "urn:receita-br-core:medicamento", code: med.codigo, display: med.nome }] }
                : {}),
            text: med.nome,
        },
        subject: { reference: "Patient/paciente", display: input.paciente.nome },
        requester: { reference: "Practitioner/prescritor", display: input.prescritor.nome },
        ...(organization ? { performer: [{ reference: "Organization/organizacao" }] } : {}),
        authoredOn: input.dataEmissao,
        dosageInstruction: [{ text: input.posologia }],
        ...(med.quantidade
            ? {
                dispenseRequest: {
                    quantity: { value: med.quantidade, ...(med.unidade ? { unit: med.unidade } : {}) },
                    ...(input.dataValidade
                        ? { validityPeriod: { start: input.dataEmissao, end: input.dataValidade } }
                        : {}),
                },
            }
            : input.dataValidade
                ? { dispenseRequest: { validityPeriod: { start: input.dataEmissao, end: input.dataValidade } } }
                : {}),
        ...(input.observacoes ? { note: [{ text: input.observacoes }] } : {}),
    }));
    const recursos = [patient, practitioner, ...(organization ? [organization] : []), ...medicationRequests];
    const bundle = {
        resourceType: "Bundle",
        type: "collection",
        timestamp: input.dataEmissao,
        entry: recursos.map((r) => ({ fullUrl: `${r.resourceType}/${r.id}`, resource: r })),
    };
    return { patient, practitioner, organization, medicationRequests, bundle };
}
