---
type: playbook
scope: rotalume
status: canonical
summary: "Rotalume usa dois ambientes completos e drena conexões longas por 10 minutos."
owner: team
updated: 2026-07-09
review_by: 2027-01-09
sources: []
supersedes: []
related: ["[[deploy-padrao-servicos]]", "[[rotalume-sse-em-vez-de-websocket]]"]
---

# Deploy azul e verde do Rotalume

## Motivo

O Rotalume mantém perto de 18 mil conexões abertas para o mapa ao vivo ([[rotalume-sse-em-vez-de-websocket]]). Na troca contêiner a contêiner, cada lote derrubava um pedaço dessas conexões e os clientes reconectavam várias vezes no mesmo deploy. Com dois ambientes, reconectam uma vez só.

## Roteiro

1. Suba o ambiente inativo com a versão nova: `make rotalume-up COLOR=green SHA=<sha>`.
2. Rode o teste de fumaça contra o endereço interno. São 12 verificações, uns 3 minutos.
3. Passe 10% do tráfego novo por 5 minutos.
4. Passe 100%.
5. O ambiente antigo para de aceitar conexão e espera 10 minutos as abertas terminarem.
6. Mantenha o antigo ligado por 1 hora, depois desligue.

## Voltar

Mude o peso no balanceador de volta para a cor anterior. Leva segundos, desde que esteja dentro daquela hora.

## Custo

Pagamos o dobro de computação por cerca de 75 minutos a cada deploy, algo como 9 dólares.
