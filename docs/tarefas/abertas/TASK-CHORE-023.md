# TASK-CHORE-023 · Fatia A: correcoes de campo do motor_fisica_bolas (links da vista, escape octal do git, instalar pela raiz, arquivos alheios no finalizar)

Plano de referencia: docs/rascunhos/planejamentos/2026-12-06--onda-2-documentacao/fatias/fatia-a-correcoes-de-campo.md
<!-- mentor:plano:inicio sha256="1b574cb58eaed55723807d2454805d8e19a4f6304de78d1627b43ea3a0535899" -->

# Fatia A: correções de campo do motor_fisica_bolas

Primeira da onda, detalhada para execução. Carga M, complexidade moderada (acoplamento com as salvaguardas do
`finalizar` e do `verificar`), perfil geral, effort médio. Área de revisão: integridade das salvaguardas
(`guia/04-processo.md`, `guia/10-qualidade.md`).

## Mudança arquivo por arquivo

- `.mentor/scripts/vistas.ts` (`gerarReferenciasMd`): destino do link entre `<>` (`[texto](<../caminho com espaço>)`)
  e texto do link sem crase quebrada: se o caminho tem crase, usar delimitador duplo (``` `` caminho `` ```) ou
  texto sem código. Links `http` continuam como estão.
- `.mentor/scripts/cmd-verificar.ts` (`links()`): o padrão `LINK` passa a reconhecer `](<destino>)` e destino com
  `)` balanceado; `decodeURI` continua para `%20`. Resultado: link com espaço passa a ser **examinado**, e o quebrado
  aparece. Conferir se a varredura nova acusa link quebrado preexistente neste repositório e no motor; se acusar,
  é achado verdadeiro e se lista no Desfecho, não se esconde.
- `.mentor/scripts/cmd-revisar.ts` (`git()`): `-c core.quotepath=false` na frente dos argumentos, o mesmo idioma de
  `revisao-incremental.ts:19` e `fingerprint.ts:51`. Cobre `ls-files` (linhas 122 e 307) e o diff da revisão.
- `.mentor/scripts/cmd-tarefa.ts`: o mesmo nas chamadas que alimentam o escopo do `finalizar` (1620, 1631, 1642,
  1650) e a detecção de retroativa (1723). Se ficar repetitivo, um auxiliar local com os argumentos fixos; nada em
  `arquivos.ts` só por isso.
- Mesma classe, varredura pedida pela regra "varrer a classe, não só o ponto reportado": `cmd-auditar.ts:214`,
  `cmd-merge.ts:51`, `cmd-hooks.ts:258, 349`, `laboratorio.ts:96`. `panorama.ts`, `ids.ts`, `cmd-doctor.ts` e
  `revisao-geral.ts` listam nomes de tarefa (ASCII, gerados) e ficam como estão, com o motivo no Desfecho.
- `.mentor/scripts/cmd-pacote.ts` (`instalar`): se `resolve(origem) === resolve(destino)`, parar antes de copiar com
  código 1 e mensagem: "rodando de dentro do projeto, a origem é o próprio projeto; para atualizar use
  `npx mentor instalar --forcar` depois do `npm i`". Não tentar achar `node_modules/mentor-agent` por conta própria:
  o código antigo do projeto instalando o pacote novo é exatamente o caminho que o `mentor.mjs` evita.
- `.mentor/processos/inicializacao.md:70`: trocar `node mentor.mjs instalar --forcar` por `npx mentor instalar --forcar`
  (o README já está certo). Margem do teto: 4.477 de 4.800, a troca acrescenta ~5 caracteres.
- Defeito (d), conforme D4: mensagem do impedimento de escopo separa não rastreados e sugere `.git/info/exclude`;
  se você aprovar a parte (2), `artefatosLocaisForaDaTarefa` aceita caminho exato não rastreado fora do laboratório
  desde que não seja código nem configuração, e o texto da ajuda em `cli.ts:75` acompanha.
- `testes/correcoes-de-campo-pos-0-18.test.ts` (novo) e import em `testes/cenarios/31-testes-de-unidade.ts`, por onde os testes de unidade entram.
- `CHANGELOG.md`: linhas em `[Não publicado] > Corrigido`.

## Critérios de aceite

1. Referência com caminho contendo espaço, travessão, acento, parênteses e crase gera link que o `verificar`
   resolve; o mesmo caminho apontando para arquivo inexistente gera achado. Prova: teste com pasta temporária que
   roda `gerarReferenciasMd` e `links()`.
2. Revisão de task e escopo do `finalizar` leem caminho com travessão e acento literalmente, sem
   `GIT_CONFIG_COUNT` no ambiente. Prova: repositório git temporário com `docs/2 — Síntese/a b.md` alterado e não
   rastreado; a lista devolvida contém o caminho literal e nenhum `\342`.
3. `node mentor.mjs instalar --forcar` dentro de projeto instalado sai com código 1, mensagem que cita
   `npx mentor instalar --forcar`, e não altera `.mentor/`. Prova: teste com pasta temporária e hash da pasta antes
   e depois.
4. (D4) O impedimento de escopo com arquivo não rastreado alheio cita `.git/info/exclude`; com a parte (2), um
   `.blend` não rastreado fora do laboratório sai do escopo com `--artefatos-locais` e motivo, e um `.ts` não sai.
   Prova: teste de `artefatosLocaisForaDaTarefa` e da mensagem.
