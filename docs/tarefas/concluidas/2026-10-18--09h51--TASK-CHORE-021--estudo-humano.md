# TASK-CHORE-021 · Levar ao pacote as correcoes de campo do Eu Roteirizo (CHORE-044 a CHORE-073) e publicar a v0.17.0

## Plano (Portão 1, integral)

**Pedido original:** preciso atualizar o mentor na pasta original dele, levando as melhorias que estão aqui para lá, dá pra fazer isso com fork de la , enviando os arquivos daqui?

**Solução sugerida:** fork do mentor-agent, enviando os arquivos do eu-roteirizo

**Problema canônico:** upstreaming de patches locais (vendor patches / patch-package)

### O que muda

- `.mentor/` (43 arquivos) - recebe a copia dos arquivos do .mentor/ do eu-roteirizo registrados em docs-mentor/patches-do-pacote.json de la (base 0.16.0, identica a main deste repo): 35 alterados, 8 novos (scripts integracao, panorama, posse-de-execucao, revisao-geral, cmd-revisar; processo revisao-geral; skills observabilidade-logs e seguranca-privacidade)
- `.mentor/processos/revisao.md` e .mentor/skills/revisao/SKILL.md - a regra do routing-lab (TASK-RF-099 do eu-roteirizo) sai e entra uma frase generica: o contexto do projeto pode classificar quais dados sao operacionais e quais sao pessoais
- `testes/correcoes-de-campo-0-17.test.ts` - novo: os testes de docs-mentor/melhorias-do-pacote.test.ts do eu-roteirizo, com imports para testes/vitest-local.ts; saem os que conferem o proprio projeto piloto (versao instalada, contexto real, patches-do-pacote.json, skills de rota)
- `testes/vitest-local.ts` - testes async, vi.spyOn com mockImplementation/mockRestore e os matchers toHaveLength, toMatch, toBeLessThan, toHaveBeenCalled(Times) que os testes portados usam
- `testes/cenarios/31-testes-de-unidade.ts` e testes/executar.ts - aguardam os testes async
- `.mentor/manifesto.json,` package.json, package-lock.json, docs/contexto.json, testes/cenarios/09-campo.ts, testes/cenarios/10-pacote.ts - versao 0.17.0, como na release 0.16.0
- `CHANGELOG.md` e docs/melhorias-do-pacote.md - entrada da 0.17.0 com cada correcao e a tarefa de origem no eu-roteirizo
- `.mentor/scripts/posse-de-execucao.ts` - registro por projeto (subpasta), migracao automatica no primeiro iniciar/retomar, fatias do mesmo epico numa vaga no limite do repositorio
- `.mentor/scripts/panorama.ts` - teto do repositorio conta o epico como uma unidade
- `.mentor/scripts/cmd-tarefa.ts` - epico da tarefa nas checagens de vaga; artefato local declarado fora da decisao de melhoria do Mentor
- `.mentor/scripts/cmd-doctor.ts` - versionamento nao declarado ignora chaves com padrao; restricao resolvida por ADR mostrada como ok
- `.mentor/scripts/cmd-revisar.ts` - diff da revisao de task com --relative
- `.mentor/processos/trabalho-paralelo.md` - regra do limite (repositorio sem worktree_por_tarefa, worktree com ela) e epico numa vaga
- `.mentor/modelos/fichas.md` - secao Restricoes consolidadas no registro de decisao
- `testes/apoio.ts` - revisarTask e limpeza da posse do exemplo; dizQue mostra 4 linhas
- `testes/cenarios/*.ts` (01, 03, 06, 09, 11, 12, 23 a 30, 32, 33) e testes/regressoes-de-campo.test.ts, testes/ui-e-test-design.test.ts - comportamentos novos e revisao de task antes do finalizar
- `README.md` - v0.17.0 nos comandos e secao da versao
- `CHANGELOG.md` - entrada da 0.17.0
- `testes/desvincular-fatia.test.ts` - versao 0.17.0 no contexto de teste
- `testes/resolvedor-paralelo.test.ts` e `testes/worktrees-paralelas.test.ts` - executarSuite devolve Promise (vitest-local async)

### Critérios de aceite

- Cada arquivo de .mentor/ fica identico ao do eu-roteirizo, exceto revisao.md e skills/revisao/SKILL.md, que perdem so a regra do routing-lab — teste: nao se aplica: conferido por diff -rq ao final, registrado no Desfecho
- Nenhum arquivo do pacote cita routing-lab, roteirizacao do projeto ou OR-Tools fora de exemplos ja existentes na 0.16.0 — teste: testes/correcoes-de-campo-0-17.test.ts > o pacote nao carrega regra de um projeto
- Os testes portados passam no executor do pacote — teste: testes/correcoes-de-campo-0-17.test.ts (todos os grupos C044 a C073)
- Gates tipos e testes do pacote verdes com os comandos declarados — teste: task gates TASK-CHORE-021
- Versao 0.17.0 em package.json, manifesto e cenarios; manifesto regenerado pelo comando manifesto — teste: testes/cenarios/10-pacote.ts
- Suite completa de cenarios verde (base 0.16.0: 32 de 33, a falha era de ambiente) — teste: node testes/executar.ts
- Fatias do mesmo epico ocupam uma vaga no limite do repositorio, na posse e no panorama — teste: testes/correcoes-de-campo-0-17.test.ts > C021-1 e C021-2

