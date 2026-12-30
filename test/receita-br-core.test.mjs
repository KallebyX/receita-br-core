import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  checklistSncr,
  checklistSncrTexto,
  cnpjValido,
  construirPrescricao,
  cpfValido,
  crmFormatoValido,
  validarPrescricao,
} from "../dist/index.js";

const rce = JSON.parse(readFileSync(new URL("../fixtures/rce-sintetica.json", import.meta.url), "utf8"));
const simples = JSON.parse(readFileSync(new URL("../fixtures/simples-sintetica.json", import.meta.url), "utf8"));
delete rce._aviso;
delete simples._aviso;

test("CPF/CNPJ dígitos verificadores (fixtures sintéticas)", () => {
  assert.equal(cpfValido("111.444.777-35"), true);
  assert.equal(cpfValido("111.444.777-36"), false);
  assert.equal(cpfValido("111.111.111-11"), false);
  assert.equal(cnpjValido("11.222.333/0001-81"), true);
  assert.equal(cnpjValido("11.222.333/0001-82"), false);
});

test("CRM formato número/UF", () => {
  assert.equal(crmFormatoValido("123456", "RS"), true);
  assert.equal(crmFormatoValido("123456", "XX"), false);
  assert.equal(crmFormatoValido("12", "RS"), false);
});

test("construtor gera Patient/Practitioner/Organization/MedicationRequest/Bundle", () => {
  const fhir = construirPrescricao(rce);
  assert.equal(fhir.patient.resourceType, "Patient");
  assert.equal(fhir.practitioner.resourceType, "Practitioner");
  assert.equal(fhir.organization.resourceType, "Organization");
  assert.equal(fhir.medicationRequests.length, 1);
  const mr = fhir.medicationRequests[0];
  assert.equal(mr.status, "active");
  assert.equal(mr.intent, "order");
  assert.equal(mr.subject.reference, "Patient/paciente");
  assert.ok(mr.identifier.some((i) => i.value === "EXEMPLO-SINTETICO-0001"));
  assert.equal(fhir.bundle.type, "collection");
  assert.equal(fhir.bundle.entry.length, 4);
});

test("RCE sintética completa após 04/03/2027 é válida", () => {
  const r = validarPrescricao(rce);
  assert.equal(r.valido, true, JSON.stringify(r.problemas));
});

test("RCE eletrônica sem SNCR a partir de 04/03/2027 é erro com fonte", () => {
  const r = validarPrescricao({ ...rce, numeroSncr: undefined, dataEmissao: "2027-03-04" });
  assert.equal(r.valido, false);
  const p = r.problemas.find((x) => x.codigo === "sncr-ausente");
  assert.ok(p && p.fonte.includes("1.046/2026") && p.vigenciaDesde === "2027-03-04");
});

test("RCE eletrônica sem SNCR até 03/03/2027 é só aviso de transição", () => {
  const r = validarPrescricao({ ...rce, numeroSncr: undefined, dataEmissao: "2027-03-03" });
  assert.equal(r.valido, true);
  assert.ok(r.problemas.some((x) => x.codigo === "sncr-transicao" && x.severidade === "aviso"));
});

test("Notificação eletrônica sem SNCR é erro mesmo antes de 2027", () => {
  const r = validarPrescricao({ ...rce, tipo: "notificacao", numeroSncr: undefined, dataEmissao: "2026-12-29" });
  assert.equal(r.valido, false);
  assert.ok(r.problemas.some((x) => x.codigo === "sncr-ausente"));
});

test("RET aceita assinatura avançada; RCE exige qualificada ICP-Brasil", () => {
  assert.equal(validarPrescricao({ ...rce, tipo: "ret", assinatura: "avancada" }).valido, true);
  const r = validarPrescricao({ ...rce, assinatura: "avancada" });
  assert.equal(r.valido, false);
  assert.ok(r.problemas.some((x) => x.codigo === "assinatura-qualificada"));
});

test("receita simples sintética válida e fora do SNCR", () => {
  assert.equal(validarPrescricao(simples).valido, true);
  const c = checklistSncr(simples);
  assert.equal(c.pronto, true);
  assert.equal(c.itens[0].status, "nao-aplicavel");
});

test("regra não verificada nunca reprova (formato SNCR = aviso rotulado)", () => {
  const r = validarPrescricao({ ...rce, numeroSncr: "### formato estranho ###" });
  assert.equal(r.valido, true);
  const p = r.problemas.find((x) => x.codigo === "sncr-formato");
  assert.ok(p && p.severidade === "aviso" && p.naoVerificado === true);
});

test("checklist SNCR-ready: pendências e texto", () => {
  const incompleta = { ...rce, numeroSncr: undefined, assinatura: undefined };
  const c = checklistSncr(incompleta);
  assert.equal(c.pronto, false);
  assert.ok(c.itens.some((i) => i.id === "numeracao-sncr" && i.status === "pendente"));
  assert.ok(c.itens.some((i) => i.id === "plataforma-integrada" && i.status === "nao-verificado"));
  assert.match(checklistSncrTexto(c), /Checklist SNCR-ready/);
  const completa = checklistSncr(rce);
  assert.ok(completa.itens.filter((i) => i.id !== "plataforma-integrada").every((i) => i.status === "ok"));
});

test("CPF inválido e validade anterior à emissão são erros", () => {
  const r = validarPrescricao({
    ...simples,
    paciente: { nome: "X", cpf: "123.456.789-00" },
    dataValidade: "2020-01-01",
  });
  assert.equal(r.valido, false);
  assert.ok(r.problemas.some((x) => x.codigo === "paciente-cpf"));
  assert.ok(r.problemas.some((x) => x.codigo === "data-validade"));
});

// Regressão v0.2.1: Date.parse rolava data inexistente p/ o mês seguinte
// (2027-02-30 -> 2027-03-02), perto da fronteira SNCR de 03/03 isso importa.
for (const dataEmissao of ["2027-02-30", "2027-13-01", "2027-02-29", "2027-04-31",
  "2027-00-10", "2027-01-00", "2027-02-30T10:00:00-03:00"]) {
  test(`data de emissão inexistente ${dataEmissao} é erro`, () => {
    const r = validarPrescricao({ ...rce, dataEmissao });
    assert.equal(r.valido, false);
    assert.ok(r.problemas.some((p) => p.codigo === "data-emissao" && p.severidade === "erro"));
    // sem julgamento de transição/obrigatoriedade sobre data que não existe
    assert.ok(!r.problemas.some((p) => p.codigo === "sncr-transicao"));
  });
}

test("data de validade inexistente é erro", () => {
  const r = validarPrescricao({ ...rce, dataValidade: "2027-02-30" });
  assert.equal(r.valido, false);
  assert.ok(r.problemas.some((p) => p.codigo === "data-validade" && p.severidade === "erro"));
});

test("29/02 em ano bissexto é aceito", () => {
  const r = validarPrescricao({ ...rce, dataEmissao: "2028-02-29", dataValidade: "2028-03-30" });
  assert.equal(r.valido, true, JSON.stringify(r.problemas));
});
