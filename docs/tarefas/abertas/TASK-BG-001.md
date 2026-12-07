# TASK-BG-001 · verificar ignora codigo em linha e bloco de codigo ao examinar links Markdown

## Origem do achado

Campo, motor_fisica_bolas, 06/12/26, na 0.19.0. O `verificar` acusou "espaco fora de <>: nao abre no
GitHub" num link citado como exemplo dentro de codigo em linha, inclusive com crase dupla, em
`docs-mentor/melhorias-do-pacote.md`. Foi preciso reescrever a anotacao duas vezes sem a sintaxe de link.

Esperado: codigo em linha (crase simples ou dupla) e bloco de codigo cercado ficam fora do exame de links.
Codigo a olhar: o exame de links em `.mentor/scripts/cmd-verificar.ts` (familia "referencia").
