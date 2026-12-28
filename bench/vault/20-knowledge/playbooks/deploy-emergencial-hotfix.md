---
type: playbook
scope: global
status: canonical
summary: "Como publicar uma correção urgente fora do horário, quem aprova e o que pode ser pulado."
owner: team
updated: 2026-08-18
review_by: 2027-02-18
sources: []
supersedes: []
related: ["[[deploy-padrao-servicos]]", "[[incident-response-severity]]"]
---

# Deploy emergencial (hotfix)

Só para incidente SEV1 ou SEV2 aberto, conforme [[incident-response-severity]]. "O cliente pediu com pressa" não conta.

## O que muda em relação ao normal

- Pode a qualquer hora e em qualquer dia.
- Uma aprovação basta, desde que seja da pessoa de plantão.
- A suíte de ponta a ponta (22 minutos) pode ser pulada. Testes unitários e verificação de tipos, nunca.

## Passos

1. Crie o branch a partir da tag em produção, não da `main`: `git switch -c hotfix/<incidente> prod-current`.
2. Mudança mínima. Sem refatorar, sem atualizar dependência.
3. `make deploy ENV=prod SHA=<sha> HOTFIX=<incidente>`.
4. Confirme a recuperação na métrica que disparou o alerta.

## Depois

Leve a correção para a `main` em até 24 horas. O CI bloqueia o próximo deploy comum enquanto isso não acontecer.

## Exceção do Balcora

A correção começa direto no anel 1 (25% das lojas), sem passar pelo anel 0, e a espera cai para 2 horas. Os anéis estão em [[deploy-balcora-canario]].
