# Changelog

Todas as mudanças notáveis no **mentor-agent** são documentadas neste arquivo.

O formato baseia-se em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Não publicado]

## [0.20.0] - 2026-12-22

Troca de IA no meio da tarefa, com registro de qual IA fez o quê; plano conferido antes do código; fechamento que funciona no Windows; correção de campo do `motor_fisica_bolas` (nota de 20/12/2026, TASK-SPIKE-028 de lá) e skills sob demanda. Esta versão aparece no ATENCAO, porque `nucleo.md`, `processos/tarefa.md`, `processos/trabalho-paralelo.md`, `processos/entrega.md` e `processos/planejamento.md` mudam.

### Adicionado
- **`node mentor.mjs passagem [<ID>]`: troca de IA no meio da tarefa.** Quem chega roda, e não depende de quem saiu, que pode ter ficado sem tokens. Mostra o que está sem commit, o que o humano autorizou, itens do plano sem mudança e arquivos fora dele (a mesma conta do `finalizar`), critérios que faltam, gates vencidos por código mudado depois, skills do plano e próximo passo. Da pasta principal, diz em que worktree cada tarefa está, inclusive a que nunca foi commitada. `task retomar` já imprime a passagem, e o `doctor` aponta para ela.
- **`task autorizar <ID> <executar|finalizar|push> --frase "..."`** grava a autorização com as palavras do humano. A passagem avisa se o plano ou o código mudou depois dela, e mostra como `NÃO GRAVADA` a que falta. `task criterio` e `task gate` lembram quando a aprovação do plano não está gravada, sem barrar.
- **`task proximo <ID> "..."`**, ou `--proximo "..."` em `task criterio`, `gate`, `gates` e `pausar`: o que fazer primeiro ao continuar. Sem ele, a passagem deduz e diz que deduziu.
- **`task retomar` assume tarefa largada em execução.** Antes recusava com "não está pausada". Recusa a cópia velha quando a tarefa andou, fechou ou foi cancelada em outro ramo.
- **`node mentor.mjs plano conferir <ID>`: o que o fechamento vai cobrar do plano, antes do código.** Medido em campo em 22/12/2026: 204 dos 626 impedimentos do `task finalizar` (33%) eram campo do plano, descoberto com o código pronto. As regras saíram do `finalizar` para `conferir-plano.ts`, e os dois usam a mesma função; o fechamento cobra o mesmo de antes. O que a tarefa ainda vai produzir (artefato, teste de contrato, ADR) aparece à parte e não impede apresentar. Com método `tdd` ou `bdd`, lembra de registrar o vermelho antes de implementar.
- **`task autorizar <ID> executar` recusa plano incompleto** e nada grava: a aprovação passa a valer para o plano inteiro. `task iniciar` com plano preenchido, `task criterio`, `task gate`, `task gates` e `passagem` avisam da falta, sem barrar.
- **Qual IA fez cada tarefa: ferramenta, modelo e effort.** Medido em campo em 22/12/2026: 449 de 850 commits não diziam qual IA os fez. Agora `iniciar`, `retomar`, `criterio`, `gate`, `gates`, `autorizar`, `proximo`, `revisar --registrar`, `pausar` e `finalizar` gravam em `autoria`, um período por troca, sem a IA precisar lembrar. A ferramenta sai do ambiente do comando (Claude Code, Codex, Antigravity, Gemini CLI, Cursor, ou `AI_AGENT`); modelo e effort, do registro local da própria sessão no Claude Code e no Codex. Nas outras, o comando pede uma vez e a IA responde com **`task ia <ID> --modelo "..." --effort <nivel>`**, que fica marcado como declarado. Só esses três campos são gravados: nem conta, nem sessão, nem conversa.
- **A autoria aparece onde serve:** `passagem` mostra quem trabalhou e quando, cada recusa em `recusas.jsonl` leva `por`, e o `relatorio-de-campo` ganha a seção A.11, com tarefas e recusas por IA, modelo e effort.
- **`task achado <ID> --classe <1-5> --descricao "..." --destino ... --ref "..."`** grava o achado do núcleo §6 na forma certa, em tarefa ainda aberta.
- **Catálogo de skills e carga sob demanda.** Nenhuma skill sai do pacote. Cada `SKILL.md` ganha uma ficha em `metadata` (`grupo`, `serve-para`, `diferenca`, `carga`), e o `gerar` escreve a skill `catalogo-de-skills` a partir delas, com a diferença entre as parecidas. As 12 de jogos passam a `carga: sob-demanda`: saem da lista das ferramentas e se abrem pelo catálogo. `contexto.skills_sempre_visiveis` traz de volta uma skill ou um grupo inteiro (ex.: `["jogos"]`). Skill do projeto sem ficha continua visível, e o `verificar` avisa sem reprovar.
- **`node mentor.mjs skills [termo]`** mostra o catálogo no terminal.

### Corrigido
- **O fechamento confere a forma inteira do achado.** Conferia só `destino` e `ref`; no `motor_fisica_bolas`, 24 de 30 achados estavam sem `classe` ou `descricao`. Sem a classe, `task puxar` não enxerga premissa refutada. `iniciar`, `criterio`, `gate`, `gates` e `passagem` avisam antes, sem barrar.
- **`task finalizar` não apaga calado o que o git ignora.** O `git worktree remove` protege arquivo não rastreado, mas apaga o ignorado (exportação de engine, medição, `.env`). Agora o fechamento para antes de mudar qualquer coisa e lista o que só existe no worktree, com tamanho. `--descartar-ignorados` apaga mesmo assim e mostra o que foi. Não contam: dependências e caches (`node_modules`, `__pycache__`, pasta com `CACHEDIR.TAG`), `.mentor-saidas`, o que está igual na pasta principal e o que o projeto declara em `versionamento.ignorados_descartaveis`.
- **`task finalizar` de dentro do worktree, no Windows.** A tarefa era integrada e enviada e os arquivos do worktree, apagados, mas o comando saía com erro ("Nao achei um projeto") e deixava a pasta vazia e o ramo: o Windows não apaga a pasta em que um processo está parado, e o próprio mentor estava nela. Agora ele sai da pasta antes. Se outro terminal ou programa ainda a prende, a tarefa fecha sem erro e o comando diz o que sobrou e por quê.
- **Programas rodando de dentro do worktree, no Windows.** O fechamento nunca os encontrava, porque a busca só existia para Linux e macOS. Agora encerra o executável que está na pasta e o interpretador (`node`, `python`...) com arquivo dela. Editor e IDE que só têm a pasta aberta não são encerrados.
- **Limite de tarefas por worktree, no Windows.** Não valia: a mesma pasta, escrita `C:/x` pelo git e `C:\x` pelo sistema, parecia duas.
- **Limpeza depois do envio manual.** Com `fechar_inclui_push: false`, nenhum comando apagava worktree e ramo depois do push. Agora o mesmo `task finalizar`, rodado de novo, confere que o ramo está em `origin` e limpa, com a mesma proteção.

**Ao atualizar:** tarefa aberta com achado sem `classe` ou `descricao` para no fechamento, e a mensagem diz o que falta em cada um; tarefa já concluída não é cobrada. O `gerar` tira as cópias das 12 skills de jogos de `.agents/skills` e `.claude/skills`; a fonte continua em `.mentor/skills`, e cópia editada é preservada. Projeto com `dist/` ignorado e `fechar_inclui_push: true` vai parar no primeiro fechamento até declarar `"ignorados_descartaveis": ["dist"]`.

## [0.19.3] - 2026-12-20

12 habilidades genéricas de desenvolvimento de jogos (`TASK-DOC-001`) e a suíte de testes isolada (`TASK-TEST-001`). Nenhuma lei do pacote muda: `nucleo.md` e `processos/` ficam iguais aos da 0.19.2.

### Adicionado
- **12 habilidades genéricas de desenvolvimento de jogos** (`TASK-DOC-001`), vindas do campo no `motor_fisica_bolas` (TASK-DOC-012 de lá): `diagnostico-de-bugs-em-jogos`, `determinismo-e-replay`, `fisica-de-contato-na-pratica`, `medicao-de-desempenho-em-jogos`, `portar-cena-entre-engines`, `build-e-exportacao-de-jogos`, `pipeline-blender-gltf`, `iluminacao-e-pos-pbr`, `ui-input-e-hud-em-jogos`, `cameras-secundarias-e-render-to-texture`, `nucleo-de-simulacao-compartilhado` e `jogos-na-web-webgpu-webgl`. Cada item tem sintoma, causa real, solução e como provar, com a tarefa de origem. Vão para todo projeto pelo `gerar`; projeto que já tenha uma skill com o mesmo nome em `docs-mentor/skills/` precisa tirar a dele, senão o `gerar` recusa as duas.

### Corrigido
- **Suíte de testes isolada em pasta temporária** (`TASK-TEST-001`, só para quem desenvolve o pacote): cada cenário roda em tmpdir com git próprio, os testes de unidade não gravam mais no `docs/` real nem a posse no `.git` real, e o executor reprova a rodada que mudar algo do repositório ou de `<git-common-dir>/mentor/posse`. `testes/exemplos/` saiu do git (`node testes/executar.ts --manter` preserva os projetos gerados), e o comando `manifesto` mantém o `gerado_em` quando nada mudou.

## [0.19.2] - 2026-12-07

Correção de campo da Onda 2 sobre a 0.19.1 (`TASK-BG-003`). Esta versão aparece no ATENCAO, porque `processos/tarefa.md` muda.

### Corrigido
- **`task revisar` desconta o que veio por merge na pausa** (`TASK-BG-003`, Onda 2 em 06/12/2026). A TASK-CHORE-023 pausou com WIP, trouxe por merge a TASK-CHORE-027 (outro worktree, ainda fora da main) e retomou; a revisão de task, que media só desde o merge-base com a main (TASK-BG-095), atribuiu a ela os arquivos da 027. Agora o escopo usa também o outro pai de cada merge entre `commit_pausa` e `commit_retomada`, e só conta a linha adicionada contra todas as bases; pai que já contém commit da tarefa não entra. Vale para o pacote, o registro e o estado da revisão que o `finalizar` confere. Teste em `testes/correcoes-de-campo-pos-0-18.test.ts`.

