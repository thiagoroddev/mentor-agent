# TASK-CHORE-026 · Fatia D: desinstalar documentado no README

Plano de referencia: docs/rascunhos/planejamentos/2026-12-06--onda-2-documentacao/fatias/fatia-d-desinstalar.md
<!-- mentor:plano:inicio sha256="1920aa06dd5963f97a94916a39079b991aab376b8a9a19beee79a9df5d88010a" -->

# Fatia D: desinstalar documentado

Pequena e independente no código; vem depois de C só porque cita a regra de dono das pastas. Carga P,
complexidade baixa, perfil econômico, effort baixo.

## Resultado observável

Seção "Remover o mentor de um projeto" no `README.md` (público humano), logo depois de "Atualizar uma instalação
existente", com o roteiro na ordem segura:

1. Decidir o que fica com o produto: ADRs e requisitos podem ser levados para a pasta de documentação do produto
   antes de apagar `docs-mentor/`; tarefas, evidências e vistas geradas não.
2. Apagar o que o `instalar` criou: `.mentor/`, `mentor.mjs`, o bloco `<!-- mentor:nucleo:inicio -->` …
   `<!-- mentor:nucleo:fim -->` do `AGENTS.md`, os ponteiros em `CLAUDE.md` e `GEMINI.md`, as cópias de skills
   registradas pelo mentor em `.agents/skills/` e `.claude/skills/` (as do projeto ficam), `.githooks/pre-push`
   (e `core.hooksPath`, se apontar para lá), as regras do mentor no `.gitattributes`, a linha `.mentor-saidas/` do
   `.gitignore`, `git config --unset merge.ours.driver` e a dependência `mentor-agent` do `package.json`.
3. `docs-mentor/` por último, depois do passo 1.

## Arquivos previstos

`README.md`, `CHANGELOG.md`. Nenhum script.

## Critérios de aceite

1. Ensaio numa pasta temporária: `npx mentor instalar` num repositório git vazio, seguir o roteiro, e
   `git status` mostra só o que o projeto tinha antes. Prova: comandos e saída no Desfecho.
2. Cada item do passo 2 corresponde a um ponto do `instalar` conferido no código (`instalar.mjs`, `cmd-hooks.ts`);
   item que o ensaio mostrar e o roteiro não tiver entra no roteiro.
3. `node mentor.mjs verificar` sem achado novo.

Se o ensaio mostrar que o roteiro manual é fácil de errar, a recomendação de um `mentor desinstalar` vira
rascunho próprio, não escopo desta fatia.

## Refinamento ao puxar a fatia (06/12/2026)

O ensaio prévio (instalar, init, `hooks --instalar` e uma tarefa iniciada) mostrou o que o passo 2 do estudo não
listava inteiro: `core.hooksPath` e `merge.ours.driver` no git config local, o registro de posse em
`<git-common-dir>/mentor/` e o registro `.mentor-skills.json` em cada pasta de cópias de skills. O roteiro cobre
os três. `.mentor/manifesto.json` e `testes/exemplos/**` entram no `muda` porque a suíte completa os regenera.

<!-- mentor:plano:fim -->

## Desfecho e Validação Real

**Entregue.** Seção "Remover o mentor de um projeto" no `README.md`, depois de "Atualizar uma instalacao existente",
e linha no CHANGELOG. Nenhum script mudou.

**Ensaio 1 (projeto sem arquivos de agente).** Repositório git temporário com `README.md`, `docs/arquitetura.md` e
`.gitignore` commitados. `node mentor.mjs instalar --destino`, `init`, `hooks --instalar` e uma tarefa iniciada
(cria a posse). O que apareceu: `.mentor/`, `mentor.mjs`, `AGENTS.md`/`CLAUDE.md`/`GEMINI.md`, 12 skills em
`.agents/skills/` e `.claude/skills/` com `.mentor-skills.json`, `.githooks/`, `.gitattributes`, linha
`.mentor-saidas/` no `.gitignore`, `docs-mentor/`, `core.hookspath=.githooks` e `merge.ours.driver=true` no config
local e `.git/mentor/posse/`. Seguido o roteiro: `git status` vazio, `git config --local --list` igual ao de antes,
sem `.git/mentor`, `docs/` do produto intacto.

**Ensaio 2 (projeto com arquivos próprios).** O projeto já tinha `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`,
`.gitattributes` e a skill `.claude/skills/minha-skill`. Depois de instalar, `init`, `hooks --instalar` e
`entrada migrar`, o roteiro devolveu os quatro arquivos byte a byte (`git status` vazio) e a skill do projeto ficou.

**O que os ensaios mudaram no roteiro.**
- O `AGENTS.md` criado pelo mentor tem um parágrafo de rodapé depois do bloco ("O bloco acima vem de
  `.mentor/nucleo.md`..."): o roteiro manda apagar o bloco e esse parágrafo, em vez de "se só tem o bloco".
- O `.gitignore` pode ter sido criado pelo mentor: se só sobrar a linha dele, apaga-se o arquivo.
- `core.hooksPath`, `merge.ours.driver` e `<git-common-dir>/mentor/` não estavam no estudo da fatia; entraram.

**Não ensaiado.** `npm uninstall mentor-agent` (o projeto temporário não tinha `package.json`); a pasta de ADRs
declarada fora de `docs-mentor/`.

**Gates.** `task gates`: tipos e testes (`--unidade`) APROVADOS; `npm run verify` saiu 0, 33 de 33 cenários;
`node mentor.mjs verificar` APROVADO.

```json mentor:memoria
{
  "resultado": "README ganhou o roteiro de remocao do mentor; dois ensaios de instalar e remover devolveram o repositorio ao estado anterior, inclusive com AGENTS.md, CLAUDE.md, GEMINI.md, .gitattributes e skill do projeto preexistentes.",
  "aprendizados": [
    "A instalacao toca o git config local (core.hooksPath, merge.ours.driver) e o git-common-dir (registro de posse), alem dos arquivos.",
    "O AGENTS.md criado pelo mentor tem rodape fora do bloco do nucleo; instrucao de remover so o bloco deixaria resto."
  ],
  "limites_conhecidos": [
    "Remocao manual: sem comando, depende de quem segue o roteiro revisar o diff.",
    "npm uninstall e pasta de ADRs fora de docs-mentor nao foram ensaiados."
  ]
}
```
