import { test } from "node:test";
import assert from "node:assert/strict";
import { classificarReceita, classificarReceitaTexto } from "../dist/index.js";

const codigos = (c) => c.problemas.map((p) => p.codigo);
const erros = (c) => c.problemas.filter((p) => p.severidade === "erro").map((p) => p.codigo);

// Notificação: sempre numeração + qualificada, sem transição
for (const [lista, subtipo] of [["A1","A"],["A3","A"],["B1","B"],["B2","B2"],
  ["C2-retinoide-sistemico","especial-retinoide"],["C3-talidomida","talidomida"]]) {
  test(`notificação ${lista} eletrônica sem número é erro mesmo na transição`, () => {
    const c = classificarReceita({ lista, dataEmissao: "2026-12-29", assinatura: "qualificada-icp-brasil" });
    assert.equal(c.tipo, "notificacao");
    assert.equal(c.subtipoNotificacao, subtipo);
    assert.equal(c.numeracao, "obrigatoria");
    assert.equal(c.plataformaIntegradaExigida, true);
    assert.deepEqual(erros(c), ["sncr-ausente"]);
  });
}

test("notificação eletrônica com número e qualificada: sem erros", () => {
  const c = classificarReceita({ lista: "B1", dataEmissao: "2026-12-29",
    assinatura: "qualificada-icp-brasil", numeroSncr: "EXEMPLO-1" });
  assert.deepEqual(erros(c), []);
});

test("notificação com assinatura avançada é erro", () => {
  const c = classificarReceita({ lista: "A1", dataEmissao: "2026-12-29",
    assinatura: "avancada", numeroSncr: "EXEMPLO-1" });
  assert.deepEqual(erros(c), ["assinatura-qualificada"]);
});

test("adendo A2 declarado vira RCE; sem adendo é notificação", () => {
  assert.equal(classificarReceita({ lista: "A2", dataEmissao: "2026-12-29" }).tipo, "notificacao");
  const c = classificarReceita({ lista: "A2", adendoRce: true, dataEmissao: "2026-12-29",
    assinatura: "qualificada-icp-brasil" });
  assert.equal(c.tipo, "rce");
  assert.equal(c.numeracao, "dispensada-transicao");
});

// RCE/RET: transição até 03/03/2027, obrigatória de 04/03/2027
for (const lista of ["C1", "C5", "antimicrobiano", "glp1"]) {
  test(`${lista} eletrônica sem número em 03/03/2027: só aviso de transição`, () => {
    const c = classificarReceita({ lista, dataEmissao: "2027-03-03",
      assinatura: "qualificada-icp-brasil" });
    assert.equal(c.numeracao, "dispensada-transicao");
    assert.deepEqual(erros(c), []);
    assert.ok(codigos(c).includes("sncr-transicao"));
  });
  test(`${lista} eletrônica sem número em 04/03/2027: erro`, () => {
    const c = classificarReceita({ lista, dataEmissao: "2027-03-04",
      assinatura: "qualificada-icp-brasil" });
    assert.equal(c.numeracao, "obrigatoria");
    assert.deepEqual(erros(c), ["sncr-ausente"]);
  });
}

test("RET aceita assinatura avançada; RCE não", () => {
  const ret = classificarReceita({ lista: "antimicrobiano", dataEmissao: "2026-12-29", assinatura: "avancada" });
  assert.equal(ret.tipo, "ret");
  assert.equal(ret.assinaturaExigida, "avancada-ou-qualificada");
  assert.deepEqual(erros(ret), []);
  const rce = classificarReceita({ lista: "C1", dataEmissao: "2026-12-29", assinatura: "avancada" });
  assert.deepEqual(erros(rce), ["assinatura-qualificada"]);
});

test("validades verificadas só onde a IN 360/2025 fixa", () => {
  assert.equal(classificarReceita({ lista: "antimicrobiano", dataEmissao: "2026-12-29" }).validadeDiasVerificada, 10);
  assert.equal(classificarReceita({ lista: "glp1", dataEmissao: "2026-12-29" }).validadeDiasVerificada, 90);
  assert.equal(classificarReceita({ lista: "C1", dataEmissao: "2026-12-29" }).validadeDiasVerificada, undefined);
});

// Papel e comum: fora do regime eletrônico
test("notificação em papel: numeração da autoridade sanitária, sem plataforma", () => {
  const c = classificarReceita({ lista: "B1", meio: "papel", dataEmissao: "2027-06-01" });
  assert.equal(c.numeracao, "papel-autoridade-sanitaria");
  assert.equal(c.plataformaIntegradaExigida, false);
  assert.deepEqual(erros(c), []);
});

test("RCE em papel depois do prazo: sem exigência SNCR eletrônica", () => {
  const c = classificarReceita({ lista: "C1", meio: "papel", dataEmissao: "2027-06-01" });
  assert.equal(c.numeracao, "nao-aplicavel");
  assert.deepEqual(erros(c), []);
});

test("receita comum fora de escopo; com número SNCR gera aviso", () => {
  const c = classificarReceita({ lista: "nenhuma", dataEmissao: "2027-06-01", numeroSncr: "X-1" });
  assert.equal(c.tipo, "simples");
  assert.equal(c.numeracao, "nao-aplicavel");
  assert.ok(codigos(c).includes("sncr-simples"));
});

test("lista desconhecida não classifica e nunca gera erro de regra", () => {
  const c = classificarReceita({ lista: "desconhecida", dataEmissao: "2026-12-29" });
  assert.equal(c.tipo, null);
  assert.ok(c.problemas.every((p) => p.severidade === "aviso" && p.naoVerificado));
});

test("assinatura não declarada é aviso; declarada nenhuma é erro", () => {
  assert.ok(codigos(classificarReceita({ lista: "C1", dataEmissao: "2026-12-29" })).includes("assinatura-nao-declarada"));
  assert.deepEqual(erros(classificarReceita({ lista: "C1", dataEmissao: "2026-12-29", assinatura: "nenhuma" })),
    ["assinatura-ausente"]);
});

test("texto legível traz tipo, numeração e nota de não-conformidade", () => {
  const t = classificarReceitaTexto(classificarReceita({ lista: "glp1", dataEmissao: "2027-03-04", assinatura: "avancada" }));
  assert.match(t, /tipo=ret/);
  assert.match(t, /numeracao-sncr=obrigatoria/);
  assert.match(t, /não é conformidade/);
});

// Regressão v0.2.1: data inexistente não classifica como transição.
for (const dataEmissao of ["2027-02-30", "2027-13-01", "2027-02-29", "2027-04-31"]) {
  test(`classificador rejeita data inexistente ${dataEmissao}`, () => {
    const c = classificarReceita({ lista: "C1", dataEmissao, assinatura: "qualificada-icp-brasil" });
    assert.ok(erros(c).includes("data-emissao"));
    assert.notEqual(c.numeracao, "dispensada-transicao"); // fail-closed
    assert.ok(!codigos(c).includes("sncr-transicao"));
  });
}

test("classificador aceita 29/02 em ano bissexto", () => {
  const c = classificarReceita({ lista: "C1", dataEmissao: "2028-02-29",
    assinatura: "qualificada-icp-brasil", numeroSncr: "EXEMPLO-1" });
  assert.deepEqual(erros(c), []);
});

test("constante SNCR única exportada no index", async () => {
  const index = await import("../dist/index.js");
  assert.equal(index.SNCR_OBRIGATORIO_DESDE, "2027-03-04");
  assert.equal(index.SNCR_TRANSICAO_ATE, "2027-03-03");
  assert.equal(index.SNCR_OBRIGATORIO_DESDE_SNCR, undefined);
});
