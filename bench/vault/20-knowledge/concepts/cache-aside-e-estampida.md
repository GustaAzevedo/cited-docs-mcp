---
type: concept
scope: global
status: canonical
summary: "Padrão cache-aside e três defesas contra a estampida quando uma chave quente expira."
owner: team
updated: 2026-06-17
review_by: 2026-12-17
sources: ["[[fonte-rfc-9111-cache-http]]"]
supersedes: []
related: ["[[redis-configuracao-padrao]]", "[[licao-estampida-na-black-friday]]"]
---

# Cache-aside e estampida

No cache-aside a aplicação lê o cache; se não achar, lê o banco e preenche. É o nosso padrão porque uma queda do cache só deixa o sistema mais lento.

## O problema

Quando uma chave muito lida vence, centenas de processos descobrem isso no mesmo instante e todos vão ao banco recalcular o mesmo valor. Isso é a estampida.

## Defesas, da mais barata para a mais cara

1. **Jitter**: somar ao TTL um sorteio de até 10%, para as chaves não vencerem juntas.
2. **Voo único**: só o primeiro processo recalcula (`SET lock NX PX 5000`); os outros esperam ou usam o valor antigo.
3. **Servir vencido enquanto renova**: guardar um prazo lógico menor que o físico e atualizar em segundo plano.

## Quando usar cada uma

Jitter sempre. Voo único quando o recálculo passa de 200 ms. A terceira só quando o negócio aceita dado com atraso.

Configuração do servidor em [[redis-configuracao-padrao]]. História real em [[licao-estampida-na-black-friday]].
