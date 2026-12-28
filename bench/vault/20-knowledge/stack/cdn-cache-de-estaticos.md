---
type: stack
scope: global
status: canonical
summary: "Política de cache na CDN: arquivo com hash por um ano, HTML por um minuto."
owner: team
updated: 2026-03-18
review_by: 2027-03-18
sources: ["[[fonte-rfc-9111-cache-http]]"]
supersedes: []
related: ["[[fonte-rfc-9111-cache-http]]", "[[deploy-padrao-servicos]]"]
---

# CDN: cache de arquivos estáticos

A regra depende de uma pergunta: o nome do arquivo muda quando o conteúdo muda?

## Se muda (JS, CSS, fontes, imagens do build)

```
Cache-Control: public, max-age=31536000, immutable
```

Um ano. O build coloca o hash no nome, então a versão nova é outro endereço.

## Se não muda (HTML, manifest)

```
Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300
```

O navegador sempre revalida, a CDN segura por 60 segundos.

## Nunca na CDN

Qualquer resposta com `Set-Cookie` ou com dados de usuário logado: `private, no-store`.

## Ordem de publicação

Suba primeiro os arquivos com hash, depois o HTML. Na ordem inversa, o HTML novo aponta para arquivo que ainda não existe e a CDN guarda o 404. Mantemos os arquivos das 5 versões anteriores para quem está com a página aberta.

Limpeza total da CDN não faz parte do processo; se precisou dela, abra um aprendizado.
