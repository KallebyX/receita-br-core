import { dataIsoValida } from "./datas.js";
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
const NOTIFICACAO = {
    A1: "A", A2: "A", A3: "A", B1: "B", B2: "B2",
    "C2-retinoide-sistemico": "especial-retinoide",
    "C3-talidomida": "talidomida",
};
export function classificarReceita(input) {
    const problemas = [];
    const erro = (codigo, mensagem, fonte, vigenciaDesde) => problemas.push({ codigo, severidade: "erro", mensagem, fonte, vigenciaDesde });
    const aviso = (codigo, mensagem, fonte, naoVerificado = false) => problemas.push({ codigo, severidade: "aviso", mensagem, fonte, naoVerificado: naoVerificado || undefined });
    const meio = input.meio ?? "eletronico";
    const emissao = (input.dataEmissao ?? "").slice(0, 10);
    const emissaoValida = dataIsoValida(input.dataEmissao ?? "");
    if (!emissaoValida)
        erro("data-emissao", "Data de emissão ausente, inválida ou inexistente (esperado ISO yyyy-mm-dd).", "estrutural da biblioteca");
    // --- Tipo pelo art. 3º, IV–VI ---
    let tipo = null;
    let subtipoNotificacao;
    if (input.lista === "nenhuma")
        tipo = "simples";
    else if (input.lista === "antimicrobiano" || input.lista === "glp1")
        tipo = "ret";
    else if (input.lista === "C1" || input.lista === "C5")
        tipo = "rce";
    else if (NOTIFICACAO[input.lista]) {
        if (input.adendoRce && ["A1", "A2", "B1"].includes(input.lista))
            tipo = "rce";
        else {
            tipo = "notificacao";
            subtipoNotificacao = NOTIFICACAO[input.lista];
        }
    }
    if (input.adendoRce && tipo !== "rce")
        aviso("adendo-fora-de-escopo", "adendoRce declarado fora das listas A1/A2/B1: ignorado.", F_LISTAS, true);
    if (tipo === null) {
        aviso("lista-desconhecida", "Lista de controle desconhecida: impossível classificar. Confira a lista vigente do Anexo I da Portaria 344/1998 (atualizada por RDC).", F_LISTAS, true);
        return { tipo: null, assinaturaExigida: "nao-verificado", numeracao: "nao-aplicavel", plataformaIntegradaExigida: false, retencao: false, problemas, fontes: [F_LISTAS] };
    }
    const controlada = tipo !== "simples";
    const assinaturaExigida = !controlada
        ? "fora-do-escopo"
        : tipo === "ret" ? "avancada-ou-qualificada" : "qualificada-icp-brasil";
    // --- Numeração SNCR por meio/data (arts. 4º, 7º, 18, 19) ---
    let numeracao = "nao-aplicavel";
    let plataformaIntegradaExigida = false;
    if (controlada && meio === "eletronico") {
        plataformaIntegradaExigida = true;
        // Data inválida não prova elegibilidade à transição: fail-closed.
        numeracao = tipo === "notificacao" || !emissaoValida || emissao >= SNCR_OBRIGATORIO_DESDE
            ? "obrigatoria" : "dispensada-transicao";
    }
    else if (tipo === "notificacao" && meio === "papel") {
        numeracao = "papel-autoridade-sanitaria";
    }
    if (controlada && meio === "eletronico") {
        if (!input.numeroSncr?.trim()) {
            if (numeracao === "obrigatoria" && (tipo === "notificacao" || emissaoValida))
                erro("sncr-ausente", tipo === "notificacao"
                    ? "Notificação de Receita eletrônica exige numeração SNCR, sem exceção de transição."
                    : `RCE/RET eletrônica emitida a partir de ${SNCR_OBRIGATORIO_DESDE} exige numeração SNCR.`, tipo === "notificacao" ? `${F_RDC}, arts. 4º/7º` : F_TRANSICAO, tipo === "notificacao" ? undefined : SNCR_OBRIGATORIO_DESDE);
            else if (numeracao === "dispensada-transicao")
                aviso("sncr-transicao", `Sem numeração SNCR: emissão permitida na transição até ${SNCR_TRANSICAO_ATE} e aceita na dispensação dentro da validade; obrigatória a partir de ${SNCR_OBRIGATORIO_DESDE}.`, F_TRANSICAO);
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
    const validadeDiasVerificada = input.lista === "antimicrobiano" ? 10 : input.lista === "glp1" ? 90 : undefined;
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
export function classificarReceitaTexto(c) {
    const linhas = [
        `tipo=${c.tipo ?? "desconhecido"}${c.subtipoNotificacao ? ` (${c.subtipoNotificacao})` : ""} assinatura=${c.assinaturaExigida} numeracao-sncr=${c.numeracao} plataforma-integrada=${c.plataformaIntegradaExigida ? "sim" : "não"} retencao=${c.retencao ? "sim" : "não"}${c.validadeDiasVerificada ? ` validade=${c.validadeDiasVerificada}d` : ""}`,
        ...c.problemas.map((p) => `[${p.severidade}] ${p.mensagem} (fonte: ${p.fonte})`),
        "Nota: classificação estrutural offline; não é conformidade nem integração com SNCR/RNDS.",
    ];
    return linhas.join("\n");
}
