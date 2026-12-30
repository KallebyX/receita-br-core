#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { construirPrescricao } from "./builder.js";
import { checklistSncr, checklistSncrTexto } from "./checklist.js";
import { classificarReceita, classificarReceitaTexto } from "./sncr.js";
import type { ClassificacaoInput, ListaControle } from "./sncr.js";
import { validarPrescricao } from "./validator.js";
import type { PrescricaoInput, TipoAssinatura } from "./types.js";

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

const LISTAS: ListaControle[] = [
  "A1", "A2", "A3", "B1", "B2", "C1", "C5",
  "C2-retinoide-sistemico", "C3-talidomida",
  "antimicrobiano", "glp1", "nenhuma", "desconhecida",
];
const ASSINATURAS: TipoAssinatura[] = ["qualificada-icp-brasil", "avancada", "nenhuma"];

const USO = [
  "Uso:",
  "  receita-br-core validar <arquivo.json>     valida prescrição (JSON de PrescricaoInput)",
  "  receita-br-core checklist <arquivo.json>   checklist SNCR-ready (texto + JSON)",
  "  receita-br-core classificar --lista <lista> --data-emissao <yyyy-mm-dd> [opções]",
  "  receita-br-core classificar <arquivo.json> classifica receita (JSON de ClassificacaoInput)",
  "  receita-br-core exemplo rce                imprime exemplo sintético RCE (input, validação, Bundle FHIR)",
  "",
  "classificar — opções:",
  `  --lista <lista>          ${LISTAS.join(" | ")}`,
  "  --data-emissao <data>    data de emissão ISO (yyyy-mm-dd ou datetime)",
  "  --meio <meio>            eletronico (padrão) | papel",
  `  --assinatura <tipo>      ${ASSINATURAS.join(" | ")}`,
  "  --numero-sncr <numero>   numeração SNCR já obtida, se houver",
  "  --adendo-rce             substância A1/A2/B1 em adendo que manda RCE",
  "",
  "Exemplo:",
  "  receita-br-core classificar --lista C1 --data-emissao 2027-03-04 --assinatura qualificada-icp-brasil",
  "",
  "Códigos de saída: 0 = sem erros; 1 = classificação/validação com erro;",
  "2 = uso inválido (comando, opção ou arquivo).",
  "Nota: classificação estrutural offline; não é conformidade nem integração com SNCR/RNDS.",
].join("\n");

function uso(): never {
  console.error(USO);
  process.exit(2);
}

function lerPrescricao(caminho: string): PrescricaoInput {
  const bruto = JSON.parse(readFileSync(caminho, "utf8")) as Record<string, unknown>;
  return (bruto.prescricao ?? bruto) as PrescricaoInput;
}

function erroUso(mensagem: string): never {
  console.error(`Erro: ${mensagem}\n\n${USO}`);
  process.exit(2);
}

/** Aceita flags (--lista C1 ...) ou um arquivo JSON de ClassificacaoInput. */
function lerClassificacao(args: string[]): ClassificacaoInput {
  if (args.length === 1 && !args[0].startsWith("--")) {
    let bruto: Record<string, unknown>;
    try {
      bruto = JSON.parse(readFileSync(args[0], "utf8")) as Record<string, unknown>;
    } catch {
      erroUso(`não foi possível ler/interpretar o arquivo JSON: ${args[0]}`);
    }
    return (bruto!.classificacao ?? bruto!) as ClassificacaoInput;
  }
  const input: Partial<ClassificacaoInput> = {};
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === "--adendo-rce") {
      input.adendoRce = true;
      continue;
    }
    const valor = args[i + 1];
    if (!flag.startsWith("--") || valor === undefined || valor.startsWith("--"))
      erroUso(`opção inválida ou sem valor: ${flag}`);
    i++;
    switch (flag) {
      case "--lista":
        if (!LISTAS.includes(valor as ListaControle))
          erroUso(`--lista inválida: ${valor} (esperado: ${LISTAS.join(" | ")})`);
        input.lista = valor as ListaControle;
        break;
      case "--data-emissao":
        input.dataEmissao = valor;
        break;
      case "--meio":
        if (valor !== "eletronico" && valor !== "papel")
          erroUso(`--meio inválido: ${valor} (esperado: eletronico | papel)`);
        input.meio = valor;
        break;
      case "--assinatura":
        if (!ASSINATURAS.includes(valor as TipoAssinatura))
          erroUso(`--assinatura inválida: ${valor} (esperado: ${ASSINATURAS.join(" | ")})`);
        input.assinatura = valor as TipoAssinatura;
        break;
      case "--numero-sncr":
        input.numeroSncr = valor;
        break;
      default:
        erroUso(`opção desconhecida: ${flag}`);
    }
  }
  if (!input.lista) erroUso("classificar exige --lista (ou um arquivo JSON).");
  if (!input.dataEmissao) erroUso("classificar exige --data-emissao (ou um arquivo JSON).");
  return input as ClassificacaoInput;
}

function main(argv: string[]): void {
  const [comando, arg] = argv;
  if (comando === "--help" || comando === "-h" || comando === "help") {
    console.log(USO);
  } else if (comando === "validar" && arg) {
    const resultado = validarPrescricao(lerPrescricao(arg));
    console.log(JSON.stringify(resultado, null, 2));
    process.exit(resultado.valido ? 0 : 1);
  } else if (comando === "checklist" && arg) {
    const checklist = checklistSncr(lerPrescricao(arg));
    console.log(checklistSncrTexto(checklist));
    console.log(JSON.stringify(checklist, null, 2));
    process.exit(checklist.pronto ? 0 : 1);
  } else if (comando === "classificar" && arg) {
    const classificacao = classificarReceita(lerClassificacao(argv.slice(1)));
    console.log(classificarReceitaTexto(classificacao));
    console.log(JSON.stringify(classificacao, null, 2));
    process.exit(classificacao.problemas.some((p) => p.severidade === "erro") ? 1 : 0);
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
