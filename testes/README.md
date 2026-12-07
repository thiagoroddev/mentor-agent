# Testes

Cada cenario constroi um **mini-projeto de verdade** numa pasta temporaria, roda os comandos reais pela
linha de comando e confere a saida. Nao ha' mock: o que roda aqui e' o mesmo `mentor.mjs` que roda
num projeto.

```bash
npm run verify     # regenera o manifesto, confere tipos, roda os cenarios
```

⚠️ **O manifesto entra antes dos testes de proposito.** Ele guarda o hash de cada arquivo de
`.mentor/`, e o `verificar` compara: num projeto instalado isso detecta divergencia silenciosa, mas
aqui, onde o pacote e' editado o tempo todo, ele precisa ser regenerado a cada rodada. Sem mudanca
nos arquivos nem na versao, o manifesto fica como estava (o `gerado_em` nao muda).

## Onde ficam os projetos gerados

Numa pasta da rodada em tmpdir (`mentor-testes-*`), um projeto por cenario, cada um com **repositorio
git proprio**. A rodada apaga a pasta no fim; `node testes/executar.ts --manter` preserva e imprime o
caminho, para ler o que o pacote gerou.

Ate a TASK-TEST-001 os projetos ficavam versionados em `testes/exemplos/`, dentro do git do pacote.
Cada rodada regravava arquivos rastreados (o SHA do HEAD, o hash da arvore, a duracao e o carimbo dos
logs mudavam sempre, e o diff virava ruido), a posse da vaga ia para o `.git` real e duas suites em
worktrees diferentes disputavam a mesma pasta de posse.

**Guarda de vazamento.** Antes e depois da rodada, o executor compara o `git status` do pacote (com
o hash e o mtime de cada arquivo) e a arvore de `<git-common-dir>/mentor/posse`. Qualquer diferenca
reprova a suite e diz o arquivo: teste que precisar de um projeto usa `abrirCenario`,
`abrirCenarioTemporario` ou `comProjetoTemporario` (de `apoio.ts`), nunca a raiz deste repositorio.
Editar arquivo do repositorio enquanto a suite roda tambem reprova a rodada.

`MENTOR_AGORA` congela o relogio em `2026-08-29T14:00:00`, para que as datas geradas sejam as mesmas
em toda rodada.

## Como o mini-projeto sabe que e' um projeto

`MENTOR_RAIZ` aponta a raiz do projeto; o pacote se resolve pelo proprio arquivo
(`import.meta.url`). Por isso o projeto do cenario pode viver em qualquer pasta.

## Os cenarios

| Cenario | O que prova |
| :-- | :-- |
| `01-ciclo-basico` | o caminho feliz inteiro, ate' o requisito vinculado pelo script |
| `02-epico-fatiado` | XG nao se executa, se divide; `fatia N/M` e' calculado e muda sozinho |
| `03-recusas` | **o que o pacote recusa.** Cada linha aqui e' uma classe de erro que a IA nao consegue mais cometer |
| `31-testes-de-unidade` | suites unitarias describe/it (regressoes, ADRs, worktrees, resolvedor semantico) |
| `32-carregamento-nas-ferramentas` | carregamento de AGENTS.md, CLAUDE.md, GEMINI.md e copias de skills |
| `33-trabalho-paralelo` | trabalho simultaneo em linked worktrees (slots), diagnostico no doctor e fusao 3-way |

O `03` e' o mais importante. Um cenario que so' testa o caminho feliz nao prova nada sobre um
pacote cujo proposito e' recusar.

## Modos de Execução

- **Nível 1 (Rápido / Unidades):** `node testes/executar.ts --unidade` (ou `--rapido`). Executa somente as suítes unitárias puras em segundos, sem levantar 30+ árvores de teste do Git.
- **Nível 2 (Bateria Completa / E2E):** `node testes/executar.ts` ou `npm test`. Executa todos os cenários consolidados sequencialmente.

## Ao acrescentar um cenario

Um arquivo em `cenarios/`, exportando `rodar(): Cenario`, e uma linha em `executar.ts`.
Sem biblioteca de teste: `apoio.ts` tem as quatro funcoes que os cenarios usam. Cenários que exercitam Git multi-árvore e worktrees usam diretórios temporários (`abrirCenarioTemporario`), limpeza no `finally` e não afetam branches de trabalho do mantenedor.

