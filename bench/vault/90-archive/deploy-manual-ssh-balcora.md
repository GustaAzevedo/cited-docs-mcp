---
type: playbook
scope: balcora
status: superseded
summary: "Deploy do Balcora por SSH, domingo às 22h, para todas as lojas de uma vez."
owner: team
updated: 2025-08-10
review_by: 2026-02-10
sources: []
supersedes: []
related: ["[[deploy-padrao-servicos]]"]
---

# Deploy do Balcora

> Substituída por [[deploy-balcora-canario]].

## Quando

Domingo às 22h, com as lojas fechadas.

## Passos

1. Avisar no canal com um dia de antecedência.
2. `ssh deploy@balcora-prod`
3. `cd /srv/balcora && git pull && npm ci --omit=dev`
4. `npm run migrate`
5. `pm2 restart balcora`
6. Gerar o instalador novo e copiar para a pasta pública. Os caixas atualizam ao abrir na segunda.

## Conferência

Abrir uma venda de teste na loja 1 e cancelar em seguida. Olhar `pm2 logs` por 10 minutos.

## Voltar

`git checkout <tag-anterior>` e repetir a partir do passo 3. O instalador antigo fica em `/srv/installers/old`.

## Observações

Todas as lojas recebem a versão nova ao mesmo tempo. Se algo quebrar, o telefone do suporte toca às 8h de segunda. Só duas pessoas têm acesso à máquina.
