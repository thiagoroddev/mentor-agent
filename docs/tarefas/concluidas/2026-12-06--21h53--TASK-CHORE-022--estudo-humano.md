# TASK-CHORE-022 · Onda 2 da organizacao da documentacao: revisao de documentacao, mapa pergunta-documento, correcoes de campo e desinstalar

Plano de referencia: docs/rascunhos/planejamentos/2026-12-06--onda-2-documentacao
<!-- mentor:plano:inicio sha256="cca009dc5dd258fdff3d2b2348ab2909b58978f9cd8131aa93c226de23950192" -->

# Épico: Onda 2 da organização da documentação

Planejamento prévio pedido em 06/12/2026, a partir da Onda 1 feita no `motor_fisica_bolas` (commit
`e32d757`, TASK-DOC-006 daquele projeto). Objetivo: a IA gastar menos tokens procurando documentação
espalhada e confiar só na documentação que o código confirma.

Este repositório usa `docs/` como raiz administrativa (legado); projetos consumidores usam `docs-mentor/`.

## Problema de fundo

1. **Documento que o código desmente não tem quem confira.** A revisão geral (`processos/revisao-geral.md`)
   inclui "documentos vigentes" no inventário, mas nenhum passo os confere contra o código. Caso real: o README
   do `motor_fisica_bolas` listava teclas do modo sorteio que `src/sorteio/atalhos.rs` (catálogo testado) já
   desmentia. A revisão de task também não pega: o modo leve exclui documentação de produto
   (`skills/revisao/SKILL.md`).
2. **Falta critério escrito para "documentar só o necessário".** O princípio está no núcleo (§3.2), e a análise
   está em `ANALISE-DOCUMENTACAO.md`, mas nenhuma habilidade transforma isso em passos aplicáveis.
3. **O mapa "pergunta → documento" existe só por convenção.** O motor usa `referencias.json` com `titulo` como
   pergunta e `sistema: mapa-da-documentacao`. O pacote não conhece a convenção, e a vista gerada quebra com
   caminho que tem espaço, parêntese ou crase.
4. **Defeitos de campo** anotados em `motor_fisica_bolas/docs-mentor/melhorias-do-pacote.md` (25/10, 05/12 e 06/12).
5. **Não há saída documentada.** Remover o mentor de um projeto exige saber tudo o que o `instalar` tocou.

## Evidências da descoberta (código atual, v0.18.0)

| Achado | Onde |
|---|---|
| Vista de referências monta `[\`onde\`](../onde)` sem `<>` e sem tratar crase | `.mentor/scripts/vistas.ts:386-389` |
| **Gate que não checa** (núcleo §6.5): o `verificar` usa `\(([^)\s]+)\)`, então link com espaço ou `)` no destino nem é examinado. Os links quebrados do motor passaram calados | `.mentor/scripts/cmd-verificar.ts:120` |
| `verificar` já barra referência cujo `onde` não existe | `.mentor/scripts/cmd-verificar.ts:219-231` |
| `git()` da revisão de task sem `core.quotepath=false` (reproduzido: `"docs/2 \342\200\224 S\303\255ntese/a b.md"`) | `.mentor/scripts/cmd-revisar.ts:63-64` |
| Escopo do `finalizar` sem `core.quotepath=false` | `.mentor/scripts/cmd-tarefa.ts:1620, 1631, 1642, 1650, 1723` |
| Mesma classe em outros pontos que leem caminhos | `cmd-auditar.ts:214`, `cmd-merge.ts:51`, `cmd-hooks.ts:258, 349`, `laboratorio.ts:96` |
| `node mentor.mjs instalar --forcar` na raiz: `origem` = raiz do projeto = `destino`, e o `cpSync` falha | `.mentor/scripts/cmd-pacote.ts:123, 141`; roteiro em `.mentor/processos/inicializacao.md:70` (o README já diz `npx mentor instalar --forcar`) |
| `--artefatos-locais` só aceita dados (`.csv`, `.json`, imagem...) dentro do laboratório | `.mentor/scripts/cmd-tarefa.ts:66-77` |
| Tetos de texto: `processos/*.md` 4.800 (+10%). `revisao-geral.md` tem 3.924, `inicializacao.md` 4.477; `revisao.md` tem 8.305 de 8.600 | `.mentor/tetos.json` |
| O que o `instalar` toca: `.mentor/`, `mentor.mjs`, bloco no `AGENTS.md`, `CLAUDE.md`/`GEMINI.md`, cópias em `.agents/skills/` e `.claude/skills/`, `.githooks/pre-push`, regras no `.gitattributes`, linha no `.gitignore`, `git config merge.ours.driver`, `docs-mentor/` | `.mentor/scripts/instalar.mjs:235-292, 409-499, 775-823`, `cmd-hooks.ts` |
| Nenhuma ADR neste repositório | `docs/` sem `arquitetura/` |

