---
name: cameras-secundarias-e-render-to-texture
description: Câmeras secundárias, picture-in-picture, telas de TV no cenário, retrovisores e render-to-texture em jogos (Bevy, Godot, Unity, Unreal, Babylon) sem dobrar o custo do quadro nem gerar imagem preta, UI na câmera errada ou contraste perdido. Use ao criar PiP, monitor/TV dentro da cena, minimapa, câmera de replay ou várias câmeras ao vivo.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Criar câmera extra, como TV no cenário, retrovisor, minimapa ou quadro dentro do quadro.
  diferenca: Trata de mais de uma câmera ao mesmo tempo. Luz e efeitos da câmera principal são `iluminacao-e-pos-pbr`; placar e menus são `ui-input-e-hud-em-jogos`.
---

# Habilidade · Câmeras secundárias e render-to-texture

Aprendido com uma "CAM 2" de close-up da captura da bola, PiP lateral e até 7 TVs 3D no cenário mostrando cada globo,
em Bevy e repetido em Godot, Unity, Unreal e Babylon.js.

Formato: **Sintoma** · **Causa** · **Faça**. Entre parênteses, a tarefa de origem no repositório `motor_fisica_bolas`.

## 1. Custo: a regra principal

Cada câmera ativa é **mais uma cena inteira** desenhada (sombras e pós incluídos). Por isso:

- **Ligue sob demanda:** a câmera secundária fica inativa fora do momento em que importa (`is_active` condicional no
  Bevy, render target removido da pipeline nas outras). Custo fora da captura: 0 ms. (TASK-RF-034)
- **Baixa resolução e sem MSAA:** 480×300 (ou 320×200) com `Msaa::Off` mantiveram 120 FPS durante a captura.
  (TASK-RF-034)
- **Ociosa = imagem 2D em cache:** manter a TV 3D em rodízio ocioso a cada quadro dobrou o tempo de render; desligar e
  mostrar um cartão 2D guardado zerou o custo ocioso. (TASK-RF-040)
- **Várias ao vivo: intercale.** 60 FPS de TV até 2 globos, 30 FPS com 3 a 6 capturas simultâneas e rodízio ocioso:
  50 a 60 FPS com 6 TVs 3D e a pilha gráfica completa. (TASK-RF-039)
- **Lista de desenho mínima:** só o alvo (globo + bolas) na câmera de close-up. (paridade-benchmark-engines)
- **Primeira vista compila shaders:** cada câmera nova engasga na primeira vez (PSO); aqueça antes de medir.
  (TASK-SPIKE-028)
- **Tela 2D desenhada só quando muda** (Unreal `BeginDrawCanvasToRenderTarget`), não a cada quadro. (TASK-SPIKE-028)

## 2. Imagem errada ou preta

- **Só aparece o transparente:** no pipeline deferred do Bevy 0.20, toda câmera com `RenderTarget::Image` precisa dos
  mesmos pré-passes (`DepthPrepass` + `DeferredPrepass`). Itere sobre todas as câmeras secundárias, não use
  `single()`. Ao sair do deferred, remova os pré-passes delas também. (TASK-RF-039, TASK-RF-040)
- **Preto com sombra de spot:** no Godot 4.8 `gl_compatibility`, um `SubViewport` com atlas de sombra posicional 0
  renderiza preto quando há spot com sombra; use 256 e compartilhe o `world_3d`. (godot-4-8-benchmark)
- **Contraste perdido na TV:** a captura do Unreal em `FinalColorLDR` já sai tonemapeada e, usada como emissivo, passa
  pelo tonemapper de novo; use ganho menor no ao vivo. (TASK-SPIKE-028)
- **Troca de pós-processamento com a cena rodando** pode deixar malhas compiladas para o alvo antigo (tela preta no
  Babylon WebGPU); teste ligar/desligar efeitos com câmeras secundárias ativas. (TASK-BG-022)

## 3. UI e câmeras

- **UI some da câmera secundária (ou aparece nela):** no Bevy 0.20, `RenderTarget::Image` é componente próprio na
  `Camera3d` e `IsDefaultUiCamera` na câmera principal fixa onde a UI desenha. (TASK-RF-034)
- **Glifos corrompidos** no UI Toolkit (Unity, Vulkan) quando a segunda câmera renderiza no meio do quadro: chame o
  render dela em `WaitForEndOfFrame`. (TASK-SPIKE-025)

## 4. Enquadramento

- Câmera de close-up com alvo calculado da geometria (posição da calha, raio do globo), não número mágico por engine.
- PiP restrito ao caso em que faz sentido (1 globo); com vários, cada TV mostra o seu.
- Confira a pose nas engines com conversão de eixos (glTF → Unity nega X).

## 5. Checklist

1. Câmera inativa fora do uso? 2. Resolução e AA reduzidos? 3. Pré-passes iguais aos da principal no deferred?
4. Ociosa vira 2D em cache? 5. Medido com 1 e com N câmeras ativas, depois do aquecimento?