## [0.19.1] - 2026-12-07

Correções de campo do motor_fisica_bolas sobre a 0.19.0 (`TASK-BG-001` e `TASK-BG-002`).

### Corrigido
- **`verificar` não examina link citado como código** (`TASK-BG-001`, campo do motor_fisica_bolas em 06/12/2026). Código em linha com crase simples ou dupla, inclusive quebrado em duas linhas, e bloco cercado com ```` ``` ```` ou `~~~` ficam fora do exame de links e de marcadores, pela regra do CommonMark. Um exemplo em crase dupla virava "espaço fora de <>". Teste em `testes/correcoes-de-campo-pos-0-18.test.ts` (A-3b).
- **Atualizar a versão é Light** (`TASK-BG-002`). O `instalar --forcar` sem tarefa em execução e o roteiro de `processos/inicializacao.md` (e o README) deixam de mandar abrir tarefa CHORE: `npm i -D github:thiagoroddev/mentor-agent#vX.Y.Z`, `npx mentor instalar --forcar`, `node mentor.mjs gerar`, `node mentor.mjs verificar` e commit `chore(light): ...`, sem os gates do produto (núcleo §5 e §2). O ATENCAO de leis trocadas continua, e o roteiro manda ler o diff antes do commit. Medido no motor_fisica_bolas: a 0.18.0 como tarefa levou 11 min e 4 recusas do `finalizar`; a 0.19.0 como Light, uns 4 s. Esta versão aparece no ATENCAO, porque `processos/inicializacao.md` muda.

## [0.19.0] - 2026-12-06

Onda 2 da organização da documentação (épico `TASK-CHORE-022`, fatias `TASK-CHORE-023` a `026`) e a suíte completa de volta ao verde (`TASK-CHORE-027`). As correções de campo vêm do motor_fisica_bolas, anotadas em 25/10, 05/12 e 06/12/2026; testes em `testes/correcoes-de-campo-pos-0-18.test.ts` e `testes/mapa-da-documentacao.test.ts`.

### Corrigido
- **Suíte completa verde** (`TASK-CHORE-027`): 10 de 33 cenários falhavam desde a 0.18.0, que passou a exigir a discordância completa no `finalizar`; os cenários e fixtures foram ajustados, sem afrouxar a validação. O gate `--unidade` passava e escondia isso.
- **Vista de referências com caminho difícil.** `referencias.md` põe o destino do link entre `<>` e codifica crase, `%`, `<`, `>` e `|`; o texto usa código em linha que aguenta crase. Caminho com espaço, travessão, parênteses ou crase passa a abrir no GitHub.
- **`verificar` examina link com espaço.** O destino entre `<>` é lido, e destino nu com espaço vira achado ("não abre no GitHub"). Até aqui esses links nem eram examinados, e os quebrados passavam calados.
- **Caminho com acento ou travessão vindo do git.** Revisão de task, escopo do `finalizar`, detecção de retroativa, `pronto-para-merge`, pre-push e laboratório chamam o git com `core.quotepath=false`. Acabam o `ENOENT` do `task revisar --registrar` e o contorno `GIT_CONFIG_COUNT`.
- **`instalar` pela raiz de um projeto instalado** para com código 1 e manda usar `npx mentor instalar --forcar`, em vez de morrer com "src and dest cannot be the same". O roteiro de `processos/inicializacao.md` já diz `npx`.

### Adicionado
- **Revisão de documentação** (`TASK-CHORE-024`, Fatia B): skill `revisao-de-documentacao` com o critério "documentar só o necessário" (o que o código não diz se mantém; o derivável caro fica enxuto e conferido, apontando para a fonte testada; o derivável barato sai). A revisão geral ganhou o passo 5: conferir a documentação no mesmo SHA, com achados `RG-NNN-Axx` na seção "Documentação". Propõe; não edita documento do produto.

- **Mapa da documentação** (`TASK-CHORE-025`, Fatia C): `referencias.json` aceita `pergunta`, o que o documento responde que o código não responde (`ref nova --pergunta "..."`). A vista `referencias.md` ganha a seção "Mapa da documentação" (pergunta → documento); sem nenhuma `pergunta`, a vista sai como antes. Entrada com `sistema: "mapa-da-documentacao"` sem `pergunta` é recusada pelo `ref nova` e vira achado no `verificar` (migre `titulo` → `pergunta`).
- **Dono das pastas** (`processos/inicializacao.md`): a pasta de documentação do produto é do produto, `docs-mentor/` é do processo; não se copia nem se move documento entre elas, registra-se no mapa.

- **Remover o mentor de um projeto** (`TASK-CHORE-026`, Fatia D): roteiro no README, conferido num ensaio de instalar e remover. Cobre o bloco do núcleo no `AGENTS.md`, `CLAUDE.md`/`GEMINI.md`, as cópias de skills do `.mentor-skills.json`, `.gitattributes`, `.gitignore`, `core.hooksPath`, `merge.ours.driver`, o registro de posse em `<git-common-dir>/mentor/` e o que levar para a pasta do produto antes de apagar `docs-mentor/`.

### Alterado
- **Arquivo de trabalho alheio no `finalizar`.** O impedimento de escopo separa o que não é rastreado e sugere `.git/info/exclude` para arquivo local permanente. `--artefatos-locais` aceita também, com motivo, caminho exato não rastreado fora do laboratório que não seja código nem configuração (um `.blend`, por exemplo).

## [0.18.0] - 2026-12-02

Correções de campo do Eu Roteirizo levadas ao repositório em 01/12/2026, sobre a 0.17.0.

### Corrigido
- **Menção negada não classifica a tarefa.** "sem persistência" ou "sem fórmula" deixa de exigir validação manual e Regra 4. Arquivo declarado (`src/storage.ts`, `.tsx`) continua contando.
- **Dossiê mostra a evidência do critério.** "nao se aplica" com comando gravado deixa de sair como não verificado. Sem evidência, continua. Código de saída diferente de zero aparece no fato.
- **Catálogo de casos e discordância** (TASK-DOC-006): `meio_de_validacao.casos` que não é caminho textual vira impedimento nomeando o campo, e a discordância ausente lista as chaves canônicas que faltam.
- **Planilha não é código no pre-push** (TASK-BG-097): `.xlsx`, `.xls`, `.csv` e `.ods` saem da trava de working tree, inclusive quando o git cita o caminho entre aspas.
- **Escopo depois de trazer a main** (TASK-BG-095): finalizar e revisão de task medem a tarefa desde o merge-base com o ramo principal. Código de outra tarefa que entrou no merge deixa de contar como desta.
- **Comando de teste no protótipo** (TASK-RF-112): a sugestão de validação manual no núcleo pede o comando com `--prefix` apontando para o worktree da tarefa.

## [0.17.0] - 2026-10-18

Correções de campo do Eu Roteirizo (`TASK-CHORE-021`): o que o piloto corrigiu no `.mentor/` dele entre 05/10 e 16/10/2026, sobre a 0.16.0, vira versão oficial. Os testes vieram junto em `testes/correcoes-de-campo-0-17.test.ts`.

### Adicionado
- **Revisão de task** (`task revisar <ID> [--registrar <json>]`, TASK-CHORE-050/051/053/065): revisão leve do código da tarefa antes do Portão 2, com lint nas linhas adicionadas, inventário de reuso e habilidades das áreas tocadas. O registro fica preso ao código pelo digest. No perfil estrito, ausente ou vencida impede o `finalizar`; bloqueante a corrigir impede em qualquer perfil.
- **Fechar é integrar** (TASK-CHORE-069/073): com `versionamento.worktree_por_tarefa`, o `task finalizar <ID> --commit "..."` no worktree traz `origin/main` e `main`, fecha, commita, leva à pasta principal, envia se `fechar_inclui_push`, encerra os processos do worktree e apaga worktree e ramo. Merge que não começa para com a mensagem do git.
- **Posse da vaga de execução** (TASK-CHORE-049): reserva por tarefa em `<git-common-dir>/mentor/posse/`, fora do que o git versiona, e comando `posse [listar|migrar|liberar]`.
- **Panorama das tarefas abertas** (TASK-CHORE-070): `iniciar` e `retomar` listam o que está em execução, pausado ou concluído fora da `main` em todos os ramos; com `worktree_por_tarefa`, respeitam `limites.em_execucao_no_repositorio`, `pausadas_no_repositorio` e `pausadas_por_worktree`.
- **Revisão geral do código atual** (TASK-CHORE-061): `processos/revisao-geral.md` e `revisao-geral.ts`; o lembrete conta as concluídas desde o SHA do último `RG-NNN`. Achado `RG-NNN-Axx` resolve como origem de tarefa.
- **Habilidades** `seguranca-privacidade` e `observabilidade-logs` (TASK-CHORE-058); `data-modeling`, `test-design` e `contratos-de-api` ampliadas (TASK-CHORE-057); análise de lacunas de habilidades no planejamento (TASK-CHORE-056); habilidades do projeto em `docs-mentor/skills/`, com gatilho em `revisao_de_task.habilidades` (TASK-CHORE-060).
- **Rascunhos por tipo** (TASK-CHORE-052) e **índice de concluídas** pela data real, com as 100 mais recentes e um arquivo por mês (TASK-CHORE-068).

### Alterado
- **Dever de ponderar tudo** no lugar do dever de contrariar, no núcleo (TASK-CHORE-048).
- **Restrições** (TASK-CHORE-071): o plano não nasce mais com as restrições antigas copiadas; a ADR da pasta que cita a restrição libera a 3ª reconfirmação e o `doctor` mostra qual ADR a resolveu. O modelo de registro de decisão ganhou "Restrições consolidadas".
- **A cadência do lote legado saiu** do `doctor`, do `finalizar` e das vistas (TASK-CHORE-061); `auditar preparar --lote-legado` continua sob pedido.
- **Fatias do mesmo épico ocupam uma vaga só** no limite do repositório, na posse e no panorama.
- **Classificação de dados na revisão** vem de `seguranca.inventario_de_dado_pessoal` do contexto.

