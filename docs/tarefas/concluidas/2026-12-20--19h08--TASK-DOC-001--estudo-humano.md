# TASK-DOC-001 · Habilidades genéricas de desenvolvimento de jogos no pacote: 12 skills de campo vindas do motor_fisica_bolas em .mentor/skills

## Plano aprovado (Portão 1, 20/12/2026)

Pedido do mantenedor: as habilidades genéricas de jogos criadas no `motor_fisica_bolas` (TASK-DOC-012 de lá) só
existiam lá e em `~/.claude/skills`; precisam ir para o pacote. Aprovado: as 12 em `.mentor/skills/`, enviadas a todo
projeto pelo `gerar`, dentro da v0.19.3 refeita (o commit e a tag locais da v0.19.3, ainda não enviados, foram
desfeitos para incluir esta tarefa).

Muda: `.mentor/skills/<nome>/SKILL.md` das 12 (cópia byte a byte da fonte), `.mentor/manifesto.json`
(regenerado), `CHANGELOG.md` (Adicionado em Não publicado) e `testes/cenarios/32-carregamento-nas-ferramentas.ts`
(o cenário B4 contava 12 skills no catálogo; passa a 24, conferindo uma das de jogos).

Proporcionalidade: cópia sem mudar conteúdo, do tamanho do pedido.

## Decisoes tomadas
- Enviar sempre, sem pacote opcional por domínio: o custo num projeto que não é jogo são 12 descrições listadas; o
  corpo só carrega no assunto. Pacote opcional (`instalar --com jogos`) fica como melhoria se incomodar.
- O conteúdo das skills fica igual ao da fonte, citando as tarefas de origem do `motor_fisica_bolas`.

## O que nao foi feito, e por que
- Pacote opcional por domínio: decisão do mantenedor de enviar sempre.
- O `motor_fisica_bolas` ainda tem as 12 em `docs-mentor/skills/`; elas saem de lá ao atualizar para a v0.19.3, senão
  o `gerar` recusa as duas (regra de colisão entre pacote e projeto).

## Testes de descoberta
- O cenário 32 (B4) fixava o tamanho do catálogo em 12 skills e falhou com 24; ajustado para 24 e para conferir uma
  das skills novas.

## Aprendizados
- Skill nova no pacote mexe no cenário 32, que conta o catálogo.

## Roteiro Sugerido de Validacao Manual (Usuario)
Num projeto novo: `npm i -D github:thiagoroddev/mentor-agent#v0.19.3`, `npx mentor instalar`, `node mentor.mjs init`
e conferir as 12 em `.claude/skills/`.

## Desfecho e Validacao Real
- As 12 skills em `.mentor/skills/`, conferidas iguais à fonte por `cmp`; nenhuma colisão de nome com as 12 que já
  existiam no pacote (24 no catálogo).
- `npm run verify`: primeira rodada com 1 de 33 cenários falhando (32, B4: contagem fixa de 12); depois do ajuste,
  manifesto, tipos e 33 de 33 cenários verdes.
- Gates por `task gates TASK-DOC-001`: tipos e testes APROVADOS.
- Ambiente: o worktree não tem `node_modules`; usei um atalho para o da pasta principal durante a verificação,
  removido antes do commit.
