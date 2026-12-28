# Second Brain MCP

Uma memória curada para pessoas e agentes de IA. O conhecimento é Markdown no seu próprio repositório git. Os agentes pesquisam e propõem mudanças por [MCP](https://modelcontextprotocol.io), e **uma pessoa aprova cada uma**.

*[Read in English](README.md)*

```mermaid
flowchart LR
    A[Agente trabalha] -->|pesquisa e lê| V[(Notas aprovadas)]
    A -->|propõe o que aprendeu| I[Caixa de entrada]
    I -->|antes e depois| P{Pessoa}
    P -->|aprova| V
    P -->|recusa, com o motivo| L[Registro]
```

## O problema

Agentes de IA esquecem de uma sessão para outra, e a solução comum piora a situação. Um arquivo longo de instruções enche o contexto. Uma memória que se escreve sozinha repete, se contradiz e guarda os próprios erros.

| O que dá errado | O que acontece aqui |
|---|---|
| O mesmo assunto em cinco notas | Antes de salvar, as notas parecidas são comparadas, e a pessoa vê as mais próximas |
| Decisão antiga ainda em uso | A decisão substituída sai da busca e fica como histórico |
| Contexto cheio do que ninguém precisa | A busca devolve uma linha por nota. O agente lê só o que escolher |
| Ninguém sabe se a memória ainda funciona | Cada nota traz perguntas, e elas viram testes |
| Uma ideia errada vira regra | Nada sem aprovação é encontrado |

## Funciona?

Foi construído em cinco rodadas de hipótese, mudança e medição. Metade das perguntas ficou fechada até a última.

- **Mesmo acerto, com 59% menos texto lido.** Quatro agentes responderam a 14 perguntas, dois com ferramentas de arquivo e dois com este servidor. Todos acertaram as 14.
- **81% das notas certas entre os cinco primeiros resultados**, contra 64% só com palavras. Leva cerca de 50 ms, no seu computador.
- **Quando uma proposta repetia uma nota, essa nota sempre estava entre as cinco mais próximas**, em 36 de 36 casos.

O que não funcionou foi removido ou está declarado: as ligações não melhoraram a ordem dos resultados, o sistema não soube dizer sozinho quando não havia resposta, e a busca não é melhor que usar só o significado. [Todos os resultados](docs/evidence.md) (em inglês).

Os testes usaram 70 notas inventadas. Espere números diferentes em um vault real.

## Experimente

Você precisa do [Node.js](https://nodejs.org) 22.12 ou mais novo.

```bash
git clone https://github.com/GustaAzevedo/second-brain-mcp.git
cd second-brain-mcp
npm ci
npm run build
npm run brain -- model
npm run brain -- search "por quanto tempo o caixa vende sem internet?" --vault bench/vault
```

A etapa do modelo baixa cerca de 125 MB, uma vez. Sem ela, tudo funciona só com palavras. Nada do que você escreve sai do seu computador.

## Conectar suas ferramentas

```bash
npm run brain -- connect claude --vault /caminho/do/seu/vault
npm run brain -- connect kiro --vault /caminho/do/seu/vault
```

Cada comando mostra a configuração pronta para colar e não altera nada.

| Ferramenta | Conexão | Hábito |
|---|---|---|
| Claude Code | O comando mostrado | Copie [`team-memory`](connect/skills/team-memory/SKILL.md) para `.claude/skills/` |
| Kiro | `~/.kiro/settings/mcp.json` | Copie a skill para `.kiro/skills/` e [o steering](connect/kiro-steering.md) para `.kiro/steering/` |
| Kiro Crew | Customize > MCP Servers | A mesma skill |

Os agentes recebem cinco ferramentas: `brain_search`, `brain_read`, `brain_propose`, `brain_missing` e `brain_health`. Nenhuma delas aprova.

## No dia a dia

| Comando | O que faz |
|---|---|
| `brain review` | Mostra cada proposta como antes e depois, e pergunta o que fazer |
| `brain promote <nota>` | Aprova um rascunho que você mesmo escreveu |
| `brain health` | Notas repetidas, revisões vencidas, ligações quebradas, perguntas perdidas |
| `brain gaps` | Perguntas que nenhuma nota respondeu, as mais repetidas primeiro. Diz qual nota escrever a seguir |
| `brain check` | Roda os testes do próprio vault. Bom para a CI dele |
| `brain brief` | Uma linha para o começo da sessão |

Rode como `npm run brain -- review`, com o seu vault em `BRAIN_VAULT`. A aprovação cria um commit em uma branch, nunca na `main`, e nada é enviado.

## O vault

A ferramenta e o conteúdo ficam em repositórios separados. O vault é uma pasta de arquivos Markdown e abre no Obsidian.

```markdown
---
type: adr
scope: checkout
status: canonical
summary: "Preços são guardados em centavos inteiros, nunca em decimais."
owner: time-de-pagamentos
updated: 2026-05-10
review_by:
related: ["[[incidente-de-arredondamento]]"]
---

# Preços em centavos inteiros
...
```

Só as notas `canonical` são encontradas. Os tipos são `source`, `concept`, `stack`, `playbook`, `glossary`, `domain-rule`, `persona`, `metric`, `product`, `feature`, `outcome`, `adr` e `learning`. As notas ficam em qualquer subpasta. A raiz, `_system` e `00-inbox` não entram na busca.

## As ideias por trás

| Ideia | De onde vem | Aqui |
|---|---|---|
| Aprender rápido em um lugar, integrar devagar em outro | [Sistemas complementares de aprendizagem](https://doi.org/10.1037/0033-295X.102.3.419), 1995 | Caixa de entrada e notas aprovadas |
| Uma memória pode mudar quando é lembrada | [Reconsolidação](https://doi.org/10.1038/35021052), 2000 | A atualização exige a versão que foi lida |
| Mudanças pequenas guardam detalhes que a reescrita perde | [ACE](https://arxiv.org/abs/2510.04618), 2025 | Uma seção por vez |
| Agentes sozinhos deixam a organização se desgastar | [Zhou et al.](https://arxiv.org/abs/2607.26637), 2026 | Uma pessoa aprova |
| Busca simples vence a maioria das memórias complexas | [Bao et al.](https://arxiv.org/abs/2610.30755), 2026 | Sem banco de grafos nem de vetores |

"Cérebro" é uma inspiração, não uma promessa. [A leitura completa](docs/research.md) (em inglês) passa por laboratórios da China, dos Estados Unidos e da Europa.

## Decisões

| Escolha | Em vez de | Por quê |
|---|---|---|
| Markdown no git | Banco de dados | Histórico, revisão e cópia de segurança já existem, e as pessoas conseguem ler |
| Busca em memória | Banco de vetores | Menos de um segundo com 2.000 notas, e nada para operar |
| [Granite](https://huggingface.co/ibm-granite/granite-embedding-97m-multilingual-r2), neste computador | API paga | Privado, sem chave e sem custo. Encontrou mais que o outro modelo testado |
| Nenhum modelo dentro do servidor | Fusão e resumo automáticos | O agente já é um, e erros na memória se espalham |
| Respostas em texto simples | JSON | 25% menor |

## Segurança

- Os agentes só escrevem na caixa de entrada. Atalhos para outras pastas não são seguidos, e nada é gravado fora do vault.
- Formatos comuns de chaves e senhas são recusados. Isso pega acidentes, não alguém que tente esconder uma.
- Caracteres ocultos são recusados, então o que você revisa é o que será salvo.
- Um agente que tem o seu terminal pode fazer o que você pode. Proteja a branch `main` do vault e revise os pull requests.

## Limites

- Testado em português e inglês, e com vaults pequenos. Só a primeira parte de uma nota muito longa conta para o significado, mas as palavras cobrem tudo.
- A comparação com agentes foi pequena: 14 perguntas e quatro agentes.
- Ele não funde, esquece nem aprova sozinho. É de propósito.

## Licença

[MIT](LICENSE)