## Alternativas consideradas

| Para | Alternativa | Por que não |
|---|---|---|
| Detectar documento desatualizado | Checagem automática de deriva (doctest, extrair `--help` no CI) | Depende da stack de cada projeto. A habilidade **recomenda** isso ao projeto (apontar para catálogo testado, tabela tirada do `--help`) em vez de o pacote tentar fazer |
| Checar links | `lychee` / `markdown-link-check` | Dependência nova para o que `verificar` já faz; basta ele aceitar `<destino>` e espaço |
| Mapa pergunta → documento | `responde:` no frontmatter de cada documento do produto | Põe metadado do mentor dentro do produto e cria dependência na desinstalação |
| Mapa pergunta → documento | `mapa.json` separado | Duplica `referencias.json`, que já tem `id`, `onde` e vista gerada |
| Critério de documentação | Seção nova na skill `revisao` | Mistura revisão de mudança com revisão do acervo; gatilhos diferentes. `revisao` já tem 4.399 caracteres |
| Desinstalar | Comando `mentor desinstalar` | Pedido foi documentar; comando entra só se o roteiro manual mostrar risco de erro |

## Decisões propostas (precisam do seu sim)

- **D1 · Juntar as candidatas 1 e 2 numa fatia (B).** O passo da revisão geral sem a habilidade fica vazio, e a
  habilidade sem o passo fica sem gatilho. Como `revisao-geral.md` tem pouca margem de teto, o passo fica curto e
  aponta para a habilidade, onde mora o critério.
- **D2 · Não mexer na tabela de áreas de `revisao.md`.** A tabela é gerada de `AREAS_DE_REVISAO` e decide o que a
  revisão de **task** carrega pelos caminhos tocados; uma área "documentação" dispararia em toda tarefa que mexe
  num `.md` e contradiz o modo leve. O arquivo também está a 295 caracteres do teto.
- **D3 · `pergunta` é campo opcional em `referencias.json`.** Entrada com `pergunta` entra no mapa; sem ela,
  continua referência externa (compatível com o que existe). O `verificar` exige `pergunta` só na entrada com
  `sistema: "mapa-da-documentacao"`, para o motor ser avisado da migração sem quebrar referências antigas.
- **D4 · Arquivos alheios no `finalizar` (defeito d).** Recomendo: (1) a mensagem de escopo passa a separar
  não rastreados e sugerir `.git/info/exclude` para arquivo local permanente (o `.blend` é isso), e (2)
  `--artefatos-locais` passa a aceitar caminho exato não rastreado **fora** do laboratório quando não é código
  nem configuração, com motivo obrigatório. Alternativa mínima: só (1).
- **D5 · Correções de campo primeiro (A).** São pequenas, já têm causa demonstrada, e a (a) e a (b) atrapalham
  agora o uso no motor, justo na pasta de documentação com travessão e acento.

## Fatias

