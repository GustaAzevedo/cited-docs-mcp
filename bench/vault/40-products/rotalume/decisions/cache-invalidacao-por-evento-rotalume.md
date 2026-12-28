---
type: adr
scope: rotalume
status: canonical
summary: "O cache da entrega é apagado quando chega um evento; o TTL de 24 horas é só segurança."
owner: team
updated: 2026-06-25
review_by: 2026-12-25
sources: []
supersedes: ["[[cache-ttl-fixo-rotalume]]"]
related: ["[[redis-configuracao-padrao]]", "[[logistica-status-de-entrega]]"]
---

# Decisão: cache do Rotalume apagado por evento

## O que mudou

A página de acompanhamento lia do Redis com prazo curto e fixo. Agora a chave dura 24 horas e é **apagada assim que chega** um evento `entrega.atualizada`.

## Por que

- O destinatário via "em trânsito" depois de receber o pacote. Eram 140 reclamações por semana.
- 96% das leituras são de entregas que não mudaram na última hora. Expirar tudo a cada minuto só aquecia o banco.

## Resultado medido

Acertos de 71% para 94%. Leituras no banco caíram para um quinto.

## Cuidados

1. Apagar, não regravar. Dois eventos simultâneos poderiam gravar o valor mais velho por último.
2. Apagar **depois** do commit, a partir da tabela outbox.
3. As 24 horas cobrem evento perdido. Não é o mecanismo principal.

## Alternativa rejeitada

Replicação lógica do banco alimentando o cache: elegante, mas mais uma peça para operar.

Formato de chave em [[redis-configuracao-padrao]].
