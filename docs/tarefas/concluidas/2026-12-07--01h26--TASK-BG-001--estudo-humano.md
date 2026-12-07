# TASK-BG-001 · verificar ignora codigo em linha e bloco de codigo ao examinar links Markdown

## Origem do achado

Campo, motor_fisica_bolas, 06/12/26, na 0.19.0. O `verificar` acusou "espaco fora de <>: nao abre no
GitHub" num link citado como exemplo dentro de codigo em linha, inclusive com crase dupla, em
`docs-mentor/melhorias-do-pacote.md`. Foi preciso reescrever a anotacao duas vezes sem a sintaxe de link.

Esperado: codigo em linha (crase simples ou dupla) e bloco de codigo cercado ficam fora do exame de links.
Codigo a olhar: o exame de links em `.mentor/scripts/cmd-verificar.ts` (familia "referencia").

## Desfecho

Causa: o regex `CERCA` lia a crase dupla como dois trechos de codigo vazios e deixava o link citado no meio,
que o exame de links acusava. Tambem nao conhecia `~~~` nem codigo em linha quebrado em duas linhas.

Correcao: `semCodigo(texto)` em `.mentor/scripts/cmd-verificar.ts`, pela regra do CommonMark. Bloco cercado
(``` ou ~~~, indentado ou nao) fecha com cerca do mesmo caractere e tamanho igual ou maior; codigo em linha fecha
com sequencia de crases do mesmo tamanho. Crase sem par fica literal e o trecho nao atravessa linha em branco,
para uma crase perdida nao esconder links reais. Vale para links e marcadores, que usavam o mesmo regex.

Prova: A-3b em `testes/correcoes-de-campo-pos-0-18.test.ts`, vermelho registrado antes da correcao (gate
`testes`), verde depois. Gates `tipos` e `testes` aprovados.
