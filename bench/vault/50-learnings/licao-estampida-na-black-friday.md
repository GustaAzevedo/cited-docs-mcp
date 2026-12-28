---
type: learning
scope: balcora
status: canonical
summary: "Preços carregados à meia-noite expiraram juntos e derrubaram o banco por 14 minutos."
owner: team
updated: 2025-12-04
review_by: 2026-12-04
sources: []
supersedes: []
related: ["[[cache-aside-e-estampida]]", "[[redis-configuracao-padrao]]"]
---

# Lição: a Black Friday e as chaves que venceram juntas

## O que aconteceu

À 0h de 28 de novembro de 2025, um script aqueceu o cache com 52 mil preços promocionais, todos com TTL de 1 hora. À 1h em ponto, todos venceram. O banco recebeu 9 mil consultas por segundo, contra 300 do normal, e ficou 14 minutos sem responder.

## O que piorou

As APIs tentavam de novo três vezes, sem pausa. Triplicamos nosso próprio ataque.

## O que resolveu na hora

Desligar as promoções pela flag `ops-promocoes`, esperar o banco respirar e reaquecer em lotes.

## O que mudou

1. O aquecimento sorteia o prazo entre 50 e 70 minutos.
2. Recalcular preço passou a usar voo único.
3. Retentativa tem espera exponencial com sorteio e no máximo 2 repetições.
4. O teste de carga de outubro simula o cache vazio.

## A lição

Testamos com o cache quente, que é o dia fácil. Conceito em [[cache-aside-e-estampida]].
