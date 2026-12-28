---
type: concept
scope: global
status: canonical
summary: "Metas de disponibilidade por produto e o que acontece quando o orçamento de erro acaba."
owner: team
updated: 2026-07-01
review_by: 2027-01-01
sources: []
supersedes: []
related: ["[[incident-response-severity]]", "[[observabilidade-opentelemetry]]"]
---

# SLO e orçamento de erro

Meta de 100% não existe. O SLO diz quanto de falha é aceitável, e essa sobra é o orçamento que gastamos mudando o sistema.

## Metas atuais (janela móvel de 30 dias)

| Produto | Disponibilidade | Latência p95 |
|---|---|---|
| Balcora (API de sincronia) | 99,9% | 400 ms |
| Rotalume | 99,5% | 600 ms |
| Clinaro | 99,9% | 500 ms |
| Ledgerine | 99,5% | 800 ms |

99,9% em 30 dias dá cerca de 43 minutos de indisponibilidade.

## Política

- Consumiu 50% do orçamento: assunto na reunião semanal.
- Consumiu 100%: congelam-se funcionalidades daquele produto; só entram correções e trabalho de confiabilidade até a janela se recuperar.
- Quem decide exceção é a liderança de produto junto com a de engenharia, por escrito.

## Medição

O indicador é medido no balanceador, não dentro do serviço, porque um serviço morto não reporta os próprios erros. Coleta em [[observabilidade-opentelemetry]].