### Corrigido
- Contrato entre fatias sem `undefined`, forma do plano no `verificar` e `task gate` em tarefa concluída (TASK-CHORE-044); escopo do `finalizar` pelo merge-base depois de integrar a `main` (TASK-RF-091); `patch registrar` sem entradas duplicadas (TASK-CHORE-062); forma das habilidades declaradas (TASK-CHORE-059).
- Achados ao levar ao pacote: registro de posse por projeto (projeto numa subpasta do repositório dividia a vaga com a raiz); migração automática da posse no primeiro `iniciar`/`retomar` (sem ela, todo projeto recém-atualizado recusava iniciar); diff da revisão de task com `--relative`; artefato local declarado não tira a melhoria do Mentor da dispensa da revisão; `doctor` volta a dizer "versionamento não declarado" com as chaves novas de padrão `false`.

### Testes
- `vitest-local` com testes async, `vi.spyOn`, matchers assimétricos e os que faltavam; cenários atualizados para os comportamentos novos, com `revisarTask` antes de cada `finalizar`.

## [0.16.0] - 2026-10-05

### Adicionado
- **Comando `mentor task desvincular` para fatias de épicos (`TASK-CHORE-020`)**:
  - Novo subcomando CLI `mentor task desvincular <ID> [--mover-para <NOVO-PAI>] --motivo "<justificativa>"` para desamarrar ou transferir fatias sem necessidade de edição manual de arquivos JSON nem perda de governança.
  - **Desvinculação Segura para Tarefa Avulsa**: remove o vínculo com o épico pai (`fatia_de = null`), mantendo a tarefa viva no ciclo (`abertas/`), zerando `plano.composicao` (higiene) e `ordem_motivo`.
  - **Reparentamento entre Épicos (`--mover-para`)**: transfere uma fatia para outro épico vivo. Valida rigorosamente que o destino existe, está vivo (não concluído/cancelado), possui `plano_do_epico` estruturado e não é descendente da tarefa (prevenção determinística de loops/ciclos de dependência). Ao reparentar tarefa já iniciada, reinicia `plano.composicao` com marcadores para obrigar recontextualização no novo épico.
  - **Rastro e Auditoria em Revisões**: exige `--motivo` obrigatório e registra entrada com timestamp em `plano_do_epico.revisoes` no épico de origem e no de destino. Emite aviso de atenção se a fatia desvinculada for a última viva do épico.
  - **Governança de Dependências**: zera `ordem_motivo` e emite alerta caso a tarefa possua `depende_de` apontando para ex-irmãs, permitindo decisão deliberada do operador sem apagar silenciosamente restrições de código reais.
  - **Suíte de Testes e Documentação**: 8 novos testes de unidade em `testes/desvincular-fatia.test.ts` cobrindo todos os cenários de sucesso e recusa; documentação em `.mentor/processos/tarefa.md`.

## [0.15.0] - 2026-10-04

### Adicionado
- **Trabalho Paralelo por Slots e Multi-Agente (Épico PLAN-trabalho-paralelo-por-slots)**:
  - **Protocolo de Slots e Modelo de Atribuição (Fatia A / `TASK-CHORE-015`)**:
    - Novo processo normativo `.mentor/processos/trabalho-paralelo.md` documentando topologia de slots reutilizáveis em Git worktrees (`slot-codex/`, `slot-antigravity/`, `slot-claude/`), isolamento de dependências, integridade de `plano.muda` disjunto e integração serial *First-to-Merge*.
    - Novo modelo operacional `.mentor/modelos/atribuicao-paralela.md` para atribuição exclusiva de tarefas a slots, rastreabilidade e preservação do estudo do Portão 1 em trocas de sessão sem criação de estados artificiais.
    - Padrão de stack `docs/padroes-de-stack/git.md` consolidando boas práticas de worktrees, branches de tarefas e resolução determinística.
  - **Diagnóstico Multi-Worktree no `mentor doctor` (Fatia B / `TASK-CHORE-016`)**:
    - Módulo `.mentor/scripts/worktrees.ts` para descoberta segura de Git worktrees via `git worktree list --porcelain -z` (com suporte a quebras de linha e caminhos com espaços).
    - Verificação de tarefas em execução por worktree e detecção de colisões ou duplicidades sem efeitos colaterais (estritamente somente-leitura).
    - Suíte de testes unitários dedicada em `testes/worktrees-paralelas.test.ts`.
  - **Resolvedor de Gerados com Falhas Verificáveis (Fatia C / `TASK-CHORE-017`)**:
    - `mentor resolver-gerados` atualizado para verificação estrita do índice Git (`git diff --name-only --diff-filter=U`).
    - Encerra com código de saída 1 na presença de qualquer arquivo não resolvido ou falha de parse/fusão 3-way, preservando marcadores de conflito em arquivos externos não gerenciados.
    - Retorna código 0 apenas se o índice estiver 100% limpo, adicionando ao stage exclusivamente as fontes que resolveram com sucesso.
    - Suíte de testes unitários dedicada em `testes/resolvedor-paralelo.test.ts`.
  - **Instruções Coerentes nos Processos Centrais (Fatia D / `TASK-CHORE-018`)**:
    - Alinhamento de `.mentor/processos/planejamento.md` e `.mentor/skills/planejamento/SKILL.md` orientando fatiamento paralelo por padrão, disjunção estrita e alocação por capacidade com modelos intercambiáveis.
    - Alinhamento de `.mentor/processos/tarefa.md` normatizando atribuição exclusiva por slot e handoff de sessão reusando `task pausar` e `task retomar`.
    - Alinhamento de `.mentor/processos/entrega.md` distinguindo lote sequencial local de branches paralelas com integração serial, documentando os limites estritos do `resolver-gerados`.
    - Alinhamento de `.mentor/processos/teste.md` explicitando prova focada por risco no ciclo local vs validação combinada na árvore integrada.
    - Atualização do texto de ajuda do CLI (`task fatiar`) e `README.md`.
  - **Validação Integrada e Consolidação (Fatia E / `TASK-CHORE-019`)**:
    - Novo cenário de teste integrado E2E `testes/cenarios/33-trabalho-paralelo.ts` provando o ciclo completo com repositório temporário, remoto bare, worktrees reais, limite de execução local, First-to-Merge e retenção de código 1 para conflitos externos.
    - Incorporação das suítes de teste de B e C no runner de unidades `testes/cenarios/31-testes-de-unidade.ts` e registro do cenário 33 em `testes/executar.ts`.
- **Habilidades de UI-Design, Test-Design e Caracterização (Fatia H)**:
  - Habilidade `.mentor/skills/ui-design/SKILL.md` expandida para abranger UI existente, inventário de componentes/reuso (`plano.reuso`), distinção rigorosa entre primitivas de design system e componentes de domínio, critérios para novas primitivas (sem abstrações vazias ou componentes para cada `div`), conformidade de controles nativos (`react/forbid-elements`), preservação de comportamento em refatorações e fronteiras de autoridade com habilidades de referências externas (`referencia-para-react`).
  - Habilidade `.mentor/skills/test-design/SKILL.md` expandida com a metodologia de testes de caracterização (*characterization tests*) antes de refatorar código legado/UI, criando uma rede de segurança observável no estado atual antes de tocar no código de produção, além de validação discriminatória de contratos sem acoplamento a detalhes internos de implementação.
  - Suíte de testes unitários dedicada em `testes/ui-e-test-design.test.ts`.
- **Instruções do núcleo e habilidade de planejamento (Fatia F)**:
  - Habilidade canônica `.mentor/skills/planejamento/SKILL.md` orientando a descoberta obrigatória de contexto, consulta de decisões e diretrizes de ADRs (`consistencia-do-projeto`), inventário de reuso, seleção de habilidades de execução, avaliação multidimensional e fatiamento em ondas.
  - Processo metodológico formal `.mentor/processos/planejamento.md` cobrindo o método comum de planejamento em dois níveis (planejamento prévio e individual), ciclo em ondas (*rolling wave planning*), 4 dimensões de complexidade (incerteza, profundidade de raciocínio, acoplamento, validação discriminatória), 5 eixos de classificação/calibração de modelo e effort, preservação integral do estudo humano com memória operacional e regras de replanejamento com diferenças materiais.
  - Atualização de `.mentor/nucleo.md` (§§ 4 e 9) ordenando o carregamento obrigatório da habilidade `planejamento` e de `processos/planejamento.md` em planejamento prévio, individual e replanejamento, antes e independentemente de heurísticas do modelo.
  - Atualização dos processos `.mentor/processos/tarefa.md` e `.mentor/processos/rascunho.md` com referências cruzadas à habilidade e processo de planejamento.
  - Suíte de testes unitários dedicada em `testes/planejamento-skill-e-processo.test.ts`.
- **Consulta derivada de status de planos sem auto-invalidação (Fatia G)**:
  - Novo comando `mentor plano status [<PLANO-ID>] [--json]` para consulta derivada somente-leitura de planos registrados em `docs-mentor/planos.json` (ou `docs/planos.json`).
  - Diagnóstico e integridade de revisão: compara hash SHA-256 vigente contra o hash atual no disco (suportando arquivos isolados e pastas com `README.md`), apontando revisão válida, divergência de revisão ou arquivo ausente.
  - Mapeamento e agregação de fatias/tarefas vinculadas com resumo quantitativo (total, concluídas, em execução, ciclo, reserva, bloqueadas) e status individual de cada tarefa (critérios evidenciados/total, gates declarados, revisao do plano e diagnósticos).
  - Suporte à flag `--json` com emissão estruturada válida para integração contínua e automações.
  - Filtro flexível por ID do plano (com suporte a correspondência case-insensitive) ou caminho de arquivo (`--arquivo`), lançando erro claro se o plano não for encontrado.
  - Garantia de imutabilidade: execução estritamente somente-leitura, sem gerar arquivos ou alterar documentos Markdown normativos, eliminando o risco de auto-invalidação acidental de hashes.
  - Suíte de testes unitários dedicada em `testes/plano-status.test.ts`.
