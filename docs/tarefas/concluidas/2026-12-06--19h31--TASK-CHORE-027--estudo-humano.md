# TASK-CHORE-027 · Devolver o verde a suite completa: cenarios sem discordancia desde a 0.18.0, posse dos exemplos contaminada por outros worktrees e testes de unidade que gravam em docs/tarefas/abertas inexistente

## Resumo da correcao

`node testes/executar.ts` (a suite completa, chamada por `npm run verify`) falhava em 10 de 33 cenarios ja na
v0.18.0 (`678aed7`): 01, 04, 09, 12, 21, 22, 26, 27, 28 e 33. O gate declarado (`--unidade`) passava e escondia isso.
Num worktree, mais dois falhavam por ambiente: 03 e 31.

<!-- mentor:plano:inicio -->
### Causas e correcoes

1. **Discordancia ausente (os 10 cenarios).** Ate a 0.17 o `finalizar` so validava `plano.discordancia` quando
   ela existia. A 0.18.0 (TASK-DOC-006, `problemasDaDiscordancia` em `.mentor/scripts/cmd-tarefa.ts`) passou a
   recusar a ausencia fora do perfil compacto. A mudanca e intencional: `testes/correcoes-de-campo-pos-0-17.test.ts`
   prende `problemasDaDiscordancia("completo", undefined)` como recusa, e o nucleo diz que so o compacto dispensa.
   Os cenarios trocam `t.plano = {...}` inteiro e perdiam a discordancia que o `iniciar` cria. Os ENOENT e o
   "Cannot read properties of undefined" eram cascata: a tarefa nao fechava, e o JSON em `concluidas/` ou o
   dossie `AUD-001-dossie.md` nunca nascia.
   Correcao: `DISCORDANCIA_SEM_OBJECAO` em `testes/apoio.ts`, incluida nos planos dos 10 cenarios. O
   `03-recusas` fica sem ela de proposito: e cenario de recusas, e agora registra tambem a de discordancia.
   A validacao do pacote nao foi tocada.
2. **03-recusas contaminado por outro worktree.** O primeiro `iniciar` de um exemplo migra a posse da vaga
   (`posse-de-execucao.ts` → `migrar` → `descobrirWorktrees`) lendo a copia do exemplo em todos os worktrees do
   repositorio. O checkout principal tinha exemplos de uma rodada vermelha com tarefa em execucao, e a posse ia
   para la; o `iniciar` daqui era recusado.
   Correcao: `abrirCenario` grava a marca `.iniciado` vazia logo depois de apagar a posse do exemplo. O exemplo
   e projeto novo, sem tarefa em execucao, e passa a nao depender do estado de outros checkouts.
3. **31 (unidade) sem `docs/tarefas/abertas/`.** `testes/compacidade-de-evidencias.test.ts` e
   `testes/heranca-hashes-e-revisao.test.ts` gravam a tarefa de teste em `docs/tarefas/abertas/` do proprio
   repositorio sem criar a pasta, e o git nao versiona pasta vazia. Correcao: `mkdirSync(c.abertas, { recursive: true })`
   antes de gravar.
4. **Offset de ID.** As tarefas 022 a 026 existem so sem commit na `eficiente`; o gerador nao as ve e daria
   `TASK-CHORE-022` de novo. `docs/contexto.json` ganhou `offsets_de_id.CHORE = 26`.

### Diff de `testes/exemplos/`

O rastreado foi gerado na 0.14.0, em Windows (`861faa6`). Metodo: rodada de referencia numa copia isolada de
`678aed7` (git archive com repositorio proprio), comparada a rodada corrigida. O que difere entre as duas e
efeito das correcoes; o resto ja vinha da deriva 0.14 a 0.18.

- **Efeito das correcoes:** 01, 04 e 09 voltam a ter a tarefa concluida (JSON e estudo humano em `concluidas/`,
  `0-indice-2026-08.md`, requisitos implementados, backlog, contagens), com `plano.discordancia`. O SPIKE do 04
  chega a iniciar (antes travava no limite porque a RF-001 nao fechava).
- **Deriva 0.15 a 0.18 (aparece tambem na referencia):** `contexto.json` so ganha campos de esquema
  (`revisao_de_task`, `onde_ficam_as_adrs`, `limites.*_no_repositorio`, `versionamento.worktree_por_tarefa`,
  `fechar_inclui_push`), `versao_do_pacote` 0.14.0 para 0.18.0, `auditoria.proxima_em_tarefa` 10 para null
  (cadencia legada removida na 0.17) e `campos_nulos_do_contexto`; `contexto.md` com as contagens; modelo novo de
  `rascunhos/LEIA-ME.md` (o rascunho do 11 vai para `ideias/`); indice de concluidas com arquivo por mes;
  `06-doctor/AGENTS.md` com o nucleo atual; skill `consistencia-do-projeto` no 05; campo `revisao_de_task` nos
  JSON de tarefa; relatorio de campo citando 0.18.0; `03-recusas/recusas.jsonl` com a recusa de discordancia.
