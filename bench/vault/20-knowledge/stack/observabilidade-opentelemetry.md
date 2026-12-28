---
type: stack
scope: global
status: canonical
summary: "Instrumentação com OpenTelemetry: amostragem de traces, atributos obrigatórios e coletor."
owner: team
updated: 2026-04-02
review_by: 2026-10-02
sources: []
supersedes: []
related: ["[[slo-e-orcamento-de-erro]]", "[[retencao-logs-30-dias]]"]
---

# Observabilidade com OpenTelemetry

Escolhemos OpenTelemetry para não reescrever a instrumentação a cada troca de fornecedor. Já trocamos o backend de traces uma vez, em uma tarde.

## Fluxo

Serviço → coletor (sidecar) → Tempo para traces, Prometheus para métricas, Loki para logs.

## Amostragem

Feita na cauda, no coletor, depois que o trace termina:

- 100% dos traces com erro;
- 100% dos que passam de 2 segundos;
- 5% do restante.

## Atributos obrigatórios

`service.name`, `deployment.version` (SHA do git) e `tenant.id`. O nome do cliente final nunca entra como atributo.

## Cuidado com cardinalidade

`tenant.id` vai em trace e em log, **não** em métrica. Em março, um rótulo com id de entrega criou 1,8 milhão de séries e derrubou o Prometheus.

## Correlação

Todo log em JSON leva `trace_id`. No Grafana, clicar no erro abre o trace correspondente. Prazo de guarda dos logs em [[retencao-logs-30-dias]].
