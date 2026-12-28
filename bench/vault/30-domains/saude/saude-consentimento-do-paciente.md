---
type: domain
scope: saude
status: canonical
summary: "Como registramos, versionamos e revogamos o consentimento do paciente."
owner: team
updated: 2026-03-12
review_by: 2027-03-12
sources: ["[[fonte-lgpd-dados-de-saude]]"]
supersedes: []
related: ["[[fonte-lgpd-dados-de-saude]]", "[[clinaro-lembrete-whatsapp]]"]
---

# Consentimento do paciente

Um campo `aceitou = true` não prova nada. Precisamos saber o que a pessoa leu, quando e para qual finalidade.

## O que fica gravado

- finalidade (`lembretes`, `telemedicina`, `pesquisa`), uma linha para cada;
- versão do texto e o hash dele;
- canal e horário em UTC;
- quem registrou, se foi na recepção.

Nada é atualizado: revogar grava uma linha nova com `acao = revogado`. Vale a última linha de cada finalidade.

## Finalidades são independentes

Recusar mensagens não impede o atendimento. Atendimento em si não usa esta base, porque se apoia na tutela da saúde, como resumido em [[fonte-lgpd-dados-de-saude]].

## Revogação

Efeito em até 15 minutos. O serviço de mensagens consulta a finalidade `lembretes` no momento do envio, não no agendamento, porque a pessoa pode ter mudado de ideia no intervalo.

## Menor de idade

Quem aceita é o responsável, com o vínculo registrado. Ao completar 18 anos, o sistema pede novo aceite ao próprio paciente.
