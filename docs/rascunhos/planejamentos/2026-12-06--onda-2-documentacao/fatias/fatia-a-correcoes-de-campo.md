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
