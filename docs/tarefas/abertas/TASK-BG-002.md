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