| Fatia | Entrega | Carga | Estudo |
|---|---|---|---|
| A | Correções de campo: vista e verificação de links, escape octal do git, instalar pela raiz, arquivos alheios no `finalizar` | M | [Fatia A](fatias/fatia-a-correcoes-de-campo.md) |
| B | Revisão de documentação: habilidade `revisao-de-documentacao` e passo na revisão geral | M | [Fatia B](fatias/fatia-b-revisao-de-documentacao.md) |
| C | Mapa pergunta → documento em `referencias.json` e regra de dono das pastas | G | [Fatia C](fatias/fatia-c-mapa-e-dono-das-pastas.md) |
| D | Desinstalar documentado | P | [Fatia D](fatias/fatia-d-desinstalar.md) |

```mermaid
flowchart LR
    A[A: correções de campo] --> C[C: mapa e dono das pastas]
    B[B: revisão de documentação] --> C
    C --> D[D: desinstalar]
```

A antes de C porque as duas mexem em `gerarReferenciasMd` e em `links()`. B antes de C porque a habilidade cita o
mapa e a regra de dono; C só acrescenta as linhas. D depois de C porque o roteiro de saída cita o que C decidir
sobre `docs-mentor/` × pasta do produto. A e B não dividem arquivo e podem correr em paralelo se você quiser.

## Validação comum

Cada fatia roda os gates declarados por `node mentor.mjs task gates <ID>` (tipos: `npx tsc --noEmit`; testes:
`node testes/executar.ts --unidade`) e, antes do Portão 2, `npm run verify` (manifesto + tipos + suíte completa),
porque toda fatia altera arquivo de `.mentor/` e portanto o manifesto. Teste novo usa o harness
`testes/vitest-local.ts`, pasta temporária e repositório git local; nada de teste que só procura frase nova
em Markdown. `node mentor.mjs verificar` não pode ganhar achado novo.

Cada fatia acrescenta sua linha em `CHANGELOG.md` sob `[Não publicado]`. A publicação (v0.19.0, tag e push) é um
ato à parte depois da última fatia, com Portão 3 próprio.

## Avaliação

| | Planejamento | Execução |
|---|---|---|
| Tamanho | M | A: M · B: M · C: G · D: P |
| Complexidade | Moderada (incerteza no critério da habilidade) | A: Moderada (acoplamento com salvaguardas) · B: Moderada (incerteza) · C: Moderada (acoplamento: esquema, vista, verificar) · D: Baixa |
| Perfil / effort | geral / médio | A, B, C: geral / médio · D: econômico / baixo |

## Proporcionalidade

Pediram: revisão de documentação ligada à revisão geral, critério enxuto, mapa conferido, defeitos de campo e
saída documentada. Proponho uma habilidade nova, um campo opcional, um parágrafo de processo, uma seção do README e
correções pontuais. Nenhum comando novo, nenhuma dependência, nenhuma mudança no núcleo além de, se couber, a
palavra "documentação" na linha de habilidades do §9. É do tamanho do pedido porque cada artefato novo responde a
um caso observado no motor.

## Fora do escopo

- Núcleo continua embutido no `AGENTS.md` (`instalar.mjs:317-320`); nada de `MENTOR-AGENT.md` sem teste de campo novo.
- Migrar o `referencias.json` do motor para `pergunta`: é tarefa daquele projeto, depois da v0.19.0.
- Conflito teto × preservação integral do plano (entrada de 25/10/26 17:43): defeito real, outro tema; fica
  como candidato a rascunho próprio.
- Escopo do `task revisar` contando arquivos de outras tarefas durante pausas (25/10/26 16:45): conferir se a
  correção de merge-base da 0.18.0 cobriu; se não, entra em A como achado, não como escopo silencioso.
- Caminho com aspas, barra invertida ou quebra de linha (o git cita mesmo com `quotepath=false`; só `-z`
  resolve): não visto em campo.

## Estado e autorização

