---
type: source
scope: saude
status: canonical
summary: "O que a LGPD diz sobre dado de saúde e o que isso exige do Clinaro."
owner: team
updated: 2026-03-05
review_by: 2027-03-05
sources: ["https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm"]
supersedes: []
related: ["[[saude-consentimento-do-paciente]]", "[[clinaro-audit-trail]]"]
---

# LGPD e dados de saúde

Anotações técnicas, não parecer jurídico. Dúvida de interpretação vai para o encarregado de dados.

## Classificação

O artigo 5º coloca dado referente à saúde entre os dados pessoais **sensíveis**. O artigo 11 lista as hipóteses em que ele pode ser tratado: consentimento específico e destacado, ou situações como tutela da saúde em procedimento realizado por profissional da área.

## Consequências no produto

1. Motivo da consulta é dado sensível. Não vai em log, em URL nem em texto de notificação.
2. O nome da especialidade também pode revelar condição de saúde: "consulta com infectologista" já diz muita coisa.
3. Relatório para a gestão da clínica usa agregados com no mínimo 5 pacientes por grupo (regra interna nossa, mais restrita que a lei).

## Incidentes

O artigo 48 obriga a comunicar à autoridade e aos titulares o incidente que possa trazer risco relevante. O prazo definido pela ANPD em regulamento é de 3 dias úteis.

## Ligações

O registro do aceite está em [[saude-consentimento-do-paciente]] e o rastro de acesso em [[clinaro-audit-trail]].
