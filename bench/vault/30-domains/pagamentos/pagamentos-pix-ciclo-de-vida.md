---
type: domain
scope: pagamentos
status: canonical
summary: "Estados de uma cobrança Pix, expiração do QR Code e confirmação por webhook."
owner: team
updated: 2026-05-30
review_by: 2026-11-30
sources: []
supersedes: []
related: ["[[pagamentos-conciliacao-diaria]]", "[[idempotencia-em-apis]]"]
---

# Ciclo de vida de uma cobrança Pix

## Estados

`criada` → `aguardando` → `paga` → `conciliada`, com as saídas `expirada` e `devolvida`.

## Regras

- O QR Code dinâmico do Balcora vale 5 minutos. No Ledgerine, onde o cliente paga depois, vale 3 dias.
- A confirmação chega por webhook do banco parceiro, em geral em menos de 2 segundos.
- Se o webhook não vier em 20 segundos, o caixa consulta o banco a cada 5 segundos até expirar.
- O `txid` é nosso e único por cobrança. É ele que liga o pagamento à venda, não o valor.

## Caso difícil

O cliente paga no último segundo e o aviso chega depois da expiração. O dinheiro entrou: a cobrança passa de `expirada` para `paga` e a venda é reaberta. Se o caixa já refez a venda, o valor excedente vira devolução automática.

## Segurança

Todo webhook tem a assinatura conferida, e a repetição do mesmo `endToEndId` é ignorada, como pede [[idempotencia-em-apis]].

A conferência do dia seguinte está em [[pagamentos-conciliacao-diaria]].
