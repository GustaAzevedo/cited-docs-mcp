---
type: stack
scope: global
status: canonical
summary: "Tipos de flag, prazo de validade e quem pode ligar em produção."
owner: team
updated: 2026-08-25
review_by: 2027-02-25
sources: []
supersedes: []
related: ["[[deploy-balcora-canario]]", "[[migracao-expandir-contrair]]"]
---

# Feature flags: regras da casa

Flag separa publicar código de liberar função. Também vira lixo rápido: em junho encontramos 74 flags, 41 delas esquecidas em 100%.

## Tipos

- `release-*`: esconde trabalho incompleto. Vida máxima de 45 dias.
- `ops-*`: chave de desligamento. Permanente, testada a cada trimestre.
- `perm-*`: diferença de plano contratado. Permanente, dona é a equipe de produto.

## Regras

1. Toda flag nasce com dono e data de remoção no arquivo `flags.yaml`.
2. Passou da data, o CI falha no repositório dono.
3. Valor padrão no código é sempre o comportamento antigo; se o serviço de flags cair, nada muda para o usuário.
4. Nada de flag dentro de flag.

## Quem liga

Qualquer pessoa em homologação. Em produção, o dono da flag, e a mudança aparece no canal `#mudancas`.

A distribuição gradual das lojas usa um mecanismo próprio, em [[deploy-balcora-canario]].
