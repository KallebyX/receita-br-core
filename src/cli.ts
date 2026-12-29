#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { construirPrescricao } from "./builder.js";
import { checklistSncr, checklistSncrTexto } from "./checklist.js";
import { validarPrescricao } from "./validator.js";
import type { PrescricaoInput } from "./types.js";

/** Prescrição sintética de exemplo (nenhum dado real). */
export const EXEMPLO_RCE: PrescricaoInput = {
  tipo: "rce",
  paciente: { nome: "Maria Exemplo Sintética", cpf: "111.444.777-35", dataNascimento: "1990-01-15" },
  prescritor: { nome: "João Prescritor Exemplo", crm: "123456", crmUf: "RS" },
  organizacao: { nome: "Clínica Exemplo LTDA", cnpj: "11.222.333/0001-81" },
  medicamentos: [{ nome: "Clonazepam 2 mg comprimido (exemplo sintético)", quantidade: 30, unidade: "comprimido" }],
  posologia: "1 comprimido à noite por 30 dias (exemplo sintético)",
  dataEmissao: "2027-03-10",
  dataValidade: "2027-04-09",
  meio: "eletronico",
  numeroSncr: "EXEMPLO-SINTETICO-0001",
  assinatura: "qualificada-icp-brasil",
  retencao: true,
};

function uso(): never {
  console.error(
    [
      "Uso:",
      "  receita-br-core validar <arquivo.json>     valida prescrição (JSON de PrescricaoInput)",
      "  receita-br-core checklist <arquivo.json>   checklist SNCR-ready (texto + JSON)",
      "  receita-br-core exemplo rce                imprime exemplo sintético RCE (input, validação, Bundle FHIR)",
    ].join("\n"),
  );
  process.exit(2);
}

function lerPrescricao(caminho: string): PrescricaoInput {
  const bruto = JSON.parse(readFileSync(caminho, "utf8")) as Record<string, unknown>;
  return (bruto.prescricao ?? bruto) as PrescricaoInput;
}

function main(argv: string[]): void {
  const [comando, arg] = argv;
  if (comando === "validar" && arg) {
    const resultado = validarPrescricao(lerPrescricao(arg));
    console.log(JSON.stringify(resultado, null, 2));
    process.exit(resultado.valido ? 0 : 1);
  } else if (comando === "checklist" && arg) {
    const checklist = checklistSncr(lerPrescricao(arg));
    console.log(checklistSncrTexto(checklist));
    console.log(JSON.stringify(checklist, null, 2));
    process.exit(checklist.pronto ? 0 : 1);
  } else if (comando === "exemplo" && arg === "rce") {
    console.log(
      JSON.stringify(
        {
          aviso: "Exemplo 100% sintético. Não é prescrição real, conformidade nem integração SNCR/RNDS.",
          input: EXEMPLO_RCE,
          validacao: validarPrescricao(EXEMPLO_RCE),
          checklist: checklistSncr(EXEMPLO_RCE),
          bundle: construirPrescricao(EXEMPLO_RCE).bundle,
        },
        null,
        2,
      ),
    );
  } else {
    uso();
  }
}

main(process.argv.slice(2));
