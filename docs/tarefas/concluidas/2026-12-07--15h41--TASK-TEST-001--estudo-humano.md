# TASK-TEST-001 · suite de testes isolada em pasta temporaria: nada grava no docs/ real, no .git/mentor/posse real nem regenera exemplos

## Origem do achado

mentor-agent, 06 e 07/12/26. Quatro sintomas com a mesma causa, os testes nao rodarem em pasta propria:

1. Dois testes de unidade gravam no `docs/` real do repositorio.
2. A suite deixou 21 registros `testes__exemplos__*` em `.git/mentor/posse/projetos/` do repositorio real
   (conferido em 07/12/26).
3. Duas rodadas da suite em worktrees diferentes disputam a mesma pasta de controle.
4. `npm run verify` regenera os exemplos em `testes/exemplos/`, o que invalida a evidencia do gate (o
   primeiro `finalizar` da TASK-CHORE-027 foi recusado por isso) e regrava o `gerado_em` de
   `.mentor/manifesto.json` mesmo sem mudanca.

Esperado: cada cenario roda numa copia temporaria com git proprio; a suite termina sem alterar nada
rastreado nem o `.git` do repositorio; duas suites em paralelo nao interferem.

## Investigacao (07/12/26)

Medido com uma rodada de `npm run verify` neste worktree (33/33 verdes, ~4 min):

- **Sintoma 4 confirmado.** `.mentor/manifesto.json` mudou so no `gerado_em`. Sete arquivos de
  `testes/exemplos/` mudaram so em `commit_base`/`commit_execucao` (o HEAD do repositorio do pacote),
  `arvore_hash`/`digest_insumos`, `duracao_ms` e carimbo de `log_ref`. Nos ultimos 8 commits que
  tocaram os exemplos, o diff e esse ruido mais a versao do pacote e caminhos absolutos do worktree
  (`20-evidencia-externa-e-narrativa` grava `arquivo:/.../.claude/worktrees/<nome>/...`). Causa: os
  cenarios 01-20 usam `abrirCenario`, que monta o projeto em `testes/exemplos/<nome>` dentro do git
  do pacote; o `gerarManifesto` grava `agoraIso()` sempre.
- **Sintoma 2 confirmado.** `<git-common-dir>/mentor/posse/projetos/` tem 19 registros
  `testes__exemplos__*` (a narrativa falava em 21); a rodada regravou 23 arquivos neles. Causa:
  `identidadeDoWorktree` (posse-de-execucao.ts) resolve o `git-common-dir` a partir da pasta do
  exemplo, que e o `.git` real, e `pastaDePosse` usa a subpasta `testes/exemplos/<nome>`.
- **Sintoma 3 confirmado pelo codigo.** A subpasta e a mesma em todos os worktrees, e o `.git` comum
  tambem, entao duas suites usam a mesma pasta de posse; `abrirCenario` ainda apaga essa pasta no
  inicio de cada cenario.
- **Sintoma 1: sao quatro arquivos, nao dois.** Rodando cada arquivo de unidade sozinho e olhando o
  `mtime` de `docs/`: `compacidade-de-evidencias`, `heranca-hashes-e-revisao`, `plano-status` e
  `resolvedor-paralelo`. Os tres primeiros usam `caminhos()` sem raiz (MENTOR_RAIZ vazio, cwd na raiz
  do pacote), gravam tarefa falsa em `docs/tarefas/abertas` ou `docs/planos.json` e chamam
  `regenerarTudo()`, que regrava contexto.md, backlog, reserva, indices e referencias.md reais. O
  quarto chama `resolverGerados(fora)`: a funcao le e mescla na raiz informada, mas
  `atualizarContagens()` e `regenerarTudo()` usam `raizProjeto()`.
- A posse da propria TASK-TEST-001 no `.git` comum nao foi tocada.

Observacao fora do escopo (nao corrigida aqui): `resolverGerados(raiz)` regenera vistas e contagens
em `raizProjeto()`, nao em `raiz`. Hoje os chamadores de producao passam a raiz do worktree atual,
que coincide, entao o defeito so aparece no teste.

<!-- mentor:plano:inicio -->
## Plano (Portao 1)

### Decisao sobre `testes/exemplos/`

Recomendado: **sair do git**, gerados em pasta temporaria a cada rodada (`--manter` preserva e
imprime o caminho para leitura).

| Alternativa | Pega o caso? | Custo |
| :-- | :-- | :-- |
| **Fora do git, tmpdir por rodada** (recomendada) | Sim: nada rastreado muda, posse vai para o `.git` de cada cenario | Remove 464 arquivos gerados; perde "ler sem rodar" (mitigado por `--manter`) e o diff no PR |
| Versionados, regenerados so sob pedido | Tira a regravacao da rodada, mas eles desatualizam em silencio e, quando regenerados, o diff segue sendo ruido | Baixo, mas documentacao desatualizada e pior que ausencia (nucleo §3.2) |
| Golden master comparado pela suite | Transforma o diff em falha explicita | Alto: normalizar SHA, arvore, caminhos, duracao, carimbos e versao; gate quebrando por mudanca inofensiva |

