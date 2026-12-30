# receita-br-core

**EN** — Offline TypeScript builder + validator for Brazilian prescriptions as
HL7® FHIR® R4 resources (`MedicationRequest` + minimal `Patient` /
`Practitioner` / `Organization`), with an SNCR-ready checklist for the
2027-03-04 deadline. Zero runtime dependencies, Node 20+.

**PT** — Construtor + validador offline, em TypeScript, de prescrições
brasileiras como recursos HL7® FHIR® R4 (`MedicationRequest` + `Patient` /
`Practitioner` / `Organization` mínimos), com checklist SNCR-ready para o
prazo de 04/03/2027. Zero dependências de runtime, Node 20+.

> ## ⚠️ What this is NOT / O que isto NÃO é
>
> - **Not compliance, certification or homologation** of any kind (Anvisa,
>   DATASUS, HL7 Brasil, CFM). / **Não é conformidade, certificação nem
>   homologação** de nenhum órgão.
> - **No RNDS or SNCR integration**: it does not obtain SNCR numbering, does
>   not talk to any government system. / **Sem integração com RNDS ou SNCR**:
>   não obtém numeração nem se comunica com sistema governamental.
> - **No digital signature**: it only records/validates the declared
>   signature type; it never signs. / **Sem assinatura digital**: só
>   registra/valida o tipo declarado; nunca assina.
> - The FHIR mapping is a structural minimum inspired by the pinned BR Core
>   package (`br.gov.saude.br-core.fhir` v1.7.6, FHIR 4.0.1); it has **not**
>   been validated against the official implementation-guide validator or
>   the RNDS, and identifier `system` values are declared local URNs pending
>   confirmation against the pinned guide. / O mapeamento FHIR é um mínimo
>   estrutural inspirado no pacote BR Core pinado; **não** foi validado
>   contra o validador oficial do guia nem contra a RNDS, e os `system` de
>   identificadores são URNs locais declaradas, pendentes de confirmação.
> - Rules that could not be verified in the norm are labeled
>   `naoVerificado` and only ever produce warnings, never errors. / Regras
>   não verificadas na norma são rotuladas e só geram avisos, nunca erros.
> - HL7, FHIR and the FHIR [FLAME DESIGN] are the registered trademarks of
>   Health Level Seven International and their use does not constitute
>   endorsement by HL7. This project is not affiliated with HL7, HL7 Brasil,
>   Anvisa or the Brazilian Ministry of Health. / Este projeto não é
>   afiliado à HL7, ao HL7 Brasil, à Anvisa nem ao Ministério da Saúde.

## Why / Por quê

From **2027-03-04**, electronic Receita de Controle Especial (RCE) and
Receita Sujeita à Retenção (RET) in Brazil must carry SNCR numbering
(Anvisa RDC 1.000/2025, as amended by RDC 1.046/2026, art. 18; transition
without numbering until 2027-03-03). Notificação de Receita has no such
transition. Paper remains valid. This library helps a dev team model and
pre-validate a prescription offline before wiring a real integrated
platform — nothing more.

A partir de **04/03/2027**, RCE e RET eletrônicas devem conter numeração
SNCR (RDC Anvisa 1.000/2025, alt. RDC 1.046/2026, art. 18; transição sem
numeração até 03/03/2027). Notificação de Receita não tem essa transição.
Papel segue válido. Esta biblioteca ajuda a modelar e pré-validar a
prescrição offline antes de integrar uma plataforma real — nada além disso.

## Install / Instalação

```bash
npm install receita-br-core
```

## Usage / Uso

```ts
import { construirPrescricao, validarPrescricao, checklistSncr, checklistSncrTexto } from "receita-br-core";

const prescricao = {
  tipo: "rce", // "simples" | "rce" | "ret" | "notificacao"
  paciente: { nome: "Maria Exemplo Sintética", cpf: "111.444.777-35" },
  prescritor: { nome: "João Prescritor Exemplo", crm: "123456", crmUf: "RS" },
  organizacao: { nome: "Clínica Exemplo LTDA", cnpj: "11.222.333/0001-81" },
  medicamentos: [{ nome: "Clonazepam 2 mg comprimido (exemplo sintético)", quantidade: 30, unidade: "comprimido" }],
  posologia: "1 comprimido à noite por 30 dias (exemplo sintético)",
  dataEmissao: "2027-03-10",
  numeroSncr: "EXEMPLO-SINTETICO-0001",
  assinatura: "qualificada-icp-brasil",
  retencao: true,
} as const;

console.log(validarPrescricao(prescricao)); // { valido, problemas[] } — cada problema com fonte + vigência
console.log(checklistSncrTexto(checklistSncr(prescricao)));
const { bundle, medicationRequests } = construirPrescricao(prescricao);
```

CLI:

```bash
npx receita-br-core exemplo rce
npx receita-br-core validar fixtures/rce-sintetica.json
npx receita-br-core checklist fixtures/rce-sintetica.json
```

Medplum example (dry-run by default, no server needed):
`node examples/medplum.mjs` — set `MEDPLUM_BASE_URL` + `MEDPLUM_ACCESS_TOKEN`
to POST to your own Medplum server. Never use real patient data in examples.

## SNCR transition classifier / Classificador da transição SNCR

`classificarReceita({ lista, meio, dataEmissao, assinatura, numeroSncr })`
answers which prescription type applies (Notificação/RCE/RET/comum), which
signature is required and whether SNCR numbering is mandatory, waived
during the transition (until 2027-03-03) or not applicable — by control
list, medium and issue date. Rules, sources and honest limits: [SNCR.md](SNCR.md).
/ Responde tipo, assinatura exigida e numeração SNCR por lista, meio e data.
Regras, fontes e limites: [SNCR.md](SNCR.md).

## Rules implemented / Regras implementadas

| Rule / Regra | Source / Fonte | Severity |
|---|---|---|
| SNCR numbering required for electronic RCE/RET from 2027-03-04; transition warning before | RDC 1.000/2025 alt. 1.046/2026, art. 18 | error / warning |
| SNCR numbering always required for electronic Notificação | RDC 1.000/2025, arts. 4º/18 | error |
| Qualified ICP-Brasil signature for electronic Notificação/RCE; advanced-or-qualified for RET (declared type only) | RDC 1.000/2025 arts. 8º/11; Lei 14.063/2020 | error |
| CPF/CNPJ check digits | módulo 11 algorithm | error |
| CRM number/UF format (does not prove active registration) | structural | error |
| Required structural fields per prescription | library minimum for FHIR R4 `MedicationRequest` | error |
| SNCR number exact format; validity periods per type; retention/copies per type; organization requirement per type | **not verified — confirm in the norm** | warning only, labeled |

## Development / Desenvolvimento

```bash
npm install
npm test   # tsc build + node:test
```

## License / Licença

Apache-2.0. Contributions welcome — especially rule corrections **with a
normative source** (norm + article + effective date). Translation and
documentation contributions for the democratization of access for Brazilians
are especially welcome. / Contribuições são bem-vindas — especialmente
correções de regra **com fonte normativa** (norma + artigo + vigência).
