/**
 * receita-br-core — tipos públicos.
 *
 * Biblioteca offline de construção/validação de prescrições brasileiras
 * representadas como recursos HL7® FHIR® R4. NÃO é conformidade, homologação
 * nem integração com RNDS/SNCR. Veja o README.
 */
/** Tipo de receituário brasileiro. */
export type TipoReceita = "simples" | "rce" | "ret" | "notificacao";
/**
 * Assinatura declarada pelo emissor. A biblioteca não assina nada:
 * apenas registra/valida a declaração.
 * - "qualificada-icp-brasil": certificado ICP-Brasil (Lei 14.063/2020).
 * - "avancada": assinatura eletrônica avançada (Lei 14.063/2020).
 * - "nenhuma": explicitamente sem assinatura eletrônica.
 */
export type TipoAssinatura = "qualificada-icp-brasil" | "avancada" | "nenhuma";
export interface PacienteInput {
    nome: string;
    /** CPF com ou sem máscara. Validado por dígitos verificadores. */
    cpf: string;
    dataNascimento?: string;
}
export interface PrescritorInput {
    nome: string;
    /** Número do CRM (somente dígitos, sem UF). */
    crm: string;
    /** UF do CRM, ex.: "RS". */
    crmUf: string;
    cpf?: string;
}
export interface OrganizacaoInput {
    nome: string;
    /** CNPJ com ou sem máscara. Validado por dígitos verificadores. */
    cnpj: string;
}
export interface MedicamentoInput {
    /** Nome/apresentação do medicamento, ex.: "Clonazepam 2 mg comprimido". */
    nome: string;
    /** Código opcional (ex.: código de terminologia local). Sem terminologia embutida. */
    codigo?: string;
    sistemaCodigo?: string;
    quantidade?: number;
    unidade?: string;
}
export interface PrescricaoInput {
    tipo: TipoReceita;
    paciente: PacienteInput;
    prescritor: PrescritorInput;
    organizacao?: OrganizacaoInput;
    medicamentos: MedicamentoInput[];
    /** Posologia em texto livre, ex.: "1 comprimido à noite por 30 dias". */
    posologia: string;
    /** Data de emissão ISO (yyyy-mm-dd ou datetime). */
    dataEmissao: string;
    /** Data de validade ISO, se houver. */
    dataValidade?: string;
    /** Meio de emissão. Padrão: "eletronico". */
    meio?: "eletronico" | "papel";
    /**
     * Número de numeração SNCR, quando já obtido pela plataforma integrada.
     * A biblioteca não obtém nem verifica esse número junto ao SNCR.
     * Formato exato: NÃO VERIFICADO nesta versão — confirmar na norma/manual
     * do SNCR. Por isso formato divergente gera apenas warning rotulado.
     */
    numeroSncr?: string;
    assinatura?: TipoAssinatura;
    /** Declaração de que a receita está sujeita a retenção na farmácia. */
    retencao?: boolean;
    observacoes?: string;
}
export type Severidade = "erro" | "aviso";
export interface ProblemaValidacao {
    codigo: string;
    severidade: Severidade;
    mensagem: string;
    /** Fonte da regra (norma/artigo ou "estrutural da biblioteca"). */
    fonte: string;
    /** Data a partir da qual a regra vale, quando aplicável (ISO). */
    vigenciaDesde?: string;
    /** true quando a regra NÃO foi verificada na norma: nunca gera "erro". */
    naoVerificado?: boolean;
}
export interface ResultadoValidacao {
    valido: boolean;
    problemas: ProblemaValidacao[];
}
export interface ItemChecklist {
    id: string;
    descricao: string;
    status: "ok" | "pendente" | "nao-aplicavel" | "nao-verificado";
    fonte: string;
}
export interface ChecklistSncr {
    tipo: TipoReceita;
    /** Data-alvo da avaliação (ISO yyyy-mm-dd). */
    dataAlvo: string;
    pronto: boolean;
    itens: ItemChecklist[];
}
/** Recurso FHIR genérico (JSON). Tipos completos de FHIR ficam fora do escopo. */
export type FhirResource = Record<string, unknown> & {
    resourceType: string;
};
export interface PrescricaoFhir {
    patient: FhirResource;
    practitioner: FhirResource;
    organization?: FhirResource;
    medicationRequests: FhirResource[];
    /** Bundle FHIR R4 (type "collection") com todos os recursos acima. */
    bundle: FhirResource;
}
