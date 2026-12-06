# TASK-CHORE-025 · Fatia C: mapa pergunta-documento em referencias.json e regra de dono das pastas

Plano de referencia: docs/rascunhos/planejamentos/2026-12-06--onda-2-documentacao/fatias/fatia-c-mapa-e-dono-das-pastas.md
<!-- mentor:plano:inicio sha256="b47f53fec0b312da5907aaa193f10df1f6ef75645f25e62fac3cea0f81441afc" -->

# Fatia C: mapa pergunta → documento e dono das pastas

Depende de A (mesma função de vista e mesmo `links()`) e de B (a habilidade cita o mapa). Carga G (esquema,
tipos, comando, vista, verificar, ajuda, processo, teste), complexidade moderada (acoplamento com dados já
gravados nos projetos), perfil geral, effort médio. Detalhe arquivo por arquivo será refinado ao puxar a fatia.

## Resultado observável

- `referencias.json` aceita `pergunta` (opcional, D3). `node mentor.mjs ref nova ... --pergunta "..."` grava; a
  vista `referencias.md` ganha a seção "Mapa da documentação" (pergunta → documento) antes da tabela de
  referências externas. Entradas sem `pergunta` continuam como hoje.
- `verificar`: além do `onde` inexistente (já barrado), acusa entrada com `sistema: "mapa-da-documentacao"` sem
  `pergunta`. O motor recebe esse aviso nas 10 entradas atuais e migra `titulo` → `pergunta` como tarefa dele.
- **Regra de dono**, em poucas linhas em `processos/inicializacao.md` (fase 1, margem ~320 caracteres; se não
  couber, vai para `guia/04-processo.md` e o processo só aponta): a pasta de documentação do produto é do produto;
  a raiz administrativa (`docs-mentor/`, ou `docs/` legado) é do processo. Ao instalar num projeto em andamento,
  não copiar nem mover documentação entre elas: o mapa aponta, não duplica. "Migrar pendências vivas para
  requisitos" (passo 3) continua: é registro estruturado, não cópia de documento.
- **Compatível com desinstalar:** nada do produto passa a depender de `docs-mentor/`; o mapa é só leitura do
  mentor, e apagá-lo não quebra link de documento do produto.

## Arquivos previstos

`.mentor/esquemas/referencia.json` (campo e nota; esquema continua `referencia/1` porque o campo é opcional),
`.mentor/scripts/tipos.ts` (`ReferenciaExterna.pergunta?`), `.mentor/scripts/cmd-referencia.ts` (flag e listagem),
`.mentor/scripts/vistas.ts` (seção do mapa), `.mentor/scripts/cmd-verificar.ts` (regra D3), `.mentor/scripts/cli.ts`
(ajuda do `ref nova`), `.mentor/processos/inicializacao.md` (regra de dono), `.mentor/skills/revisao-de-documentacao/SKILL.md`
(uma linha: registrar o mapa com `--pergunta`), teste novo e `testes/exemplos/13-referencias/` se o exemplo
gerado mudar, `CHANGELOG.md`.

## Critérios de aceite

1. `ref nova --pergunta` grava e a vista lista a pergunta com link que o `verificar` resolve (inclusive caminho
   com espaço, herdado de A). Prova: teste com pasta temporária.
2. `referencias.json` antigo, sem `pergunta`, gera a mesma tabela de referências e nenhum achado novo. Prova:
   teste com o JSON do exemplo `13-referencias` como está.
3. Entrada `mapa-da-documentacao` sem `pergunta` vira achado; com `pergunta`, não. Prova: teste do `verificar`.
4. `npm run verify` verde.

## Refinamento ao puxar a fatia (06/12/2026)

- O `ref nova` também recusa entrada `mapa-da-documentacao` sem `--pergunta`: a regra vale na escrita e no
  `verificar`.
- Na vista, entrada com `pergunta` vai só para o mapa; a tabela de referências externas fica com as demais. Sem
  nenhuma `pergunta`, a vista sai idêntica à de hoje.
- Teste novo em `testes/mapa-da-documentacao.test.ts`, registrado em `testes/cenarios/31-testes-de-unidade.ts`.
- A regra de dono coube em `inicializacao.md` (cerca de 250 caracteres, margem de 320): a pergunta abaixo deixa de
  ser necessária.

## Pergunta em aberto para o refinamento

Se a regra de dono não couber em `inicializacao.md` sem passar o teto, prefere que ela vá para o guia (consultado
por lacuna) ou que se peça exceção de teto com motivo?

