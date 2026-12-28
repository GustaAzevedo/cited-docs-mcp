---
type: feature
scope: rotalume
status: canonical
summary: "Mapa ao vivo da entrega: frequência de posição, privacidade do motorista e precisão."
owner: team
updated: 2026-05-14
review_by: 2026-11-14
sources: []
supersedes: []
related: ["[[rotalume-sse-em-vez-de-websocket]]", "[[logistica-status-de-entrega]]"]
---

# Rotalume: rastreio em tempo real

A pessoa que espera um pacote abre um link sem login e vê o veículo no mapa.

## Quando aparece

Só depois que a entrega entra em `saiu_para_entrega` **e** faltam até 5 paradas. Antes disso mostramos a janela prevista. Exibir o carro a 40 km gerava ansiedade e ligações.

## Posição

- O aplicativo envia a cada 15 segundos em movimento e a cada 2 minutos parado.
- Precisão pior que 50 metros é descartada.
- A tela anima entre pontos para não parecer que o carro salta.

## Privacidade do motorista

O link expira 1 hora após a entrega. A posição é arredondada para uns 100 metros quando o veículo está em outra parada, para não expor o endereço do vizinho. Fora da rota, nada é coletado.

## Previsão

Mediana dos últimos 30 dias para aquela região e faixa de horário, recalculada a cada parada. Erro típico de 11 minutos.

Transporte dos dados: [[rotalume-sse-em-vez-de-websocket]].
