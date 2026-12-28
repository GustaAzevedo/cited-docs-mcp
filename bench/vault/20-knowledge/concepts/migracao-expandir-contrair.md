---
type: concept
scope: global
status: canonical
summary: "Mudar o esquema em passos compatíveis para que duas versões do código convivam."
owner: team
updated: 2026-05-19
review_by: 2026-11-19
sources: ["[[source-postgres-lock-levels]]"]
supersedes: []
related: ["[[rollback-de-migracao]]", "[[deploy-padrao-servicos]]"]
---

# Migração em expandir e contrair

Durante qualquer deploy, código velho e código novo usam o mesmo banco por alguns minutos. Renomear uma coluna de uma vez só quebra um dos dois.

## Os passos

1. **Expandir**: criar a estrutura nova, sem tirar a antiga. Coluna nova aceita nulo.
2. **Escrever nos dois lugares**.
3. **Preencher o passado** em lotes de 5.000 linhas, com pausa de 100 ms entre eles.
4. **Ler do novo**, atrás de uma flag.
5. **Contrair**: remover a antiga, no mínimo uma versão e 7 dias depois.

## Regra de revisão

Um pull request nunca contém expandir e contrair juntos. Se a migração tem `DROP` ou `RENAME`, a revisão pergunta qual versão parou de usar aquilo.

## Custo

Uma troca simples vira de três a cinco pull requests. Aceitamos, porque a alternativa é janela de manutenção, e lojas do Balcora abrem em horários diferentes.

O que fazer quando algo dá errado no meio: [[rollback-de-migracao]].
