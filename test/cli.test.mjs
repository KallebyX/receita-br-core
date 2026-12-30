import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const cli = new URL("../dist/cli.js", import.meta.url).pathname;
const rodar = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });

test("CLI --help documenta classificar e sai 0", () => {
  const r = rodar("--help");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /classificar --lista/);
  assert.match(r.stdout, /Códigos de saída/);
});

test("CLI classificar na transição: saída clara, exit 0", () => {
  const r = rodar("classificar", "--lista", "C1", "--data-emissao", "2027-03-03",
    "--assinatura", "qualificada-icp-brasil");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /tipo=rce/);
  assert.match(r.stdout, /numeracao-sncr=dispensada-transicao/);
  assert.match(r.stdout, /não é conformidade/);
});

test("CLI classificar a partir de 04/03/2027 sem número: exit 1", () => {
  const r = rodar("classificar", "--lista", "C1", "--data-emissao", "2027-03-04",
    "--assinatura", "qualificada-icp-brasil");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /numeracao-sncr=obrigatoria/);
  assert.match(r.stdout, /\[erro\].*exige numeração SNCR/);
});

test("CLI classificar com data inexistente: exit 1", () => {
  const r = rodar("classificar", "--lista", "C1", "--data-emissao", "2027-02-30",
    "--assinatura", "qualificada-icp-brasil");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /\[erro\] Data de emissão/);
});

test("CLI classificar aceita arquivo JSON de ClassificacaoInput", () => {
  const dir = mkdtempSync(join(tmpdir(), "receita-br-core-"));
  const arquivo = join(dir, "classificacao.json");
  writeFileSync(arquivo, JSON.stringify({
    lista: "antimicrobiano", dataEmissao: "2027-03-04",
    assinatura: "avancada", numeroSncr: "EXEMPLO-1",
  }));
  const r = rodar("classificar", arquivo);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /tipo=ret/);
  assert.match(r.stdout, /validade=10d/);
});

test("CLI classificar com uso inválido: exit 2", () => {
  assert.equal(rodar("classificar", "--lista", "XX", "--data-emissao", "2027-03-04").status, 2);
  assert.equal(rodar("classificar", "--lista", "C1").status, 2);
  assert.equal(rodar("classificar", "/nao/existe.json").status, 2);
  assert.equal(rodar("comando-inexistente").status, 2);
});