Entregue nesta etapa: este rascunho. Nenhuma tarefa criada, nada registrado em `docs/planos.json`, nenhum
commit. Depois do seu sim: registrar o plano (`node mentor.mjs plano registrar`), criar a tarefa de cada fatia
na vez dela, refinar o estudo da fatia (contrato portátil incluído) e apresentar no Portão 1 dela. Cada fatia
para no Portão 2.

<!-- mentor:plano:fim -->

## Desfecho e Validação Real

**Como as fatias compuseram o épico.** As quatro fatias foram concluídas, na ordem do grafo e cada uma no seu
Portão 2:

- **TASK-CHORE-023 (A, `c34537d`)**: correções de campo do motor_fisica_bolas. A vista de referências passou a
  pôr o destino do link entre `<>`, e o `verificar` passou a examinar link com espaço; até então esses links não
  eram examinados, o que caía no núcleo §6.5 (gate que não checa). O git é chamado com `core.quotepath=false` em
  11 pontos. O `instalar` pela raiz para e aponta o `npx`, e o `--artefatos-locais` passou a aceitar arquivo de
  trabalho fora do laboratório. Entrega o contrato que a C usa.
- **TASK-CHORE-024 (B, `53956ab`)**: skill `revisao-de-documentacao` e passo 5 da revisão geral. O ensaio no motor
  (`3ebbf7d`) achou as três teclas do sorteio que o README desmentia, a lacuna dos modos `--falta` e `--biomecanica`
  e quatro links `file:///` que a Onda 1 não tinha pegado.
- **TASK-CHORE-025 (C, `4c7787d`)**: campo `pergunta` em `referencias.json`, seção "Mapa da documentacao" na vista,
  regra no `verificar` e no `ref nova`, e a regra de dono das pastas em `processos/inicializacao.md`.
- **TASK-CHORE-026 (D, `fcfc8b7`)**: roteiro "Remover o mentor de um projeto" no README, conferido em dois ensaios
  de instalar e remover.

**Desvio de percurso.** A suíte completa já estava vermelha na v0.18.0: 10 de 33 cenários, por causa da validação
de discordância da 0.18.0. Por ordem do mantenedor, a 023 foi pausada (WIP `9f1b9cc`), a TASK-CHORE-027 consertou
os cenários no ramo dela (`e8e0a3f`) e o merge local (`65fd472`) trouxe a correção antes de a 023 fechar. Desde
então, `npm run verify` sai 0 com 33 de 33 cenários em cada fatia.

**Hipótese do épico.** Confirmada no ensaio da Fatia B: o passo curto na revisão geral, apontando para uma skill
de critério enxuto, achou a divergência real sem propor documentar o que é barato de derivar. O sinal de desvio
não apareceu.

**Fica para depois, fora deste épico.**
- Publicar a v0.19.0: versão, CHANGELOG, tag e push.
- No motor_fisica_bolas: atualizar o pacote e migrar `titulo` → `pergunta` nas 10 entradas `MAPA-*`.
- Fazer a revisão de task descontar as pausas, como o `finalizar` já faz: recomendação com destino tarefa,
  registrada na 023.
- Revisão geral pendente (26 tarefas concluídas sem uma).

```json mentor:memoria
{
  "resultado": "Onda 2 entregue em quatro fatias: correcoes de campo, revisao de documentacao na revisao geral, mapa pergunta-documento com dono das pastas e roteiro de remocao, com a suite completa de volta ao verde pela TASK-CHORE-027.",
  "aprendizados": [
    "Suite completa vermelha escondida atras do gate --unidade so aparece quando alguem roda npm run verify; vale rodar no inicio do epico.",
    "Pausar uma fatia para outra tarefa usar a vaga exige commit WIP; o merge depois traz exemplos regenerados para o escopo da pausa."
  ],
  "limites_conhecidos": [
    "Nao publicado: v0.19.0, tag e push dependem de autorizacao.",
    "Revisao de task ainda nao desconta pausas."
  ]
}
```
