---
type: adr
scope: balcora
status: canonical
summary: "Caixas enviam movimentos (+/-) de estoque, não o saldo final, para evitar sobrescrita."
owner: team
updated: 2026-03-27
review_by: 2027-03-27
sources: []
supersedes: []
related: ["[[balcora-modo-offline]]", "[[mensageria-sqs-padrao]]"]
---

# Decisão: estoque sincroniza por movimento

## Problema

Dois caixas sem rede vendem o mesmo item. Saldo inicial 10. Um vende 3 e envia "saldo 7"; o outro vende 2 e envia "saldo 8". Se vale o último, sumiram três unidades.

## Decisão

O caixa envia **movimentos**: `-3`, `-2`. O servidor soma, e o saldo dá 5 em qualquer ordem de chegada.

Cada movimento tem um UUID criado no caixa. Repetido é descartado.

## Descartado

- *Última gravação vence*: simples e errado, como mostrado.
- *Travar o item*: impossível sem rede.
- *CRDT completo*: um contador resolve; não precisávamos da biblioteca.

## Saldo negativo

Pode acontecer, e aceitamos. A venda já ocorreu no mundo real. O sistema marca o item como `divergente` e pede contagem física.

## Exceção

A contagem física grava um saldo **absoluto** com horário, e movimentos anteriores a ele são ignorados.

Transporte por fila FIFO agrupada por loja, a exceção citada em [[mensageria-sqs-padrao]].
