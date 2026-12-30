import type { ProblemaValidacao, TipoAssinatura, TipoReceita } from "./types.js";
/**
 * Classificador/validador estrutural da transição SNCR.
 *
 * Responde, para uma receita declarada: qual o tipo de receituário, qual
 * assinatura é exigida e se a numeração SNCR é obrigatória, dispensada na
 * transição ou não aplicável — por lista de controle, meio e data de emissão.
 *
 * Fontes (consulta 2026-12-29; URLs em SNCR.md):
 * - RDC Anvisa nº 1.000, de 11/12/2025 (DOU 15/12/2025), arts. 2º–4º, 7º,
 *   8º, 10, 11, 18 e 19, com art. 18 na redação da RDC nº 1.046, de
 *   29/10/2026 (DOU 03/11/2026): RCE e receita sujeita à retenção
 *   eletrônicas podem sair sem numeração SNCR até 03/03/2027; obrigatória
 *   a partir de 04/03/2027; aceitas na validade se emitidas na transição.
 *   Notificação eletrônica não tem exceção. Papel segue válido.
 * - Listas: Portaria SVS/MS nº 344/1998, Anexo I (atualizações por RDC),
 *   conforme definições do art. 3º, IV–VI, da RDC 1.000/2025.
 * - Retenção: RDC nº 471/2021; substâncias e validades na IN nº 360, de
 *   23/04/2025 (antimicrobianos 10 dias; agonistas GLP-1 90 dias).
 * - Assinatura: RDC 1.000/2025, arts. 8º (Notificação/RCE: qualificada
 *   ICP-Brasil) e 11 (retenção: avançada ou qualificada); Lei 14.063/2020.
 *
 * Isto NÃO é conformidade, homologação nem integração com SNCR/RNDS: não
 * obtém numeração, não verifica autenticidade de assinatura/número e não
 * substitui a norma nem a plataforma integrada exigida pelo art. 4º.
 * Regras não verificadas geram só "aviso" rotulado `naoVerificado`.
 */
/** Lista/grupo de controle declarado pelo chamador (sem terminologia embutida). */
export type ListaControle = "A1" | "A2" | "A3" | "B1" | "B2" | "C1" | "C5" | "C2-retinoide-sistemico" | "C3-talidomida" | "antimicrobiano" | "glp1" | "nenhuma" | "desconhecida";
export type NumeracaoSncr = "obrigatoria" | "dispensada-transicao" | "nao-aplicavel" | "papel-autoridade-sanitaria";
export interface ClassificacaoInput {
    lista: ListaControle;
    /**
     * true quando a substância de lista A1/A2/B1 cai em adendo que manda
     * Receita de Controle Especial em vez de Notificação (art. 3º, V).
     * A biblioteca não conhece os adendos: quem declara é o chamador.
     */
    adendoRce?: boolean;
    meio?: "eletronico" | "papel";
    /** Data de emissão ISO (yyyy-mm-dd ou datetime). No eletrônico, é a data da assinatura (art. 12). */
    dataEmissao: string;
    assinatura?: TipoAssinatura;
    numeroSncr?: string;
}
export interface ClassificacaoReceita {
    /** Tipo de receituário; null quando a lista é desconhecida. */
    tipo: TipoReceita | null;
    /** Subtipo de notificação, quando aplicável: "A" | "B" | "B2" | "especial-retinoide" | "talidomida". */
    subtipoNotificacao?: string;
    assinaturaExigida: "qualificada-icp-brasil" | "avancada-ou-qualificada" | "fora-do-escopo" | "nao-verificado";
    numeracao: NumeracaoSncr;
    /** Serviço de prescrição integrado ao SNCR via API exigido (art. 4º). */
    plataformaIntegradaExigida: boolean;
    /** Receita/notificação retida na dispensação. */
    retencao: boolean;
    /** Validade em dias SOMENTE onde verificada na norma (IN 360/2025). */
    validadeDiasVerificada?: number;
    problemas: ProblemaValidacao[];
    fontes: string[];
}
/** Último dia da transição sem numeração SNCR p/ RCE/RET eletrônicas (art. 18). */
export declare const SNCR_TRANSICAO_ATE = "2027-03-03";
/**
 * Primeiro dia em que a numeração SNCR é obrigatória p/ RCE/RET eletrônicas
 * (art. 18, redação RDC 1.046/2026). Fonte única da constante: validator e
 * checklist importam daqui.
 */
export declare const SNCR_OBRIGATORIO_DESDE = "2027-03-04";
export declare function classificarReceita(input: ClassificacaoInput): ClassificacaoReceita;
/** Versão legível da classificação (texto, p/ balcão/log). */
export declare function classificarReceitaTexto(c: ClassificacaoReceita): string;
