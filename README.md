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
npx receita-br-core classificar --lista C1 --data-emissao 2027-03-04 --assinatura qualificada-icp-brasil
npx receita-br-core --help   # all commands/options and exit codes (0 ok, 1 error, 2 usage)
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
Also available as the `classificar` CLI command (flags or a JSON file).
/ Responde tipo, assinatura exigida e numeração SNCR por lista, meio e data.
Regras, fontes e limites: [SNCR.md](SNCR.md). Também disponível como comando
`classificar` da CLI (flags ou arquivo JSON).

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

## Where this fits / Onde isto se encaixa

This library is deliberately narrow and **complementary** to neighbouring
open-source projects — use them together rather than choosing one.
Esta biblioteca é deliberadamente estreita e **complementar** aos projetos
open source vizinhos — use-os juntos, não um em vez do outro.

| Project / Projeto | Covers / Cobre | Boundary vs. this library / Fronteira |
|---|---|---|
| **receita-br-core** (this one, TypeScript) | Offline build + validation of the whole Brazilian prescription as FHIR R4 `MedicationRequest`; SNCR transition classifier by control list, medium and issue date | Declared list in, structural answer out; no terminology dataset, no network |
| [Voa-Health/sncr](https://github.com/Voa-Health/sncr) (Python) | Substance classification in the Portaria 344/1998 lists, prescription types, numbering structure, CLI/MCP, optional Anvisa numbering-API client | Complementary: it knows substances/numbering; this one models/validates the prescription document in the TypeScript/Node ecosystem |
| [Precisa-Saude/fhir-brasil](https://github.com/Precisa-Saude/fhir-brasil) (TypeScript) | LOINC biomarkers and reference ranges, RNDS client (mTLS/sandbox) | No overlap: laboratory/RNDS transport there, prescription structure here |
| [arielff3/br-health-kit](https://github.com/arielff3/br-health-kit) (TypeScript) | CID-10, TUSS, SIGTAP, TISS/ANS, CNES datasets and FHIR terminology | No overlap: code tables/billing there, prescription rules here |

## FAQ — what this does not do / O que isto não faz

- **Does it integrate with SNCR or RNDS? / Integra com SNCR ou RNDS?**
  No. It never talks to a government system and does not obtain SNCR
  numbering. / Não. Nunca se comunica com sistema governamental nem obtém
  numeração SNCR.
- **Does it sign with ICP-Brasil? / Assina com ICP-Brasil?**
  No. It only records and checks the *declared* signature type
  (qualified/advanced/none); signing and signature verification are yours.
  / Não. Só registra e confere o tipo de assinatura *declarado*; assinar e
  verificar assinatura é responsabilidade de quem integra.
- **Is it compliance, certification or homologation? / É conformidade,
  certificação ou homologação?** No — not by Anvisa, DATASUS, HL7 Brasil
  or CFM. Passing this validator proves nothing to any authority.
  / Não — de nenhum órgão. Passar neste validador não prova nada perante
  autoridade alguma.
- **Does it replace the official BR Core / RNDS validator? / Substitui o
  validador oficial do BR Core ou da RNDS?** No. The FHIR mapping is a
  structural minimum and has not been validated against the official
  implementation-guide validator; run that before any real submission.
  / Não. O mapeamento FHIR é um mínimo estrutural, não validado contra o
  validador oficial do guia; rode o oficial antes de qualquer envio real.
- **Does it know which list a substance is on? / Sabe em que lista uma
  substância está?** No embedded terminology: the caller declares the
  control list (and any RCE addendum). For substance classification, see
  Voa-Health/sncr above. / Sem terminologia embutida: quem chama declara a
  lista (e o adendo, se houver). Para classificar substâncias, veja o
  Voa-Health/sncr acima.

## Support policy / Política de suporte

- **No SLA.** This is a small open-source library maintained on a
  best-effort basis; there is no response-time or fix commitment.
  / **Sem SLA.** Biblioteca open source pequena, mantida em regime de
  melhor esforço; sem compromisso de prazo de resposta ou correção.
- **Public issues only.** Questions, bugs and rule corrections go to
  [GitHub issues](https://github.com/KallebyX/receita-br-core/issues) —
  no DM, e-mail or call support. / **Só issues públicas.** Dúvidas, bugs e
  correções de regra vão para as issues do GitHub — sem suporte por DM,
  e-mail ou ligação.
- **Rule corrections need a normative source** (norm + article + effective
  date); without one, the rule stays labeled `naoVerificado`.
  / **Correção de regra exige fonte normativa** (norma + artigo +
  vigência); sem ela, a regra permanece rotulada `naoVerificado`.
- Never paste real patient data into an issue; synthetic examples only.
  / Nunca cole dados reais de paciente numa issue; só exemplos sintéticos.

## Development / Desenvolvimento

```bash
npm install
npm test   # tsc build + node:test
```

History: [CHANGELOG.md](CHANGELOG.md). / Histórico: [CHANGELOG.md](CHANGELOG.md).

## License / Licença

Apache-2.0. Contributions welcome — especially rule corrections **with a
normative source** (norm + article + effective date). Translation and
documentation contributions for the democratization of access for Brazilians
are especially welcome. / Contribuições são bem-vindas — especialmente
correções de regra **com fonte normativa** (norma + artigo + vigência).
