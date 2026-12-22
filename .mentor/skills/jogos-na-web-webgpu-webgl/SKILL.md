---
name: jogos-na-web-webgpu-webgl
description: Jogos 3D no navegador (WebGPU e WebGL2) com Babylon.js, Three.js, Bevy web ou Godot web, desktop e celular: escolha de engine, física em Web Worker, contexto seguro, fallback WebGPU→WebGL2, tamanho do pacote, bundler, medida e servidor local. Use ao criar ou portar jogo para web, testar no celular ou investigar tela preta, FPS baixo ou WebGPU ausente.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Fazer jogo 3D rodar no navegador e no celular, com WebGPU ou WebGL2.
  diferenca: Trata do navegador. Exportar para desktop ou Android é `build-e-exportacao-de-jogos`; só medir FPS é `medicao-de-desempenho-em-jogos`.
---

# Habilidade · Jogos na web (WebGPU e WebGL2)

Aprendido levando um sorteio 3D (globo, estúdio, 60 bolas) ao navegador em Bevy web, Babylon.js 9.39 e Three.js
r187, no desktop e num Android intermediário (Galaxy M35). O Babylon foi escolhido (passa no celular e venceu o
veredito de beleza); o Bevy web não passou no celular.

Formato: **Sintoma** · **Causa** · **Faça**. Entre parênteses, a tarefa de origem no repositório `motor_fisica_bolas`.

## 1. Arquitetura

- **Física no Web Worker** (núcleo em wasm32) e render na página, com quadro de estado versionado. A razão
  custo/tempo ficou 0,41 no desktop e 0,71 no celular (picos 1,2): o celular pediu só folga inicial, não outra
  arquitetura. (TASK-SPIKE-004)
- **Autoteste de determinismo no navegador:** a página roda os casos de referência e compara os digests.
  (TASK-SPIKE-004)
- **Contratos de cena iguais aos do nativo** (glb + cena.json): as três engines web leram os mesmos arquivos sem
  mudança. (TASK-SPIKE-007)

## 2. WebGPU, WebGL2 e contexto seguro

- **Sem `navigator.gpu` no celular:** Chrome do Android por HTTP num IP da rede local não é contexto seguro. Use
  HTTPS (ou `localhost` via encaminhamento de porta) para testar WebGPU no aparelho. (TASK-SPIKE-004, TASK-SPIKE-007)
- **`requestAdapter` demora** (5,7 a 13,9 s no M35): limite de tempo e queda para WebGL2. (TASK-SPIKE-006)
- **Backend escolhido na compilação** (Bevy 0.20): dois `.wasm`, e a página escolhe por `navigator.gpu`.
  (TASK-SPIKE-006)
- **WebGPU não é sempre mais rápido:** liga efeitos a mais (env map gerado, clustering na GPU); o Bevy web rendeu 83 ×
  103 FPS no WebGL2. (TASK-SPIKE-006)
- **Limites do WebGPU:** número de uniform blocks por estágio corta luzes (Babylon: 8 por material) e bytes por amostra
  do pré-passe limitam SSAO+SSR+TAA juntos (`setMaximumLimits`). (TASK-SPIKE-009)
- **Recurso que o renderizador web não tem:** compute com `#pragma only_renderers` sem webgpu ("Kernel not found"),
  neblina volumétrica no modo compatibilidade. Renderizador web próprio, efeitos indisponíveis com motivo.
  (TASK-SPIKE-027, TASK-SPIKE-016)

## 3. Desempenho no celular

- O custo é de luzes, sombras, IBL, verniz e pós, não de pixels: tirar as luzes levou de 9 para 57 FPS; cortar
  resolução quase não mudou. (TASK-SPIKE-007)
- Alvo intermediário HalfFloat + MSAA copiado para a tela (tonemapping no renderizador) custa por pixel; no perfil
  leve, tonemapping por material e saída direta. (TASK-SPIKE-008)
- Escala de resolução pela página (canvas menor ampliado por CSS); o `scale_factor_override` do Bevy não reduz o
  canvas na web. (TASK-SPIKE-006)
- Celular deitado × em pé mudou o tempo de GPU (31,6 → 18-20 ms) com os mesmos pixels; 40 FPS fixos = VSync 120/3.
  (TASK-SPIKE-019)
- Celular sempre no perfil mínimo; o perfil normal sem efeitos que embaçam.

## 4. Pacote e carregamento

- Tamanho: Bevy web 6,0 a 6,5 MB; Babylon ~1,6 MB brotli; cena compacta 0,87 MB brotli (meshopt + quantização).
  (TASK-SPIKE-006, TASK-SPIKE-007, TASK-SPIKE-005)
- **Bundler remove módulos de efeito colateral** (Babylon com esbuild): desligue a tela de carregamento, defina o
  material padrão e importe a extensão WebGPU de render target múltiplo para o SSAO. (TASK-SPIKE-007)
- **Primeiro quadro** perto de 5 s no Firefox: meça abertura separada do FPS, inclusive busca de cena e shaders.
  (TASK-SPIKE-007)
- **`meshopt()` e nós animados:** malha do nó animado num filho antes de comprimir. (TASK-SPIKE-007)

## 5. Medir e testar

- **Aba ou painel escondido freia o rAF:** meça num navegador de verdade, em primeiro plano. (TASK-SPIKE-004,
  TASK-SPIKE-006)
- **Firefox snap sem interface não tem compositor:** o rAF não dispara e o snap recusa sinal de encerramento.
  (TASK-SPIKE-004)
- **Porta ocupada** (8080): servidor local com porta livre escolhida ou parametrizada. (TASK-SPIKE-004)
- **Worktree sem `node_modules`:** aponte para o da pasta principal (atalho) para o servidor subir. (TASK-BG-022)
- **Defeitos que só aparecem trocando efeito em execução** (tela preta ao ligar SSR no WebGPU): teste troca de preset
  com a cena rodando. (TASK-BG-022)
- Aba de teste com música esquecida aberta: feche players ao fim. (TASK-BG-021)

## 6. Notas por engine (detalhe nas skills próprias)

- **Babylon:** `maxSimultaneousLights`; SSAO2 com meio-float e 4 amostras; SSR com entrada/saída lineares; instâncias
  e PrePass (`resetDrawCache`). Ver `babylon-9-webgpu-benchmark`.
- **Three:** ACES × 1/0,6; hemisférica ÷ π; `glslFn` não recebe textura (nomear o nó); `chromaticAberration` quebra
  com centro nulo; luz de área emite em −Z local. (TASK-SPIKE-008, TASK-SPIKE-009)
- **Bevy web:** shaders de material em WESL; WGSL de referência entra colado num fragment WESL. (TASK-SPIKE-006)
- **Godot web:** exportação Compatibility (WebGL2) com GDExtension em wasm32-emscripten; ver `godot-4-8-benchmark`.
