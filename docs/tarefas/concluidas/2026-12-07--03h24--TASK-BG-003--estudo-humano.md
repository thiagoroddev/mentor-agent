# TASK-BG-003 · task revisar desconta pausas e merges: arquivos trazidos de outra tarefa nao contam como escopo desta

## Origem do achado

mentor-agent, 06/12/26, Onda 2. A TASK-CHORE-023 foi pausada com commit WIP, a TASK-CHORE-027 fechou em
outro worktree e foi trazida por merge ao ramo da 023, e a 023 foi retomada. A revisao de task da 023
atribuiu a ela os arquivos que vieram da 027.

Esperado: a revisao de task mede so o que a tarefa mudou, descontando o que chegou por merge de outra tarefa
apos a pausa. A 0.18.0 ja mede desde o merge-base com o ramo principal (TASK-BG-095 do campo), mas isso nao
cobre merge de ramo irmao durante a pausa.

## Plano (Portão 1)

<!-- mentor:plano:inicio -->

### Causa

`montarPacote` e `estadoDaRevisao` (`.mentor/scripts/cmd-revisar.ts`) medem o escopo com um único `git diff`
contra `baseDoEscopoDaTarefa()` (`.mentor/scripts/cobertura-incremental.ts`): o merge-base de `HEAD` com o
ramo principal, se o `commit_base` for ancestral dele (TASK-BG-095). Nenhum dos dois lê `tarefa.pausas`.

Reprodução em cenário mínimo (main M0; ramo da tarefa e ramo irmão saem de M0; o irmão cria
`src/da-027.ts`; a tarefa faz WIP com `src/da-023.ts`, traz o irmão por merge, retoma e cria
`src/da-023-depois.ts`):

| Variação | Escopo de hoje |
|---|---|
| irmão fora da main, merge do ramo irmão | `src/da-023-depois.ts`, `src/da-023.ts`, **`src/da-027.ts`** |
| irmão na main por fast-forward | só os da 023 |
| irmão na main com `--no-ff`, merge da main | só os da 023 |
| irmão na main com `--no-ff`, merge do ramo irmão | só os da 023 |

Só falha com o irmão **fora** da main, que é o caso real: em 06/12/26 a `main` estava em 678aed7 e a
TASK-CHORE-027 (e8e0a3f) chegou ao ramo da 023 pelo merge 65fd472, entre o WIP 9f1b9cc e a retomada.
O merge-base continuou 678aed7. O `finalizar` não erra nesse caso porque a trava de escopo dele já
pula o intervalo `[commit_pausa .. commit_retomada]`; a revisão de task, não.

### Alternativas

1. **Descontar o alcançável pela main atual** (`rev-list HEAD ^main`): não pega o caso. É o que o
   merge-base já faz, e as três variações com o irmão na main já passam.
2. **Ler as marcas de pausa e retomada (recomendada):** para cada pausa, o outro pai de cada merge entre
   `commit_pausa` e `commit_retomada` vira base extra. Linha da tarefa é a que aparece como adicionada
   contra **todas** as bases (o merge-base de hoje e esses pais). Protótipo no cenário mínimo: só os
   arquivos da 023 nas quatro variações.
3. **`git blame` por linha**, contando só commits da tarefa: pega também merge depois da retomada, mas
   custa blame por arquivo e a montagem do conjunto de commits da tarefa, para um caso que o `retomar`
   já orienta a evitar (merge antes de retomar).

### O que muda

- [MODIFY] `.mentor/scripts/cobertura-incremental.ts`: `basesDoEscopoDaTarefa(raiz, tarefa, ramoPrincipal)`
  devolve `[baseDoEscopoDaTarefa(...), ...pais de fora]`. Pai de fora: os pais além do primeiro de cada
  commit de `git rev-list --merges --parents <commit_retomada> ^<commit_pausa>`. Guarda: pai que já
  contém commit da tarefa (o primeiro commit de `rev-list --first-parent <commit_pausa> ^<commit_base>`
  é ancestral dele) não entra, para nunca esconder linha da tarefa num merge reverso.
- [MODIFY] `.mentor/scripts/cmd-revisar.ts`: `escopoDaTarefa(raiz, base: string | string[])` calcula as
  faixas adicionadas contra cada base e fica com a interseção (arquivo sem linha em comum sai);
  não rastreado continua inteiro. `montarPacote` e `estadoDaRevisao` usam `basesDoEscopoDaTarefa`, de
  modo que o digest registrado e o conferido pelo `finalizar` saem das mesmas bases. O cabeçalho do pacote
  diz quantos merges de pausa foram descontados.
