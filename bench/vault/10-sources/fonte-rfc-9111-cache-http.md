---
type: source
scope: global
status: canonical
summary: "Resumo da RFC 9111: como o HTTP decide se uma resposta guardada ainda pode ser usada."
owner: team
updated: 2026-02-11
review_by: 2027-02-11
sources: ["https://www.rfc-editor.org/rfc/rfc9111"]
supersedes: []
related: ["[[cdn-cache-de-estaticos]]", "[[cache-aside-e-estampida]]"]
---

# RFC 9111: cache no HTTP

Leitura feita para acabar com a confusão entre `no-cache` e `no-store`, que apareceu em três revisões de código seguidas.

## O que importa para nós

- `no-store`: ninguém pode guardar a resposta. É a diretiva certa para dado pessoal.
- `no-cache`: pode guardar, mas precisa revalidar com a origem antes de cada uso.
- `private`: só o navegador guarda; a CDN não.
- `max-age` conta segundos desde a geração da resposta, e o cabeçalho `Age` informa quanto já passou em caches intermediários.
- `s-maxage` vale apenas para cache compartilhado e tem prioridade sobre `max-age` ali.

## Validação

Resposta vencida não é inútil. Com `ETag`, o cliente envia `If-None-Match` e a origem pode devolver 304 sem corpo, economizando banda, mas não a viagem de rede.

## Pegadinha

Sem `Cache-Control`, o cache pode calcular um prazo por heurística. Por isso toda rota nossa declara a política de forma explícita, mesmo que seja para proibir.

Veja a aplicação prática em [[cdn-cache-de-estaticos]].
