---
type: playbook
scope: global
status: canonical
summary: "Quando uma migração falha: corrigir para a frente, e os poucos casos de restaurar backup."
owner: team
updated: 2026-05-21
review_by: 2026-11-21
sources: []
supersedes: []
related: ["[[migracao-expandir-contrair]]", "[[postgres-restore-drill]]"]
---

# Migração deu errado: o que fazer

Não escrevemos migração `down`. Elas nunca são testadas e, com dado novo já gravado, costumam destruir informação.

## Árvore de decisão

**Falhou antes de terminar.** O Postgres desfaz sozinho o que estava na transação. Corrija e rode de novo. Se era índice concorrente, apague primeiro o índice inválido.

**Terminou, mas o código novo está ruim.** Volte só o código. A etapa de expandir é compatível com a versão anterior, então o esquema fica como está.

**Terminou e estragou dados.** Pare as escritas com a flag `ops-readonly`. Se dá para calcular o valor certo, escreva uma migração corretiva. Se não dá, recupere as linhas de uma cópia restaurada em paralelo, seguindo [[postgres-restore-drill]].

## Nunca

- Restaurar por cima do banco de produção.
- Editar um arquivo de migração já aplicado.

## Prazo

Se em 20 minutos não há caminho claro, abra um incidente SEV2. A pressa de resolver sozinho já nos custou mais que o problema original.
