import { dataIsoValida } from "./datas.js";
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
export type ListaControle =
  | "A1" | "A2" | "A3" | "B1" | "B2" // Notificação de Receita
  | "C1" | "C5" // Receita de Controle Especial
  | "C2-retinoide-sistemico" // Notificação de Receita Especial
  | "C3-talidomida" // Notificação de Receita de Talidomida
  | "antimicrobiano" | "glp1" // sujeita à retenção (RDC 471/2021 + IN 360/2025)
  | "nenhuma" // receita comum, fora do escopo da RDC 1.000/2025
  | "desconhecida";

export type NumeracaoSncr =
  | "obrigatoria"
  | "dispensada-transicao"
  | "nao-aplicavel"
  | "papel-autoridade-sanitaria";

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
export const SNCR_TRANSICAO_ATE = "2027-03-03";
/**
 * Primeiro dia em que a numeração SNCR é obrigatória p/ RCE/RET eletrônicas
 * (art. 18, redação RDC 1.046/2026). Fonte única da constante: validator e
 * checklist importam daqui.
 */
export const SNCR_OBRIGATORIO_DESDE = "2027-03-04";

const F_RDC = "RDC Anvisa 1.000/2025";
const F_TRANSICAO = "RDC Anvisa 1.000/2025, art. 18 (redação RDC 1.046/2026)";
const F_LISTAS = "Portaria SVS/MS 344/1998, Anexo I; RDC 1.000/2025, art. 3º";
const F_RETENCAO = "RDC Anvisa 471/2021; IN Anvisa 360/2025";
const F_ASSINATURA = "RDC Anvisa 1.000/2025, arts. 8º/11; Lei 14.063/2020";

const NOTIFICACAO: Partial<Record<ListaControle, string>> = {
  A1: "A", A2: "A", A3: "A", B1: "B", B2: "B2",
  "C2-retinoide-sistemico": "especial-retinoide",
  "C3-talidomida": "talidomida",
};

