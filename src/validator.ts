import { dataIsoValida } from "./datas.js";
import { cnpjValido, cpfValido, crmFormatoValido } from "./identifiers.js";
import { SNCR_OBRIGATORIO_DESDE } from "./sncr.js";
import type { PrescricaoInput, ProblemaValidacao, ResultadoValidacao } from "./types.js";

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

// Reexportado por compatibilidade; a definição única vive em sncr.ts.
export { SNCR_OBRIGATORIO_DESDE } from "./sncr.js";

const FONTE_RDC = "RDC Anvisa 1.000/2025, alt. RDC 1.046/2026";
const FONTE_ASSINATURA = "RDC Anvisa 1.000/2025 arts. 8º/11; Lei 14.063/2020";
const FONTE_ESTRUTURAL = "estrutural da biblioteca (mínimo p/ MedicationRequest FHIR R4)";
const FONTE_NAO_VERIFICADO = "não verificado — confirmar na norma";

function dia(valor: string): string {
  return valor.slice(0, 10);
}

export function validarPrescricao(input: PrescricaoInput): ResultadoValidacao {
  const problemas: ProblemaValidacao[] = [];
  const erro = (codigo: string, mensagem: string, fonte: string, vigenciaDesde?: string) =>
    problemas.push({ codigo, severidade: "erro", mensagem, fonte, vigenciaDesde });
  const aviso = (
    codigo: string,
    mensagem: string,
    fonte: string,
    opts?: { vigenciaDesde?: string; naoVerificado?: boolean },
  ) => problemas.push({ codigo, severidade: "aviso", mensagem, fonte, ...opts });

  const meio = input.meio ?? "eletronico";
  const controlada = input.tipo !== "simples";

  // --- Estrutural mínimo (todos os tipos) ---
  if (!input.paciente?.nome?.trim()) erro("paciente-nome", "Nome do paciente é obrigatório.", FONTE_ESTRUTURAL);
  if (!input.paciente?.cpf || !cpfValido(input.paciente.cpf))
    erro("paciente-cpf", "CPF do paciente ausente ou com dígitos verificadores inválidos.", "algoritmo módulo 11 (Receita Federal)");
  if (!input.prescritor?.nome?.trim()) erro("prescritor-nome", "Nome do prescritor é obrigatório.", FONTE_ESTRUTURAL);
  if (!crmFormatoValido(input.prescritor?.crm ?? "", input.prescritor?.crmUf ?? ""))
    erro("prescritor-crm", "CRM do prescritor fora do formato número/UF (formato apenas; não prova registro ativo).", FONTE_ESTRUTURAL);
  if (input.prescritor?.cpf && !cpfValido(input.prescritor.cpf))
    erro("prescritor-cpf", "CPF do prescritor com dígitos verificadores inválidos.", "algoritmo módulo 11 (Receita Federal)");
  if (!input.medicamentos?.length) erro("medicamentos", "Ao menos um medicamento é obrigatório.", FONTE_ESTRUTURAL);
  for (const [i, med] of (input.medicamentos ?? []).entries())
    if (!med.nome?.trim()) erro("medicamento-nome", `Medicamento ${i + 1} sem nome.`, FONTE_ESTRUTURAL);
  if (!input.posologia?.trim()) erro("posologia", "Posologia é obrigatória.", FONTE_ESTRUTURAL);
  if (!input.dataEmissao || !dataIsoValida(input.dataEmissao))
    erro("data-emissao", "Data de emissão ausente ou inválida (esperado ISO).", FONTE_ESTRUTURAL);
  if (input.dataValidade && !dataIsoValida(input.dataValidade))
    erro("data-validade", "Data de validade inválida ou inexistente (esperado ISO).", FONTE_ESTRUTURAL);
  else if (
    input.dataValidade &&
    input.dataEmissao &&
    dataIsoValida(input.dataEmissao) &&
    dia(input.dataValidade) < dia(input.dataEmissao)
  )
    erro("data-validade", "Data de validade anterior à data de emissão.", FONTE_ESTRUTURAL);

  // --- Organização: exigida pela biblioteca p/ receituário controlado ---
  if (controlada && !input.organizacao)
    aviso(
      "organizacao-ausente",
      "Receituário controlado sem organização emissora identificada (CNPJ). Exigência exata por tipo: não verificado — confirmar na norma.",
      FONTE_NAO_VERIFICADO,
      { naoVerificado: true },
    );
  if (input.organizacao && !cnpjValido(input.organizacao.cnpj))
    erro("organizacao-cnpj", "CNPJ da organização com dígitos verificadores inválidos.", "algoritmo módulo 11 (Receita Federal)");

  // --- Numeração SNCR (só meio eletrônico) ---
  if (meio === "eletronico" && controlada) {
    const emissao = input.dataEmissao ? dia(input.dataEmissao) : "";
    const emissaoValida = input.dataEmissao ? dataIsoValida(input.dataEmissao) : false;
    // Data inválida já gera erro próprio; não julgar transição/obrigatoriedade
    // por comparação de string com uma data que não existe.
    const exigidoAgora =
      input.tipo === "notificacao" || (emissaoValida && emissao >= SNCR_OBRIGATORIO_DESDE);
    if (!input.numeroSncr?.trim()) {
      if (exigidoAgora)
        erro(
          "sncr-ausente",
          input.tipo === "notificacao"
            ? "Notificação de Receita eletrônica exige numeração SNCR (sem exceção de transição)."
            : `RCE/RET eletrônica emitida a partir de ${SNCR_OBRIGATORIO_DESDE} exige numeração SNCR.`,
          `${FONTE_RDC}, art. 18`,
          input.tipo === "notificacao" ? undefined : SNCR_OBRIGATORIO_DESDE,
        );
      else if (emissaoValida)
        aviso(
          "sncr-transicao",
          `Sem numeração SNCR: permitido na transição até 03/03/2027; obrigatório a partir de ${SNCR_OBRIGATORIO_DESDE}.`,
          `${FONTE_RDC}, art. 18`,
          { vigenciaDesde: SNCR_OBRIGATORIO_DESDE },
        );
    } else if (!/^[A-Za-z0-9][A-Za-z0-9./-]*$/.test(input.numeroSncr.trim())) {
      aviso(
        "sncr-formato",
        "Formato do número SNCR fora do padrão alfanumérico esperado. Formato exato: não verificado — confirmar na norma/manual do SNCR.",
        FONTE_NAO_VERIFICADO,
        { naoVerificado: true },
      );
    }
  }
  if (input.tipo === "simples" && input.numeroSncr)
    aviso("sncr-simples", "Receita simples com número SNCR declarado: simples está fora do escopo da RDC 1.000/2025; confira o tipo.", FONTE_RDC);

  // --- Assinatura eletrônica declarada ---
  if (meio === "eletronico" && controlada) {
    const exigeQualificada = input.tipo === "rce" || input.tipo === "notificacao";
    if (input.assinatura === undefined)
      aviso("assinatura-nao-declarada", "Assinatura eletrônica não declarada; a biblioteca não assina nem verifica assinatura.", FONTE_ASSINATURA);
    else if (input.assinatura === "nenhuma")
      erro("assinatura-ausente", "Receituário controlado eletrônico declarado sem assinatura eletrônica.", FONTE_ASSINATURA);
    else if (exigeQualificada && input.assinatura !== "qualificada-icp-brasil")
      erro("assinatura-qualificada", "Notificação/RCE eletrônica exige assinatura qualificada (ICP-Brasil).", FONTE_ASSINATURA);
  }

  // --- Retenção / validade: prazos exatos NÃO verificados => só aviso ---
  if ((input.tipo === "ret" || input.tipo === "notificacao" || input.tipo === "rce") && input.retencao === false)
    aviso(
      "retencao-declarada-falsa",
      "Tipo sujeito a controle declarado sem retenção. Regra exata de retenção/vias por tipo: não verificado — confirmar na norma.",
      FONTE_NAO_VERIFICADO,
      { naoVerificado: true },
    );
  if (controlada && input.dataValidade && input.dataEmissao && dataIsoValida(input.dataValidade) && dataIsoValida(input.dataEmissao)) {
    const dias = (Date.parse(dia(input.dataValidade)) - Date.parse(dia(input.dataEmissao))) / 86_400_000;
    if (dias > 30)
      aviso(
        "validade-longa",
        `Validade de ${dias} dias para receituário controlado. Prazo máximo por tipo: não verificado — confirmar na norma.`,
        FONTE_NAO_VERIFICADO,
        { naoVerificado: true },
      );
  }

  return { valido: !problemas.some((p) => p.severidade === "erro"), problemas };
}
