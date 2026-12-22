---
name: iluminacao-e-pos-pbr
description: Iluminação PBR, IBL, luzes de área, neblina volumétrica e pós-processamento (tonemapping, AA, SSR, SSAO, bloom, lens flare) em jogos, com as armadilhas reais de imagem preta, véu, metal preto, borrão temporal e efeitos que dependem de outros. Use ao montar luz de cena, presets gráficos, tema claro/escuro ou depurar imagem lavada, escura ou borrada.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Montar luz, reflexo, neblina e pós-processamento, e corrigir imagem preta, lavada ou borrada.
  diferenca: Trata da imagem numa engine. Igualar a luz entre engines é `portar-cena-entre-engines`; TV, retrovisor ou minimapa é `cameras-secundarias-e-render-to-texture`.
---

# Habilidade · Iluminação e pós-processamento PBR

Aprendido iluminando um estúdio de TV fechado com um globo metálico e de acrílico, LEDs neon e bolas foscas, em seis
engines, com tema claro e escuro e presets mínimo/médio/alto.

Formato: **Sintoma** · **Causa** · **Faça**. Entre parênteses, a tarefa de origem no repositório `motor_fisica_bolas`.

## 1. Base de luz

- **Metal e acrílico precisam de contraste no ambiente:** um HDRI com faixas escuras e softboxes compactos; HDRI
  uniforme deixa o metal chapado. Exposição balanceada (IBL × luz principal) antes de mexer em material.
  (TASK-RF-032)
- **Metal sem IBL fica preto** (e com a própria cor base, branco): perfis sem IBL precisam de cor fixa para metais.
  (TASK-SPIKE-007)
- **Cenário fechado 360°:** use luzes internas (spots da treliça); a direcional externa gera sombra do forro sobre a
  cena. (TASK-RF-033)
- **Material realista vem de referência:** borracha maciça é fosca-aveludada (rugosidade ~0,74, reflectância ~0,22,
  sem verniz). (TASK-RF-032)
- **Luz de área (LTC)** pode exagerar numa engine: o tampo escuro continuou claro (brilho 223 × 124 sem elas). Ajuste
  a força da luz por engine, não a cor do material. No Bevy 0.20, `RectLight` exige a feature `area_light_luts`.
  (TASK-RF-058, TASK-RF-036)
- **Tema claro/escuro muda só a luz,** com os materiais nas cores de uma tabela única; senão as engines divergem.

## 2. Neblina volumétrica

- **Véu leitoso sobre a cena:** a auto-emissão do volume de neblina (`light_intensity`) liga luz ambiente na neblina.
  Mantenha-a em 0 e limite a luz volumétrica aos holofotes. (TASK-RF-036)
- **Feixes sumiram e o custo ficou:** no Bevy 0.20, `light_tint` e `light_intensity` do volume multiplicam o
  in-scattering das luzes volumétricas; 0 ou preto anulam os feixes, mas o raymarch continua sendo pago.
  (TASK-RF-041)
- **Cones nítidos sem névoa:** densidade baixa (0,030) + absorção mínima (0,008) + intensidade artística alta (10,5),
  sob exposição física. (TASK-RF-041)
- Neblina volumétrica pode não existir em renderizadores de compatibilidade/web (Godot `gl_compatibility`, Unity web:
  kernel ausente). (TASK-SPIKE-016, TASK-SPIKE-027)

## 3. Pós-processamento

- **Borrão em objeto rápido:** TAA + SSR arrastam a imagem de bolas numeradas girando; SMAA + nitidez (CAS) sem TAA
  eliminou o borrão e recuperou ~20 FPS. Em perfil "normal", prefira efeitos que não embaçam. (TASK-RF-041)
- **Tonemapper:** escolha um padrão (ACES fitted) e iguale entre engines pela exposição (o ACES do Three multiplica
  por 1/0,6). (TASK-RF-038, TASK-SPIKE-008)
- **Dependências escondidas:** lens flare = intensidade × bloom (sem bloom não há flare); reflexos de Lumen exigem GI
  de Lumen; SSR do Babylon supõe imagem em gama e sem borrão de rugosidade (use entrada/saída lineares,
  `blurDispersionStrength > 0`, `useFresnel`). (TASK-SPIKE-028, TASK-SPIKE-009)
- **Imagem lavada no SSAO:** SSAO2 do Babylon precisa de meio-float sobre HDR e `textureSamples = 4`; GTAO do Three
  pede pré-passe com normal de vista. (TASK-SPIKE-007, TASK-SPIKE-008)
- **Escalabilidade da engine sobrescreve** suas configurações de sombra/AA/reflexo: aplique o preset dela antes.
  (TASK-SPIKE-028)
- **AA disponível depende do pipeline:** deferred não tem MSAA (Unreal); SMAA pode existir sem aparecer na interface.
  Confira no código da versão. (TASK-SPIKE-028)
- **Transparência no canvas mistura em sRGB:** camadas finas ficam mais escuras que na mistura linear.
  (TASK-SPIKE-008)

## 4. Tela preta ao trocar efeito com o jogo rodando

- **Babylon WebGPU:** ligar SSR em execução deixava a cena preta. Malhas-fonte de instâncias fora de `scene.meshes` não
  recebem o "materiais sujos" quando o pré-passe ganha alvos; o shader fica compilado para o MRT antigo. Correção:
  `resetDrawCache()` nas fontes ao trocar o pré-passe. **Abrir já no preset não reproduz**: o defeito só aparece quando
  o pré-passe cresce com a cena rodando. Teste sempre troca de preset em execução, nos dois sentidos. (TASK-BG-022)
- **Câmeras secundárias no deferred** sem os pré-passes desenham só a geometria transparente. (TASK-RF-039)

## 5. Presets

- **Mínimo para celular:** o custo é de luzes, sombras, IBL, verniz e pós, não de pixels; corte esses primeiro.
  (TASK-SPIKE-007)
- **Preset "base" limpo:** desligue de verdade (esconda luzes de área desligadas, tire pré-passes não usados), não só
  zere intensidades. (TASK-RF-040)
- **Modo "só chão"** que apaga HDR/IBL/neon no render, não só nas flags, mistura cenário com efeitos; separe os dois.
  (TASK-SPIKE-020)
- Cada preset documenta o que liga e por quê; exceções por engine ficam declaradas no contrato.
