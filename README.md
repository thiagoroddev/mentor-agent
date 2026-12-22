# mentor-agent

Pacote de trabalho para agentes de IA. Gerencia tarefas, orienta quem nao sabe o que precisa
perguntar, e registra tudo de forma rastreavel.

## Como instalar num projeto

Na raiz do projeto que vai usar o pacote:

```bash
npm i -D github:thiagoroddev/mentor-agent#v0.20.0
npx mentor instalar        # copia .mentor/ e mentor.mjs para a raiz
node mentor.mjs init       # cria docs-mentor/, sem tocar na docs/ do aplicativo
```

O `instalar` cria tambem o que as ferramentas de IA carregam, **sem o que o pacote nao existe na
pratica**:

- `AGENTS.md` com o nucleo inteiro dentro, num bloco **gerado** entre marcadores (Codex e Antigravity
  leem o arquivo sozinhos). O `verificar` reprova o bloco que diverge de `.mentor/nucleo.md`.
- `CLAUDE.md` com `@AGENTS.md` (o Claude Code carrega o mesmo texto) e `GEMINI.md` apontando para o
  `AGENTS.md`.
- As skills do pacote e do projeto **copiadas** para `.agents/skills/` e `.claude/skills/`, as pastas
  que as ferramentas procuram. Copia versionada: o clone em outra maquina ja' chega com elas.

Arquivo que ja' existia **nao e' sobrescrito**. Para levar instalacao antiga ao modelo novo, sem
perder as linhas do projeto: `node mentor.mjs entrada migrar`.

⚠️ **O pacote e' copiado PARA DENTRO do repositorio, e nao fica em `node_modules`.** E' deliberado:
a IA le' `.mentor/` como arquivo, e o projeto versiona as convencoes dele ao lado. De dentro de
`node_modules` so' o `instalar` roda — o Node se recusa a remover tipos ali, e o `mentor.mjs` avisa
isso em vez de estourar.

A versao instalada fica gravada em `docs-mentor/contexto.json`, senao o relatorio de campo nao consegue
dizer *"isto aconteceu com a 0.20.0"*.

### Atualizar uma instalacao existente

Atualizar a versao e' Light (nucleo §5, dependencia de desenvolvimento): sem tarefa e sem os gates do produto.

```bash
npm i -D github:thiagoroddev/mentor-agent#v0.20.0
npx mentor instalar --forcar
node mentor.mjs gerar
node mentor.mjs verificar
# commit, com autorizacao: chore(light): atualizar mentor-agent para v0.20.0
```

Se o `instalar` avisar que a versao troca leis do projeto, leia `git diff -- .mentor/nucleo.md .mentor/processos/`
antes do commit. Conflito em arquivo gerado: `node mentor.mjs resolver-gerados`. Ponto de entrada no modelo antigo:
`node mentor.mjs entrada migrar`.

*(Se estiver migrando de uma instalacao legada 0.1.x que usava a pasta `docs/`, use `--forcar --migrar-docs`)*.

### Remover o mentor de um projeto

Não há comando de desinstalar: a remoção é manual. Faça numa branch e revise o diff antes de commitar. Nada do
produto depende de `docs-mentor/` (ela é do processo; a pasta de documentação do produto é do produto), então a
ordem abaixo só protege o que você quiser guardar.

1. **Leve para o produto o que vale guardar.** ADRs (`docs-mentor/arquitetura/ADR/`, ou a pasta declarada em
   `arquitetura.onde_ficam_as_adrs`; se ela já está fora de `docs-mentor/`, fica onde está), requisitos
   (`docs-mentor/requisitos/`), invariantes e glossário podem ir para a pasta de documentação do produto. Tarefas,
   evidências, vistas geradas e o contexto ficam com o mentor e saem no passo 4.
2. **Pontos de entrada e skills.**
   - `AGENTS.md`: apague o bloco entre `<!-- mentor:nucleo:inicio -->` e `<!-- mentor:nucleo:fim -->` e, se houver,
     o parágrafo logo abaixo que começa com "O bloco acima vem de `.mentor/nucleo.md`". Se não sobrar nada seu,
     apague o arquivo.
   - `CLAUDE.md` e `GEMINI.md`: se foram criados pelo mentor, apague; se já existiam, tire só a linha `@AGENTS.md`
     (Claude) ou o ponteiro para o `AGENTS.md` no topo (Gemini).
   - `.agents/skills/` e `.claude/skills/`: apague as pastas listadas em `copias` do `.mentor-skills.json` de cada
     uma, e o próprio `.mentor-skills.json`. Pasta fora da lista é do projeto e fica.