- [MODIFY] `testes/correcoes-de-campo-pos-0-18.test.ts`: describe da TASK-BG-003, escrito antes da correção.
- [MODIFY] `.mentor/processos/tarefa.md`: "Isolamento de Escopo no Git" cita a revisão de task.
- [MODIFY] `CHANGELOG.md`: `[Não publicado] > Corrigido`.
- Gerados: `.mentor/manifesto.json`; `testes/exemplos/` regenerados pela suíte (TASK-TEST-001).

Fica como está: a trava de escopo do `finalizar` (já desconta a pausa por segmentos) e a decisão de
"melhoria do Mentor" em `finalizar` (`nomesAlteradosLocais` desde o merge-base): no caso do irmão fora da
main ela só pode tornar a tarefa mais exigente, nunca menos.

### Verificação

1. Teste que falha primeiro: irmão fora da main, com um arquivo comum aos dois ramos (linhas separadas);
   escopo esperado só com os arquivos e as linhas da tarefa; `estadoDaRevisao` "atual" com o digest desse
   escopo. Segundo caso: merge reverso não esconde linha da tarefa.
2. TASK-BG-095 segue coberta pelos C095-1 e C095-2, sem alteração (tarefa sem pausa: bases = [merge-base]).
3. `task gate TASK-BG-003 tipos`, `task gate TASK-BG-003 testes`, `npm run verify`.

<!-- mentor:plano:fim -->

## Desfecho e Validação Real

Plano aprovado no Portão 1 pelo usuário nesta sessão e executado sem desvio.

- **Teste antes da correção.** O describe da TASK-BG-003 em `testes/correcoes-de-campo-pos-0-18.test.ts`
  ficou vermelho pelo motivo certo, com `basesDoEscopoDaTarefa` repetindo o cálculo de antes: o escopo trazia
  `src/da-027.ts` e a linha 5 de `src/comum.ts`, que vieram do irmão. Com a correção, só os arquivos e as
  linhas da tarefa (antes da pausa, depois da retomada e não commitado).
- **Guarda do merge reverso provada por mutação:** desligada, o segundo caso falha (o pai derivado da
  tarefa vira base e `src/da-023.ts` some da revisão).
- **TASK-BG-095:** C095-1 e C095-2 verdes sem alteração. Sem pausa, as bases são só o merge-base.
- **Gates:** `task gate tipos` APROVADO; `task gate testes` APROVADO; `npm run verify` com saída 0
  (manifesto 101 arquivos, tsc sem erro, 33 cenários verdes). Revisão de task registrada: 2 observações,
  ambas descartadas com motivo.
- **Armadilhas:** o primeiro `task gate testes` falhou no F09-2 porque o manifesto tinha sido gerado antes
  de um ajuste de tipos (bases como tupla não vazia, exigida por `noUncheckedIndexedAccess`). Regerado, verde.
  A suíte completa regenera `testes/exemplos/` (TASK-TEST-001); os exemplos vão no commit, declarados como
  `testes/exemplos/**`.
- **Lista de reporte (núcleo §6):** nada encontrado.

```json mentor:memoria
{
  "resultado": "task revisar (pacote, registro e estadoDaRevisao que o finalizar confere) desconta o que os merges feitos entre commit_pausa e commit_retomada trouxeram: o outro pai de cada merge vira base extra e so conta a linha adicionada contra todas as bases. Irmao fora da main deixa de ser atribuido a tarefa; com o irmao na main o merge-base ja descontava.",
  "aprendizados": [
    "O merge-base com a main so falha quando o ramo irmao ainda nao chegou a main; reproduzir as quatro variacoes antes de planejar descartou a alternativa de descontar o alcancavel pela main.",
    "Intersecao das faixas adicionadas contra varias bases da atribuicao por linha sem git blame e sem commit sintetico.",
    "Regenerar o manifesto depois de qualquer ajuste em .mentor/: o F09-2 instala o pacote e o verificar acusa divergencia."
  ],
  "limites_conhecidos": [
    "Merge feito depois da retomada continua sem desconto (o retomar ja orienta fazer o merge antes).",
    "A trava de escopo do finalizar segue com o calculo por segmentos e a decisao de melhoria do Mentor mede desde o merge-base; unificar em basesDoEscopoDaTarefa fica para quando houver caso de campo.",
    "A dica 'Diff: git diff <base>' do pacote aponta so a primeira base; a lista de linhas e a fonte exata."
  ]
}
```
