---
type: feature
scope: balcora
status: canonical
summary: "Fechamento de turno às cegas: o operador conta antes de ver o valor esperado."
owner: team
updated: 2026-05-05
review_by: 2026-11-05
sources: []
supersedes: []
related: ["[[pagamentos-estorno-regras]]", "[[pagamentos-conciliacao-diaria]]"]
---

# Balcora: fechamento de caixa

## Fluxo

1. O operador encerra o turno e **conta o dinheiro sem ver o valor esperado**.
2. Digita o total por cédula e moeda.
3. O sistema mostra a diferença.
4. Até R$ 10, fecha com uma observação opcional. Acima, pede justificativa e senha do gerente.

## Por que às cegas

Mostrar o esperado antes faz a pessoa digitar aquele número. Na loja-piloto, o total de diferenças registradas triplicou quando escondemos o valor. Não aumentou o erro, apareceu o que já existia.

## Conta do esperado

Fundo de troco + vendas em dinheiro + suprimentos − sangrias − devoluções em dinheiro.

Cartão e Pix aparecem no relatório, mas não entram na contagem. São conferidos no dia seguinte por [[pagamentos-conciliacao-diaria]].

## Reabertura

Somente o gerente, só no mesmo dia, e o relatório original é preservado ao lado do novo.

## Turno esquecido

Aberto há mais de 16 horas, o sistema pede encerramento antes da próxima venda.