5. `npm run verify` verde e `node mentor.mjs verificar` sem achado novo além dos links que a varredura corrigida
   passar a enxergar (listados).

## Riscos

- A varredura de links mais ampla acusar links antigos neste repositório: é o efeito desejado, mas pode crescer
  o escopo. Se passar de poucos casos, corrigir só os do pacote (`.mentor/`) e listar o resto.
- Afrouxar `--artefatos-locais` abrir caminho para esconder código novo: mitigado por caminho exato, não
  rastreado, lista negativa de extensões de código e motivo obrigatório.

<!-- mentor:plano:fim -->

## Revisão do plano durante a execução

- `plano.muda`: o import do teste novo vai em `testes/cenarios/31-testes-de-unidade.ts`, por onde os testes de
  unidade entram, e não em `testes/executar.ts`. Contrato e estudo da fatia atualizados e plano re-registrado.
- `cmd-auditar.ts` já usava `core.quotepath=false` no `git()` dele: saiu da lista de mudanças reais, ficou no
  contrato como conferido.

## Desfecho e Validação Real

**Comportamento observado.** O escape octal foi reproduzido antes de corrigir: `git ls-files --others` devolve
`"docs/2 \342\200\224 S\303\255ntese/a b.md"`; com `-c core.quotepath=false`, o caminho literal. Na revisão de
task o ENOENT vinha do filtro `entraNaRevisao`: o caminho entre aspas termina em `md"`, não em `.md`, passava
como código e o `readFileSync` abria o texto escapado. Espaço não é citado pelo git, só não-ASCII, aspas, barra
invertida e controle.

**Achado fora do pedido (núcleo §6.5, gate que não checa).** O `verificar` usava `\(([^)\s]+)\)` para achar
links: destino com espaço ou `)` nem casava, então os links quebrados da vista de referências do motor nunca
foram examinados. Agora o destino entre `<>` é lido e o destino nu com espaço vira achado. Neste repositório a
varredura nova não acusou nada.

**Armadilhas.**
- A vista não podia usar crase literal no destino: a remoção de código em linha do `verificar` (`CERCA`) comeria
  parte do caminho. Por isso a crase vai codificada (`%60`) no destino e o texto usa cerca dupla.
- `decodeURI` lança com `%` solto em link escrito à mão e derrubava o `verificar` inteiro; agora cai no texto cru.
- `arquivoEhCodigo` trata extensão desconhecida como código (`.blend` contaria), por isso a D4 usa lista negativa
  própria de extensões de código e configuração.
- No repositório do pacote, a revisão de task não lista `.mentor/` depois que o manifesto é regenerado (pacote
  "intacto"); a revisão leu o diff dos scripts à mão e registrou isso como observação.

**Prova discriminante.** Com os scripts da 0.18.0 (só `vistas.ts` novo, para o import existir), 7 dos 8 testes
de `testes/correcoes-de-campo-pos-0-18.test.ts` falham; com a correção, os 8 passam.

**Gates.** `task gates`: tipos (`npx tsc --noEmit`) e testes (`node testes/executar.ts --unidade`) APROVADOS;
`node mentor.mjs verificar` APROVADO. **`npm run verify` sai 1:** 10 de 33 cenários falham (01, 04, 09, 12, 21, 22,
26, 27, 28, 33), e os mesmos 10 falham num clone limpo da v0.18.0 (`678aed7`). Causa principal vista nos logs: a
validação de discordância da 0.18.0 barra o `finalizar` dos cenários, que não preenchem as três chaves. Não é
regressão desta tarefa, mas o critério 4 ("`npm run verify` verde") **não está cumprido**; a evidência gravada
diz isso no texto, apesar do rótulo "evidenciado" que o CLI imprime. Uma rodada intermediária mostrou 18 falhas
porque eu editei scripts depois de o `verify` gerar o manifesto; com o manifesto regenerado, voltou às 10.

```json mentor:memoria
{
  "resultado": "Vista de referencias e verificar aceitam caminho com espaco, travessao, acento, parenteses e crase; git sem escape octal na revisao de task, no escopo do finalizar e nos demais leitores de caminho; instalar pela raiz para e aponta o npx; --artefatos-locais aceita arquivo de trabalho fora do laboratorio e o impedimento de escopo sugere .git/info/exclude.",
  "aprendizados": [
    "git so cita caminho com nao-ASCII, aspas, barra invertida ou controle; espaco passa cru. -c core.quotepath=false resolve o nao-ASCII, -z resolveria todos.",
    "O verificar nao examinava link com espaco ou parenteses no destino: link que nao casa o regex e link aprovado pareciam iguais.",
    "Crase no destino de link conflita com a remocao de codigo em linha do verificar; codificar como %60."
  ],
  "limites_conhecidos": [
    "cmd-resolver, integracao e panorama seguem sem quotepath=false: so afetam mensagens com nomes de gerados e de tarefas.",
    "Nome de arquivo com aspas, barra invertida ou quebra de linha continua citado pelo git.",
    "Lista negativa de extensoes de codigo em --artefatos-locais nao e exaustiva."
  ]
}
```
