# SNCR — classificador da transição (v0.2.1)

Problema real: na transição da receita eletrônica de controlados, o balcão
recebe papel, eletrônica sem número e eletrônica com numeração SNCR, cada
uma com procedimento distinto. Esta fatia responde de forma estrutural e
offline: **qual o tipo de receituário, qual assinatura é exigida e se a
numeração SNCR é obrigatória, dispensada na transição ou não aplicável** —
por lista de controle, meio e data de emissão.

Publicado desde a v0.2.0 do `receita-br-core` (npm/GitHub); a v0.2.1 é uma
versão de higiene: rejeita data de emissão inexistente (ex.: `2027-02-30`),
unifica a constante `SNCR_OBRIGATORIO_DESDE` e expõe o comando
`classificar` na CLI. Histórico completo: [CHANGELOG.md](CHANGELOG.md).

> Não é conformidade, homologação nem integração com SNCR/RNDS. Não obtém
> numeração, não verifica autenticidade de assinatura/número e não
> substitui a norma nem a plataforma integrada exigida pelo art. 4º da
> RDC 1.000/2025. Regras não verificadas geram só aviso rotulado.

## Uso

```ts
import { classificarReceita, classificarReceitaTexto } from "receita-br-core";

const c = classificarReceita({
  lista: "C1",               // A1|A2|A3|B1|B2|C1|C5|C2-retinoide-sistemico|
                             // C3-talidomida|antimicrobiano|glp1|nenhuma|desconhecida
  adendoRce: false,          // true: adendo de A1/A2/B1 que manda RCE
  meio: "eletronico",        // ou "papel"
  dataEmissao: "2027-03-03", // no eletrônico, data da assinatura (art. 12)
  assinatura: "qualificada-icp-brasil",
  numeroSncr: undefined,
});
console.log(classificarReceitaTexto(c));
// tipo=rce assinatura=qualificada-icp-brasil numeracao-sncr=dispensada-transicao ...
```

CLI equivalente (exit 0 sem erros, 1 com erro de classificação, 2 uso
inválido; `receita-br-core --help` lista todas as opções):

```bash
npx receita-br-core classificar --lista C1 --data-emissao 2027-03-03 --assinatura qualificada-icp-brasil
npx receita-br-core classificar classificacao.json   # JSON de ClassificacaoInput
```

## Regras e fontes (consulta 2026-12-29)

| Regra | Fonte |
|---|---|
| Notificação (A1/A2/A3/B1/B2, C2 retinoide sistêmico, talidomida C3), RCE (C1/C5 + adendos A1/A2/B1) e retenção (RDC 471/2021) são os tipos eletrônicos | RDC 1.000/2025, arts. 2º e 3º, IV–VI; Portaria SVS/MS 344/1998, Anexo I |
| Receituário eletrônico só em serviço integrado ao SNCR via API; cada um com numeração individualizada | RDC 1.000/2025, arts. 4º e 7º |
| Notificação/RCE eletrônicas: assinatura qualificada ICP-Brasil | RDC 1.000/2025, art. 8º; Lei 14.063/2020 |
| Retenção eletrônica: assinatura avançada ou qualificada | RDC 1.000/2025, art. 11; Lei 14.063/2020 |
| RCE/retenção eletrônicas sem numeração até 03/03/2027, aceitas na validade; obrigatória de 04/03/2027 | RDC 1.000/2025, art. 18, redação RDC 1.046/2026 |
| Notificação eletrônica sem exceção de transição; papel segue válido | RDC 1.000/2025, arts. 18–20 |
| Antimicrobiano validade 10 dias; GLP-1 validade 90 dias | IN Anvisa 360/2025, arts. 1º–2º (RDC 471/2021, alt. RDC 973/2025) |

URLs consultadas:
- RDC 1.000/2025 (texto consolidado): https://crmpi.org.br/wp-content/uploads/2026/11/RDC-1000-2025-ANVISA.pdf
- RDC 1.046/2026: https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=RDC&numeroAto=00001046&seqAto=000&valorAno=2026&orgao=RDC/DC/ANVISA/MS&cod_menu=9434&cod_modulo=310
- IN 360/2025: https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=INM&numeroAto=00000360&seqAto=000&valorAno=2025&orgao=DC/ANVISA/MS&cod_menu=1696&cod_modulo=134

## Limites honestos

- Sem terminologia embutida: quem declara a lista (e o adendo) é o chamador;
  as listas do Anexo I mudam por RDC — conferir a versão vigente.
- Validade só é retornada onde verificada (IN 360/2025); prazos de
  Notificação/RCE, quantidades máximas, vias/termos e formato exato do
  número SNCR ficam fora ou como aviso `naoVerificado`.
- CFM pode exigir mais que a Anvisa (ex.: assinatura ICP-Brasil NGS2 em
  documentos médicos eletrônicos, Res. CFM 2.299/2021): não modelado aqui.