### Alternativas profissionais

- **Ramo no clone do proprio repositorio (sem fork)**: sim: o repositorio e do mantenedor; fork so serve para quem nao tem escrita. Custo: nenhum
- **git format-patch/am dos commits do eu-roteirizo filtrados por .mentor/**: em parte: os commits misturam .mentor/ com docs-mentor/ e codigo do produto, e o caminho difere. Custo: alto: reescrever ~25 commits; a base identica (0.16.0) torna a copia de arquivo equivalente e mais simples

### Discordância

- O que faria diferente: Nada a objetar, alem de nao usar fork
- O que preocupa: Regra de um projeto vazando para o pacote (TASK-RF-099); testes acoplados ao projeto piloto
- O que existe pronto: Nenhuma conhecida

### Estado da arte
- Implementações consolidadas: patch-package / vendor patches (aplicar diffs locais sobre a dependência); git format-patch + git am dos commits do piloto.
- Motivo do descarte: patch-package mantém o patch fora do pacote, o contrário do pedido; format-patch exigiria reescrever ~25 commits que misturam `.mentor/` com `docs-mentor/` e código do produto, e a base idêntica (0.16.0) torna a cópia do arquivo equivalente.
- O que resta construir: copiar os arquivos, retirar a regra de projeto, portar os testes ao executor do pacote e corrigir o que só aparece fora do piloto.

### Custo de oportunidade
- O que existe pronto: nada que leve patches locais de volta ao pacote de origem; o próprio mentor já rastreia os patches (`patches-do-pacote.json`).
- Custo estimado: zero, sem licença nem serviço.
- Dependências ou infra: nenhuma; o Vitest foi evitado estendendo o `vitest-local`.
- Tempo substituído: não se aplica, é trabalho de integração.

**Impacto:** todo o .mentor/ distribuido; executor de testes do pacote

### Riscos

- Teste portado depender do projeto piloto e falhar aqui: adaptado ou retirado com motivo no Desfecho
- Teste com processo/git (C049, C069, C070) se comportar diferente no executor local: mesma logica, so troca o runner

**Dependências novas:** nenhuma.

**Proporcionalidade:** Pediram levar as melhorias ao pacote; proponho copiar os arquivos, portar os testes e publicar 0.17.0. O unico artefato novo de infraestrutura sao ~50 linhas no vitest-local, do tamanho do pedido porque sem elas os testes das correcoes nao rodam aqui, e adotar o Vitest seria dependencia nova. Na execucao, a suite completa revelou 19 cenarios quebrados; o mantenedor decidiu consertar aqui, e a tarefa passou de G para XG (decisao registrada em decisoes_do_mantenedor).

### Decisões do mantenedor

- Posse sem registro: migrar sozinho no primeiro iniciar/retomar (18/10/26).
- Cenarios quebrados: consertar nesta tarefa antes da release (18/10/26).
- Limite sem worktree_por_tarefa: continua no repositorio inteiro, para nao sobrar worktree esquecida aberta (18/10/26).
- Epico: fatias do mesmo epico contam como uma no teto do repositorio (18/10/26).

## Decisoes tomadas
- Sem fork: o repositorio e do mantenedor; um ramo no clone basta. A base do piloto (0.16.0) era identica a `main` daqui (35 digests conferidos contra o manifesto), entao copiar o arquivo inteiro equivale a aplicar o patch.
- A regra do `routing-lab` (TASK-RF-099 do piloto) nao veio: `processos/revisao.md` e `skills/revisao/SKILL.md` passam a mandar a classificacao de dados para `seguranca.inventario_de_dado_pessoal` do contexto, onde o piloto ja a tem.
- Posse: registro por projeto (pasta relativa a raiz do worktree; projeto na raiz continua em `mentor/posse/`, o registro do piloto segue valido) e migracao automatica no primeiro `iniciar`/`retomar`, por decisao do mantenedor.
- Limite sem `worktree_por_tarefa` continua no repositorio inteiro (decisao do mantenedor: evita worktree esquecida aberta). Fatias do mesmo epico ocupam uma vaga so, no limite da posse e nos tetos do panorama.
- Os testes do piloto vieram iguais, so com o import trocado pelo `vitest-local`, que ganhou async, `vi.spyOn`, matchers assimetricos e `toHaveLength`/`toMatch`/`toBeLessThan`/`toContainEqual`/`toHaveBeenCalled(Times)`. Adotar o Vitest seria dependencia nova.
- Sairam os testes que conferiam a instalacao do piloto: bloco de integridade, C052-3, C056-3, C057-4, C058-2, C059-1, C059-2, C059-5, C060-3 e C062-3. C048-3, C060-2 e C061 trocaram o arquivo do piloto por um equivalente minimo.
- Cenarios: cada mudanca intencional atualizou a expectativa (texto da revisao geral, rascunhos em `ideias/`, 11 skills, mensagem de forma do plano, fim da cadencia do lote legado, ADR da pasta resolve restricao). `revisarTask` antes de cada `finalizar` faz o que a IA faz antes do Portao 2. O CP-02 do cenario 33 passou a provar "a tarefa tem um dono so", porque sem `worktree_por_tarefa` o pacote nao expressa "1 por slot e 2 no total".

## O que nao foi feito, e por que
- Outros `git diff` do pacote sem `--relative` (cobertura e revisao incremental, hooks) ja existiam na 0.16.0 e nao travam nada novo; ficam como estao. So o da revisao de task, codigo novo que alimenta uma trava, foi corrigido.
- `revisao_geral.ultima_na_tarefa` continua no esquema, embora nada mais o leia (decisao pendente que o piloto deixou para o pacote).
- O piloto ainda nao foi atualizado: e a tarefa seguinte, la, depois do push e da tag.

## Testes de descoberta
- C021-1 e C021-2: fatias do mesmo epico numa vaga, na posse e no panorama.
- Teste do pacote que nao carrega regra de projeto (`routing-lab`, `del_addr`).
- RF-079 com revisao de task: artefato local declarado deixava a melhoria do Mentor sem dispensa.

## Aprendizados
- Os exemplos dos cenarios vivem dentro deste repositorio: tudo que se chaveia pelo git (posse, diffs) enxerga o repositorio do pacote, nao o projeto. Projeto em subpasta precisa de `--relative` e de registro proprio.
- Worktree de comparacao criado para medir a base tambem e worktree do repositorio: a migracao da posse o enxerga. Medir a base fora do repositorio, ou remover o worktree antes.
- `dizQue` com trecho generico ("em execucao") passou com a mensagem de recusa; trechos com o ID evitam o falso verde.
- Correcao de campo testada so no piloto nao prova o caminho padrao do pacote: as chaves novas com padrao `false` quebraram o "versionamento nao declarado" e ninguem viu, porque o piloto declara versionamento.

## Roteiro Sugerido de Validacao Manual (Usuario)
Melhoria do proprio Mentor: sem validacao manual bloqueante. Validacao pelo uso: ao atualizar o Eu Roteirizo para a 0.17.0, conferir que `node mentor.mjs doctor` nao acusa divergencia de pacote e que `task iniciar` num worktree novo funciona sem `posse migrar` manual.

## Desfecho e Validacao Real
- **Comportamento observado:** os 43 arquivos do piloto entraram iguais, exceto a regra do `routing-lab`. A suite completa da `main` 0.16.0 dava 32 de 33 cenarios (a falha era de ambiente). Logo depois da copia, ficou em 19 de 33 falhando. Ao final, os 33 passam (`node testes/executar.ts`, saida 0); depois dela so mudou uma linha de texto em `modelos/fichas.md`, e os cenarios que conferem pacote e carregamento (05, 10, 32) foram rodados de novo e passaram.
- **Defeitos das correcoes de campo achados ao levar ao pacote:** posse com um registro por repositorio (projeto em subpasta, como os exemplos, dividia a vaga com a raiz); projeto recem-atualizado recusava iniciar ate um `posse migrar` manual; o auto-migrar recebia a raiz do worktree, e nao a do projeto; o diff da revisao de task sem `--relative` pegava o repositorio inteiro e lia o arquivo errado no digest; artefato local declarado tirava a dispensa de revisao da melhoria do Mentor; o `doctor` nunca mais dizia "versionamento nao declarado" depois das chaves `worktree_por_tarefa` e `fechar_inclui_push`; a linha "possui ADR vinculada" ficou inalcancavel depois da CHORE-071.
- **Armadilhas de ambiente:** editar `.mentor/` com a suite rodando deixa o manifesto velho para os cenarios seguintes, e as falhas que aparecem sao falsas. O worktree de comparacao da base virou dono de uma tarefa na migracao da posse. A suite completa reescreve `testes/exemplos/`, versionado, e a cada rodada isso foi restaurado.
- **Gates:** tipos APROVADO e testes (unidade) APROVADO pelo `task gates TASK-CHORE-021`; suite completa de cenarios verde, rodada a parte.
- **Varredura do §6:** nada encontrado. Sem dependência nova, sem dado pessoal tocado; o único gate é o de unidade, e ele confere o que diz.
- **Revisão de task:** registrada com 3 observações e nenhum bloqueante.