3. **Git.**
   - `.gitattributes`: apague o bloco que começa em `# Gerados pelo mentor-agent` (linhas `docs-mentor/... merge=ours`
     e `merge=union`); se o arquivo só tinha isso, apague o arquivo.
   - `.gitignore`: apague `.mentor-saidas/` e o comentário acima dela; se o mentor criou o arquivo e só sobrou isso,
     apague o arquivo.
   - Hook, configuração local e registro de posse:

     ```bash
     git config --get core.hooksPath   # se responder .githooks, o hook e' do mentor
     git config --unset core.hooksPath
     git config --unset merge.ours.driver
     rm .githooks/pre-push && rmdir .githooks
     rm -rf "$(git rev-parse --git-common-dir)/mentor"
     ```
4. **Pacote e dados**, por último:

   ```bash
   rm -rf .mentor mentor.mjs .mentor-saidas
   npm uninstall mentor-agent
   rm -rf docs-mentor
   ```
5. **Confira:** `git status` mostra só o que o mentor criou saindo (e o que você levou no passo 1), e
   `git config --local --list` não tem mais `core.hookspath` nem `merge.ours.driver`.

## Como rodar

No terminal, **dentro da pasta do projeto**. Requer **Node 22.18 ou maior**: confira com
`node --version`. Nao ha etapa de build nem dependencia de execucao.

### Ciclo de Requisitos e Tarefas

```bash
node mentor.mjs                               # ajuda: lista todos os comandos
node mentor.mjs init                          # cria docs-mentor/ neste projeto

# 1. Catalogo de Requisitos
node mentor.mjs req nova --tipo RF --titulo "Exportar relatorio em CSV"
node mentor.mjs req listar

# 2. Ciclo de Vida da Tarefa & Merito Tecnico (Portao 1)
node mentor.mjs task nova --tipo RF --titulo "Listar registros por data" --esforco M/G --requisitos RF-001
# (ou --sem-requisito --motivo "justificativa tecnica" para tarefas sem vinculo de produto)

# Puxar para o ciclo (bloqueia se dependencia anterior teve premissa refutada em spike/achado)
node mentor.mjs task puxar TASK-RF-001
# (se premissa foi reconfirmada: --premissa-reconfirmada --motivo "decisao de produto")

# Iniciar tarefa (preenche modelo com problema_canonico e discordancia obrigatorios)
node mentor.mjs task iniciar TASK-RF-001
# (spikes consecutivos inconclusivos exigem: --estrategia-revisada)

# Conferir o plano antes de mostrar ao humano: lista o que o fechamento vai cobrar dele
node mentor.mjs plano conferir TASK-RF-001

# Pausar para executar trabalho bloqueador urgente (auto-commit de WIP e libera slot)
node mentor.mjs task pausar TASK-RF-001 --motivo "aguarda ajuste de UI" --bloqueada-por TASK-RF-002 --commit

# Retomar apos conclusao das tarefas bloqueadoras
node mentor.mjs task retomar TASK-RF-001

# Trocar de IA no meio da tarefa: a que chega roda, mesmo que a outra tenha caido sem avisar
node mentor.mjs passagem
# O que so existe na conversa se grava na hora, para a proxima IA saber
node mentor.mjs task autorizar TASK-RF-001 executar --frase "pode comecar"
node mentor.mjs task criterio TASK-RF-001 0 --comando "npm test" --proximo "ligar a soma na tela"
# Ferramenta, modelo e effort ficam gravados na tarefa sozinhos. O que o mentor nao le, a IA diz:
node mentor.mjs task ia TASK-RF-001 --modelo "gemini-3-pro" --effort high
# Achado fora do escopo (nucleo §6), ja na forma que o fechamento aceita
node mentor.mjs task achado TASK-RF-001 --classe 3 --descricao "consulta sem indice" --destino tarefa --ref TASK-RNF-004

# Gates automatizados (Tipos, Lint, Testes, Build) - grava hash da árvore e commit
node mentor.mjs task gate TASK-RF-001 testes
# (suporta --vermelho-dispensado --motivo "<mutacao>" no TDD com prova por mutacao)

# Evidenciar criterio de aceite com execucao de comando ou saida
node mentor.mjs task criterio TASK-RF-001 0 --comando "node teste.js"

# Validacao Manual Ativa (obrigatoria para UI, persistencia, esquemas, calculos e spikes)
node mentor.mjs task validar TASK-RF-001 --aprovado --evidencia "Teste manual no navegador confirmou renderizacao dos 50 itens"

# Conclusao com verificacao de merito tecnico e escopo (suporta globs e kebab-case em plano.muda)
node mentor.mjs task finalizar TASK-RF-001 --validado-por-humano "Evidencia do teste"
# (tarefas retroativas detectadas automaticamente exigem: --retroativa)

# Anexar evidencia externa (run de CI, link de PR) mesmo apos fechamento
node mentor.mjs task anexar TASK-RF-001 --url "https://github.com/org/repo/actions/runs/12345" --gate build
```

