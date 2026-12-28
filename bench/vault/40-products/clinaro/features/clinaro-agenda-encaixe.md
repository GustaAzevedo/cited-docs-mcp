---
type: feature
scope: clinaro
status: canonical
summary: "Rascunho: encaixe de pacientes e fila de espera quando um horário vaga."
owner: team
updated: 2026-10-14
review_by: 2027-01-14
sources: []
supersedes: []
related: ["[[clinaro-lembrete-whatsapp]]", "[[clinaro-no-show-outcome]]"]
---

# Clinaro: encaixe e fila de espera (rascunho)

Em discussão com três clínicas. Nada disto está em produção.

## Ideia

Quando alguém cancela, o horário é oferecido à fila de espera em vez de ficar vazio.

## Proposta

1. A recepção define se o profissional aceita encaixe e quantos por turno (sugestão: 2).
2. Horário vago com mais de 3 horas de antecedência vai para a fila.
3. A oferta segue para **uma pessoa por vez**, com 20 minutos para responder. Oferecer a todos ao mesmo tempo frustra quem chega em segundo.
4. A ordem é urgência marcada pela clínica, depois tempo de espera.

## Dúvidas

- Encaixe *sobre* um horário já ocupado é outra coisa e talvez mereça outro nome.
- Paciente que recusa duas vezes perde a posição?
- O médico pode vetar? Dois querem, um não.

## Depende de

Canal de mensagem com resposta, que já existe em [[clinaro-lembrete-whatsapp]].
