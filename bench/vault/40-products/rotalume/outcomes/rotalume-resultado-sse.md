---
type: outcome
scope: rotalume
status: canonical
summary: "Quatro meses de SSE: consumo por instância, bateria e um problema com antivírus."
owner: team
updated: 2026-08-20
review_by: 2027-02-20
sources: []
supersedes: []
related: ["[[rotalume-sse-em-vez-de-websocket]]", "[[deploy-rotalume-blue-green]]"]
---

# Resultado: quatro meses de SSE

## Comparado com a consulta a cada 10 segundos

- Requisições: queda de 87%.
- Atraso mediano da posição na tela: de 6,2 s para 0,9 s.
- Memória: 38 KB por conexão. Uma instância de 2 GB segura 20 mil com folga.
- Ligações perguntando "onde está meu pacote": menos 23%.

## Problemas

**Antivírus.** Um produto de segurança para computadores retém a resposta inteira antes de liberar, e o fluxo nunca termina. Afeta 0,4% das sessões. Se nenhuma posição chega em 8 segundos, a página passa a consultar a cada 15.

**Celular em segundo plano.** O navegador suspende a aba, e na volta chegavam 5 minutos de posições de uma vez. Agora a tela pula para a mais recente.

## Avaliação

Mantemos a decisão [[rotalume-sse-em-vez-de-websocket]]. O maior custo não previsto foi a mudança no processo de publicação.
