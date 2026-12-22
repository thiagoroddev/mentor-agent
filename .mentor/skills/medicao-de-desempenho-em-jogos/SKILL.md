---
name: medicao-de-desempenho-em-jogos
description: Medir FPS, tempo de quadro, 1% low e engasgos de jogos (desktop, web, Android) sem enganos de VSync, compositor, aba escondida, build debug, aquecimento de shaders ou máquina ocupada; e otimizar com base em medida. Use ao criar benchmark, comparar engines/presets, investigar queda de FPS ou otimizar render.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Medir FPS e engasgos sem engano e otimizar com base na medida.
  diferenca: Trata de velocidade. Defeito que não é lentidão é `diagnostico-de-bugs-em-jogos`; logs e métricas de sistema são `observabilidade-logs`.
---

# Habilidade · Medição de desempenho em jogos

Aprendido medindo a mesma cena (globo de sorteio, estúdio, até 7 globos e 420 bolas) em Bevy, Godot, Unity, Unreal,
Babylon.js e Three.js, no desktop Linux, no navegador e num celular Android intermediário (Galaxy M35). Quase todo
número errado veio do **ambiente de medida**, não da engine.

Formato: **Engano** · **Causa** · **Faça**. Entre parênteses, a tarefa de origem no repositório `motor_fisica_bolas`.

## 1. Antes de medir (lista de conferência)

1. **Release** (e o perfil de distribuição da engine: Shipping no Unreal, build sem Development no Unity). FPS de
   debug mede o compilador, não o jogo. (TASK-SPIKE-001)
2. **VSync desligado** para medir capacidade (`AutoNoVsync`/`Immediate`), ligado só para medir experiência.
3. **Máquina livre:** `ps -eo pcpu,comm --sort=-pcpu | head`. Uma build de outra engine derrubou 163 → 85 FPS.
   Com a máquina ocupada, compare efeitos e imagens, não números. (TASK-SPIKE-028)
4. **Janela/aba em primeiro plano e visível.** Aba ou painel escondido freia o `requestAnimationFrame` (mediana de
   33 ms no painel embutido do app); o tempo de quadro web só vale num navegador de verdade em primeiro plano.
   (TASK-SPIKE-004, TASK-SPIKE-006)
5. **Shaders aquecidos:** cache de PSO/pipeline carregado antes da medida; cada câmera nova compila na primeira
   vista (0,1 a 0,5 s no Unreal). (TASK-SPIKE-028)
6. **Mesma resolução, mesmo cenário, mesmo instante** da simulação (determinística) em todas as engines.

## 2. Enganos que aconteceram

- **95,9 FPS "constantes" com a GPU a 9%.** Wayland com dois monitores de taxas mistas (120 Hz + 60 Hz) quantizava 1
  de cada 5 quadros para 2× VSync: `4/5 × 119,93 = 95,94`. O motor entregava 280 FPS. *Faça:* meça
  `gpu_busy_percent` e desligue o VSync antes de culpar a cena; o estúdio inteiro (156 malhas) custava 0,05 ms.
  (TASK-RF-042)
- **Engasgo que não era do render.** O quadro longo era o reinício dos 7 globos e a espera do primeiro bloco da física.
  *Faça:* a série de quadros começa **na largada**, não no clique de "Medir"; marque eventos na série.
  (TASK-SPIKE-028)
- **Diagnóstico de render somado errado.** O diagnóstico de render do Bevy 0.20 grava uma medida **por câmera** no
  mesmo lote; somar o histórico do lote, não pegar a última. (TASK-SPIKE-022)
- **Tempos de thread logo depois da carga** (Unreal `GGameThreadTime`) vêm sujos; descarte o início. (TASK-SPIKE-028)
- **Captura por contagem de quadros** pegou a câmera ainda em trânsito (a janela rodava bem acima de 60 FPS). Use
  tempo real ou tempo da simulação para "quando capturar". (TASK-RF-022)
- **Primeiro quadro do navegador** no limite de 5 s: inclua a busca de assets e shaders no tempo de abertura, e meça
  separado do FPS. (TASK-SPIKE-007)
- **`requestAdapter` do WebGPU** levou de 5,7 a 13,9 s no celular: ponha limite de tempo e caia para WebGL2.
  (TASK-SPIKE-006)
- **Firefox snap sem interface** não tem compositor: o rAF não dispara. (TASK-SPIKE-004)

## 3. O que reportar

- FPS médio, **1% low** e **pior quadro**, número de **engasgos** (quadro > 2× a mediana, por exemplo), resolução,
  preset, número de entidades, máquina, versão.
- **Gravação só por ação humana** (botão Medir): abrir o jogo, rodar teste ou captura não grava rodada.
- Gravação em formato único, validado por esquema; o servidor recusa rodada fora do esquema.
- Hipótese não medida se escreve como hipótese ("GPU-bound ou limitado a 165 Hz: não medido").

## 4. Onde o custo está de verdade

- **Celular:** o custo é de luzes, sombras, IBL, verniz e pós-processamento, não de pixels nem de objetos. Cortar a
  resolução e o estúdio quase não mudou; tirar as luzes levou de 9 para 57 FPS. (TASK-SPIKE-007)
- **Custo fixo por quadro no celular:** um quarto dos pixels só dobrou o FPS no Bevy WebGL2; sobrou um custo fixo de
  centenas de ms (causa não isolada). Um renderizador web que desenha num alvo HalfFloat com MSAA e copia para a tela
  paga um custo fixo por pixel. (TASK-SPIKE-006, TASK-SPIKE-008)
- **WebGPU não é automaticamente mais rápido:** o Bevy web rendeu menos no WebGPU que no WebGL2 (83 × 103 FPS) por
  ligar efeitos a mais. (TASK-SPIKE-006)
- **Câmeras secundárias** dobram o custo se ficarem ativas; ver `cameras-secundarias-e-render-to-texture`.
- **Pós temporal (TAA + SSR)** custou ~20 FPS e borrou bola girando; SMAA + nitidez sem TAA resolveu os dois.
  (TASK-RF-041)
- **Mutação incondicional por quadro** (nó de UI, visibilidade, `is_active`, recurso de configuração) dispara relayout
  e detecção de mudança à toa. Escreva só quando o valor mudar. (TASK-RF-042)
- **Física:** meça a razão custo/tempo simulado (`r`). No navegador, `r` médio abaixo de 1 não basta: picos passam do
  tempo real, e uma folga inicial absorve. Um sorteio de 68 s roda em ~21 s sem render num núcleo. (TASK-SPIKE-004)
- **Tocar contra o relógio desde t = 0** gera esperas: o primeiro bloco de física custa ~85 ms; comece o relógio
  depois dele. (TASK-SPIKE-011)

## 5. Comparar engines com justiça

- Mesmo conteúdo, mesma câmera, mesmo instante; cada engine no **melhor caminho nativo dela** (instancing, sombras,
  pré-passe), sem desligar efeito só para ganhar FPS e sem medir com a cena parada.
- Efeito sem equivalente aparece como "indisponível, com motivo", nunca some em silêncio.
- A engine de referência visual não é limitada para igualar as outras.

## 6. Recursos da máquina durante o desenvolvimento

- Linker com depuração completa das dependências passou de 6,7 GB e travou uma máquina de 14 GiB;
  `debug = "line-tables-only"` nas dependências baixou para ~3 GB. (TASK-CHORE-005)
- Gates pesados num escopo com limite de memória (`systemd-run --user --scope -p MemoryMax=8G`) e jobs/threads de
  teste limitados; sem isso o OOM matou o editor. (TASK-REF-003)
