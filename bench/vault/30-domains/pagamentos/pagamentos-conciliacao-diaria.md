---
type: domain
scope: pagamentos
status: canonical
summary: "Conciliação diária compara nossas vendas com o extrato do banco e do adquirente às 6h."
owner: team
updated: 2026-06-08
review_by: 2026-12-08
sources: []
supersedes: []
related: ["[[pagamentos-pix-ciclo-de-vida]]", "[[pagamentos-estorno-regras]]"]
---

# Conciliação diária

Todo dia às 6h um job compara o que registramos na véspera com os arquivos do banco (Pix) e do adquirente (cartão).

## Como casa os registros

1. Pix: pelo `txid`.
2. Cartão: NSU mais código de autorização.
3. Sobrou? Valor, data e loja, com tolerância de R$ 0,02, marcado como `sugerido` e nunca fechado sozinho.

## Resultado

- **Casado**: 99,2% em média.
- **Só no banco**: recebemos sem venda. Quase sempre venda feita sem internet que ainda não subiu; espera 48 horas antes de virar pendência.
- **Só no sistema**: venda sem dinheiro. Pendência imediata.

## Taxas

O valor líquido do cartão vem com desconto. Comparamos o bruto e registramos a taxa em separado; misturar os dois gerou meses de diferença de centavos.

## Quem resolve

Financeiro, até as 14h. Diferença acima de R$ 500 no dia abre chamado para engenharia. Devoluções entram com sinal negativo, conforme [[pagamentos-estorno-regras]].
