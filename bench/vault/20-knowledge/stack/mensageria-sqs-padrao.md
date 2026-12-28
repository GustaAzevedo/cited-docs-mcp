---
type: stack
scope: global
status: canonical
summary: "Amazon SQS é a fila padrão da empresa: tempos, retentativas e fila de mortos."
owner: team
updated: 2026-08-12
review_by: 2027-02-12
sources: []
supersedes: ["[[mensageria-rabbitmq]]"]
related: ["[[transactional-outbox]]", "[[licao-mensagem-duplicada-na-fila]]"]
---

# Mensageria padrão: Amazon SQS

Desde agosto de 2026, serviço novo usa SQS. O cluster próprio foi desligado porque consumia cerca de 12 horas de manutenção por mês de uma equipe de quatro pessoas.

## Configuração

- Fila comum, não FIFO. Ordem só é garantida se o consumidor tratar a versão do evento.
- `VisibilityTimeout`: 6 vezes o p99 do consumidor, mínimo de 30 s.
- `maxReceiveCount`: 5, depois vai para a fila `<nome>-dlq`.
- Retenção: 4 dias na principal, 14 na DLQ.
- Long polling de 20 s, para não pagar por consulta vazia.

## Quando usar FIFO

Só com aprovação de arquitetura. Hoje há um caso: a sincronia de estoque do Balcora, agrupada por loja.

## Operação

Mensagem na DLQ gera alerta em 5 minutos. Reprocesse com `make dlq-replay QUEUE=<nome>` depois de corrigir a causa, nunca antes.

A entrega é "pelo menos uma vez", então duplicata é normal: [[licao-mensagem-duplicada-na-fila]].