### O Mesmo Carregamento no Codex, no Claude Code e no Antigravity (v0.14.0)

Cada ferramenta carregava uma coisa diferente, e cada uma revisava de um jeito. Plano em [`PLANO-v0.14.0.md`](./PLANO-v0.14.0.md).

- **Núcleo dentro do `AGENTS.md`**, gerado entre marcadores; `CLAUDE.md` = `@AGENTS.md`. As três carregam o mesmo texto sem decidir abrir arquivo nenhum. O `verificar` reprova bloco editado à mão, marcador inválido e `AGENTS.md` acima de 24.000 bytes (limite do Antigravity).
- **Skills por cópia gerada** em `.agents/skills/` e `.claude/skills/`, com registro de hash. Conflito de nome, pasta alheia, cópia editada e registro corrompido nunca são sobrescritos: o comando recusa e diz o motivo.
- **`node mentor.mjs entrada migrar`** leva instalação antiga ao modelo novo, preservando as linhas do projeto.
- **Revisão igual nas três**: qualquer pedido de revisão segue `processos/revisao.md` e carrega o guia de cada área tocada (tabela gerada do código); skill `revisao` como complemento.
### Revisão de Documentação e Correções de Campo do motor_fisica_bolas (v0.19.0)

Onda 2 da organização da documentação (épico `TASK-CHORE-022`). Detalhe em [`CHANGELOG.md`](./CHANGELOG.md).

