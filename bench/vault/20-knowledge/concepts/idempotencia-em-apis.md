---
type: concept
scope: global
status: canonical
summary: "Repetir a mesma requisição deve produzir um único efeito; como usamos a chave de idempotência."
owner: team
updated: 2026-05-08
review_by: 2026-11-08
sources: []
supersedes: []
related: ["[[licao-mensagem-duplicada-na-fila]]", "[[pagamentos-pix-ciclo-de-vida]]"]
---

# Idempotência em APIs

Rede falha depois que o servidor já processou. O cliente não sabe disso e tenta de novo. Sem proteção, o segundo envio vira uma segunda cobrança.

## Contrato

Toda rota `POST` que cria dinheiro, pedido ou mensagem exige o cabeçalho `Idempotency-Key`, um UUID gerado pelo cliente **antes** da primeira tentativa e mantido nas repetições.

- Primeira chamada: grava a chave com o hash do corpo e processa.
- Repetição com o mesmo corpo: devolve a resposta guardada, com o mesmo status.
- Mesma chave com corpo diferente: `422`.
- Repetição enquanto a primeira ainda roda: `409` com `Retry-After: 2`.

## Onde guardar

Na tabela `idempotency_keys` do próprio banco do serviço, dentro da mesma transação do efeito. Guardar no Redis parece mais rápido, mas abre uma janela em que o efeito existe e a chave não.

As chaves expiram em 48 horas, prazo maior que a maior fila de retentativas que temos.

## Para consumidores de fila

A ideia é a mesma, trocando o cabeçalho pelo id do evento. O caso que nos ensinou isso está em [[licao-mensagem-duplicada-na-fila]].
