---
type: playbook
scope: global
status: canonical
summary: "Deploy padrão: troca gradual de contêineres no ECS, de segunda a quinta, das 9h às 16h."
owner: team
updated: 2026-07-22
review_by: 2027-01-22
sources: []
supersedes: []
related: ["[[deploy-emergencial-hotfix]]", "[[migracao-expandir-contrair]]"]
---

# Deploy padrão de serviços

Vale para tudo que não tem roteiro próprio. Balcora e Rotalume têm: [[deploy-balcora-canario]] e [[deploy-rotalume-blue-green]].

## Quando

Segunda a quinta, das 9h às 16h. Sexta não, porque ninguém quer descobrir um vazamento de memória no sábado.

## Passos

1. CI verde na `main`; a imagem leva o SHA do commit como tag, nunca `latest`.
2. `make migrate ENV=prod`, em tarefa separada e antes do código.
3. `make deploy ENV=prod SHA=<sha>`.
4. O ECS sobe os contêineres novos antes de derrubar os antigos (mínimo saudável 100%, máximo 200%).
5. Cada contêiner entra no balanceador depois de 3 respostas `200` seguidas em `/readyz`.
6. Acompanhe o painel por 15 minutos.

## Voltar atrás

`make rollback ENV=prod` reaplica o SHA anterior em cerca de 4 minutos. Só é seguro se a migração seguiu [[migracao-expandir-contrair]].

## Responsável

Quem fez o merge publica e acompanha. Não existe "equipe de deploy".
