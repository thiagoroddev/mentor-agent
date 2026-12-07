---
carrega_quando: projeto novo, projeto legado, ou atualização do pacote
---

# Processo · Inicialização

Produz `docs-mentor/contexto.json` e a estrutura de `docs-mentor/`. Roda uma vez por projeto, e de novo quando o
pacote é atualizado.

## Princípio

**Código é a verdade primária.** O que está no repositório se extrai lendo; só se pergunta o que o
código não pode responder. Perguntar o que dá para ler é gastar a paciência do humano no lugar
errado, e ele deixa de responder o que só ele sabe.

| Extrai do código | Pergunta ao humano |
|---|---|
| stack, versões, estrutura de pastas, rotas | o problema, o público, como se paga |
| convenções em uso, gates que existem | jurisdição, dado pessoal, menores |
| entidades, migrações | o que o produto **não** faz por decisão |

## Quatro fases

**1 · Ler.** Repositório vazio pula esta fase. Existindo código ou documentação prévia (`docs/`),
**é proibido entrevistar do zero**. A IA deve:
1. Ler a documentação existente em `docs/` e o código (`package.json`, `src/`).
2. Mapear o que já está respondido e preencher um rascunho de `docs-mentor/contexto.json`.
3. Migrar pendências vivas para `docs-mentor/requisitos/requisitos.json` e tarefas abertas em `docs-mentor/tarefas/abertas/` (fatiadas com `fatia_de`, sem decimais; ignorando histórico concluído).
4. Entrevistar apenas as lacunas humanas e regulatórias reais que não estão no código.

A pasta de documentação do produto é do produto; `docs-mentor/` é do processo. Não copie nem mova documentos
entre elas: registre no mapa (`ref nova --pergunta`) que pergunta cada um responde. Remover o mentor não quebra o produto.

**2 · Entrevistar pelos portões, nesta ordem.** `V` → `C` → `0` primeiro, sempre, porque os três
juntos decidem o nível de rigor, e o rigor decide o que é obrigatório em todos os outros. Os demais
(`P` `I` `A` `N` `S` `O`) entram conforme a fase do projeto.

Uma pergunta por vez. A pergunta de cada portão está em `guia/00-indice.md`; a ficha que ela
preenche está em `modelos/fichas.md`.

**3 · Gerar.** O script cria `contexto.json`, `requisitos.json`, `tarefas/`, e as visões em
Markdown. Nenhum desses arquivos é escrito à mão.

**4 · Declarar os gates e as ferramentas.** Cada gate recebe o comando real do projeto, rodado uma
vez para confirmar que funciona. Cada ferramenta ganha convenção por `processos/padroes-de-stack.md`.

## Campo vazio é legítimo

`null` significa *"ninguém decidiu ainda"*, e é assim que o mentor sabe o que lembrar depois. O que
**não** é legítimo é preencher por dedução: valor inventado apaga a pergunta sem respondê-la.

Dispensar um portão exige `dispensa_motivo` escrito. Sem isso, *"não se aplica"* vira a saída fácil
para tudo.

⚠️ **Risco real não desaparece com o rótulo protótipo.** Dado pessoal, cobrança, uso por terceiros
ou decisão automatizada em operação justificam N2 no mínimo. Intenção futura fica marcada como
`planejado` e não ativa sozinha os bloqueios da operação atual.

Classifique também finalidade, maturidade, visibilidade do código e uso **atual** em `projeto.classificacao`.
Registre cada risco como `atual`, `planejado`, `ausente` ou `indefinido` em `rigor.riscos`; plano de cobrança
ou público futuro não equivale a cobrança ou uso atuais. Projeto antigo sem classificação conserva a
política estrita até decisão explícita. Protótipo pessoal recebe fluxo enxuto, com bloqueio nas mudanças
de risco concreto, e não por contagem de tarefas.

⚠️ **Nunca invente comando de gate para preencher a tabela.** Gate não declarado é lacuna honesta;
gate com comando inventado é verde que não checou nada.

## Atualização do mentor-agent no projeto

Atualizar a versão do pacote é **Light**: o pacote entra por `devDependencies` (núcleo §5) e a mudança fica no
mentor (núcleo §2). Sem tarefa, sem plano e sem os gates do produto. Na raiz do projeto:

1. `npm i -D github:thiagoroddev/mentor-agent#vX.Y.Z`
2. `npx mentor instalar --forcar`
3. `node mentor.mjs gerar`
4. `node mentor.mjs verificar`
5. Commit `chore(light): atualizar mentor-agent para vX.Y.Z`, com autorização do humano. O push é o Portão 3.

**Lei trocada se lê antes do commit.** Se o `instalar` listar arquivos em "ATENCAO: esta atualizacao troca leis do
projeto", leia `git diff -- .mentor/nucleo.md .mentor/processos/` e diga ao humano o que mudou. Conflito em arquivo
gerado: `node mentor.mjs resolver-gerados`.

O Light cobre a atualização, não o que ela pedir depois: ajuste no produto que a versão nova cobrar é outra mudança,
com a cerimônia dela.
