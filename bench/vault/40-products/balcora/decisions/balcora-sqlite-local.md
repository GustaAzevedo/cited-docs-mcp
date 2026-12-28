---
type: adr
scope: balcora
status: canonical
summary: "SQLite em modo WAL como banco local do caixa, no lugar de IndexedDB."
owner: team
updated: 2026-02-19
review_by: 2027-02-19
sources: []
supersedes: []
related: ["[[balcora-modo-offline]]"]
---

# Decisão: SQLite como banco local do Balcora

## Contexto

O caixa roda em computadores antigos, muitos com 4 GB de memória, e precisa guardar cerca de 30 mil produtos e dias de venda.

## Opções

- **IndexedDB** no navegador: sem instalação, mas o navegador pode apagar os dados quando falta disco. Aconteceu duas vezes no protótipo.
- **PostgreSQL local**: robusto, porém mais um serviço para manter em 900 máquinas que não administramos.
- **SQLite** embutido no aplicativo Tauri.

## Escolha

SQLite, com:

```
PRAGMA journal_mode = WAL;
PRAGMA synchronous = FULL;
PRAGMA busy_timeout = 5000;
```

`FULL` e não `NORMAL` porque queda de energia é comum e perder a última venda é inaceitável. Custa uns 8 ms por gravação, que ninguém percebe.

## Consequências

- Perdemos a versão puramente web do caixa.
- Backup é copiar um arquivo, com `VACUUM INTO` a cada fechamento.
- Arquivo criptografado com SQLCipher, pois o computador pode ser roubado.

Serve de base para [[balcora-modo-offline]].
