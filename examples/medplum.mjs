// Exemplo de uso com Medplum (https://www.medplum.com) — SEM dependência
// de servidor por padrão: imprime o Bundle gerado. Para enviar a um servidor
// Medplum seu, defina MEDPLUM_BASE_URL e MEDPLUM_ACCESS_TOKEN no ambiente.
// Nunca use dados reais de paciente em exemplo/teste.
import { construirPrescricao, validarPrescricao, checklistSncrTexto, checklistSncr } from "../dist/index.js";

const prescricao = {
  tipo: "rce",
  paciente: { nome: "Maria Exemplo Sintética", cpf: "111.444.777-35" },
  prescritor: { nome: "João Prescritor Exemplo", crm: "123456", crmUf: "RS" },
  organizacao: { nome: "Clínica Exemplo LTDA", cnpj: "11.222.333/0001-81" },
  medicamentos: [{ nome: "Clonazepam 2 mg comprimido (exemplo sintético)", quantidade: 30, unidade: "comprimido" }],
  posologia: "1 comprimido à noite por 30 dias (exemplo sintético)",
  dataEmissao: "2027-03-10",
  numeroSncr: "EXEMPLO-SINTETICO-0001",
  assinatura: "qualificada-icp-brasil",
  retencao: true,
};

console.log("Validação:", JSON.stringify(validarPrescricao(prescricao), null, 2));
console.log(checklistSncrTexto(checklistSncr(prescricao)));

const { bundle, medicationRequests } = construirPrescricao(prescricao);
console.log("MedicationRequest:", JSON.stringify(medicationRequests[0], null, 2));

const base = process.env.MEDPLUM_BASE_URL;
const token = process.env.MEDPLUM_ACCESS_TOKEN;
if (base && token) {
  // POST do Bundle de coleção recurso a recurso é responsabilidade do
  // integrador; aqui só demonstramos a chamada FHIR REST ao seu servidor.
  const res = await fetch(`${base.replace(/\/$/, "")}/fhir/R4/MedicationRequest`, {
    method: "POST",
    headers: { "content-type": "application/fhir+json", authorization: `Bearer ${token}` },
    body: JSON.stringify(medicationRequests[0]),
  });
  console.log("Medplum respondeu:", res.status, await res.text());
} else {
  console.log("Bundle (dry-run, nada enviado):", JSON.stringify(bundle, null, 2));
}