Impacto da recomendada: o repositorio deixa de guardar `testes/exemplos/` (464 arquivos, so
gerados). O pacote publicado nao inclui `testes/`, entao nenhum projeto instalado e afetado. Planos
de outras tarefas que declaravam `testes/exemplos/**` no `muda` deixam de precisar.

### O que muda

- `testes/apoio.ts`: `abrirCenario` cria o projeto em `<tmp da rodada>/<nome>`, com `git init`
  proprio e commit inicial vazio de data fixa. Sai a limpeza e a marca `.iniciado` na posse do `.git`
  do pacote. Novo `comProjetoTemporario(fn)`: projeto minimo com `docs/contexto.json`, MENTOR_RAIZ
  salvo e restaurado.
- `testes/executar.ts`: cria a pasta da rodada e a apaga no fim (`--manter` preserva). **Guarda de
  vazamento**: antes e depois da rodada, `git status --porcelain` do pacote com hash do conteudo de
  cada arquivo listado, mais a arvore de `<git-common-dir>/mentor/posse`. Diferenca reprova a suite e
  nomeia o que vazou. Vale no modo `--unidade` (o gate) e na suite completa.
- `testes/compacidade-de-evidencias.test.ts`, `testes/heranca-hashes-e-revisao.test.ts`,
  `testes/plano-status.test.ts` (so o teste de divergencia), `testes/resolvedor-paralelo.test.ts`
  (caso fora do git): rodam em `comProjetoTemporario` / MENTOR_RAIZ proprio.
- `.mentor/scripts/cmd-pacote.ts`: `manifestoAtualizado(anterior, versao, arquivos, agora)` mantem o
  `gerado_em` anterior quando versao e hashes sao iguais; `gerarManifesto` usa essa funcao.
- `testes/correcoes-de-campo-pos-0-18.test.ts`: describe "suite isolada em pasta temporaria
  (TASK-TEST-001)" com dois casos: manifesto idempotente; `abrirCenario` fora do repositorio, com
  git e posse proprios, duas aberturas em pastas distintas.
- `testes/exemplos/**`: `git rm`.
- `testes/README.md`: a secao "Por que os projetos gerados ficam versionados" vira "Onde ficam os
  projetos gerados".
- `CHANGELOG.md`: linha em `## [Não publicado]`. `.mentor/manifesto.json`: regenerado.
- Fora do git, com a aprovacao deste plano: apagar os 19 registros `testes__exemplos__*` em
  `<git-common-dir>/mentor/posse/projetos/` do repositorio real (sobra das rodadas antigas).

### Ordem (TDD)

1. Guarda em `executar.ts` primeiro. `task gate TASK-TEST-001 testes --esperando-vermelho`: o modo
   `--unidade` reprova porque os 4 testes regravam `docs/`.
2. Teste do manifesto e de `abrirCenario` (vermelhos), depois a correcao de `apoio.ts`, dos 4 testes
   e de `cmd-pacote.ts`.
3. `task gate` tipos e testes; `npm run verify` duas vezes, conferindo `git status` e a posse;
   duas suites em paralelo.

### Criterios de aceite

1. A guarda reprova quando um teste grava no repositorio ou na posse (vermelho registrado).
2. `npm run verify` duas vezes seguidas: `git status` igual e nada novo em `<git-common-dir>/mentor/posse/`.
3. Testes de unidade nao gravam no `docs/` real (gate testes com a guarda).
4. `abrirCenario` fora do repositorio, git e posse proprios, pastas distintas.
5. Duas suites simultaneas no mesmo worktree, ambas verdes.
6. Manifesto nao muda sem mudanca real.
7. Gates tipos e testes verdes; `npm run verify` passa.

### Riscos

- Cenarios 01-20 em git novo podem precisar de ajuste no proprio cenario; ajuste em producao volta ao
  Portao 1.
- Editar arquivo do repositorio enquanto a suite roda reprova a rodada (a mensagem diz qual).
- Ramos abertos que regeneram `testes/exemplos/` conflitam com a remocao: aceitar a remocao.

Avaliacao: esforco M (os 4 testes recebem o mesmo ajuste mecanico); complexidade moderada,
dominante acoplamento na execucao. Habilidades: `planejamento`, `test-design`.
<!-- mentor:plano:fim -->

## Desfecho e Validação Real

Executado em 07/12/26, depois da aprovação do Portão 1 pelo mantenedor nesta sessão.

**O que mudou**

- `testes/apoio.ts`: `abrirCenario` cria cada projeto numa pasta da rodada em tmpdir (`mentor-testes-*`,
  uma subpasta por abertura), com `git init -b main`, identidade local e commit inicial vazio de data
  fixa. Saíram a limpeza e a marca `.iniciado` na posse do `.git` do pacote. Novos: `pastaDaRodada`,
  `encerrarRodada(manter)` e `comProjetoTemporario(fn)` (roda `mentor init` num tmpdir e aponta
  MENTOR_RAIZ para ele durante `fn`).
