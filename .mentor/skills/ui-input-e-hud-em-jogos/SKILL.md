---
name: ui-input-e-hud-em-jogos
description: Teclado, atalhos, foco, HUD, placar, fontes, layout desktop/celular, flags de linha de comando e áudio de jogos, com as armadilhas reais de layout de teclado (ABNT2), texto que pisca, glifo ausente, catálogo de atalhos desatualizado e pausa ambígua. Use ao criar controles, atalhos, HUD, menus, painéis de opções, flags de CLI ou som de jogo.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Criar teclas, atalhos, placar, menus, opções e som de jogo.
  diferenca: Trata de dentro do jogo. Tela de site ou aplicativo é `ui-design`.
---

# Habilidade · UI, input e HUD em jogos

Aprendido em vários modos de um protótipo (sala de bolas, arena com carrinho, desafio de falta, sorteio com placar de
TV) e em painéis de opções gerados de contrato em seis engines, usado num teclado ABNT2 e num celular.

Formato: **Sintoma** · **Causa** · **Faça**. Entre parênteses, a tarefa de origem no repositório `motor_fisica_bolas`.

## 1. Teclado e atalhos

- **Atalho de símbolo não responde no teclado do usuário.** Código físico (`KeyCode::BracketLeft`) é a posição no
  teclado americano; no ABNT2 os colchetes mudam e o numérico não gera `Minus`. *Faça:* atalhos de símbolo pelo
  caractere lógico do layout (`ButtonInput<Key>` no Bevy); letras e teclas de controle podem ficar no código físico.
  Valide no teclado real do usuário. (TASK-BG-001)
- **Catálogo único de atalhos, testado:** uma tabela é a fonte do mapa de ajuda e da documentação; testes exigem que
  toda tecla tratada no código esteja no catálogo e que o catálogo não tenha tecla fantasma. O README e as fichas
  apontam para o catálogo em vez de copiar teclas (cópias ficaram desatualizadas). (TASK-RF-047, TASK-DOC-006)
- **O mesmo para flags de linha de comando:** teste que toda flag lida está no catálogo do `--help` e que não há
  apelido inventado; 60 flags estavam fora. (TASK-BG-019)
- **Foco de teclado:** no Bevy 0.20 `InputFocus::set` pede a causa (`FocusCause::Navigated`). Uma janela de captura
  temporária rouba o foco do jogador. (TASK-RF-046, TASK-RF-022)
- **Tecla que "não faz nada" em modo travado** (reprodução, sorteio em andamento) deve dizer por quê; travas valem
  para tecla, clique e resposta de rede atrasada. (TASK-BG-009, TASK-RF-049)

## 2. Estados e pausa

- **"Pausa" com dois sentidos:** a pausa do modo principal também armava a bola; o carrinho precisou de pausa
  própria. Nomeie estados pelo que fazem. (TASK-RF-002)
- **Reaproveite sistemas** (bola, lançador, HUD) registrando-os no app do modo novo, em vez de recriar.
  (TASK-RF-002)
- **Música × mudo:** separar "música ligada" de "mudo global" permite desligar a trilha mantendo efeitos. (TASK-RF-044)

## 3. HUD e placar

- **Texto que pisca e empurra o layout:** contêiner com largura/altura fixas e rótulos curtos previsíveis para texto
  que muda por fase. (TASK-RF-034)
- **Espaço fantasma:** em flexbox, esconder com `Display::None`, não só `Visibility::Hidden`. (TASK-RF-039)
- **Relayout a cada quadro:** não escreva em nó/visibilidade/estilo se o valor não mudou. (TASK-RF-042)
- **Cartões de informação:** linhas curtas (≤ 48 caracteres), uma informação por linha, sem encadear com "·";
  divergência mostrada como "Esperado"/"Saiu"; arquivo só pelo nome. (TASK-BG-009)
- **Interface maior no celular**, com a mesma proporção da tela que no PC. (TASK-SPIKE-019)

## 4. Fontes e texto

- **Fonte padrão sem acento:** a do Bevy 0.20 não tem acentos; carregue uma fonte completa (Noto Sans) para a UI.
  (TASK-RF-022)
- **Glifo ausente:** Noto Sans Regular não tem caracteres de desenho de caixa (U+2500); use texto puro.
  (TASK-RF-038)
- **Maiúsculas com acento:** `FString::ToUpper` do Unreal não sobe acento ("Média" → "MéDIA"); use `FText::ToUpper`.
  (TASK-SPIKE-028)
- **Glifos corrompidos no Vulkan** (UI Toolkit do Unity) ao renderizar uma segunda câmera no meio do quadro: mover o
  render da câmera para `WaitForEndOfFrame`. (TASK-SPIKE-025)

## 5. Web e celular

- Item de grade CSS não encolhe abaixo do conteúdo sem `min-width: 0`: um código longo empurrava os botões para fora
  da tela no celular. (TASK-SPIKE-011)
- Escala de resolução na web se faz pela página (pai menor, canvas ampliado por CSS), não pelo fator de escala da
  engine. (TASK-SPIKE-006)

## 6. Painel de opções

- Gerado do contrato: só as opções que a engine tem, opção indisponível com motivo, padrão do contrato.
  (TASK-SPIKE-028)
- Grupos com rótulo (qualidade, exclusivos da engine) em vez de lista plana.
- Separe seletores que o usuário percebe como coisas diferentes (cor do LED principal × secundário). (TASK-RF-038)

## 7. Áudio

- `DefaultPlugins` do Bevy 0.20 já traz áudio e `.ogg`; não adicione crate. (TASK-RF-035)
- Loop sem clique na emenda: índice circular (`idx % n`) no sintetizador e eco estéreo contínuo. (TASK-RF-035)
- Uma aba esquecida tocando música atrapalha medições e validação; feche players ao fim. (TASK-BG-021)
