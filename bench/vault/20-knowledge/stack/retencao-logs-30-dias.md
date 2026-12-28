---
type: stack
scope: global
status: canonical
summary: "Log de aplicação fica 30 dias pesquisável e depois é apagado, sem cópia fria."
owner: team
updated: 2026-06-03
review_by: 2026-12-03
sources: []
supersedes: ["[[retencao-logs-90-dias]]"]
related: ["[[observabilidade-opentelemetry]]", "[[clinaro-audit-trail]]"]
---

# Retenção de logs: 30 dias

Log de aplicação fica 30 dias no Loki e some. Não existe arquivo frio.

## Motivo

Em doze meses, só 2 de 214 investigações olharam algo com mais de 30 dias, e as duas foram resolvidas por métricas. Guardar três vezes mais custava 61% da conta de observabilidade. E quanto mais tempo se guarda, maior o estrago se um dado pessoal escapar para o log.

## Níveis

- `error` e `warn`: 30 dias.
- `info`: 30 dias, com amostragem de 20% em rotas de leitura.
- `debug`: desligado em produção; ligue por flag, no máximo 2 horas.

## O que não é log

Trilha de auditoria **não** segue esta regra. O histórico de acesso a prontuário tem tabela e prazo próprios, em [[clinaro-audit-trail]].

## Precisa de mais tempo?

Extraia uma métrica. Séries agregadas ficam 13 meses, o bastante para comparar com o mesmo mês do ano anterior.
