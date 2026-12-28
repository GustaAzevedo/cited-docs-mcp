---
type: adr
scope: clinaro
status: canonical
summary: "Every read of a medical record is logged in an append-only table kept for 5 years."
owner: team
updated: 2026-02-05
review_by: 2027-02-05
sources: ["[[fonte-lgpd-dados-de-saude]]"]
supersedes: []
related: ["[[clinaro-isolamento-por-schema]]", "[[retencao-logs-30-dias]]"]
---

# Decision: audit trail for medical records

## What is recorded

Every **read** and write of a record: who, which patient, which section, when, from which IP, and the reason when access is outside the care team. Most systems log only changes. Snooping is a read.

## Where

Table `audit.access`, partitioned by month. The application role has `INSERT` only: no update, no delete. Each row stores the hash of the previous one, so a removed row breaks the chain. A nightly job verifies it.

## Retention

5 years, then the monthly partition is dropped. This is separate from application logs, which follow [[retencao-logs-30-dias]].

## Break-glass access

A professional outside the care team may open a record in an emergency. The screen asks for a reason, access lasts 60 minutes and the clinic manager is notified at once. Around 15 uses a month; two were not justified.

## Cost

About 1.1 million rows a month, 240 MB. Writes are synchronous: if the audit insert fails, the record does not open.
