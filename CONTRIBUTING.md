# Contribuindo com o receita-br-core

Obrigado pelo interesse. Este é um projeto pequeno, mantido por uma pessoa,
em tempo limitado. As regras abaixo existem para que contribuições sejam
revisáveis sem virar suporte nem risco regulatório para ninguém.

> **EN summary** — Small, single-maintainer project. Hard rule: any change
> to a normative rule (SNCR/Anvisa/CFM) must cite the primary source
> (RDC/Portaria/law, official link, quoted passage, effective date);
> without a primary source, open a discussion issue, not a rule PR.
> Synthetic data only — never real patient data. This library is not
> compliance, certification or homologation. Support is public issues
> only, with no SLA. Disclose AI assistance in your PR. Conventional
> commits: `type(scope): description`.

## O que este projeto não é

- **Não é conformidade, certificação nem homologação** de nenhum órgão
  (Anvisa, DATASUS, HL7 Brasil, CFM). Nenhuma contribuição pode adicionar
  texto, nome ou comportamento que sugira o contrário.
- Não integra com SNCR nem RNDS, não obtém numeração, não assina
  digitalmente e não fala com sistema governamental algum.
- Regras não verificadas na norma são rotuladas `naoVerificado` e só geram
  avisos, nunca erros. Não promova um aviso a erro sem fonte primária
  (ver regra dura abaixo).

## Como rodar

Requer Node 20+.

```bash
npm ci
npm test        # compila (tsc) e roda a suíte com node --test
npm run build   # só compila para dist/
```

Zero dependências de runtime: não adicione dependência de runtime sem
discutir antes em issue. `dist/` é versionado neste repositório; se você
alterar `src/`, rode `npm run build` e inclua o `dist/` atualizado no PR.

## Regra dura: regra normativa só com fonte primária

Vale para qualquer mudança que crie, altere ou remova uma regra derivada
de norma (classificação SNCR, validade, retenção/vias, assinatura,
numeração, quantidades, exigências por tipo de receituário etc.):

1. **Cite a fonte primária**: RDC, Portaria, Instrução Normativa, lei ou
   resolução — com **link oficial** (Diário Oficial, gov.br, Anvisa, CFM),
   **trecho exato** que sustenta a regra e **vigência** (desde quando vale,
   incluindo alterações posteriores que você conferiu).
2. Blog, notícia, resumo de terceiro, outro repositório ou resposta de IA
   **não são fonte primária**. Podem motivar a investigação, nunca
   sustentar a regra.
3. **Sem fonte primária, não abra PR de regra.** Abra uma issue pelo
   template "Regra normativa" marcando o que falta confirmar; a discussão
   acontece lá até a fonte aparecer. PR de regra sem citação será fechado
   pedindo a fonte — não é rejeição da ideia, é o processo.
4. No código, a regra nova/alterada carrega a citação junto (constante de
   fonte, como as existentes em `src/sncr.ts`) e teste cobrindo a fronteira
   relevante (ex.: data de vigência, tipo de receituário).
5. Se a norma é ambígua ou você não achou a fonte, o resultado correto é
   manter/criar aviso `naoVerificado` documentando a lacuna — resultado
   negativo bem documentado é contribuição válida.

Correções de código sem impacto normativo (bug de parsing, tipagem,
performance, docs) seguem o fluxo normal de PR com teste.

## Dados: sempre sintéticos

- **Nunca** inclua dado real de paciente, prescritor ou estabelecimento —
  em código, fixture, teste, issue, PR, log ou screenshot. Nem "anonimizado
  na mão": se veio de um sistema real, não entra.
- Fixtures e exemplos usam dados inventados e óbvios (nomes fictícios,
  documentos fictícios), seguindo o padrão de `fixtures/*-sintetica.json`.
- Issue ou PR contendo dado real será editado/fechado e o conteúdo removido.

## Suporte: só issues públicas, sem SLA

- Suporte é **somente** por issue pública neste repositório. Sem e-mail,
  DM ou call de suporte.
- **Sem SLA**: o mantenedor responde quando puder; issue sem resposta não
  é descaso, é fila. Antes de abrir, procure nas issues e leia o README e
  o `SNCR.md` — a resposta pode já estar lá.
- Pergunta de uso vira issue com o template de bug (descreva o que tentou,
  o que esperava e o que aconteceu, com exemplo sintético mínimo).
- Não peça consultoria regulatória ("minha receita está conforme?"): este
  projeto não responde isso para ninguém, nem em privado.

## Uso de IA em contribuições

IA pode ajudar a escrever código, teste e texto — com transparência:

- **Declare no PR** se houve assistência de IA e em quê (ex.: "código e
  testes gerados com assistência de IA, revisados por mim").
- Você é responsável pelo que envia: rode os testes, leia o diff inteiro e
  confira pessoalmente qualquer citação normativa. Citação inventada por
  IA (norma, artigo ou trecho que não existe) é motivo de fechamento do PR.
- Não cole saída de IA como se fosse fonte normativa (ver regra dura).

## Commits e PRs

- Commits convencionais: `tipo(escopo): descrição` — ex.:
  `fix(sncr): rejeita data inexistente`, `docs(readme): FAQ da transição`,
  `feat(cli): comando classificar`. Tipos usuais: `feat`, `fix`, `docs`,
  `test`, `refactor`, `chore`, `ci`.
- Um PR, um assunto. PR de regra normativa cita a fonte no corpo do PR
  (link oficial, trecho, vigência) além da citação no código.
- Descreva como verificou: comando rodado e resultado (`npm test` verde),
  não só "funciona".
- Ao contribuir, você concorda que sua contribuição é licenciada sob a
  licença do projeto (Apache-2.0).

## Por onde começar

Issues com a label `good first issue` são delimitadas e verificáveis.
Várias são de pesquisa em fonte primária (fechar lacunas `naoVerificado`):
o entregável é a citação conferida ou o registro honesto de que a fonte
não foi encontrada — ambos fecham a issue.
