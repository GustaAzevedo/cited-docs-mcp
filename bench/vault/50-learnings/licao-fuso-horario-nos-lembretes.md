---
type: learning
scope: clinaro
status: canonical
summary: "Clínicas no Acre receberam lembretes de madrugada porque o horário era fixo em Brasília."
owner: team
updated: 2026-02-24
review_by: 2027-02-24
sources: []
supersedes: []
related: ["[[clinaro-lembrete-whatsapp]]"]
---

# Lição: lembrete às 4 da manhã

## O que aconteceu

Em fevereiro de 2026, 3 clínicas de Rio Branco reclamaram que pacientes recebiam mensagem às 4h. O envio estava marcado para as 6h de Brasília, e o Acre está duas horas atrás.

## Causa

O campo `data_hora` era `timestamp` sem fuso, gravado no horário local da clínica. O job lia o valor como se fosse de Brasília. Em 11 meses ninguém notou, porque todas as clínicas anteriores ficavam no mesmo fuso.

## Correção

- Instantes em `timestamptz`, sempre em UTC.
- Cada clínica tem um fuso IANA (`America/Rio_Branco`), nunca um deslocamento como `-05:00`, já que a regra pode mudar por lei.
- Consulta futura guarda também o horário local combinado. Se a regra do fuso mudar, vale o que está escrito na agenda do paciente.
- Nenhuma mensagem sai entre 21h e 8h do local.

## Teste que faltava

A suíte agora roda com `TZ=Asia/Tokyo` no CI. Quebrou 17 testes no primeiro dia, todos com razão.

O envio atual está em [[clinaro-lembrete-whatsapp]].
