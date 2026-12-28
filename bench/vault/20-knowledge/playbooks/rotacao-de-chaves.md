---
type: playbook
scope: global
status: canonical
summary: "Rotação de segredos e chaves de assinatura com sobreposição, sem derrubar usuários."
owner: team
updated: 2026-04-23
review_by: 2026-10-23
sources: []
supersedes: []
related: ["[[short-lived-tokens-with-refresh]]", "[[deploy-padrao-servicos]]"]
---

# Rotação de chaves e segredos

Tudo fica no AWS Secrets Manager. Arquivo `.env` só existe em máquina local e com valor falso.

## Calendário

| Segredo | Intervalo |
|---|---|
| Senha de banco | 30 dias, automática |
| Chave de assinatura de token | 90 dias |
| Chave de API de terceiro | 180 dias |
| Qualquer uma, com suspeita de vazamento | agora |

## Chave de assinatura

1. Gere o par novo e publique a chave pública no JWKS.
2. Espere 1 hora, tempo de cache dos verificadores.
3. Passe a assinar com a nova.
4. Mantenha a antiga válida por 1 hora e remova.

Pular o passo 2 faz os serviços recusarem tokens legítimos.

## Vazou no Git

Rotacione primeiro, limpe o histórico depois. Assim que o commit saiu da sua máquina, considere a chave pública. Avise em `#seguranca` e abra SEV1 se ela dava acesso a dado de cliente.

A duração dos tokens está em [[short-lived-tokens-with-refresh]].
