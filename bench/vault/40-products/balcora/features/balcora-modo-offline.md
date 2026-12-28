---
type: feature
scope: balcora
status: canonical
summary: "O caixa continua vendendo sem internet por até 72 horas; o que funciona e o que não."
owner: team
updated: 2026-06-12
review_by: 2026-12-12
sources: []
supersedes: []
related: ["[[balcora-sqlite-local]]", "[[balcora-conflito-de-estoque-por-delta]]"]
---

# Balcora: modo offline

A internet da loja cai; a fila não espera. O Balcora vende sem conexão por até **72 horas**. Depois disso, bloqueia novas vendas até sincronizar.

## Funciona sem rede

- Venda em dinheiro e em cartão pela maquininha, que tem chip próprio.
- Consulta de preço e estoque do último sincronismo.
- Abertura e fechamento de turno.

## Não funciona

- Pix com QR dinâmico, porque depende do banco.
- Cadastro de produto novo.
- Venda fiada acima de R$ 100, já que o limite do cliente pode estar vencido.

## Como volta

Ao detectar rede estável por 30 segundos, o aplicativo envia as vendas em ordem, em lotes de 50. A barra superior mostra quantas faltam. O operador não precisa fazer nada.

## Numeração

Cada caixa recebe uma faixa de números reservada, com 2.000 posições, para dois caixas sem rede não gerarem o mesmo cupom.

Onde ficam os dados: [[balcora-sqlite-local]]. Conflitos: [[balcora-conflito-de-estoque-por-delta]].
