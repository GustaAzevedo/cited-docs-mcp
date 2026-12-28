---
type: adr
scope: clinaro
status: superseded
summary: "Lembrete de consulta por SMS, uma mensagem, 24 horas antes."
owner: team
updated: 2025-10-22
review_by: 2026-04-22
sources: []
supersedes: []
related: ["[[saude-consentimento-do-paciente]]"]
---

# Decisão: lembrete de consulta por SMS

> Substituída por [[clinaro-lembrete-whatsapp]].

## Decisão

O Clinaro envia **um SMS, 24 horas antes** da consulta.

Texto: "Clínica {nome}: sua consulta é amanhã às {hora}. Para remarcar, ligue {telefone}."

## Por que SMS

- Chega em qualquer telefone, sem aplicativo e sem internet.
- Já temos contrato por causa do Rotalume, a R$ 0,07 por mensagem.
- Não depende de aprovação de terceiros.

## Por que 24 horas

Com mais antecedência a pessoa esquece de novo. Com menos, não dá para se organizar.

## Limitações conhecidas

- Mão única. Quem quer cancelar precisa ligar.
- Sem confirmação de leitura.
- A recepção continua telefonando para pacientes com histórico de falta.

## Meta

Baixar as faltas de 22% para 15% em seis meses.
