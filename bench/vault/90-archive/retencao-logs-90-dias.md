---
type: stack
scope: global
status: superseded
summary: "Logs de aplicação guardados por 90 dias, mais um ano em arquivo frio."
owner: team
updated: 2025-06-11
review_by: 2026-06-11
sources: []
supersedes: []
related: ["[[observabilidade-opentelemetry]]"]
---

# Retenção de logs: 90 dias

## Regra

Todos os logs de aplicação ficam **90 dias** pesquisáveis no Loki. Depois vão para o S3 Glacier por mais 1 ano.

## Motivo

Quando definimos o prazo, não sabíamos quanto tempo uma investigação levaria. Preferimos sobrar. Um cliente também perguntou, em reunião, se conseguiríamos ver o que houve no trimestre anterior.

## Detalhes

- Todos os níveis, inclusive `debug`, têm o mesmo prazo.
- Sem amostragem.
- Para ler o arquivo frio, abra um pedido à infraestrutura; a recuperação leva de 3 a 5 horas.

## Custo

Estimado em 900 dólares por mês com o volume atual. Rever se passar de 1.500.

## Auditoria

Usamos os mesmos logs para responder quem acessou o quê. Coleta em [[observabilidade-opentelemetry]].
