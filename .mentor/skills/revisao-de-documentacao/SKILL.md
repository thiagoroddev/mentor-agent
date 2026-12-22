---
name: revisao-de-documentacao
description: Revisar a documentação do projeto contra o código e propor só o necessário. Use depois da revisão de código na revisão geral, quando pedirem para revisar ou organizar a documentação, quando suspeitar de documento desatualizado ou ao chegar num projeto que já tem README e pasta de documentação.
metadata:
  grupo: processo
  carga: sempre
  serve-para: Conferir a documentação contra o código e propor só o necessário.
  diferenca: Olha os documentos. Para dar parecer sobre código, use `revisao`.
---

# Revisão de documentação

O código é a verdade primária (núcleo, princípio 2). Documento que o código desmente é pior que documento
nenhum, porque a próxima sessão confia nele e para de olhar o código. Esta revisão confere o acervo, aponta o
que falta e propõe o que cortar. **Propõe; não edita documento do produto.** O que virar trabalho vira tarefa
aprovada.

Na revisão geral, ela roda sobre o mesmo SHA da revisão de código e registra na seção "Documentação" do
`RG-NNN` (`processos/revisao-geral.md`).

## Passos

1. **Inventário.** Liste os documentos vigentes: README, a pasta de documentação do produto e o que
   `docs-mentor/referencias.json` aponta. Fica fora o que é histórico por natureza: rascunho, estudo humano de
   tarefa concluída, pesquisa datada, relatório de medição. Diga quais pastas entraram e quais não.
2. **Conferência contra o código.** Em cada documento, pegue as afirmações que o código pode desmentir:
   comando, flag, caminho ou link, tecla ou atalho, valor padrão, nome de tipo ou de modo, passo de instalação. Confira
   cada uma no código do SHA examinado. Prefira a fonte que já é testada (catálogo de atalhos com teste, saída
   do `--help`, enum de modos, constante usada pelos testes) à leitura de um uso solto. Afirmação sem fonte no
   código é hipótese, não achado.
3. **Lacunas.** O que o código tem, é caro de derivar e nenhum documento responde: modo ou comando sem ficha,
   "quais arquivos mexem em X" quando a resposta atravessa muitos módulos, invariante que só existe na cabeça de
   quem decidiu. Lacuna barata de derivar (um `ls`, um `grep`) não é lacuna.
4. **Classifique pelo critério abaixo** e escreva a proposta de reorganização, se houver.
5. **Declare a cobertura:** documento conferido por inteiro, amostrado ou não examinado, com o motivo.

## Documentar só o necessário

Apague mentalmente o documento: o que se perde?

| Classe | Exemplo | Proposta |
|---|---|---|
| O código não diz | invariante, decisão e alternativa descartada, nome do domínio, requisito ainda não implementado | manter; se for regra verificável, sugerir invariante ou ADR |
| Derivável, mas caro | mapa modo → arquivos, tabela de comandos, quem toca em pagamento | manter enxuto e conferido; apontar para a fonte testada em vez de copiar a lista |
| Derivável barato | estrutura de pastas, descrição de struct ou de função, versão de dependência | propor corte ou troca por ponteiro |

- **Ponteiro antes de cópia.** Lista que existe testada no código (atalhos, flags, perfis) se aponta pelo
  caminho e pelo identificador; se precisa estar no documento, que seja gerada.
- **Âncora estável.** Aponte por identificador (`INV-3`, nome do tipo, seção), nunca por número de linha.
- **README é para quem chega:** orientação de entrada e comandos, não completude.
- **Documento que a pessoa quis não se corta.** A proposta diz o que se perde e o que se ganha, e o humano
  decide. A liberdade dele de escrever é intocada; a da IA de criar documento é o que esta revisão freia.
- Não proponha documento novo sem dizer **que pergunta ele responde que o código não responde**.

## Achado

Cada achado leva nível (Bloqueante, Recomendação ou Observação), documento e linha, a afirmação, a evidência no
código (arquivo e identificador), o impacto e a proposta. Na revisão geral, o ID é `RG-NNN-Axx` na seção
"Documentação", citável como `--origem` de tarefa.

- **Bloqueante:** o documento manda fazer algo que o código desmente e que quebra ou engana (comando que não
  existe, tecla trocada, passo de instalação que falha).
- **Recomendação:** lacuna cara, duplicação que já divergiu, lista copiada que deveria apontar para a fonte.
- **Observação:** derivável barato que pode sair, organização que facilitaria a busca.

## O que não fazer

- Não corrija o documento durante a revisão, nem "aproveite" para reescrever.
- Não proponha documentar estrutura de pastas, lista de arquivos ou descrição de struct.
- Não copie nem mova documentação entre a pasta do produto e `docs-mentor/`: o mapa aponta, não duplica
  (`ref nova --sistema mapa-da-documentacao --pergunta "..."`).
- Não transforme cada achado em tarefa de documentação: agrupe por documento, e o humano decide o destino.