export function classificarReceita(input: ClassificacaoInput): ClassificacaoReceita {
  const problemas: ProblemaValidacao[] = [];
  const erro = (codigo: string, mensagem: string, fonte: string, vigenciaDesde?: string) =>
    problemas.push({ codigo, severidade: "erro", mensagem, fonte, vigenciaDesde });
  const aviso = (codigo: string, mensagem: string, fonte: string, naoVerificado = false) =>
    problemas.push({ codigo, severidade: "aviso", mensagem, fonte, naoVerificado: naoVerificado || undefined });

  const meio = input.meio ?? "eletronico";
  const emissao = (input.dataEmissao ?? "").slice(0, 10);
  const emissaoValida = dataIsoValida(input.dataEmissao ?? "");
  if (!emissaoValida)
    erro("data-emissao", "Data de emissão ausente, inválida ou inexistente (esperado ISO yyyy-mm-dd).", "estrutural da biblioteca");

  // --- Tipo pelo art. 3º, IV–VI ---
  let tipo: TipoReceita | null = null;
  let subtipoNotificacao: string | undefined;
  if (input.lista === "nenhuma") tipo = "simples";
  else if (input.lista === "antimicrobiano" || input.lista === "glp1") tipo = "ret";
  else if (input.lista === "C1" || input.lista === "C5") tipo = "rce";
  else if (NOTIFICACAO[input.lista]) {
    if (input.adendoRce && ["A1", "A2", "B1"].includes(input.lista)) tipo = "rce";
    else { tipo = "notificacao"; subtipoNotificacao = NOTIFICACAO[input.lista]; }
  }
  if (input.adendoRce && tipo !== "rce")
    aviso("adendo-fora-de-escopo", "adendoRce declarado fora das listas A1/A2/B1: ignorado.", F_LISTAS, true);
  if (tipo === null) {
    aviso("lista-desconhecida", "Lista de controle desconhecida: impossível classificar. Confira a lista vigente do Anexo I da Portaria 344/1998 (atualizada por RDC).", F_LISTAS, true);
    return { tipo: null, assinaturaExigida: "nao-verificado", numeracao: "nao-aplicavel", plataformaIntegradaExigida: false, retencao: false, problemas, fontes: [F_LISTAS] };
  }

  const controlada = tipo !== "simples";
  const assinaturaExigida: ClassificacaoReceita["assinaturaExigida"] = !controlada
    ? "fora-do-escopo"
    : tipo === "ret" ? "avancada-ou-qualificada" : "qualificada-icp-brasil";

  // --- Numeração SNCR por meio/data (arts. 4º, 7º, 18, 19) ---
  let numeracao: NumeracaoSncr = "nao-aplicavel";
  let plataformaIntegradaExigida = false;
  if (controlada && meio === "eletronico") {
    plataformaIntegradaExigida = true;
    // Data inválida não prova elegibilidade à transição: fail-closed.
    numeracao = tipo === "notificacao" || !emissaoValida || emissao >= SNCR_OBRIGATORIO_DESDE
      ? "obrigatoria" : "dispensada-transicao";
  } else if (tipo === "notificacao" && meio === "papel") {
    numeracao = "papel-autoridade-sanitaria";
  }

  if (controlada && meio === "eletronico") {
    if (!input.numeroSncr?.trim()) {
      if (numeracao === "obrigatoria" && (tipo === "notificacao" || emissaoValida))
        erro("sncr-ausente",
          tipo === "notificacao"
            ? "Notificação de Receita eletrônica exige numeração SNCR, sem exceção de transição."
            : `RCE/RET eletrônica emitida a partir de ${SNCR_OBRIGATORIO_DESDE} exige numeração SNCR.`,
          tipo === "notificacao" ? `${F_RDC}, arts. 4º/7º` : F_TRANSICAO,
          tipo === "notificacao" ? undefined : SNCR_OBRIGATORIO_DESDE);
      else if (numeracao === "dispensada-transicao")
        aviso("sncr-transicao",
          `Sem numeração SNCR: emissão permitida na transição até ${SNCR_TRANSICAO_ATE} e aceita na dispensação dentro da validade; obrigatória a partir de ${SNCR_OBRIGATORIO_DESDE}.`,
          F_TRANSICAO);
    }
    // Assinatura declarada (arts. 8º/11). Não declarada = aviso, nunca presume.
    if (input.assinatura === undefined)
      aviso("assinatura-nao-declarada", "Assinatura eletrônica não declarada; a biblioteca não assina nem verifica assinatura.", F_ASSINATURA);
    else if (input.assinatura === "nenhuma")
      erro("assinatura-ausente", "Receituário controlado eletrônico declarado sem assinatura eletrônica.", F_ASSINATURA);
    else if (assinaturaExigida === "qualificada-icp-brasil" && input.assinatura !== "qualificada-icp-brasil")
      erro("assinatura-qualificada", "Notificação/RCE eletrônica exige assinatura qualificada (ICP-Brasil); avançada (ex.: gov.br) não basta.", F_ASSINATURA);
  }
  if (tipo === "simples" && input.numeroSncr)
    aviso("sncr-simples", "Receita comum com número SNCR declarado: fora do escopo da RDC 1.000/2025; confira a lista.", F_RDC);
  if (controlada && meio === "papel")
    aviso("papel-valido", "Papel segue válido e fora do regime eletrônico do SNCR; demais requisitos da Portaria 344/1998/RDC 471/2021 continuam valendo.", `${F_RDC}, arts. 18–20`);

  const validadeDiasVerificada =
    input.lista === "antimicrobiano" ? 10 : input.lista === "glp1" ? 90 : undefined;

  return {
    tipo,
    subtipoNotificacao,
    assinaturaExigida,
    numeracao,
    plataformaIntegradaExigida,
    retencao: controlada,
    validadeDiasVerificada,
    problemas,
    fontes: [F_LISTAS, F_RDC, F_TRANSICAO, ...(tipo === "ret" ? [F_RETENCAO] : [])],
  };
}

/** Versão legível da classificação (texto, p/ balcão/log). */
export function classificarReceitaTexto(c: ClassificacaoReceita): string {
  const linhas = [
    `tipo=${c.tipo ?? "desconhecido"}${c.subtipoNotificacao ? ` (${c.subtipoNotificacao})` : ""} assinatura=${c.assinaturaExigida} numeracao-sncr=${c.numeracao} plataforma-integrada=${c.plataformaIntegradaExigida ? "sim" : "não"} retencao=${c.retencao ? "sim" : "não"}${c.validadeDiasVerificada ? ` validade=${c.validadeDiasVerificada}d` : ""}`,
    ...c.problemas.map((p) => `[${p.severidade}] ${p.mensagem} (fonte: ${p.fonte})`),
    "Nota: classificação estrutural offline; não é conformidade nem integração com SNCR/RNDS.",
  ];
  return linhas.join("\n");
}
