# TASK-BG-003 · task revisar desconta pausas e merges: arquivos trazidos de outra tarefa nao contam como escopo desta

## Origem do achado

mentor-agent, 06/12/26, Onda 2. A TASK-CHORE-023 foi pausada com commit WIP, a TASK-CHORE-027 fechou em
outro worktree e foi trazida por merge ao ramo da 023, e a 023 foi retomada. A revisao de task da 023
atribuiu a ela os arquivos que vieram da 027.

Esperado: a revisao de task mede so o que a tarefa mudou, descontando o que chegou por merge de outra tarefa
apos a pausa. A 0.18.0 ja mede desde o merge-base com o ramo principal (TASK-BG-095 do campo), mas isso nao
cobre merge de ramo irmao durante a pausa.
