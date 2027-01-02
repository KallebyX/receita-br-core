# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e versionamento [SemVer](https://semver.org/lang/pt-BR/).

## [0.2.0](https://github.com/KallebyX/receita-br-core/compare/v0.1.0...v0.2.0) (2027-01-02)


### Features

* SNCR prescription classifier (RDC 1.000/2025, transition to 2027-03-03) v0.2.0 ([4a8d4fa](https://github.com/KallebyX/receita-br-core/commit/4a8d4fa6bd1d86a7f2043b57dd37cfdaabd75691))


### Bug Fixes

* **sncr:** v0.2.1 — strict ISO dates, CLI classificar, community infra ([b7e3b8d](https://github.com/KallebyX/receita-br-core/commit/b7e3b8d94b4bb378ccb652e9898c2c3da770d4d4))
* **test:** script de teste compatível com Node 20 (sem glob entre aspas) ([f01b6d6](https://github.com/KallebyX/receita-br-core/commit/f01b6d62e6cbc481f33c7d696949ed03ab7bd60e))

## [Não lançado]

### Corrigido

- Script de teste compatível com Node 20: o glob entre aspas
  (`node --test "test/*.test.mjs"`) só é expandido pelo Node 22+ e
  quebrava o CI no Node 20. Agora `scripts/run-tests.mjs` enumera
  `test/*.test.mjs` e invoca o runner com os arquivos explícitos,
  sem depender de shell.

## [0.2.1] - 2026-12-30

Versão de higiene; nenhuma regra normativa nova.

### Adicionado

- CLI: comando `classificar` (flags `--lista`, `--data-emissao`, `--meio`,
  `--assinatura`, `--numero-sncr`, `--adendo-rce`, ou arquivo JSON de
  `ClassificacaoInput`), com saída em texto + JSON e códigos de saída
  0 (sem erros) / 1 (erro de classificação) / 2 (uso inválido).
- CLI: `--help`/`-h`/`help` documentando todos os comandos e códigos de saída.
- Este `CHANGELOG.md`; README com tabela de fronteira frente a projetos
  complementares, FAQ "o que isto não faz" e política de suporte explícita.

### Corrigido

- Data de emissão/validade inexistente (ex.: `2027-02-30`, `2027-13-01`,
  `2027-02-29` em ano não bissexto) agora é rejeitada como erro no
  validador e no classificador SNCR. Antes, `Date.parse` rolava a data
  para o mês seguinte (2027-02-30 → 2027-03-02), o que perto da fronteira
  de 03/03/2027 poderia classificar a receita no regime errado. Data
  inválida não gera aviso de transição nem julgamento de obrigatoriedade
  por comparação de string (fail-closed no classificador).
- `SNCR.md` não diz mais "local, não publicado": reflete o estado público
  desde a v0.2.0, mantido o disclaimer de não-conformidade/não-integração.

### Alterado

- Constante da fronteira SNCR unificada: `SNCR_OBRIGATORIO_DESDE`
  (`"2027-03-04"`) tem fonte única em `src/sncr.ts`, é exportada no index
  do pacote e importada por validador e checklist. A duplicada
  `SNCR_OBRIGATORIO_DESDE_SNCR` (não exportada no index) foi removida.

## [0.2.0] - 2026-12-30

### Adicionado

- Classificador da transição SNCR (`classificarReceita` /
  `classificarReceitaTexto`): tipo de receituário (Notificação/RCE/RET/
  comum), assinatura exigida e numeração SNCR obrigatória, dispensada na
  transição (até 2027-03-03) ou não aplicável — por lista de controle
  (Portaria SVS/MS 344/1998), meio (eletrônico/papel) e data de emissão,
  com fontes por regra (RDC Anvisa 1.000/2025, alt. RDC 1.046/2026;
  RDC 471/2021; IN 360/2025). Documentação e limites em `SNCR.md`.
- Constantes `SNCR_TRANSICAO_ATE` e da data de obrigatoriedade exportadas.
- Validades retornadas somente onde verificadas na norma (antimicrobiano
  10 dias, GLP-1 90 dias — IN 360/2025); regra não verificada gera só
  aviso rotulado `naoVerificado`, nunca erro.

## [0.1.0] - 2026-12-29

### Adicionado

- Construtor tipado de prescrição brasileira como recursos HL7® FHIR® R4
  (`MedicationRequest` + `Patient`/`Practitioner`/`Organization` mínimos +
  Bundle), com perfis de referência do BR Core pinados.
- Validador offline de regras brasileiras por tipo (simples/RCE/RET/
  notificação): campos estruturais obrigatórios, CPF/CNPJ por dígitos
  verificadores, formato CRM/UF, validade, retenção declarada, assinatura
  declarada e numeração SNCR conforme a data de emissão vs. 04/03/2027
  (RDC Anvisa 1.000/2025, alt. RDC 1.046/2026). Cada problema carrega
  fonte e vigência; regra não verificada só gera aviso rotulado.
- Checklist SNCR-ready (função, JSON e texto) e CLI mínima
  (`validar`, `checklist`, `exemplo rce`).
- Fixtures 100% sintéticas e exemplo Medplum em dry-run.
- TypeScript, Node 20+, zero dependências de runtime, licença Apache-2.0.

[0.2.1]: https://github.com/KallebyX/receita-br-core/releases/tag/v0.2.1
[0.2.0]: https://github.com/KallebyX/receita-br-core/releases/tag/v0.2.0
[0.1.0]: https://github.com/KallebyX/receita-br-core/releases/tag/v0.1.0
