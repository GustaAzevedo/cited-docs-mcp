---
type: learning
scope: global
status: canonical
summary: "Consumidor lento fez a fila reentregar e 1.130 clientes receberam cobrança em dobro."
owner: team
updated: 2026-09-05
review_by: 2027-03-05
sources: []
supersedes: []
related: ["[[idempotencia-em-apis]]", "[[mensageria-sqs-padrao]]"]
---

# Lição: a cobrança que saiu duas vezes

## O que aconteceu

Em 1º de setembro de 2026, 1.130 clientes receberam dois e-mails de fatura, e 38 pagaram as duas.

## Linha do tempo

O provedor de e-mail ficou lento e cada envio levou 45 segundos. O tempo de visibilidade da fila era de 30. A mensagem voltava antes de o primeiro consumidor terminar, e outro a pegava.

## Causa de verdade

Não foi o tempo curto. Foi supor que cada mensagem chega uma vez só. Aumentar o tempo apenas esconde o defeito até a próxima lentidão.

## Correção

1. Tabela `processed_events` com o id do evento como chave primária, gravada na transação do efeito.
2. Chamada externa com timeout de 10 segundos.
3. Tempo de visibilidade calculado a partir do p99, regra que entrou em [[mensageria-sqs-padrao]].
4. Teste que entrega toda mensagem duas vezes, obrigatório para consumidor novo.

## Para o cliente

Devolvemos os 38 pagamentos no mesmo dia. Conceito geral: [[idempotencia-em-apis]].