<!-- mentor:plano:fim -->

## Decisoes tomadas

- `pergunta` é opcional e só é gravada quando existe: o `referencias.json` de quem não usa o campo continua com a
  mesma forma (sem `"pergunta": null`).
- Entrada com `pergunta` aparece só na seção "Mapa da documentacao"; as demais ficam na tabela de referências
  externas. Sem nenhuma `pergunta`, a vista sai idêntica à de antes (C-3 compara linha a linha).
- A exigência de `pergunta` vale só para `sistema: "mapa-da-documentacao"` (D3), no `ref nova` e no `verificar`.
  Referência externa histórica (IDs de outros sistemas) não responde pergunta e não pode virar achado.
- A regra de dono das pastas foi para a fase 1 de `processos/inicializacao.md` (4.705 de 4.800 caracteres) e uma
  linha na skill `revisao-de-documentacao`; não precisou ir para o guia.

## O que nao foi feito, e por que

- Migrar as 10 entradas `MAPA-*` do motor_fisica_bolas de `titulo` para `pergunta`: tarefa daquele projeto, depois
  da próxima versão. Até lá, o `verificar` de lá vai acusar as 10 (o aviso desejado).
- Exigir `?` no fim da pergunta: forma, não substância; ficou fora.
- A parte "verificar barra link quebrado" do pedido já existia (`onde` inexistente) e foi ampliada na Fatia A
  (destino com espaço); nada novo aqui.

## Testes de descoberta

- O `escreverTexto` acrescenta quebra de linha final: a comparação exata da vista precisou dela (C-3).
- Com o código da Fatia B, C-1, C-2, C-4 e C-5 falham; C-3 (compatibilidade) passa nos dois, como deve.

## Aprendizados

- Iniciar a tarefa antes de vincular o plano faz o `iniciar` semear o esqueleto do modelo (alternativas, estado da
  arte, seções da narrativa) que o `verificar` cobra; nas fatias A e B a ordem foi vincular, puxar, iniciar.

## Roteiro Sugerido de Validacao Manual (Usuario)

Num projeto com o mentor instalado (ou no motor_fisica_bolas depois de atualizar o pacote):

```bash
node mentor.mjs ref nova --id MAPA-README --onde README.md --sistema mapa-da-documentacao --pergunta "Quais sao os comandos de todos os modos?"
node mentor.mjs ref listar
node mentor.mjs verificar
```

Conferir em `docs-mentor/referencias.md` a seção "Mapa da documentacao" e que o link abre no GitHub. No motor, o
`verificar` deve acusar as entradas `MAPA-*` sem `pergunta` até a migração.

## Desfecho e Validação Real

**Entregue.** Campo `pergunta` no esquema, no tipo e no `ref nova` (`--pergunta`); seção "Mapa da documentacao" na
vista; regra no `verificar` e no `ref nova` para entrada do mapa sem pergunta; regra de dono das pastas em
`processos/inicializacao.md` e na skill; ajuda do CLI e CHANGELOG.

**Gates.** `task gates`: tipos e testes (`--unidade`) APROVADOS; `npm run verify` saiu 0, manifesto com 101 arquivos
e 33 de 33 cenários; `node mentor.mjs verificar` APROVADO depois de preencher o esqueleto do modelo. Testes novos:
`testes/mapa-da-documentacao.test.ts`, 5 de 5.

**Compatível com desinstalar.** Nada do produto passa a apontar para `docs-mentor/`: o mapa é leitura do mentor, e
apagar `referencias.json` e `referencias.md` não quebra link de documento do produto.

```json mentor:memoria
{
  "resultado": "referencias.json aceita pergunta; a vista tem a secao Mapa da documentacao; entrada mapa-da-documentacao sem pergunta e recusada pelo ref nova e acusada pelo verificar; a regra de dono das pastas esta em processos/inicializacao.md e na skill revisao-de-documentacao.",
  "aprendizados": [
    "Campo opcional gravado so quando existe preserva a forma dos JSON antigos e deixa o teste de compatibilidade exato.",
    "Iniciar antes de vincular o plano semeia o esqueleto do modelo, que o verificar cobra como marcador."
  ],
  "limites_conhecidos": [
    "O motor_fisica_bolas precisa migrar titulo para pergunta nas entradas MAPA-* depois da proxima versao.",
    "Nada confere se a pergunta e de fato respondida pelo documento."
  ]
}
```
