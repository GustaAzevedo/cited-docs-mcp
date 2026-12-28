---
type: domain
scope: logistica
status: canonical
summary: "Os sete status de uma entrega, transições válidas e como tratamos eventos fora de ordem."
owner: team
updated: 2026-04-17
review_by: 2026-10-17
sources: []
supersedes: []
related: ["[[rotalume-rastreio-em-tempo-real]]", "[[rotalume-notificacoes-ao-destinatario]]"]
---

# Status de entrega

Cada transportadora tem dezenas de códigos. Traduzimos todos para sete.

`postada`, `em_transito`, `saiu_para_entrega`, `entregue`, `tentativa_falha`, `devolvendo`, `extraviada`

## Transições

- `tentativa_falha` volta para `saiu_para_entrega` até 3 vezes; na terceira falha, vai para `devolvendo`.
- `entregue` é final, com uma exceção: contestação aberta em até 7 dias.
- Sem evento por 10 dias corridos, a entrega vira `extraviada` automaticamente.

## Eventos fora de ordem

O aplicativo do motorista funciona sem sinal e envia tudo depois. Por isso cada evento tem `ocorrido_em` (relógio do aparelho) e `recebido_em` (nosso). O status atual sai do maior `ocorrido_em`, não do último que chegou.

Aparelho com relógio errado? Se a diferença entre os dois passa de 24 horas no futuro, usamos `recebido_em`.

## Código desconhecido

Fica como está, gera alerta e entra na fila de mapeamento. Nunca adivinhamos.

Uso na tela: [[rotalume-rastreio-em-tempo-real]].