- **Herança seletiva, hashes e revisão incremental (Fatia E)**:
  - Herança normativa seletiva via `documentos_herdados` em `ContratoPlano` e `Plano`: manifesto gerado em `plano_ref.manifesto` contém estritamente o arquivo da fatia e os documentos normativos declarados, sem selecionar o épico inteiro por padrão.
  - Isolamento de invalidação entre fatias: `resolverPlano()` valida apenas os hashes presentes no manifesto; alterações em arquivos não herdados da pasta do épico preservam a validade da revisão.
  - Atualização da assinatura semântica de auditoria (`assinaturaSemanticaDaTarefa` em `revisao-incremental.ts`) contemplando os campos contratuais v2 (`decisoes_aplicaveis`, `reuso`, `habilidades`, `avaliacao`, `documentos_herdados`) e a identidade de `plano_ref`.
  - Contratos e texto normativo no dossiê de auditoria: `contratosDaRevisao` inclui os documentos herdados no manifesto, e o dossiê da revisão recebe seção estruturada com as diretrizes normativas resolvidas.
  - Precedência de vínculo normativo sobre rascunho genérico: em `cmd-auditar.ts` (`motivosDeExclusao`), arquivos sob `docs/rascunhos/` que estejam declarados em `plano.muda` ou no plano vinculado não são descartados como `'nota'`.
  - Suíte de testes unitários dedicada em `testes/heranca-hashes-e-revisao.test.ts`.
- **Compacidade de evidências no JSON e adaptação de consumidores (Fatia D3)**:
  - Evidência de critérios de aceite (`mentor task criterio`) com persistência de log completo em disco sob `docs/.evidencias/logs/<ID>-criterio-<indice>-<timestamp>.log` e registro do ponteiro `log_ref` no JSON da tarefa.
  - O campo `evidencia.saida` no JSON da tarefa passa a armazenar apenas um resumo conciso/diagnóstico (teto compacto de até 10 linhas ou recorte por tamanho), evitando inflar o JSON com milhares de caracteres de saída crua.
  - Suporte a `log_ref` e `resumo` na interface `EvidenciaCriterio` em `tipos.ts` e no esquema `tarefa.json`.
  - Função utilitária `obterLogDeEvidencia(evidencia, raiz)` para resolução e leitura transparente de log a partir de `log_ref`, com fallback seguro para `saida` em tarefas legadas.
  - Suíte de testes unitários dedicada em `testes/compacidade-de-evidencias.test.ts`.
- **Cópia integral do plano, revisões e memória operacional na narrativa (Fatia D2)**:
  - Cópia determinística e integral do Markdown do plano para a narrativa da tarefa (`abertas/<ID>.md`), preservando o estudo técnico de engenharia aprovado com delimitadores discretos (`<!-- mentor:plano:inicio sha256="..." -->` e `<!-- mentor:plano:fim -->`).
  - Idempotência estrita: re-execuções com o mesmo plano não duplicam texto nem alteram seções de desfecho existentes (`## 5. Desfecho e Validação Real`).
  - Suporte a revisões de plano: atualização transparente do bloco delimitado em caso de alteração no hash do plano.
  - Bloco estruturado ```json mentor:memoria``` no Desfecho extraído mecanicamente e sem IA para o campo `tarefa.memoria_operacional` ({ resultado, aprendizados, limites_conhecidos }) no encerramento (`mentor task concluir`/`finalizar`).
  - Exigência do bloco de memória operacional para tarefas versão 2 no `mentor task finalizar`, mantendo retrocompatibilidade total com tarefas legadas.
  - Suíte de testes unitários dedicada em `testes/narrativa-e-memoria.test.ts`.
- **Campos novos nos contratos locais/portáteis e versão de contrato (Fatia D1)**:
  - Suporte a contratos versão 2 com novos campos operacionais: `decisoes_aplicaveis` (diretrizes e ADRs com alcance/exceções ou justificativa de ausência), `reuso` (existentes vs novos com artefato/local/motivo), `habilidades` (competências de planejamento e execução) e `avaliacao` (complexidade, dimensão dominante, justificativa, perfil de modelo e effort).
  - Atualização dos tipos em `tipos.ts` e do esquema em `tarefa.json`.
  - Propagação e preservação de todos os novos campos no `resolverPlano()`, `vincularPlano()`, `iniciar()` e `importarPlano()`, com suporte a contratos acompanhantes (`.contrato.json`).
  - Unificação do comando `mentor task vincular-plano <ID> [<PLANO-ID> | --arquivo <path>]`, permitindo vincular diretamente por identificador registrado no `planos.json`.
  - Validação de integridade referencial para contratos versão 2 (checagem de existência de ADRs citadas e habilidades locais sem origem declarada).
  - Validação de preenchimento dos 4 campos no `finalizar()` para tarefas com contrato versão 2, mantendo total retrocompatibilidade para tarefas legadas.
- **Padronização dos níveis de teste (Nível 1 e Nível 2) e fluxo de fatias em épicos**:
  - Processo de teste (`teste.md`) atualizado com a distinção formal entre testes de Nível 1 (unidade/rápidos, na casa dos segundos, foco no ciclo de tarefas e TDD) e testes de Nível 2 (integração, E2E, cenários completos de pre-push e release).
  - Processo de entrega (`entrega.md`) atualizado formalizando a cadência de épicos: commits locais atômicos por tarefa/fatia validados via gates de Nível 1, consolidando o push remoto no fechamento do épico ou lote estável (onde o pre-push executa a bateria Nível 2).
  - Suporte à flag `--unidade` / `--rapido` em `testes/executar.ts` e configuração do gate `testes` no `contexto.json` para execução ágil no ciclo de tarefas.
- **Gerador da habilidade de consistência e auditoria de ADRs no `mentor verificar`**:
  - Geração determinística da habilidade `consistencia-do-projeto` em `docs-mentor/skills/` (ou `docs/skills/`), sintetizando diretrizes arquiteturais ativas ordenadas por ID, tratando explicitamente ausência total de ADRs e diagnosticando arquivos legados com extração pendente.
  - Integração em `gerarCarregamento()` (`entrada.ts`), sincronizando automaticamente a habilidade do projeto para `.agents/skills/` e `.claude/skills/` com controle de integridade e hashes.
  - Nova família de auditoria `adrs` no `mentor verificar`, conferindo integridade semântica (rejeição de ciclos, identificadores duplicados, referências inexistentes) e detectando drift entre as ADRs em disco e a habilidade gerada.
- **Formato operacional versionado e resolvedor de vigência para Diretrizes de ADRs**:
  - Bloco estruturado opcional `## Diretrizes operacionais` em ADRs com array JSON cercado por ```json mentor:diretrizes```, validado pelo esquema `.mentor/esquemas/diretrizes-adr.json`.
  - Tipos e resolvedor determinístico em `.mentor/scripts/adrs.ts` (`extrairDiretrizesDeTexto`, `carregarDiretrizesDoProjeto`, `calcularVigenciaDiretrizes`) suportando substituição parcial/granular (`substitui`), detecção de ciclos, IDs duplicados e referências inválidas, mantendo ADRs legadas legíveis sem interromper automações.
  - Documentação da convenção em `.mentor/processos/analise-de-impacto.md` e suíte de testes de unidade dedicada em `testes/adrs-formato-e-vigencia.test.ts`.
- Origem configurável de ADRs: projetos consumidores podem declarar `arquitetura.onde_ficam_as_adrs` (ou `convencoes.onde_ficam_as_adrs`) em `contexto.json`. A resolução é feita de forma única em `caminhos().adr`, preservando fallback para `arquitetura/ADR` e rejeitando qualquer caminho ou link simbólico que escape da raiz do projeto.

### Corrigido
- Validação proporcional nas instruções: correções pequenas e portabilidades já comprovadas reutilizam evidência e começam por checagens focadas. Suíte completa exige risco identificado, sinal de regressão ou obrigação do projeto/CI; gates obrigatórios e suas provas são preservados.
- Arquivos de mídia estática deixam de ser classificados como código pelo pre-push. Fontes, testes e configurações continuam sujeitos às verificações de código.
- A chamada manual do pre-push não bloqueia aguardando stdin aberto. O protocolo de refs continua ativo quando o Git chama o hook, quando há redirecionamento de arquivo ou quando o chamador usa `--stdin` ou `MENTOR_HOOKS_STDIN=1`.
- A leitura do status porcelain preserva as posições dos campos ao identificar arquivos modificados.

## [0.14.0] - 2026-10-01

Plano em `PLANO-v0.14.0.md`. Codex, Claude Code e Antigravity passam a carregar o mesmo: o nucleo
vai dentro do `AGENTS.md`, as skills vao por copia para as pastas que cada ferramenta le, e toda
revisao segue o processo do mentor.

### Adicionado
- **Nucleo dentro do `AGENTS.md`**: bloco gerado entre `<!-- mentor:nucleo:inicio -->` e `<!-- mentor:nucleo:fim -->`, no topo do arquivo; o texto fora dos marcadores e' do projeto e nunca e' tocado. O `instalar` insere, o `gerar` atualiza. Marcador duplicado, incompleto ou fora de ordem: recusa sem alterar.
- **Skills por copia gerada** em `.agents/skills/` (Codex e Antigravity) e `.claude/skills/` (Claude Code), das fontes `.mentor/skills/` e `docs-mentor/skills/`. Cada destino guarda `.mentor-skills.json` com o hash de cada copia (caminho e conteudo de todos os arquivos, com fim de linha normalizado). Mesmo nome no pacote e no projeto, pasta que o mentor nao criou, copia editada e registro corrompido nunca sao sobrescritos nem removidos: o comando recusa ou avisa e diz o motivo.
- **`node mentor.mjs entrada migrar`**: leva instalacao antiga ao modelo novo. `CLAUDE.md` ganha `@AGENTS.md` e perde `@.mentor/nucleo.md`; `GEMINI.md` ganha o ponteiro; `AGENTS.md` recebe o bloco; as skills sao copiadas. Linhas do projeto ficam; trechos do modelo antigo que o nucleo ja' cobre sao apontados, nunca apagados. Idempotente.
- **`verificar`, familia carregamento**: bloco divergente do nucleo, marcadores invalidos, `AGENTS.md` acima de 24.000 bytes (limite do Antigravity; aviso a partir de 21.600) e copias de skills ausentes, editadas, divergentes, orfas ou em conflito.
- **Revisao igual nas tres ferramentas**: `AREAS_DE_REVISAO` (`revisao-incremental.ts`) e' a fonte unica de areas, perguntas e guias; a tabela entra gerada em `processos/revisao.md` pelo `manifesto`. Nucleo §9: qualquer pedido de revisao segue o processo e carrega o guia de cada area. Skill `revisao` (catalogo do pacote: 8 skills).
- Nucleo §9: narrativa `*--estudo-humano.md` nao se carrega por padrao. `processos/entrega.md`: com PR exigido, nada de merge local na principal.
- Cenario `32-carregamento-nas-ferramentas.ts`, inclusive um clone sem `gerar` nem script de instalacao.