- `testes/executar.ts`: guarda de vazamento (status com hash, mtime de cada arquivo do repositório e
  árvore de `<git-common-dir>/mentor/posse`, antes e depois); `--manter`; mensagem final sem
  `testes/exemplos/`.
- Testes de unidade que gravavam no `docs/` real, agora em projeto temporário:
  `compacidade-de-evidencias` (2 testes), `heranca-hashes-e-revisao` (1), `plano-status` (1) e
  `resolvedor-paralelo` (as 5 chamadas de `resolverGerados`, via `resolverEm`).
- `.mentor/scripts/cmd-pacote.ts`: `manifestoAtualizado()` devolve o manifesto anterior quando versão e
  hashes são iguais; `gerarManifesto` só grava quando muda e diz "Manifesto sem mudanca".
- `testes/correcoes-de-campo-pos-0-18.test.ts`: describe "suite isolada em pasta temporaria".
- `testes/exemplos/**` removidos do git (464 arquivos). `testes/README.md`, comentário do caso sem git
  em `testes/cenarios/07-entrega.ts`, CHANGELOG.
- Fora do git: apagados os 19 registros `testes__exemplos__*` de `<git-common-dir>/mentor/posse/projetos/`
  (autorizado no Portão 1). Ficaram só `.iniciado` e a reserva desta tarefa.

**Comportamento observado**

- Vermelho registrado com `task gate TASK-TEST-001 testes --esperando-vermelho`: a guarda acusou 11
  arquivos do `docs/` real regravados pelo modo `--unidade`.
- Os 33 cenários passaram de primeira com git próprio por cenário: nenhum dos cenários 01-20 dependia do
  git do pacote. Nenhum ajuste de produção foi necessário.
- `npm run verify` duas vezes seguidas (33/33 nas duas): `git status`, nome+mtime+tamanho de cada arquivo
  do repositório, conteúdo de `<git-common-dir>/mentor` e `gerado_em` do manifesto idênticos antes e
  depois. O manifesto passou a dizer "Manifesto sem mudanca".
- Duas suítes em paralelo no mesmo worktree (mesmo caminho e mesmo `.git` comum, caso mais estrito que
  dois worktrees): as duas 33/33, nada mudou no repositório nem na posse, nenhuma pasta sobrou em tmpdir.

**Armadilhas**

- A primeira versão da guarda comparava só `git status` e o hash do conteúdo, e saiu **verde** no
  `--esperando-vermelho`: os testes regravavam as vistas com conteúdo idêntico, então nada aparecia no
  status. O vazamento era a regravação em si (inofensiva só por acaso). O mtime de cada arquivo do
  repositório entrou na fotografia por isso.
- `resolverGerados(raiz)` lê e mescla na raiz informada, mas `atualizarContagens()` e `regenerarTudo()`
  usam `raizProjeto()`. Os testes agora apontam MENTOR_RAIZ; a função não foi mudada (nos chamadores
  de produção as duas raízes coincidem). Fica como observação.
- Rodar um arquivo de teste solto (fora do `executar.ts`) que use `abrirCenario` deixa a pasta da
  rodada vazia em tmpdir, porque ninguém chama `encerrarRodada`.

**Revisão de task**: registrada, 3 observações, nenhuma pendente. A única que pedia código (a guarda
somava em `falharam` e o resumo dizia "2 de 1 cenario(s) falharam") foi corrigida antes do registro.

**Gates**: tipos APROVADO, testes APROVADO (`node testes/executar.ts --unidade`, com a guarda), os dois
rodados de novo depois do último ajuste do executor; `npm run verify` 33/33 na última rodada; `--manter`
conferido.

**Varredura do nucleo §6**: nada encontrado nas cinco classes. A guarda nova fecha um caso próximo da
classe 5 (a suíte passava verde enquanto alterava o repositório).

```json mentor:memoria
{
  "resultado": "A suite roda em tmpdir com git proprio por cenario, nao grava no docs/ real nem na posse do .git comum, e o executor reprova a rodada que vazar; testes/exemplos/ saiu do git e o manifesto nao muda sem mudanca real",
  "aprendizados": [
    "Guarda de vazamento por git status e hash nao pega regravacao com conteudo identico: comparar o mtime tambem",
    "Teste de unidade que chama funcao do pacote sem raiz cai em raizProjeto() = cwd = repositorio do pacote; usar comProjetoTemporario",
    "Exemplos versionados com SHA do HEAD, hash de arvore e caminhos absolutos geram diff a cada commit: o sinal de regressao some no ruido"
  ],
  "limites_conhecidos": [
    "resolverGerados(raiz) regenera vistas em raizProjeto(), nao em raiz (latente; produção passa a mesma raiz)",
    "Editar arquivo do repositorio enquanto a suite roda reprova a rodada pela guarda",
    "Arquivo de teste rodado fora do executar.ts que use abrirCenario deixa a pasta da rodada vazia em tmpdir"
  ]
}
```
