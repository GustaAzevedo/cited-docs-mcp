---
type: domain
scope: pagamentos
status: canonical
summary: "Prazos e aprovações para devolver dinheiro em Pix e cartão."
owner: team
updated: 2026-07-13
review_by: 2027-01-13
sources: []
supersedes: []
related: ["[[pagamentos-pix-ciclo-de-vida]]", "[[balcora-fechamento-de-caixa]]"]
---

# Estorno e devolução

"Estorno" é cartão. "Devolução" é Pix. O usuário vê uma palavra só, "devolver", mas o fluxo por trás é diferente.

## Prazos

| Meio | Até quando | Cai na conta |
|---|---|---|
| Pix | 90 dias após o pagamento | segundos |
| Cartão, mesmo dia | até 23h59 | não aparece na fatura |
| Cartão, depois | 180 dias | em até 2 faturas |

## Parcial

As duas formas aceitam valor parcial e várias devoluções, desde que a soma não passe do original. O sistema trava o registro da venda enquanto calcula o saldo, para duas pessoas não devolverem ao mesmo tempo.

## Aprovação

- Até R$ 200: quem está no caixa.
- Acima disso: gerente, com senha própria.
- Venda de mais de 30 dias: gerente, qualquer valor.

## Regra de ouro

O dinheiro volta pelo mesmo meio em que entrou. Pagou no cartão, não devolve em Pix nem em espécie. Foi por aí que tentaram a única fraude relevante de 2025.

Efeito no turno: [[balcora-fechamento-de-caixa]].
