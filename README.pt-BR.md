# Cited Docs MCP

Um servidor [MCP](https://modelcontextprotocol.io) pequeno e só de leitura. Com ele, um assistente de IA pesquisa em uma pasta de arquivos Markdown e responde com o arquivo e as linhas que usou.

*[Read in English](README.md)*

```text
$ npm run ask -- "undo a release"

guides/deployment.md:13-16  Deployment > Rollback
    Run `harbor release undo`. It points traffic back to the previous image in less than a minute. ...
```

## O problema

A documentação de um projeto costuma ser longa demais para colar em uma conversa, e é difícil confiar em uma resposta sem fonte.

| O que a pessoa precisa | O que o servidor faz |
|---|---|
| Só a parte que importa | Divide os arquivos por título e devolve as melhores seções |
| Conferir a resposta | Todo resultado traz o arquivo, os títulos e as linhas exatas |
| Nenhuma surpresa no computador | Nunca escreve, nunca usa a rede e nunca sai da pasta |
| Informação atual | Cada chamada percebe os arquivos alterados. Não há o que reindexar |

É a etapa de busca do RAG, sozinha. Quem escreve a resposta é o assistente que você conectar.

## Como rodar

Você precisa do [Node.js](https://nodejs.org) 22.12 ou mais novo.

```bash
git clone https://github.com/GustaAzevedo/cited-docs-mcp.git
cd cited-docs-mcp
npm ci
npm run build
npm run ask -- "How do I undo a release?"
```

O último comando pesquisa nos documentos de exemplo de `examples/handbook`, sem IA e sem conta. Para pesquisar em uma pasta sua, coloque-a no fim: `npm run ask -- "sua pergunta" /caminho/dos/docs`.

### Conectar um assistente

**Claude Code**

```bash
claude mcp add docs -- node /caminho/completo/cited-docs-mcp/dist/main.js /caminho/completo/dos/seus/docs
```

**Outros clientes** que leem um arquivo JSON, como o Claude Desktop:

```json
{
  "mcpServers": {
    "docs": {
      "command": "node",
      "args": ["/caminho/completo/cited-docs-mcp/dist/main.js", "/caminho/completo/dos/seus/docs"]
    }
  }
}
```

No Windows, escreva os caminhos com barras normais, como `C:/projetos/docs`.

## As ferramentas

| Ferramenta | Uso |
|---|---|
| `search_docs` | Encontra seções por palavra, com um trecho curto de cada uma |
| `read_section` | Lê uma seção pelo id. As longas vêm em partes |
| `list_docs` | Lista os arquivos, ou as seções de um arquivo |

Um id é como `guides/deployment.md#rollback`, que também funciona como link no GitHub.

## Qualidade da busca

`npm run eval` faz 21 perguntas pelo servidor real e compara cada resultado com a seção que tem a resposta.

| Perguntas | Seção certa em primeiro | Entre as cinco primeiras |
|---|---|---|
| 10 que usam as palavras do documento | 10 | 10 |
| 8 que usam outras palavras | 3 | 6 |

Outras três perguntas não têm resposta nos documentos. O servidor não devolveu nada em uma delas e trouxe seções sem relação nas outras duas.

**O que isso significa:** a busca compara palavras, não significado. "How long does a login last?" não encontra a seção que diz "tokens expire". Um assistente pode pesquisar de novo com outros termos, e cada resultado mostra quais palavras foram encontradas, mas este teste não mede isso.

**Leia os números com cuidado.** Os oito arquivos de exemplo e as perguntas foram escritos para este projeto, pelo mesmo autor. A união de singular e plural entrou depois da primeira medição, que teve 2 e 4 na segunda linha. Eles servem para perceber uma mudança que piore a busca. Não preveem o resultado nos seus documentos.

Não há promessa de economia de tokens. O mesmo comando mostra quantos caracteres foram enviados por pergunta, e isso depende do tamanho dos seus documentos: em uma pasta pequena, ler tudo pode ser igualmente bom.

**Velocidade:** com 2.000 arquivos gerados (cerca de 14 MB) em um notebook com Windows, a primeira busca levou 2,7 segundos, e as cinco seguintes, menos de 0,9.

## Segurança

| Ataque | Defesa | Prova |
|---|---|---|
| Pedir um arquivo fora da pasta | Nenhuma ferramenta abre um caminho. Os ids são procurados na lista de seções já encontradas | [`server.test.ts`](test/server.test.ts), com 12 caminhos hostis |
| Um link dentro da pasta que aponta para fora | Links nunca são seguidos e aparecem como ignorados | [`library.test.ts`](test/library.test.ts) |
| Ler configurações e chaves | Só `.md` e `.markdown`. Arquivos e pastas ocultos são ignorados | `library.test.ts` |
| Arquivos feitos para esgotar o computador | Limites de tamanho, quantidade e profundidade. O tempo de leitura é proporcional ao tamanho | [`markdown.test.ts`](test/markdown.test.ts) |
| Argumentos inesperados | Todo campo tem tipo e limite, e campos desconhecidos são recusados | `server.test.ts` |
| Segredos no repositório e bibliotecas vulneráveis | Gitleaks e OSV-Scanner a cada mudança | [`ci.yml`](.github/workflows/ci.yml) |

**O que ele não impede:** um documento pode conter texto escrito para manipular o assistente. O servidor o devolve como dado e avisa o assistente para não obedecer, mas isso é um pedido, não uma barreira. Aponte só para pastas em que você confia e mantenha a confirmação do seu cliente ligada nas ferramentas que alteram coisas.

## Decisões e o que elas custam

| Decisão | Por quê | Custo |
|---|---|---|
| Busca por palavra (BM25), sem embeddings | Nenhum modelo para baixar, nenhuma chave e sempre a mesma resposta | Não encontra sinônimos, como medido acima |
| Seções como unidade, não pedaços de tamanho fixo | A citação aponta para algo que uma pessoa reconhece | Uma seção pode ser muito curta ou muito longa |
| Confere a pasta a cada chamada | Sem processo em segundo plano e sem resposta desatualizada | Busca mais lenta em pastas muito grandes |
| Só stdio, sem HTTP | Nenhuma porta aberta e nenhum login para proteger | Uma pessoa, em um computador |
| Duas bibliotecas em execução, o SDK oficial do MCP e o Zod | Menos para atualizar e em que confiar | A busca é escrita aqui, em [`search.ts`](src/search.ts) |

Segue a especificação 2026-07-28 do MCP, e um teste confirma que clientes da versão 2025-06-18 continuam funcionando.

## Testes

```bash
npm test
npm run eval
```

São 75 testes. Os de `server.test.ts` iniciam o servidor compilado como um processo separado e falam com ele pelo cliente oficial.

## Limites

- Até 2.000 arquivos, 1 MB cada e 50 MB no total. O que ficar de fora aparece em `skipped`.
- Só títulos que começam com `#`. Os sublinhados com `===` são lidos como texto.
- As palavras comuns ignoradas são só do inglês e do português. Idiomas escritos sem espaços, como o chinês, têm busca ruim.
- Hard links parecem arquivos comuns e, por isso, são lidos.

## Tecnologias

TypeScript, Node.js, SDK 2 do MCP para TypeScript, Zod, Vitest, GitHub Actions

## Licença

[MIT](LICENSE)