### Mudado
- `CLAUDE.md` novo = `@AGENTS.md`; `GEMINI.md` novo = ponteiro para o `AGENTS.md`, sem import.
- O `doctor` confere o que cada ferramenta carrega: bloco no `AGENTS.md`, `@AGENTS.md` no `CLAUDE.md`, nucleo importado duas vezes, `GEMINI.md` sem ponteiro e skills fora das pastas das ferramentas.
- Os dois caminhos de instalacao (`mentor.mjs` em `node_modules` e `cmd-pacote.ts`) chamam o mesmo `concluirInstalacao`.
- Teto de `processos/revisao.md`: 8.600 (medido x 1,3).

### Para atualizar
- Depois do `instalar --forcar`, rode `node mentor.mjs entrada migrar` e confira o diff do `CLAUDE.md`, do `GEMINI.md` e do `AGENTS.md`.
- Skill propria que hoje mora em `.agents/skills/` ou `.claude/skills/`: mova para `docs-mentor/skills/` (a fonte) e rode `gerar`. Enquanto estiver la', ela e' pasta alheia e o mentor nao a toca.

---

## [0.13.0] - 2026-10-01

Plano em `PLANO-v0.13.0.md`. Leva ao pacote as 20 correcoes feitas como patch local no piloto entre
15/09 e 30/09/2026 (29 arquivos de `.mentor/`), sobe os tetos que o uso real estourou e fecha cinco
anotacoes simples do relatorio de campo. O carregamento igual entre Codex, Claude Code e Antigravity
fica para a 0.14.0 (`PLANO-v0.14.0.md`).

### Adicionado
- **Revisao incremental por tarefa** (`revisao-incremental.ts`, `cobertura-incremental.ts`): `auditar preparar --tarefa`, `auditar contexto` e `auditar registrar REV-NNN`, com parecer por conteudo, partes nomeadas e cobertura conferida no `finalizar` e no pre-push. O lote antigo segue em `auditar preparar --lote-legado`.
- **Politica de rigor pelo contexto** (`politica-rigor.ts`): `projeto.classificacao` e `rigor.riscos` decidem se REV, validacao manual e gates bloqueiam ou so' avisam. Prototipo pessoal fica enxuto; risco concreto na mudanca mantem os bloqueios.
- **Executor unico de gates** (`executor-gates.ts`): `task gate` e `task gates <ID>` gravam comando, codigo de saida, resumo e log; reutilizam a execucao quando os insumos nao mudaram (`fingerprint.ts`, hash semantico que ignora contagens e lembretes do `contexto.json`). `MENTOR_SEM_CACHE=1` forca a execucao.
- **Patches locais reconhecidos** (`cmd-patches.ts`): `mentor patch registrar <arquivo> --tarefa <ID>` grava o digest da correcao local; o `verificar` aceita o patch registrado e acusa o que mudou alem dele.
- **Planejamento portatil** (`cmd-plano.ts`): `plano registrar`, `plano importar` e `task vincular-plano`; perfil Standard compacto para correcao localizada.
- **Coordenadora de epico fecha pelas fatias**: o `finalizar` reconhece a coordenadora (`plano_do_epico` e fatias diretas) e fecha quando todas estao encerradas, sem exigir gates nem diff proprios.
- **Narrativa de estudo humano**: o `finalizar` exige `## Desfecho` preenchido; a narrativa vira `<ID>--estudo-humano.md` e preserva o plano tecnico integral.
- Nucleo: merito tecnico proporcional ao risco, validacao manual proporcional, sugestoes de teste em prototipo, melhoria do proprio mentor sem REV nem gates do produto.
- Testes: `testes/regressoes-de-campo.test.ts` (as regressoes do piloto, sem reescrita) e `testes/melhorias-0-13.test.ts`, rodados pelo adaptador `testes/vitest-local.ts` no cenario 31.