- **Volatil ou de plataforma:** SHA de commit, `arvore_hash`, `digest_insumos`, `chave_cache`, `log_ref` com
  horario real, `duracao_ms`, caminho absoluto no 20 (antes `E:\...`), `saida` sem as aspas que o `echo` do
  Windows mantinha, e `07-entrega/.githooks/pre-push` de 644 para 755 (o instalador marca o hook executavel).

Nada inesperado.
<!-- mentor:plano:fim -->

## Achados (nucleo §6) para decisao do mantenedor

- **Classe 5, gate que existe e nao checa nada:** `contexto.json → gates.testes.comando` e
  `node testes/executar.ts --unidade`, que roda so o cenario 31. A suite completa ficou vermelha da 0.18.0 ate
  aqui sem nenhum gate acusar. Destino (tarefa, divida ou risco aceito) e decisao do mantenedor; nao mudei o gate.
- **Classe 5, evidencia que aprova sem ter rodado:** `task criterio <ID> <n> --comando` usa `spawnSync` com
  `timeout: 60_000` (`.mentor/scripts/cmd-tarefa.ts`, funcao `criterio`). O `npm run verify` leva cerca de 3 min:
  foi morto no cenario 21 e o CLI respondeu "evidenciado com sucesso (codigo null)", gravando `codigo_saida: null`.
  Correcao no pacote fica para decisao do mantenedor (fora do escopo desta tarefa, que nao toca `.mentor/`).

## Aprendizados ou armadilhas

- Validacao que passa a recusar campo ausente quebra todo fixture que reescreve o objeto inteiro; o gate
  declarado so com unidade nao viu.
- O registro de posse fica no `.git` comum: a subpasta de exemplo tem a mesma chave em todos os worktrees.
- `npm run manifesto` regrava `gerado_em` do `.mentor/manifesto.json` a cada `verify`, mesmo com hashes iguais.

## Roteiro Sugerido de Validacao Manual (Usuario)

Nao se aplica: a mudanca e so de testes. Para conferir, rode no worktree:
`npm --prefix .claude/worktrees/lucid-roentgen-3f0812 run verify` (precisa de `node_modules`: `npm ci`).

## Desfecho e Validacao Real

A suite completa passou: `npm run verify` saiu 0, com os 33 cenarios verdes e `tsc --noEmit` limpo. A
referencia isolada em `678aed7` falhou em 11 (os 10 conhecidos mais o 31) e passou no 03, o que confirma as
causas 2 e 3 como dependentes de ambiente. Os gates declarados (`tipos`, `testes --unidade`) rodaram por
`task gates` e aprovaram. A evidencia do criterio 0 foi registrada com `task criterio --saida` contendo a saida
integral de `npm run verify` capturada em arquivo, porque o `--comando` corta em 60 s (achado acima). A
validacao manual nao se aplica, porque nao ha mudanca de produto.

Limites: duas rodadas simultaneas da suite em worktrees diferentes ainda disputam a pasta de posse de cada
exemplo; os dois testes de unidade continuam gravando no `docs/` real do repositorio.

```json mentor:memoria
{
  "resultado": "Suite completa verde de novo (33/33, npm run verify sai 0) so com mudancas em testes/: discordancia nos planos dos 10 cenarios, marca .iniciado na posse dos exemplos e mkdir de docs/tarefas/abertas nos testes de unidade. Validacao do pacote intacta; diff de testes/exemplos explicado contra rodada de referencia em 678aed7.",
  "aprendizados": [
    "A 0.18.0 recusa discordancia ausente fora do perfil compacto; fixture que troca o plano inteiro precisa traze-la.",
    "A posse de execucao dos exemplos vive no .git comum com a mesma chave em todos os worktrees; a migracao automatica le exemplos sujos de outros checkouts.",
    "O gate testes declarado (--unidade) nao roda os cenarios; a suite completa ficou vermelha sem aviso."
  ],
  "limites_conhecidos": [
    "Rodadas simultaneas da suite em worktrees diferentes ainda disputam a pasta de posse de cada exemplo.",
    "compacidade-de-evidencias.test.ts e heranca-hashes-e-revisao.test.ts gravam no docs/ real do repositorio.",
    "npm run manifesto regrava gerado_em a cada verify mesmo sem mudanca de hash.",
    "task criterio --comando corta em 60 s e grava codigo_saida null como sucesso; a suite completa nao cabe nele."
  ]
}
```
