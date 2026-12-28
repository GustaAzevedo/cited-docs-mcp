---
type: adr
scope: clinaro
status: canonical
summary: "Lembretes de consulta vão por WhatsApp com botões, 48 h e 3 h antes."
owner: team
updated: 2026-07-06
review_by: 2027-01-06
sources: []
supersedes: ["[[clinaro-lembrete-sms]]"]
related: ["[[saude-consentimento-do-paciente]]", "[[clinaro-no-show-outcome]]"]
---

# Decisão: lembrete de consulta por WhatsApp

## Decisão

Lembretes saem pela API oficial do WhatsApp, em dois momentos: **48 horas** e **3 horas** antes. O primeiro traz os botões *Confirmar*, *Remarcar* e *Cancelar*.

## Motivos

- Mensagem de texto comum não permitia resposta útil. A recepção ligava para confirmar um por um.
- 48 horas dá tempo de preencher a vaga; na véspera já era tarde.

## Conteúdo

Nome da clínica, data e hora. **Sem especialidade, sem nome do médico, sem motivo.** A tela bloqueada do celular é pública.

## Regras

- Só envia com o aceite `lembretes` válido, ver [[saude-consentimento-do-paciente]].
- Não entregue em 30 minutos: cai para SMS, sem botões.
- Horário calculado no fuso da clínica.

## Custo

R$ 0,04 por conversa, contra R$ 0,07 no canal antigo.

## Risco

Dependemos de aprovação de modelo de mensagem pelo provedor, que levou 6 dias na última mudança. Efeito nas faltas: [[clinaro-no-show-outcome]].