### Corrigido
- `task iniciar` apagava o plano aprovado de tarefa sem `plano_ref`.
- O pre-push exigia REV quando so' o ref remoto ainda tinha a revisao ligada.
- `pronto-para-merge` confundia tarefa criada com entregue; marca `(plano)` no PR de planejamento.
- `verificar` subia ate' a raiz do disco ao conferir maiusculas; `resolverPlano` lancava `EISDIR` em diretorio.
- `contexto.json` deixou de ser regravado sem mudanca real (`_meta.atualizado_em` e lembretes); o `doctor` e' so' leitura.
- Pre-push tolera commit enviado diferente do HEAD e worktree secundaria; barra arvore suja em codigo.
- **Achados no porte** (presentes no piloto, corrigidos aqui):
  - `task gate --vermelho-dispensado` em gate nunca executado nao gravava nada e dizia que tinha gravado; agora executa, exige verde e grava a dispensa.
  - Arquivo de evidencia vazio e gate de testes que roda sem imprimir nada passavam como `APROVADO`; voltam a ser `INVÁLIDO como gate`. Gate calado por convencao (`tsc --noEmit`, eslint) continua aprovado.
  - O hash dos insumos falhava calado com o projeto numa subpasta do repositorio (monorepo): o `contexto.json` entrava com as contagens e toda contagem nova invalidava o gate.
  - Com o `contexto.json` sempre no diff, toda tarefa (inclusive so' de documentacao) contava para a cadencia da auditoria; agora ele entra quando o `plano.muda` o declara.
  - Os logs dos gates (`docs-mentor/.evidencias/logs/`) entravam no git de quem nao ignorava `logs` por acaso; a pasta ganha `.gitignore` proprio e a auditoria a trata como registro.
  - Voltam a linha "vermelho registrado, agora implemente", o resumo "N gate(s) reprovado(s)" e o codigo de saida na linha de cada gate.
- **Anotacoes simples do relatorio de campo:**
  - `task nova` recusa (e grava a recusa de) origem que nao resolve, com a mesma regra do `puxar`.
  - O teto do dossie da auditoria mede o dossie montado, e o aviso diz o tamanho real.
  - Caminho citado no meio da linha do `plano.muda` conta como declarado.
  - A 3a reconfirmacao de restricao fundadora exige ADR que exista em `docs-mentor/arquitetura/ADR/`, com o ID como palavra inteira e citando a restricao; o `doctor` usa a mesma regra.
  - Documento de planejamento (`docs-mentor/`, `.md`) nao conta como risco de persistencia.

### Mudado
- Tetos (`tetos.json`), medidos no piloto x 1,3: `nucleo.md` 15.100, `processos/tarefa.md` 27.200, `contexto.md` 18.700, narrativas concluidas 56.300.

### Para atualizar
- Escreva `## Desfecho` na narrativa das tarefas abertas antes do `finalizar`.
- Mudar o `contexto.json` (fora das contagens) invalida a evidencia dos gates: rode o gate de novo.
- `auditar preparar` sem flags so' lista os modos; o lote antigo e' `--lote-legado`.
- Excecoes de teto do projeto que o pacote agora cobre podem sair de `docs-mentor/tetos.json`: excecao do projeto vence a regra do pacote, inclusive quando e' menor.

---

## [0.12.0] - 2026-09-14

Plano em `PLANO-MELHORIAS-PENDENTES.md`, a partir de 7 anotações de campo (12/09 a 14/09/2026). Consolida Frentes A a G (v0.11.0 e v0.12.0).

### Adicionado
- **Fatias Independentes e Ordem Explícita (Frente C)**: `task fatiar` gera fatias paralelas por padrão (`depende_de: []`); `--ordem "1>2,1>3"` com `--motivo-ordem "<justificativa>"` para dependências reais de código, com detecção e rejeição estrita de ciclos no grafo. Contratos entre fatias declarados em `contrato_esperado`, `contrato_entregue` e `contrato_entre_fatias`.
- **Governança de Épicos e Revisão de Estratégia (Frente F)**: Épicos contêm `plano_do_epico` (visão, hipótese, sinal de desvio e contrato); a 1ª fatia bloqueia o início se o pai tiver marcadores pendentes. Se uma fatia registrar desvio (`composicao.a_direcao_se_mantem: false`), as fatias irmãs seguintes bloqueiam o início até que a estratégia seja revisada com `--estrategia-revisada --motivo "..."`.
- **Meio de Validação e Evidência Estruturada (Frente D)**: Novo módulo `casos.ts` (`lerCasosDeValidacao`) com suporte a catálogos em JSON, CSV ou Markdown verificando resultados e observações; piso mínimo de 30 caracteres para `--evidencia` substantiva em `task validar`. O `finalizar` valida se artefatos e catálogos declarados existem no disco.
- **Governança de Restrições Fundadoras e ADRs - M3 (Frente G)**: Rastreamento em `restricoes_reavaliadas` com `restricoes.ts`. `mentor doctor` avisa na 2ª reconfirmação; na 3ª reconfirmação (e ao descartar restrição com `reconfirmada: false`), o `finalizar` exige vinculação formal de ADR em `tarefa.adrs`.
- **Fusão Semântica 3-Way de Requisitos (Frente B)**: `mesclarRequisitos3Way` em `cmd-resolver.ts` resolve conflitos concorrentes em `requisitos.json` preservando adições sem perda e combinando tarefas e status; `.gitattributes` protege vistas Markdown com `merge=ours`.
- **Sessões Isoladas e PRs de Planejamento (Frente A)**: PRs marcados com `(plano)` verificam diff de planejamento sem código de produção; `doctor` lista git worktrees ativas.
- **Roteiro de Atualização e Proteção de Forçar (Frente E)**: Proteção em `instalar.mjs --forcar` contra execução com tarefa ativa; roteiro detalhado em `processos/entrega.md` e `README.md`.
- Cenário de testes automatizados `30-governanca-fatiamento-e-concorrencia.ts`.

---

## [0.10.0] - 2026-09-14

Plano em `PLANO-v0.10.0.md`, a partir da TASK-RF-044 e da TASK-BG-022 do piloto.

### Adicionado
- **Sugestao do humano e' hipotese.** `task iniciar` escreve no plano `pedido_original`, `solucao_sugerida` e `alternativas_profissionais` (`{ pratica, pegaria_o_caso, custo }`). O `finalizar` recusa pedido vazio e sugestao com menos de duas alternativas completas. Plano iniciado antes da 0.10.0 nao e' cobrado. O dossie mostra pedido, sugestao e alternativas, e o "ja medido" aponta as tarefas com sugestao.
- **`contexto.laboratorio`** (`laboratorio.ts`): `caminhos`, `saidas`, `chaves` e `artefatos_importaveis`. Contexto antigo sem o bloco vale como nao declarado.
- **Escopo do SPIKE**: com `caminhos` declarados, o `finalizar` recusa codigo mudado fora deles; `--produto-tocado "<motivo>"` (30 caracteres) fecha e grava `produto_tocado_motivo` com os arquivos. Sem `caminhos`, `iniciar` e `finalizar` avisam.
- **`plano.saida_do_laboratorio`** em SPIKE: `relatorio` ou `importavel`; importavel exige teste de contrato que resolve e registrado em `artefatos_importaveis`.
- **`verificar`**: chave sem nome ou dono, com padrao diferente de `desligada`, com `remover_em` ilegivel ou teste que nao resolve; artefato importavel com teste que nao resolve.
- **`doctor`**: chave com `remover_em` vencido, saida do laboratorio rastreada ou fora do `.gitignore`, SPIKE viva sem `caminhos` declarados.
- `processos/laboratorio.md`, carregado pelo nucleo §9 em SPIKE e laboratorio. `processos/tarefa.md` ganha o passo "Entender: o problema, nao a solucao sugerida"; `processos/rascunho.md`, a mesma regra para ideia que chega como solucao. Nucleo §2: sugestao e' hipotese no Portao 1.
- Cenario `29-laboratorio-e-hipotese.ts`. Os cenarios 23 a 25 preenchem os campos novos do plano.

### Para atualizar
- Declare `contexto.laboratorio` antes de retomar um SPIKE: `caminhos: []` se o projeto nao tem laboratorio. Com `caminhos` declarados, spike pausado que mexeu no produto vai precisar de `--produto-tocado` ou de uma tarefa propria para essa parte.

---

## [0.9.0] - 2026-09-13

Plano em `PLANO-v0.9.0.md`. Substitui o item C6 do `PLANO-v0.8.0.md`.

### Mudado
- ⚠️ **WIP pode subir para o remoto.** A regra "apenas commit, nunca push" de `processos/tarefa.md` sai: envio so' para `refs/heads/wip/*` passa sem gates e sem checagem de ID. O proibido passa a ser o merge no ramo principal.
- **O pre-push le os ramos enviados** (entrada padrao do hook, protocolo do git) em vez de olhar o ramo atual: envio ao principal protegido e' barrado de qualquer ramo, e a checagem de ID confere os commits do ramo enviado. Commit que ja' esta' em algum ramo remoto nao e' conferido de novo. Sem entrada (rodado a mao), vale o comportamento anterior.
- **Os gates sairam do arquivo `.githooks/pre-push`** para o `hooks --pre-push`, que os pula no WIP. Hook antigo continua funcionando sem rodar os gates duas vezes, e avisa para reinstalar.
- **`task retomar` recusa quando o ramo principal tem commits que o ramo nao tem** (`--sem-merge` para seguir): merge antes do retomar, nunca rebase.

### Adicionado
- **`mentor pronto-para-merge --titulo "<titulo do PR>"`** (`cmd-merge.ts`): sai 0 so' com toda tarefa do titulo concluida no ramo; PR Light passa; sem ID nem marca, falha. Modelo do job da esteira em `skills/github-ci`, com o titulo por variavel de ambiente (evita injecao de comando).
- `instalar --forcar` regrava o `.githooks/pre-push` gerado pelo mentor (`atualizarHookDoMentor`); hook escrito pelo projeto nao e' tocado.
- `task pausar` sugere `git push -u origin HEAD:wip/<id>`; `doctor` lista os ramos `wip/` do remoto.
- `processos/entrega.md`: secao "Trabalho pausado (WIP)", com o fluxo do WIP ao merge e o aviso de que ramo privado em repositorio publico nao existe.
- Cenario `28-wip-e-merge.ts`, com remoto bare e hook de verdade.

---

## [0.8.1] - 2026-09-13

### Corrigido
- ⚠️ **Checagem de ID do pre-push aceitava qualquer escopo**: `feat(ui): tela nova` subia sem tarefa, enquanto `fix: typo` sem escopo era barrado. Commit que toca codigo agora precisa de `TASK-X-NNN` no titulo ou da marca Light `<tipo>(light): <descricao>`. **Muda comportamento:** escopo livre (`feat(ui):`, `chore(deps):`) em commit de codigo passa a ser barrado; a mensagem de recusa mostra as duas marcas e como reescrever o titulo.

### Adicionado
- **Marca Light** (`ID_DE_TAREFA_NO_TITULO` e `MARCA_LIGHT_NO_TITULO` em `tipos.ts`, usadas pelo hook e pela auditoria). O nucleo §2 passa a nomear a marca, e `processos/entrega.md` descreve o hook.
- O dossie separa **commits marcados Light**, com as linhas que tocaram, dos commits sem ID e sem marca, para o auditor conferir se cabiam na lista fechada do nucleo §5.

---

## [0.8.0] - 2026-09-13

Plano e medicao de campo em `PLANO-v0.8.0.md`.

### Mudado
- **Cadencia de auditoria por tarefas**: `estadoDaCadencia()` e' a fonte unica para `doctor`, `finalizar` e `auditar preparar`. Conta as concluidas fora de lote com diff auditavel; atencao em N, bloqueio em 2N. `cadencia_em_caracteres` sai do esquema e passa a ser ignorado, com aviso no `doctor`.
- **Diff por tarefa**: `diffDaTarefa()` usa os commits com o ID no titulo (squash de PR incluido) ou, sem commit, os arquivos do `plano.muda` alterados desde o `commit_base`. Classifica a tarefa como `codigo`, `sem-diff` ou `atualizacao-do-pacote`.
- **Dossie por tarefa**: cada tarefa traz registro, tabela de arquivos (com o motivo de exclusao) e patch. O `preparar` empacota pelo teto de 120 mil caracteres e deixa o resto para o proximo (`ficaram_para_depois`); so' trunca tarefa que sozinha passa do teto. Commit sem ID de tarefa e trabalho nao commitado fora do lote viram fato, sem conteudo. Fato novo: tarefa que declara codigo e nao tem diff auditavel.
- **Exclusao unica** (`motivosDeExclusao`): registro do mentor, vista gerada, nota, pacote intacto, `linguist-generated` do `.gitattributes` e `ignorar_diff`, igual para arquivo rastreado e nao rastreado.
- **`registrar`** grava `ultima_na_tarefa` com as concluidas que ja' estao em lote; `proxima_em_tarefa` passa a ser `ultima_na_tarefa + cadencia` (era o proximo multiplo).
- **`arvore_hash`**: arvore do codigo sem a pasta de documentos e com nao rastreados (indice temporario + `write-tree`), marcada com `arvore_sem_documentos`. O `finalizar` recusa gate `testes` ou `build` que rodou antes de mudar arquivo rastreado ou declarado.
- **Pre-push**: deixa de rodar os gates (o arquivo do hook ja' roda; rodavam duas vezes), mostra os achados do `verificar` sem barrar, e trata `.mentor/` pelo manifesto.

### Corrigido
- Trava de retroativa acusava tarefa legitima fechada antes do commit: o diff ativo passa a ser o da trava de escopo (arvore de trabalho, nao rastreados, pausas).
- Hook, `finalizar` e auditoria tratavam `.mentor/` de tres jeitos: `arquivoIntactoDoPacote()` e' a regra unica.
- "Tarefa sensivel" definida em tres lugares e sem UI: `sensivel.ts` unifica e reconhece `.tsx`, `.jsx`, `.vue`, `.svelte`, `.css`, `.html`, tela, componente e layout.
- `verificar` acusava `PREENCHER:` citado em `melhorias-do-pacote.md` e entre crases.
- Aviso de normas alteradas nao aparecia pelo `npx mentor instalar --forcar`: `normasQueMudam()` em `instalar.mjs`, chamada pelos dois caminhos, com linhas por arquivo.
- Ajuda de `task criterio` anunciava `--cmd`; os dois nomes valem, e a ajuda diz que o indice comeca em 0.

### Adicionado
- Cenarios `26-auditoria-por-tarefa.ts` e `27-travas-de-fechamento-e-entrega.ts`.

---

## [0.7.0] - 2026-09-13

### Adicionado
- **Hash da Árvore de Trabalho (`arvore_hash`) nos Gates**:
  - Todo registro de gate grava o hash gerado via `git stash create`, fixando criptograficamente o estado exato dos arquivos testados na árvore de trabalho no momento da execução do gate, sem alterar o índice ou o working tree.
- **Anexação de Evidências Externas (`mentor task anexar`)**:
  - Novo comando `mentor task anexar <ID> --url "<url>" [--gate <nome>]` para vincular URLs de runs de CI e PRs de entrega a gates de tarefas, funcionando para tarefas abertas ou já concluídas (atendendo ao processo de entrega contínua).
- **Evidenciação de Critérios de Aceite (`mentor task criterio`)**:
  - Novo comando `mentor task criterio <ID> <indice> [--comando "<cmd>"] [--saida "<texto>"]` para registrar comandos executados e suas saídas verificáveis diretamente nos critérios de aceite do plano da tarefa (`evidencia: { comando, codigo_saida, saida, executado_em }`).
- **Validação Manual Concreta e Travas de Evidência**:
  - A validação manual aprovada registra `codigo_saida: null` para distinguir julgamento humano de código de saída de processo.
  - Exige `--evidencia` substantiva (mínimo de 10 caracteres) descrevendo passos executados e resultado observado tanto em `task validar --aprovado` quanto no atalho `task finalizar --validado-por-humano`.
  - Em tarefas sensíveis (cálculo, algoritmos, persistência, banco ou spikes), dispensar validação (`--dispensado`) exige justificativa substantiva de no mínimo 30 caracteres.
- **Detecção Mecânica de Tarefas Retroativas**:
  - `mentor task finalizar` verifica se os arquivos declarados em `plano.muda` já haviam sido commitados antes do `commit_base` e o diff ativo da tarefa está vazio, bloqueando o fechamento silencioso e exigindo a flag explícita `--retroativa`.
- **Extração Robusta e Agnóstica de Caminhos em `plano.muda`**:
  - Suporte completo a caminhos com kebab-case (sem quebrar no hífen do nome do arquivo), múltiplos caminhos por linha e padrões glob (`*`, `**`), eliminando falsos positivos de arquivos fora de escopo.
- **Exclusão Seletiva de Diff do Pacote e Cadência Justa**:
  - Arquivos de `.mentor/` cujo hash SHA-256 for idêntico ao registrado em `manifesto.json` são excluídos da contagem de cadência (`medirDiffAcumulado`) e do dossiê de auditoria (`dossie`), enquanto arquivos modificados (patches locais) permanecem no diff.
  - O `mentor doctor` apresenta a quebra do diff acumulado por categoria (`código/testes`, `config`, `docs`) nas mensagens de cadência de auditoria.
  - O dossiê de auditoria prioriza arquivos de código e testes antes de configurações e documentações, truncando apenas na fronteira de arquivos com relatório explícito de omissão.
- **Fusão Semântica 3-Way em `resolver-gerados`**:
  - Resolução de conflitos de merge de três vias com base (`:1:`), ours (`:2:`) e theirs (`:3:`) para `contexto.json`, `dividas.json` e `riscos-aceitos.json`, preservando histórico mais recente e resetando lembretes transitórios.
- **Cenário de Teste 25 (`25-auditoria-inteligente-e-validacao-concreta.ts`)**:
  - Cobertura ponta a ponta das 9 regras e comandos introduzidos na v0.7.0.

---

## [0.6.0] - 2026-09-12

### Adicionado
- **Mérito Técnico e Postura Ativa: O Dever de Contrariar**:
  - Novo Princípio 8 em `.mentor/nucleo.md`: a IA parceira tem o dever de contrariar tecnicamente durante o planejamento (Portão 1), apontando problemas de arquitetura, custo de oportunidade e alternativas consolidadas, sem tratar restrições fundadoras como dogmas eternos.
  - Atualização do checklist do Portão 1 no núcleo e no texto de boas-vindas do `mentor instalar` (`AGENTS.md`): o mentor não aprova planos sem mérito técnico, sem nome canônico e sem alternativas avaliadas.
  - Seção 9 em `MELHORIAS.md` formalizando a evolução de auditor de forma procedimental para conselheiro de mérito técnico.
- **Problema Canônico Obrigatório (M2)**:
  - Todo plano de tarefa exige o campo `problema_canonico` preenchido com o nome canônico do problema na literatura de ciência da computação ou engenharia (ex: TSP, VRP, CRDT, LR/GLR parsing), ou expressamente `"sem nome canonico"`. Planos sem o campo ou com marcadores são recusados no fechamento.
- **Seção de Discordância Obrigatória no Plano (M7)**:
  - Todo plano de tarefa agora possui a seção `discordancia` contendo:
    - `o_que_faria_diferente`: alternativas de desenho ou arquitetura consideradas pela IA.
    - `o_que_preocupa`: riscos operacionais, manutenibilidade ou gargalos do plano.
    - `o_que_existe_pronto_80_porcento`: bibliotecas ou ferramentas consolidadas que resolveriam 80% do problema.
    - Aceita formalmente `"Nada a objetar"` / `"Nenhuma conhecida"` quando a IA honestamente concordar com o plano.
- **Estado da Arte e Custo de Oportunidade para Tarefas G/XG (M1 e M8)**:
  - Tarefas com esforço de IA `G` ou `XG` (ou motores proprietários do zero) passam a exigir no plano:
    - `estado_da_arte`: implementações consolidadas de mercado avaliadas, motivo técnico do descarte e o que resta construir caso fossem adotadas.
    - `custo_de_oportunidade`: o que existe pronto (software livre ou serviço), custo estimado, dependências introduzidas e tempo humano/IA substituído pela construção manual.
    - Bloqueio mecânico em `mentor task finalizar` se as seções estiverem ausentes ou incompletas.
- **Três Réguas Obrigatórias para Spikes de Medição (M4)**:
  - Spikes com critérios de aceite de medição/otimização (melhora, ganho, otimização, redução, desempenho, latência) exigem `reguas_de_medicao` contendo: `piso` (baseline trivial a superar), `teto` (ótimo teórico calculado ou benchmark externo) e `padrao` (solução consolidada da indústria ou biblioteca padrão).
- **Bloqueio por Premissa Refutada (M5)**:
  - Se um spike ou tarefa anterior registrar achado de classe 3 ou 4 refutando premissa, `mentor task puxar` bloqueia tarefas dependentes no ciclo, impedindo que a esteira continue construindo sobre hipóteses invalidadas.
  - Desbloqueio explícito com `mentor task puxar <ID> --premissa-reconfirmada --motivo "<justificativa>"`.
- **Prevenção de Reincidência de Spikes Inconclusivos (M6)**:
  - Alerta no `mentor doctor` e bloqueio automático em `mentor task iniciar` ao tentar abrir um terceiro spike consecutivo quando os últimos dois fecharam inconclusivos sem validar premissa.
  - Desbloqueio explícito via `mentor task iniciar <ID> --estrategia-revisada`.
- **Pausa e Retomada de Tarefas com Rastreabilidade de Dependências (`task pausar` e `task retomar`)**:
  - Novo estado de tarefa `'pausada'`, permitindo suspender uma tarefa em execução para liberar o slot de WIP (`em_execucao`) e executar tarefas que surgiram como pré-requisitos urgentes (ex: recursos de UI para avaliação de spike ou correção de bugs de teste).
  - Comando `mentor task pausar <ID> --motivo "..." [--bloqueada-por <IDs>] [--commit]`:
    - Exige working tree limpo no Git (ou realiza auto-commit de WIP com a flag `--commit`, isolando o código).
    - Não exige nem realiza `push`, evitando falhas na esteira de CI/CD com código em progresso.
    - Grava histórico completo em `pausas` (`commit_pausa`, `commit_retomada`, `motivo`, `bloqueada_por`).
  - Comando `mentor task retomar <ID> [--forcar]`:
    - Valida que as tarefas bloqueadoras já foram concluídas ou canceladas antes de reabrir o slot ativo de execução.
  - **Isolamento de Escopo no Git**: o cálculo do diff em `mentor task finalizar` exclui automaticamente os intervalos em que a tarefa esteve pausada, evitando que arquivos modificados pelas tarefas intermediárias gerem falsos positivos de arquivos fora de escopo (`AUD-001-B05`).
  - Diagnóstico inteligente no `mentor doctor` alertando quando todas as tarefas bloqueadoras de uma tarefa pausada foram concluídas, orientando a retomada.
  - Exibição de indicador `[PAUSADA]` e bloqueadores no `backlog.md`.
- **Cenário de Teste 23 (`23-merito-tecnico-e-discordancia.ts`)**: Cobertura ponta a ponta de todas as regras de mérito técnico, réguas de spike, estado da arte, bloqueio por refutação e reincidência de spikes inconclusivos.
- **Cenário de Teste 24 (`24-pausa-e-retomada-de-tarefas.ts`)**: Cobertura ponta a ponta de pausa com auto-commit, liberação de WIP, execução de tarefas intermediárias, isolamento de diff e retomada.

---

## [0.5.0] - 2026-09-12

### Adicionado
- **Cadência Híbrida de Auditoria por Volume de Diff (`cadencia_em_caracteres`)**:
  - Novo parâmetro de auditoria em `contexto.json` (padrão: 80.000 caracteres) que monitora o acúmulo real de alterações git somando arquivos rastreados e não rastreados (`git ls-files --others`).
  - O `cmd-tarefa.ts` ao finalizar uma tarefa e o `cmd-doctor.ts` agora disparam alerta de auditoria necessária quando o número de tarefas OU o volume de diff acumulado atinge o limite configurado (com bloqueio severo no doctor a 1.5x o teto).
  - Prevenção ativa de truncamento em dossiês de auditoria (evita o cenário crítico de truncamento de 91% do diff detectado em auditorias reais como `AUD-001`).
- **Disciplina Ativa de Validação Manual**:
  - Taxonomia clara em `processos/tarefa.md` dividindo o que é estritamente obrigatório de validação manual humana (UI/Visual/UX, Persistência e Esquemas de dados, Fórmulas/Cálculos algorítmicos e spikes) versus o que é dispensável (refatores internos, tipos puros, correções de documentação e chores).
  - Postura ativa obrigatória da IA antes do Gate 2 e Gate 3: a IA deve formular um roteiro conciso de teste manual com passos, dados e resultado esperado antes de submeter a tarefa para encerramento ou solicitar autorização de push.
  - Trava mecânica na CLI (`mentor task finalizar`): bloqueia a finalização com erro explícito se houver validação manual pendente (`validacao === 'pendente'`) ou gate `validacao_manual` marcado como `NÃO EXECUTADO` sem justificativa.
  - Suporte às flags `--validado-por-humano` e `--validacao-dispensada --motivo "<justificativa>"` diretamente no comando `mentor task finalizar`, além de `--evidencia "<texto>"` no comando `mentor task validar`.
- **Prevenção Mecânica de Arquivos Fantasma (Disciplina de Escopo)**:
  - `mentor task finalizar` inspeciona arquivos alterados e novos arquivos criados (`git diff` + `git ls-files --others`) comparando-os contra os caminhos declarados em `plano.muda`. Bloqueia o fechamento da tarefa se arquivos de código forem tocados fora do escopo planejado (bloqueando desvios como `AUD-001-B05`).
- **Defesa no Dossiê de Auditoria e Resolução da Regra 4**:
  - O `cmd-auditar.ts` agora expõe a saída/evidência registrada no gate `validacao_manual` na tabela de gates do dossiê.
  - Verificação mecânica da Regra 4 (persistência/esquema e cálculos) no dossiê de auditoria reconhece explicitamente aprovação humana documentada em tarefas marcadas como `validado_por_humano` ou com evidência registrada.
- **Cenário de Teste 22**: Cobertura ponta a ponta em `testes/cenarios/22-cadencia-diff-e-validacao-manual.ts` validando cadência por diff em caracteres, trava de arquivos fantasma, bloqueio de validação manual pendente e aprovação com evidência.

---

## [0.4.0] - 2026-09-11

### Adicionado
- **Disciplina de Escopo Determinística**: `task nova --tipo RF|RN|RNF` exige obrigatoriamente `--requisitos <ID>` (ou inferido via `--origem`) ou `--sem-requisito --motivo "<justificativa>"`, impedindo que funcionalidades e regras de negócio sejam implementadas sem vínculo ao catálogo de requisitos.
- **Dispensa de Vermelho com Prova por Mutação**: Suporte a `--vermelho-dispensado --motivo "<mutacao>"` no gate `testes`, permitindo fechar tarefas em TDD sem teste vermelho prévio desde que haja prova por mutação registrada.
- **Dossiê de Auditoria com Defesa Preservada**: `cmd-auditar.ts` exibe a dispensa de vermelho e sua justificativa técnica na tabela de gates do dossiê, e inclui alerta nos fatos mecânicos para que o auditor verifique a prova por mutação.
- **Alocação de IDs Multi-Branch no Git**: `proximoIdDeTarefa` e `proximoIdDeRequisito` consultam todo o histórico e todas as refs Git (`refs/heads/*`, `refs/remotes/*`), garantindo IDs monotônicos crescentes mesmo com desenvolvimento paralelo em múltiplas branches.
- **Doctor Concorrência**: O `doctor` agora detecta e alerta sobre tarefas concluídas existentes em branches irmãs mas ainda não integradas na branch principal ou HEAD.
- **Pre-Push Hook com Proteções Operacionais**: Hook em `.githooks/pre-push` verifica se o projeto exige PR e bloqueia push direto no ramo principal, além de barrar commits em arquivos de código de produção que não contenham `<tipo>(<ID>): <descrição>`.
- **Fusão Semântica e Concorrência de Arquivos Gerados**: Comando `mentor resolver-gerados` para mesclagem semântica de `contexto.json` (preservando respostas humanas em portões V/C/0 e metas ISO 25010), regeneração limpa de markdowns derivados e união determinística de `recusas.jsonl`.
- **Migração de `recusas.jsonl` com `merge=union`**: Transição do arquivo de recusas para JSON Lines com configuração automática de `.gitattributes` para evitar conflitos de merge.
- **Cenário de Teste 21**: Cobertura integrada para concorrência Git, branches irmãs, dispensas e hooks (`21-concorrencia-git-e-dispensas.ts`).

---

## [0.3.1] - 2026-09-08

### Adicionado
- **Evidência Externa em Gates**: Suporte à flag `--arquivo <caminho>` e opcional `--codigo-saida <n>` no comando `task gate <ID> <gate>`, permitindo registrar saídas de comandos executados fora do ambiente direto do agente.
- **Tolerância a UTF-16 e BOM**: Leitura resiliente em `lerTexto` para arquivos codificados em UTF-16LE com BOM (comuns em redirecionamentos do PowerShell `*>`), UTF-16BE e UTF-8 com BOM.
- **Guia Operacional de CI na Skill `github-ci`**: Seção 7 com troubleshooting prático para latência do GitHub Actions, isolamento de falhas de `npm audit`, contorno de erro 403 em logs e fila de PRs do Dependabot sob Branch Protection.
- **Cenário de Teste 20**: Cobertura ponta a ponta para evidências externas e leitura UTF-16 (`20-evidencia-externa-e-narrativa.ts`).

### Modificado
- **Teto da Narrativa de Conclusão Expandido (10.000 caracteres)**: O limite de `docs-mentor/tarefas/concluidas/*.md` foi elevado de 2.400 para 10.000 caracteres no `tetos.json` e em `processos/tarefa.md`. O markdown destina-se ao aprendizado humano e histórico técnico detalhado (armadilhas, bugs sutis, testes manuais); agentes de IA que precisarem apenas do resumo operacional consomem o `.json` estruturado da tarefa.
- **Narrativa Técnica de Tarefa**: Processo de fechamento em `processos/tarefa.md` agora exige expressamente armadilhas técnicas e aprendizados reais de testes manuais (cache, portas, persistência, UX), barrando resumos protocolares rasos.
- **Orientação em Requisitos Vazios**: O `doctor` agora orienta ações recuperáveis para projetos legados (`"nenhum requisito registrado: se migrou projeto legado, preencha docs-mentor/requisitos/requisitos.json..."`).
- **Rotas de Plataforma no `doctor`**: O diagnóstico de configurações de plataforma não declaradas agora indica as seções correspondentes no GitHub (*Settings > Branches / Code security; veja .mentor/skills/github-ci/*).

---

## [0.3.0] - 2026-09-02

### Adicionado
- **Postura Ativa da IA**: Em inícios de sessão ("olá" ou sem tarefa ativa), o mentor diagnostica o estado do projeto e sugere os próximos passos operacionais numerados (`AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `nucleo.md`).
- **Roteiro Canônico para Legados**: Proibição expressa de entrevistas do zero quando houver código e documentação pré-existente (`inicializacao.md`).
- **Gaveta de Rascunhos**: Criação estruturada de `docs-mentor/rascunhos/` no `init` com liberdade total de subpastas (`comercial/`, `pesquisas/`, `prototipos/`) e `LEIA-ME.md`.
- **CLI de Requisitos**: Comandos determinísticos `mentor req nova` e `mentor req listar` para Requisitos Funcionais (`RF`), Regras de Negócio (`RN`) e Requisitos Não-Funcionais (`RNF`).
- **Rastreabilidade Bidirecional**: Cruzamento automático entre tarefas abertas e requisitos em `pendentes.md`.
- **Mapa de Referências**: Geração automática de `docs-mentor/referencias.md` como central de links para documentos e protótipos do projeto.
- **Catálogo de 7 Skills Nativas de Apoio (`.mentor/skills/`)**:
  - `github-ci`: Esteira de CI via GitHub Actions (`quality.yml`), Dependabot (`dependabot.yml`), Dependency Review em PRs, `SECURITY.md`, Private Vulnerability Reporting, Secret Scanning + Push Protection e CodeQL (`codeql.yml`), com matriz comparativa público vs privado.
  - `contratos-de-api`: API Design-First com schemas tipados (Zod/TypeScript) e mocks determinísticos para desenvolvimento paralelo de Frontend e Backend.
  - `ui-design`: Decomposição de designs e prints do Figma em árvore de componentes e especificação obrigatória dos 4 estados de UI (*Vazio, Carregando, Erro, Sucesso*).
  - `mermaid`: Padrões sintáticos seguros para diagramas em rascunhos (Flowchart, Sequence, State, ERD, C4).
  - `test-design`: Engenharia de testes, TDD na prática com estrutura AAA e estratégias de dublês de teste desacoplados de implementação interna.
  - `data-modeling`: Modelagem relacional e NoSQL, indexação estratégica e padrão *Expand and Contract* para migrações sem downtime.
  - `spike-e-investigacao`: Roteiro estruturado para tarefas `SPIKE` com timebox e depuração científica com testes de reprodução determinísticos.
- **Extensibilidade de Skills**: Gaveta `docs-mentor/skills/` criada no `init` para habilidades customizadas do projeto que sobrevivem a atualizações.
- **Tipo de Tarefa `SPIKE`**: Adicionado à lista de tipos válidos em `tarefa.md`.

### Modificado
- **Robustez de Gates**: Timeout de 120 segundos para todas as execuções de comandos externos (`cmd-tarefa.ts`, `cmd-gates.ts`, `cmd-lancamento.ts`).
- **Validação de Evidência**: Comandos de gate que retornam código 0 sem saída de texto são automaticamente rotulados como `INVÁLIDO como gate`.
- **Identificação de Absorção**: Tarefas absorvidas são gravadas com o sufixo `<data>--<ID>--ABSORVIDA.json`.
- **Isolamento de Logs**: Diretório `.mentor-saidas/` adicionado automaticamente ao `.gitignore` no `init` e `instalar`.
- **Anotações sobre o Pacote**: Destino canônico unificado em `docs-mentor/melhorias-do-pacote.md`, mantendo compatibilidade de leitura com anotações legadas em `.mentor/`.

---

## [0.2.2] - 2026-09-01

### Adicionado
- Comando `mentor anotar --sobre [projeto|pacote]` para anotações rápidas durante conversas.
- Testes de cenário para rascunhos, offsets de ID e integridade referencial.

### Modificado
- Validação estrita de tetos em caracteres (tolerância de 10% com suporte a exceções por glob no `tetos.json`).
- Resolução de caminhos no relatório de campo para evitar confusão entre versão do aplicativo e versão do mentor.

---

## [0.2.0] - 2026-08-30

### Adicionado
- Migração automática da pasta de administração de `docs/` para `docs-mentor/` via `mentor instalar --forcar --migrar-docs`.
- Manifesto de integridade (`manifesto.json`) com hash sha256 de todos os arquivos do pacote `.mentor/`.
- Proteção automática para analisadores de código (`.eslintignore`, `biome.json`, etc.) ignorando `.mentor/`.

---

## [0.1.0] - 2026-08-25

### Adicionado
- Primeira versão estável com ciclo de vida de tarefas (`abertas/`, `concluidas/`).
- Gates de qualidade declarados em `contexto.json` (Tipos, Lint, Testes, Build).
- Comandos CLI essenciais: `init`, `task`, `verificar`, `doctor`, `auditar`, `regras` e `relatorio-de-campo`.
