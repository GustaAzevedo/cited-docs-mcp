---
type: stack
scope: global
status: superseded
summary: "RabbitMQ em cluster próprio como fila padrão, com três nós."
owner: team
updated: 2025-04-15
review_by: 2026-04-15
sources: []
supersedes: []
related: ["[[transactional-outbox]]"]
---

# Mensageria padrão: RabbitMQ

## Escolha

Cluster próprio de RabbitMQ com 3 nós e filas do tipo quorum. Todo serviço novo usa esse cluster.

## Configuração

- `x-delivery-limit`: 3 tentativas, depois a mensagem vai para a exchange `dlx`.
- Prefetch de 20 por consumidor.
- Confirmação manual, depois do commit no banco.
- Uma exchange do tipo topic por produto.

## Vantagens

- Roteamento flexível por padrão de tópico.
- Roda na máquina do desenvolvedor com um `docker compose up`.
- Latência baixa, perto de 3 ms.

## Operação

Atualização de versão um nó por vez, em horário de pouco uso. Alarme de disco em 40% livre; abaixo disso, o RabbitMQ bloqueia quem publica.

## Reprocessar

Use o plugin Shovel para mover mensagens da fila de mortos para a original.

Eventos são publicados via [[transactional-outbox]].
