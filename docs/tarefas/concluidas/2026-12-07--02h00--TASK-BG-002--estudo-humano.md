# TASK-BG-002 · atualizar a versao do pacote segue o modo Light: instalar --forcar deixa de recomendar tarefa CHORE completa

## Origem do achado

Campo, motor_fisica_bolas, 06/12/26. O `instalar --forcar` sem tarefa ativa imprime um roteiro que manda
criar tarefa CHORE, puxar, iniciar e finalizar. O mesmo roteiro esta em `processos/inicializacao.md`. Mas o
nucleo (§5) poe "dependencia de desenvolvimento" na lista fechada do Light, e o pacote entra por
`devDependencies`. Na 0.18.0 a atualizacao feita como Standard (TASK-CHORE-007 do motor) levou 11 min e
4 recusas do `finalizar`: gate de testes ausente, TDD vermelho primeiro, arquivos alheios no escopo e
validacao manual, todas regras de codigo de produto. Na 0.19.0, feita como Light, levou uns 4 s de comandos
e um commit `chore(light)`.

Esperado: o aviso do instalar e o roteiro de `processos/inicializacao.md` descrevem o caminho Light
(`npm i -D ...`, `npx mentor instalar --forcar`, `gerar`, `verificar`, commit `chore(light)`), sem tarefa
nem gates do produto. Mudanca de lei trazida pela versao continua destacada para leitura.

<!-- mentor:plano:inicio -->
## Plano (Portão 1)

**Problema.** O texto que o pacote mostra a quem atualiza a versão (aviso do `instalar --forcar` sem tarefa em
execução, `processos/inicializacao.md` e README) manda abrir tarefa CHORE, puxar, iniciar, rodar gates e finalizar.
O núcleo diz outra coisa: §5 põe "dependência de desenvolvimento" na lista fechada do Light, e §2 dispensa os gates
do produto quando a mudança é só no mentor. A razão antiga do roteiro com tarefa (`PLANO-v0.11.0.md`, A1: o
`commit_base` já continha a mudança e a tarefa fechava sem diff) só existia porque havia tarefa.

