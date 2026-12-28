---
type: playbook
scope: balcora
status: canonical
summary: "Balcora é publicado em anéis de lojas: 5%, 25% e 100%, com parada automática por erro."
owner: team
updated: 2026-08-04
review_by: 2027-02-04
sources: []
supersedes: ["[[deploy-manual-ssh-balcora]]"]
related: ["[[deploy-padrao-servicos]]", "[[feature-flags-regras]]"]
---

# Deploy do Balcora em anéis

O Balcora roda dentro da loja. Uma versão ruim não se corrige reiniciando servidor: há um caixa parado e uma fila de gente.

## Anéis

| Anel | Lojas | Espera antes do próximo |
|---|---|---|
| 0 | 5% (lojas voluntárias) | 24 h |
| 1 | 25% | 48 h |
| 2 | 100% | fim |

## Como publicar

`balcora-cli release promote --version 4.12.0 --ring 0`

O aplicativo busca atualização a cada 30 minutos, mas só instala com o caixa fechado.

## Parada automática

A promoção trava se, no anel, a falha de sincronia passar de 0,5% das vendas ou se houver mais de 2 quedas por mil sessões. Destravar exige duas pessoas.

## Voltar

`release revert --ring N` reinstala a versão anterior no próximo fechamento de caixa. O banco local aceita uma versão para trás, não duas.

## Por que não o processo comum

A troca gradual de contêineres de [[deploy-padrao-servicos]] só cobre a API. Aqui o risco está no computador da loja.
