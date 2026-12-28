---
type: stack
scope: global
status: canonical
summary: "Como configuramos o Redis: memória, política de descarte, nome de chave e TTL obrigatório."
owner: team
updated: 2026-06-20
review_by: 2026-12-20
sources: []
supersedes: []
related: ["[[cache-aside-e-estampida]]", "[[cache-invalidacao-por-evento-rotalume]]"]
---

# Redis: configuração padrão

Usamos Redis 7 só como cache e para travas curtas. Se perder o conteúdo do Redis causar perda de dado, o desenho está errado.

## Servidor

```
maxmemory 2gb
maxmemory-policy allkeys-lfu
save ""
```

LFU no lugar de LRU porque relatórios noturnos varriam milhares de chaves frias e expulsavam as quentes.

## Chaves

Formato `produto:entidade:id:vN`, por exemplo `rotalume:entrega:8841:v3`. Mudou o formato do valor? Sobe o `vN`. Não existe limpeza manual em produção.

## Regras

- Toda chave tem TTL. O lint `redis-ttl` reprova `SET` sem `EX`.
- Valor acima de 100 KB pede revisão de desenho.
- `KEYS *` é proibido; use `SCAN`.
- Timeout do cliente: 50 ms. Estourou, segue para o banco.

Sobre expiração simultânea de chaves, leia [[cache-aside-e-estampida]].
