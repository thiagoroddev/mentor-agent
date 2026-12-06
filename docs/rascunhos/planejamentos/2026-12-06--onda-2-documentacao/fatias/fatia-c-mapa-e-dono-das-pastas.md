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
