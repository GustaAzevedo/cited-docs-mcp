---
type: adr
scope: rotalume
status: canonical
summary: "Server-Sent Events para o mapa ao vivo, porque o fluxo é de mão única."
owner: team
updated: 2026-04-08
review_by: 2027-04-08
sources: []
supersedes: []
related: ["[[rotalume-rastreio-em-tempo-real]]", "[[deploy-rotalume-blue-green]]"]
---

# Decisão: SSE no lugar de WebSocket

## Contexto

O mapa recebe posições do servidor. O navegador não envia nada de volta além do pedido inicial.

## Comparação

| | SSE | WebSocket | Consulta repetida |
|---|---|---|---|
| Direção | servidor → cliente | dois lados | cliente pergunta |
| Reconexão | nativa | por nossa conta | não se aplica |
| Passa em proxy corporativo | quase sempre | às vezes não | sempre |

## Decisão

SSE em `/v1/entregas/{id}/posicoes`, sobre HTTP/2. Um comentário `: ping` a cada 25 segundos impede que o balanceador feche a conexão ociosa aos 60.

`Last-Event-ID` permite retomar sem perder posições; guardamos os últimos 5 minutos.

## Consequências

- Em HTTP/1.1 o navegador limita 6 conexões por domínio. Quem abre muitas abas fica travado; por isso HTTP/2 é obrigatório.
- Conexões longas mudaram a forma de publicar: [[deploy-rotalume-blue-green]].
- Se um dia houver chat com o motorista, esta decisão deve ser revista.
