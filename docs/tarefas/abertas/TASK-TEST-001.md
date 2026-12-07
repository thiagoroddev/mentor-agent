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
