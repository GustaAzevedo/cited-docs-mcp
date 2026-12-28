---
type: adr
scope: rotalume
status: superseded
summary: "Página de acompanhamento em cache com TTL fixo de 60 segundos."
owner: team
updated: 2025-09-18
review_by: 2026-03-18
sources: []
supersedes: []
related: ["[[redis-configuracao-padrao]]"]
---

# Decisão: cache de 60 segundos no Rotalume

## Contexto

A página de acompanhamento é muito lida, e o banco chega a 70% de CPU nos horários de pico.

## Decisão

Guardar a resposta no Redis com TTL fixo de **60 segundos**. Quem abrir a página dentro desse minuto recebe a cópia.

## Por que assim

- Uma linha de código.
- Atraso máximo conhecido: um minuto.
- Não exige que quem grava a entrega saiba que existe cache.

## Alternativas

Apagar a chave a cada atualização foi considerado, mas há quatro lugares diferentes que mudam uma entrega e teríamos de lembrar de todos.

## Resultado esperado

Taxa de acerto perto de 70% e CPU do banco abaixo de 40%.

## Revisar se

Surgirem reclamações de status atrasado ou se todas as mudanças passarem a gerar evento. Chaves seguem [[redis-configuracao-padrao]].
