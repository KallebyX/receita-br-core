import { SNCR_OBRIGATORIO_DESDE } from "./sncr.js";
import { validarPrescricao } from "./validator.js";
/**
 * Checklist SNCR-ready: o que falta para a prescrição eletrônica controlada
 * estar pronta para o regime a partir de 04/03/2027 (RDC 1.000/2025, alt.
 * RDC 1.046/2026, art. 18). Não integra com o SNCR nem obtém numeração.
 */
export function checklistSncr(input, dataAlvo = SNCR_OBRIGATORIO_DESDE) {
    const itens = [];
    const controlada = input.tipo !== "simples";
    const eletronico = (input.meio ?? "eletronico") === "eletronico";
    if (!controlada || !eletronico) {
        itens.push({
            id: "escopo",
            descricao: !controlada
                ? "Receita simples está fora do escopo da RDC 1.000/2025 (sem numeração SNCR)."
                : "Receita em papel segue válida e fora do regime eletrônico do SNCR.",
            status: "nao-aplicavel",
            fonte: "RDC Anvisa 1.000/2025",
        });
        return { tipo: input.tipo, dataAlvo, pronto: true, itens };
    }
    itens.push({
        id: "numeracao-sncr",
        descricao: input.numeroSncr?.trim()
            ? "Numeração SNCR presente na prescrição (autenticidade não verificada por esta biblioteca)."
            : `Obter numeração SNCR via plataforma integrada antes de emitir (obrigatória a partir de ${SNCR_OBRIGATORIO_DESDE} p/ RCE/RET; sempre p/ Notificação).`,
        status: input.numeroSncr?.trim() ? "ok" : "pendente",
        fonte: "RDC Anvisa 1.000/2025, alt. RDC 1.046/2026, arts. 4º e 18",
    });
    const exigeQualificada = input.tipo === "rce" || input.tipo === "notificacao";
    const assinaturaOk = input.assinatura === "qualificada-icp-brasil" ||
        (!exigeQualificada && input.assinatura === "avancada");
    itens.push({
        id: "assinatura",
        descricao: exigeQualificada
            ? "Assinatura qualificada ICP-Brasil do prescritor (esta biblioteca não assina)."
            : "Assinatura avançada ou qualificada ICP-Brasil do prescritor (esta biblioteca não assina).",
        status: assinaturaOk ? "ok" : "pendente",
        fonte: "RDC Anvisa 1.000/2025 arts. 8º/11; Lei 14.063/2020",
    });
    itens.push({
        id: "plataforma-integrada",
        descricao: "Emissão por serviço de prescrição eletrônica integrado ao SNCR via API (credenciamento/integração fora do escopo desta biblioteca).",
        status: "nao-verificado",
        fonte: "RDC Anvisa 1.000/2025, art. 4º",
    });
    const validacao = validarPrescricao({ ...input, dataEmissao: dataAlvo });
    const erros = validacao.problemas.filter((p) => p.severidade === "erro");
    itens.push({
        id: "validacao-regras",
        descricao: erros.length
            ? `Validação offline na data-alvo encontrou ${erros.length} erro(s): ${erros.map((e) => e.codigo).join(", ")}.`
            : "Validação offline das regras implementadas sem erros na data-alvo.",
        status: erros.length ? "pendente" : "ok",
        fonte: "regras desta biblioteca (fontes por regra em validarPrescricao)",
    });
    return {
        tipo: input.tipo,
        dataAlvo,
        pronto: itens.every((i) => i.status === "ok" || i.status === "nao-aplicavel"),
        itens,
    };
}
/** Versão legível do checklist (texto). */
export function checklistSncrTexto(checklist) {
    const marca = { ok: "[ok]", pendente: "[ ]", "nao-aplicavel": "[-]", "nao-verificado": "[?]" };
    const linhas = [
        `Checklist SNCR-ready — tipo=${checklist.tipo} data-alvo=${checklist.dataAlvo} pronto=${checklist.pronto ? "sim" : "não"}`,
        ...checklist.itens.map((i) => `${marca[i.status]} ${i.descricao} (fonte: ${i.fonte})`),
        "Nota: checklist offline; não é integração com SNCR/RNDS nem garantia de conformidade.",
    ];
    return linhas.join("\n");
}