- **Revisão de documentação:** a skill `revisao-de-documentacao` confere a documentação contra o código e propõe só o necessário; a revisão geral ganhou o passo 5, no mesmo SHA.
- **Mapa da documentação:** `ref nova --pergunta "..."` registra que pergunta cada documento responde; a vista `referencias.md` mostra o mapa, e o `verificar` cobra a pergunta das entradas `mapa-da-documentacao`.
- **Dono das pastas:** a pasta de documentação do produto é do produto, `docs-mentor/` é do processo; não se copia documento entre elas.
- **Remover o mentor:** roteiro na seção [Remover o mentor de um projeto](#remover-o-mentor-de-um-projeto).
- **Correções de campo:** caminhos com acento e travessão no git, links com espaço na vista e no `verificar`, `instalar` pela raiz do projeto e arquivo de trabalho alheio no `finalizar`.
- **Suíte completa verde de novo** (`TASK-CHORE-027`): os cenários que a validação de discordância da 0.18.0 barrava.

### Troca de IA, plano conferido e fechamento no Windows (v0.20.0)

Detalhe em [`CHANGELOG.md`](./CHANGELOG.md).

- **`mentor passagem`:** a IA que chega vê onde a outra parou, o que está sem commit, o que o humano autorizou e o próximo passo, mesmo que a outra tenha ficado sem tokens. `task autorizar` e `task proximo` gravam o que antes só existia na conversa.
- **Qual IA fez cada tarefa:** ferramenta, modelo e effort gravados pelos próprios comandos, e comparados no `relatorio-de-campo`.
- **`plano conferir`:** o que o fechamento vai cobrar do plano aparece antes do código, e plano incompleto não recebe aprovação.
- **Achados:** `task achado` grava na forma do núcleo §6, e o fechamento confere a forma inteira.
- **Fechamento mais seguro:** para antes de apagar o que o git ignora, limpa depois do envio manual e termina certo de dentro do worktree no Windows.
- **Catálogo de skills:** `mentor skills` mostra para que serve cada uma e a diferença entre as parecidas. As 12 de jogos abrem sob demanda.

### Habilidades de jogos e suíte isolada (v0.19.3)

Detalhe em [`CHANGELOG.md`](./CHANGELOG.md).

- **12 habilidades genéricas de desenvolvimento de jogos** (`TASK-DOC-001`), vindas do campo no `motor_fisica_bolas`: diagnóstico de bugs, determinismo e replay, física de contato, medição de desempenho, portar cena entre engines, build e exportação, pipeline Blender → glTF, iluminação e pós PBR, UI/input/HUD, câmeras secundárias, núcleo de simulação compartilhado e jogos na web. Projeto que já tenha uma skill com o mesmo nome em `docs-mentor/skills/` tira a dele ao atualizar.
- **Suíte de testes isolada em pasta temporária** (`TASK-TEST-001`): os cenários não gravam mais no repositório do pacote; o `manifesto` não muda o arquivo quando versão e hashes são os mesmos.

### Correção de campo da Onda 2 (v0.19.2)

Uma correção vinda da Onda 2 da organização da documentação. Detalhe em [`CHANGELOG.md`](./CHANGELOG.md).

- **`task revisar` desconta o que veio por merge na pausa** (`TASK-BG-003`): os arquivos que um merge trouxe enquanto a tarefa estava pausada, mesmo de ramo que ainda não chegou à main, deixam de ser atribuídos a ela.

### Correções de campo do motor_fisica_bolas (v0.19.1)

Duas correções vindas do uso da 0.19.0. Detalhe em [`CHANGELOG.md`](./CHANGELOG.md).

- **`verificar` não examina link citado como código** (`TASK-BG-001`): código em linha, com crase simples ou dupla, e bloco cercado ficam fora do exame de links.
- **Atualizar a versão é Light** (`TASK-BG-002`): `npm i -D`, `npx mentor instalar --forcar`, `gerar`, `verificar` e um commit `chore(light)`, sem tarefa nem gates do produto.

### Correções de campo depois da 0.17.0 (v0.18.0)

O que o piloto ainda corrigiu no `.mentor/` depois da 0.17.0. Detalhe em [`CHANGELOG.md`](./CHANGELOG.md).

- Menção negada ("sem persistência") deixa de classificar a tarefa como persistência.
- O dossiê mostra a evidência do critério que já foi gravada.
- Planilha (`.xlsx`, `.xls`, `.csv`, `.ods`) não trava o pre-push, mesmo com o caminho entre aspas.
- `finalizar` e `task revisar` medem a tarefa desde o merge com a `main`.
- A sugestão de teste no núcleo pede o comando com `--prefix` no worktree da tarefa.

### Correções de Campo do Eu Roteirizo (v0.17.0)

As correções que o piloto fez como patch local entre 05/10 e 16/10/2026 (TASK-CHORE-044 a 073) viram versão oficial. Detalhe em [`CHANGELOG.md`](./CHANGELOG.md).

- **Revisão de task** (`task revisar <ID>`) antes do Portão 2, presa ao código pelo digest; no perfil estrito, o `finalizar` a exige.
- **Fechar é integrar**: com `versionamento.worktree_por_tarefa`, o `task finalizar --commit` no worktree traz a `main`, fecha, integra, envia e limpa.
- **Posse da vaga fora dos arquivos versionados**, com um registro por projeto, migração automática e fatias do mesmo épico numa vaga só.
- **Revisão geral do código atual** (`processos/revisao-geral.md`, relatórios `RG-NNN`) no lugar da cadência do lote legado.
- **Rascunhos por tipo**, índice de concluídas por mês, restrições resolvidas pela ADR que as cita, e as skills `seguranca-privacidade` e `observabilidade-logs`.

### Desvincular e Reparentar Fatias de Épicos (v0.16.0)

Para reorganizar fatias sem intervenção manual em arquivos JSON ou perda de rastreabilidade:

- **Desvinculação Segura (`mentor task desvincular <ID> --motivo "..."`)**: remove o vínculo com o épico pai (`fatia_de = null`), transformando a fatia em tarefa avulsa no ciclo, limpando `ordem_motivo` e `composicao`, e alertando caso haja dependência remanescente de ex-irmãs (`depende_de`).
- **Reparentamento entre Épicos (`--mover-para <NOVO-PAI>`)**: transfere a fatia diretamente para outro épico vivo com plano estruturado, prevenindo ciclos de descendência ou amarrações a tarefas concluídas/sem plano. Se a tarefa já estava iniciada, reinicia o rascunho de composição com marcadores para reavaliação no contexto do novo épico.
- **Rastro Obrigatório nos Épicos**: exige `--motivo` obrigatório e registra formalmente o histórico em `plano_do_epico.revisoes` tanto no pai de origem quanto no de destino, avisando se a fatia desvinculada for a última viva do épico.

### Trabalho Paralelo por Slots e Multi-Agente (v0.15.0)

Para equipes onde múltiplos agentes seniores de IA ou desenvolvedores atuam simultaneamente no mesmo repositório sem atrito:

- **Topologia de Slots Fixos em Git Worktrees**: em vez de criar e destruir diretórios a cada tarefa, configure slots de trabalho reutilizáveis apontando para o mesmo repositório Git (ex.: `slot-a/`, `slot-b/`, `slot-c/` ou por ferramenta como `slot-codex/`, `slot-antigravity/`, `slot-claude/`). Dependências e caches (`node_modules`) ficam prontos. Processo completo em [`.mentor/processos/trabalho-paralelo.md`](./.mentor/processos/trabalho-paralelo.md) e modelo em [`.mentor/modelos/atribuicao-paralela.md`](./.mentor/modelos/atribuicao-paralela.md).
- **Fatias Paralelas por Padrão**: `node mentor.mjs task fatiar <ID> --titulos "A|B|C"` cria fatias paralelas e independentes por padrão (`depende_de: []`). Dependências técnicas reais de código são declaradas explicitamente via `--ordem "1>2,1>3" --motivo-ordem "<justificativa>"`.
- **Diagnóstico Multi-Worktree no `doctor`**: `node mentor.mjs doctor` inspeciona todas as worktrees ativas via Git porcelain com terminador nulo, audita tarefas em execução por slot, valida isolamento e alerta sobre eventuais colisões de branch ou escopo.
- **Resolução Semântica Estrita (`mentor resolver-gerados`)**: ao integrar branches irmãs (*First-to-Merge*), resolve automaticamente divergências em `contexto.json`, une linhas de `recusas.jsonl` e regenera as vistas markdown. Se qualquer arquivo falhar ou o índice contiver conflitos restantes, encerra com código 1 sem mascarar problemas.
- **Modelos Intercambiáveis**: nenhuma ferramenta tem propriedade rígida de subsistemas. Tarefas são distribuídas por complexidade e capacidade, e transferências preservam TASK-ID, branch e o estudo integral do Portão 1.


### Correções de Campo, Revisão por Tarefa e Rigor pelo Contexto (v0.13.0)

As 20 correções que o piloto fez como patch local entre 15/09 e 30/09/2026 viram versão oficial. Plano em [`PLANO-v0.13.0.md`](./PLANO-v0.13.0.md); notas em [`NOTAS-DA-RELEASE-v0.13.0.md`](./NOTAS-DA-RELEASE-v0.13.0.md).

- **Revisão incremental por tarefa**: `auditar preparar --tarefa TASK-...` gera a `REV-NNN`, conferida no `finalizar` e no pre-push quando a política exige. O lote antigo segue em `--lote-legado`.
- **Rigor pelo contexto**: `projeto.classificacao` e `rigor.riscos` decidem o que bloqueia. Protótipo pessoal fica enxuto; risco concreto na mudança mantém os bloqueios.
- **Executor único de gates**: `task gates <ID>` roda a bateria, grava log e reaproveita a execução quando os insumos não mudaram. Mudar o `contexto.json` (fora das contagens) pede o gate de novo.
- **Patch local reconhecido**: `mentor patch registrar <arquivo> --tarefa <ID>`; o `verificar` aceita o patch e acusa o que mudou além dele.
- **Narrativa de estudo humano**: `## Desfecho` obrigatório; a narrativa vira `<ID>--estudo-humano.md` com o plano técnico integral.
- **`task nova` confere a origem** com a mesma regra do `puxar`; o dossiê mede o próprio tamanho; caminho no meio da linha do `plano.muda` conta como declarado.

### Governança de Épicos, Fatias Independentes e Restrições Fundadoras (v0.12.0)

A partir das medições de campo de setembro/2026, consolida fatiamento concorrente, composição de épicos e integridade arquitetural duradoura. Plano em [`PLANO-MELHORIAS-PENDENTES.md`](./PLANO-MELHORIAS-PENDENTES.md).

- **Fatias Independentes e Ordem Explícita**: `task fatiar` cria fatias paralelas por padrão (`depende_de: []`); use `--ordem "1>2,1>3"` com `--motivo-ordem "<justificativa>"` para dependências reais de código, com validação estrita de ciclos no grafo. Contratos entre fatias são declarados em `contrato_esperado` e `contrato_entregue`.
- **Plano do Épico e Revisão de Estratégia**: Épicos contêm `plano_do_epico` com visão, hipótese, sinal de desvio e contrato compartilhado; a 1ª fatia bloqueia se o plano do pai contiver marcadores. Se uma fatia anterior registrar desvio (`composicao.a_direcao_se_mantem: false`), novas fatias exigem `--estrategia-revisada --motivo "..."`.
- **Meio de Validação e Catálogo Estruturado**: `task validar <id>` aceita `--casos <arquivo>` em JSON, CSV ou Markdown verificando resultados e observações; piso mínimo de 30 caracteres para `--evidencia` substantiva. O `finalizar` checa se os artefatos e catálogos declarados existem no disco.
- **Governança de Restrições Fundadoras (M3)**: Restrições mantidas são rastreadas em `restricoes_reavaliadas`. O `doctor` alerta na 2ª reconfirmação; a 3ª reconfirmação exige ADR em `docs-mentor/arquitetura/ADR/`, citando a restrição e vinculada em `tarefa.adrs` (desde a 0.13.0, o ID sozinho não basta); o descarte com `reconfirmada: false` exige ADR em `tarefa.adrs`.
- **Fusão Semântica 3-Way de Requisitos**: `mentor resolver-gerados` resolve conflitos concorrentes em `requisitos.json` preservando adições e combinando estados sem perda; `.gitattributes` protege vistas Markdown com `merge=ours`.
- **Sessões Isoladas e PRs de Planejamento**: PRs marcados com `(plano)` verificam diff de planejamento sem código de produção; `doctor` lista git worktrees ativas.

### Laboratório Isolado e Sugestão como Hipótese (v0.10.0)

Dois incidentes do piloto: um experimento exportou dado que o app leu como escolha do usuário, e uma sugestão leiga virou especificação sem comparação com a prática profissional. Plano em [`PLANO-v0.10.0.md`](./PLANO-v0.10.0.md).

- **Sugestão do humano é hipótese**: o plano guarda `pedido_original` e `solucao_sugerida`; com sugestão, o `finalizar` exige duas `alternativas_profissionais` (prática, se pegaria o caso, custo). O dossiê mostra a comparação ao auditor.
- **`contexto.laboratorio`**: caminhos do experimento, saídas, inventário de chaves (desligadas, com dono e prazo) e artefatos importáveis com teste de contrato. Processo novo: [`processos/laboratorio.md`](./.mentor/processos/laboratorio.md).
- **Spike descartável de verdade**: com laboratório declarado, o `finalizar` de SPIKE recusa código fora dele; `--produto-tocado "<motivo>"` é a saída explícita, gravada e auditada.
- **Saída do spike tem tipo**: `importavel` exige teste de contrato que existe e está registrado no contexto.
- **`verificar`** reprova chave ligada por padrão e teste que não existe; **`doctor`** avisa chave vencida, saída do laboratório exposta ao git e spike viva sem laboratório declarado.

### WIP no Remoto, Merge Barrado no Principal (v0.9.0)

Trabalho pausado não precisa viver só no disco. Plano em [`PLANO-v0.9.0.md`](./PLANO-v0.9.0.md).

- **`git push -u origin HEAD:wip/<id>`**: envio só para `wip/` passa sem gates e sem checagem de ID. O `task pausar --commit` sugere o comando.
- **O hook olha os ramos enviados**, não o ramo atual: `git push origin outro:main` é barrado de qualquer ramo, e a checagem de ID confere os commits do ramo que vai.
- **Os gates saíram do arquivo do hook** para o `hooks --pre-push`, que os pula no WIP. `instalar --forcar` regrava o hook antigo gerado pelo mentor.
- **`node mentor.mjs pronto-para-merge --titulo "$TITULO"`** é o passo da esteira no PR: verde só com a tarefa do título concluída no ramo. Modelo do job em `.mentor/skills/github-ci/`.
- **`task retomar` recusa com o ramo principal à frente**: merge antes de retomar, nunca rebase.
- **`doctor` lista os ramos `wip/`** do remoto.

### Auditoria por Tarefa e Travas que Não Atrapalham (v0.8.0)

A versão 0.8.0 corrige o que a 0.7.0 mediu errado em campo. O plano completo, com a medição, está em [`PLANO-v0.8.0.md`](./PLANO-v0.8.0.md).

- **Cadência por tarefas**: a auditoria vence a cada N tarefas concluídas **com diff auditável**. Caracteres deixam de disparar: no piloto, 87% dos 115 mil caracteres que venciam a auditoria eram fixture gerada e registro do próprio mentor. `cadencia_em_caracteres` passa a ser ignorado, e o `doctor` avisa.
- **Diff por tarefa**: cada tarefa leva os commits com o ID dela no título (pega o squash do PR). Antes do commit, os arquivos do `plano.muda`. Trabalho não commitado de outra tarefa e commit sem tarefa aparecem como fato, só pelo nome.
- **Uma regra de exclusão**: registro do mentor, vista gerada, nota, pacote intacto e arquivo marcado `linguist-generated` no `.gitattributes` ficam fora, igual para arquivo rastreado e novo.
- **Dossiê que divide em vez de truncar**: o `preparar` leva as tarefas que cabem no teto; as outras esperam o próximo.
- **Atualização do pacote fora da revisão de código**: listada no lote, sem contar.
- **Evidência da árvore certa**: `arvore_hash` agora é a árvore do código (sem `docs-mentor/`, com não rastreados), e o `finalizar` recusa gate de testes ou build que rodou antes de um arquivo rastreado ou declarado mudar.
- **Retroativa sem falso positivo**: a trava olha a árvore de trabalho, não só o que já foi commitado.
- **Dispensa de validação reconhece UI**: tarefa com `.tsx`, `.css`, tela ou componente exige motivo de 30 caracteres para dispensar.
- **Pre-push**: roda os gates uma vez só (rodavam duas), mostra o `verificar` sem barrar, e trata `.mentor/` pelo manifesto. Desde a 0.8.1, commit que toca código precisa de `(TASK-X-NNN)` ou da marca Light `(light)` no título: escopo qualquer não basta mais.
- **`instalar --forcar` avisa quais leis troca**, com linhas por arquivo, também pelo `npx`.

### Auditoria Inteligente, Validação Concreta e Rastreabilidade (v0.7.0)

A versão 0.7.0 aprofunda o rigor técnico com rastreabilidade criptográfica no Git e elimina atalhos burocráticos:

- **Hash da Árvore de Trabalho (`arvore_hash`)**: Todo gate grava o hash da árvore testada. Na 0.8.0 o hash deixa de incluir `docs-mentor/` e passa a incluir os não rastreados, e o `finalizar` o confere.
- **Anexação Externa de Evidências (`task anexar`)**: Permite vincular URLs de runs de CI e PRs a gates de tarefas abertas ou já concluídas, atendendo ao fluxo de entrega contínua.
- **Evidência de Critérios de Aceite (`task criterio`)**: Permite executar comandos e gravar saídas verificáveis diretamente nos critérios de aceite do plano.
- **Validação Manual Concreta (`codigo_saida: null`)**: A validação manual não pode ser forjada como processo 0: grava `codigo_saida: null`, exige evidência substantiva (>= 10 caracteres) e dispensa em tarefas sensíveis exige justificativa detalhada (>= 30 caracteres).
- **Detecção de Tarefas Retroativas**: O `finalizar` detecta se o trabalho declarado já estava commitado antes do `commit_base`, exigindo a flag explícita `--retroativa`.
- **Exclusão Seletiva de Diff e Cadência Justa**: O cálculo de cadência e o dossiê de auditoria excluem arquivos de `.mentor/` idênticos ao `manifesto.json`, mas mantêm patches locais no diff, categorizando a quebra do diff (`código/testes`, `config`, `docs`).
- **Fusão Semântica 3-Way (`resolver-gerados`)**: Resolução de conflitos de merge usando base (`:1:`), ours (`:2:`) e theirs (`:3:`), mantendo integridade de dívidas, riscos e histórico.

- **O Dever de Contrariar (Portão 1)**: A IA parceira tem a obrigação de apontar soluções existentes na indústria, evitar a invenção da roda e questionar restrições dogmáticas.
- **Problema Canônico (`problema_canonico`)**: Todo plano deve identificar o nome formal do problema na ciência da computação/engenharia (ex.: TSP, CRDT, LR parsing), ou explicitar `"sem nome canonico"`.
- **Seção de Discordância (`discordancia`)**: Todo plano registra o que a IA faria diferente, o que preocupa e o que existe pronto resolvendo 80% do problema (aceita `"Nada a objetar"` quando alinhado).
- **Estado da Arte e Custo de Oportunidade**: Tarefas de porte `G` ou `XG` exigem comparação explícita com implementações consolidadas e cálculo do custo de construir do zero.
- **Disciplina de Spikes**:
  - Spikes de medição/otimização exigem 3 réguas: `piso` (baseline trivial), `teto` (ótimo teórico/benchmark) e `padrao` (biblioteca padrão/mercado).
  - Achados que refutam premissas bloqueiam automaticamente tarefas dependentes na esteira.
  - Dois spikes consecutivos inconclusivos disparam alerta no `doctor` e exigem revisão de estratégia antes do terceiro.

### Saude, Concorrencia e Integridade

```bash
node mentor.mjs verificar                     # integridade dos arquivos e do manifesto
node mentor.mjs doctor                        # diagnostico completo de saude do projeto

# Git multi-branch e protecao operacional
node mentor.mjs hooks --instalar              # instala .githooks/pre-push protegendo main e commits
node mentor.mjs resolver-gerados              # fusao semantica pos-merge de branches irmas
```

### Auditoria de Lote (Contexto Isolado)

```bash
node mentor.mjs auditar preparar --tarefa TASK-RF-001   # REV-NNN: revisao da mudanca de uma tarefa
node mentor.mjs auditar preparar --lote-legado          # dossie do lote, dividido pelo teto
node mentor.mjs auditar registrar AUD-001     # veredito independente produzido por uma sessao NOVA de IA
node mentor.mjs auditar resolver AUD-001      # transforma recomendacoes em plano de acao
```

**Sobre o `auditar`.** Quem escreve nao aprova: contexto compartilhado propaga vies. O `preparar`
monta um dossie com o registro e o diff de cada tarefa do lote e os requisitos citados — **e nada mais** — e voce
o entrega a uma sessao de IA zerada. O escopo fechado nao e' promessa: e' o unico material que ela
recebe. Ela reporta achados; **quem decide o que vira trabalho e voce**, no `auditar resolver`.

A cadencia conta tarefas concluidas com diff auditavel (`cadencia_em_tarefas`, padrao 10). O tamanho
nao dispara nada: so' decide quantas tarefas cabem num dossie sem estourar a janela de contexto do
auditor. Arquivo gerado por script sai do diff com `linguist-generated` no `.gitattributes`.

### Dicas de Linha de Comando

Os que nao levam flag tambem tem atalho: `npm run init`, `npm run verificar`, `npm run auditar`,
`npm run gerar`, `npm run tipos`.

⚠️ **Com flags, use `node mentor.mjs`, nao `npm run`.** O npm engole `--tipo` e companhia como
opcao dele: `npm run mentor task nova --tipo RF` chega no script como `task nova RF`. Daria para
contornar com `npm run mentor -- task nova --tipo RF`, e esse `--` no meio e' exatamente o tipo de
detalhe que se esquece.

Titulo com espaco vai entre aspas, no PowerShell e no cmd igual: `--titulo "texto assim"`.

## Estrutura de Arquivos

| Onde | O que e' |
| :-- | :-- |
| [`ESPECIFICACAO.md`](./ESPECIFICACAO.md) | o desenho inteiro, com os numeros que o justificam |
| [`CHANGELOG.md`](./CHANGELOG.md) | historico de mudancas e notas de cada versao |
| `docs-mentor/tarefas/` | ciclo de vida das tarefas (`abertas/`, `concluidas/`) |
| `docs-mentor/requisitos/` | catalogo rastreavel de requisitos (`RF`, `RN`, `RNF`) |
| `docs-mentor/auditorias/` | um dossie e um veredito por auditoria, no seu projeto |
| `docs-mentor/rascunhos/` | gaveta livre para prototipos, pesquisas e anotacoes |
| `.mentor/nucleo.md` | as leis do mentor. Vai inteiro, gerado, dentro do `AGENTS.md` |
| `AGENTS.md` · `CLAUDE.md` · `GEMINI.md` | o que as ferramentas de IA carregam sozinhas; o nucleo vem no `AGENTS.md` |
| `.mentor/skills/` | 24 habilidades de apoio (`github-ci`, `ui-design`, `revisao`, jogos etc.), cada uma com ficha de catalogo |
| `.agents/skills/` · `.claude/skills/` | copias geradas das skills do pacote e de `docs-mentor/skills/`, mais o `catalogo-de-skills`. Edite a fonte |
| `.mentor/processos/` | como conduzir o trabalho (`tarefa.md`, `entrega.md`). Carregados por gatilho |
| `.mentor/guia/` | 13 areas de orientacao. Consultadas por lacuna, nunca inteiras |
| `.mentor/esquemas/` | a forma dos JSON, com os valores possiveis de cada campo |
| `.mentor/scripts/` | os comandos CLI em TypeScript |
| `.mentor/manifesto.json` | hash sha256 de cada arquivo do pacote, para detectar alteracoes indevidas |

**A ideia em uma frase:** o que da' para gerar, o script gera; o que exige julgamento, a pessoa
decide; e campo vazio no contexto e' a pergunta que a IA faz, em vez de silencio.
