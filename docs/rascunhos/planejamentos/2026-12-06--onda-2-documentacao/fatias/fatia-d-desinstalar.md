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

