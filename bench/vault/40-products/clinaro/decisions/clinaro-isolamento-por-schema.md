---
type: adr
scope: clinaro
status: canonical
summary: "Cada clínica tem um schema próprio no PostgreSQL; por que não coluna de tenant."
owner: team
updated: 2026-01-29
review_by: 2027-01-29
sources: []
supersedes: []
related: ["[[ledgerine-row-level-security]]", "[[clinaro-audit-trail]]"]
---

# Decisão: um schema por clínica

## Contexto

Vazar o prontuário de uma clínica para outra acabaria com o produto. Queríamos uma separação que não dependesse de lembrar um `WHERE`.

## Decisão

Um banco, um schema por clínica (`clinica_0412`) e um papel de banco que só enxerga o próprio schema. A conexão assume o papel no início da transação.

## Por que não segurança por linha

O Ledgerine usa esse caminho, [[ledgerine-row-level-security]], e funciona bem lá: são milhares de contas pequenas. Aqui são 186 clínicas grandes, e três coisas pesaram:

- exportar ou apagar tudo de uma clínica é um comando;
- restaurar uma clínica sem mexer nas demais;
- auditor entende em um minuto.

## Preço

- Migração roda 186 vezes. Hoje leva 7 minutos, em 8 processos paralelos.
- Consulta entre clínicas é trabalhosa, e isso é proposital.

## Limite

Acima de mil schemas o catálogo do Postgres começa a sofrer. Ao chegar em 600, reavaliar com vários bancos.