**Coerência com o núcleo.** O roteiro Light cabe no §5 (o pacote entra por `devDependencies`) e no §2 (atualizar mexe
em `.mentor/`, `mentor.mjs` e nos registros do mentor em `docs-mentor/`; os gates do produto não se aplicam). O que o
Light não dispensa: commit com a marca `chore(light): ...` e autorização por ato (§1, item 4; §2, "vale em qualquer
modo"). Ajuste no produto que a versão nova cobrar é outra mudança, com a cerimônia dela.

**Lei do projeto instalado.** `processos/inicializacao.md` está entre os arquivos que `normasQueMudam()` compara.
Na atualização para a v0.19.1 o `instalar` vai imprimir "ATENCAO: esta atualizacao troca leis do projeto" com
`.mentor/processos/inicializacao.md`. É o comportamento certo: o processo muda, só que para se alinhar ao §5, que
já valia. O núcleo não muda.

### O que muda
- [MODIFY] `.mentor/scripts/instalar.mjs`: o aviso vira `roteiroDeAtualizacao()` exportada (mesma forma de
  `avisoDeNormas`). Texto: atualização é Light (§5), sem tarefa e sem gates do produto (§2); passos `npm i -D
  github:thiagoroddev/mentor-agent#vX.Y.Z`, `npx mentor instalar --forcar`, `node mentor.mjs gerar`,
  `node mentor.mjs verificar`, commit `chore(light): atualizar mentor-agent para vX.Y.Z`; se a versão trocar leis
  (ATENCAO logo abaixo), ler o diff antes do commit. Sai por `console.log`, não `console.warn`, para ficar na
  ordem certa antes do ATENCAO de leis.
- [MODIFY] `.mentor/processos/inicializacao.md`: seção "Atualização do mentor-agent no projeto" reescrita com o
  roteiro Light, a leitura da lei trocada antes do commit e `resolver-gerados` só em conflito.
- [MODIFY] `README.md`: "Atualizar uma instalação existente" com o mesmo roteiro.
- [MODIFY] `testes/correcoes-de-campo-pos-0-18.test.ts`: describe novo logo depois do "instalar pela raiz"
  (no meio do arquivo, para não colidir com a TASK-BG-001).
- [MODIFY] `CHANGELOG.md`: entrada em `[Não publicado]`.
- `.mentor/manifesto.json` regenerado pelo `npm run manifesto`.

### Verificação
Teste primeiro (vermelho com o texto atual), depois a correção. Testes: (1) `roteiroDeAtualizacao()` traz os cinco
passos e não traz `task nova`, `puxar`, `iniciar`, `finalizar` nem `task gate`; (2) instalar num tmpdir, mexer em
`.mentor/processos/inicializacao.md` do projeto e rodar `instalar --forcar`: a saída traz o roteiro Light e o
ATENCAO com o arquivo trocado; (3) `processos/inicializacao.md` e README sem `task nova --tipo CHORE` e com os
passos Light. Gates `task gate TASK-BG-002 tipos` e `testes`, e `npm run verify`.

### Alternativas
Remover o aviso (perde o lembrete do `chore(light)` e da lei trocada no único momento em que é lido) ou rodar
`gerar`/`verificar` dentro do `instalar` (roda de `node_modules`, onde `.ts` não executa; exigiria processo filho).
<!-- mentor:plano:fim -->

## Desfecho e Validação Real

**Comportamento observado.** `instalar --forcar` sobre um projeto sem tarefa em execução imprime agora, antes do
"mentor-agent X instalado":

```text
Atualizacao de versao e' Light (nucleo §5): sem tarefa e sem os gates do produto.
  1. npm i -D github:thiagoroddev/mentor-agent#vX.Y.Z
  2. npx mentor instalar --forcar
  3. node mentor.mjs gerar
  4. node mentor.mjs verificar
  5. commit, com autorizacao: chore(light): atualizar mentor-agent para vX.Y.Z
Se a versao trocar leis (ATENCAO abaixo), leia o diff antes do commit.
```

e, logo depois, o ATENCAO de leis trocadas continua igual (conferido num tmpdir com `processos/inicializacao.md`
alterado: `.mentor/processos/inicializacao.md +84 -1 linhas`). `processos/inicializacao.md` e o README dizem o mesmo
roteiro; o núcleo não mudou. O texto saiu de dentro de `copiarPacote` para `roteiroDeAtualizacao()` em
`.mentor/scripts/instalar.mjs`, ao lado de `avisoDeNormas()`, e passou de `console.warn` para `console.log`.

**TDD.** Os três testes novos em `testes/correcoes-de-campo-pos-0-18.test.ts` ficaram vermelhos pelo motivo certo
com o texto antigo já extraído para a função (passos Light ausentes), e verdes depois da correção.

**Armadilhas.**
- O primeiro corte de seção do teste parava no primeiro `\n#`, e o comentário `# commit` do bloco bash do README
  casava. O teste agora recebe o título seguinte por extenso.
- `npm run verify` regrava `testes/exemplos/` (datas e versões). Essas fixtures só entram no commit da release;
  foram restauradas ao HEAD depois da suíte.
- Com `console.warn` o roteiro ia para stderr e, redirecionado, podia sair depois do ATENCAO que ele manda ler.

**Gates.** `task gate TASK-BG-002 tipos` APROVADO; `task gate TASK-BG-002 testes` APROVADO (55 s);
`npm run verify` com saída 0: manifesto regenerado (101 arquivos), tsc sem erro, 33 cenário(s), todos verdes.

**Revisão de task.** Registrada com 2 observações: o teste do instalar real passa por `cmd-pacote.ts` e não pelo
caminho de `node_modules` (descartada: os dois chamam o mesmo `copiarPacote`); e, neste repositório, o escopo do
`task revisar` não lista `.mentor/scripts/instalar.mjs`, que aqui é código do produto (revisado à mão; fica como
achado para o mantenedor decidir, sem tarefa aberta).

**O que se reporta sempre (§6).** Nada encontrado: sem segurança, dado pessoal, performance, requisito ou gate vazio
na área tocada.

**Integração.** A `main` já tem o `d5c80d5` (TASK-BG-001), que também escreve em `CHANGELOG.md` `[Não publicado] >
Corrigido`, em `testes/correcoes-de-campo-pos-0-18.test.ts` e em `.mentor/manifesto.json`. No merge: manter as duas
entradas do CHANGELOG, e rodar `npm run manifesto` de novo.

```json mentor:memoria
{
  "resultado": "instalar --forcar sem tarefa, processos/inicializacao.md e README descrevem a atualizacao de versao como Light (npm i -D, npx mentor instalar --forcar, gerar, verificar, commit chore(light)), sem tarefa nem gates do produto; o ATENCAO de leis trocadas continua e o roteiro manda ler o diff antes do commit.",
  "aprendizados": [
    "Texto de console que o teste precisa conferir sai melhor como funcao exportada que devolve linhas (como avisoDeNormas), sem espiar console.",
    "npm run verify regrava testes/exemplos/; em tarefa, restaurar ao HEAD e deixar para o commit da release.",
    "Aviso que manda ler outro aviso precisa sair no mesmo canal (stdout) para manter a ordem quando redirecionado."
  ],
  "limites_conhecidos": [
    "O caminho do npx (mentor.mjs dentro de node_modules) nao e exercitado pelo teste; compartilha copiarPacote com o caminho testado.",
    "Quando ha tarefa em execucao, o instalar --forcar nao imprime roteiro nenhum, como antes."
  ]
}
```
