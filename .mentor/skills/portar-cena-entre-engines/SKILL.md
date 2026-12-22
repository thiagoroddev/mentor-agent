---
name: portar-cena-entre-engines
description: Levar a mesma cena 3D (modelo, materiais, luzes, câmeras, pós-processamento, painel de opções) para várias engines (Bevy, Godot, Unity, Unreal, Babylon.js, Three.js) e conseguir imagens equivalentes. Use ao portar jogo ou cena entre engines, criar contrato neutro de cena/opções, calibrar luz e exposição por engine ou comparar capturas.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Levar a mesma cena para outra engine com imagem equivalente.
  diferenca: Compartilha o visual. Compartilhar regras e física é `nucleo-de-simulacao-compartilhado`; montar a luz numa engine só é `iluminacao-e-pos-pbr`.
---

# Habilidade · Portar uma cena entre engines

Aprendido levando um globo de sorteio com estúdio de TV, de Bevy para Godot, Unity, Unreal, Babylon.js e Three.js, com
o mesmo glTF, o mesmo núcleo de física e o mesmo painel de efeitos descrito num contrato JSON. As peculiaridades de cada
engine estão nas skills `godot-4-8-benchmark`, `unity-6-7-urp-benchmark`, `unreal-5-9-benchmark`,
`babylon-9-webgpu-benchmark` e `paridade-benchmark-engines` (quando existirem no projeto). Aqui fica o que vale para
todas.

Formato: **Armadilha** · **Por quê** · **Faça**. Entre parênteses, a tarefa de origem no repositório
`motor_fisica_bolas`.

## 1. Contratos neutros, não código copiado

- **Cena:** glTF único (geometria + nomes de nós) e um `cena.json` com luzes, câmeras e materiais por nome. Toda
  engine lê o mesmo arquivo; ninguém reescreve valores à mão.
- **Painel de opções:** um contrato com cada efeito, por engine: `tem` (existe), opções que existem, padrão, motivo
  de indisponibilidade e a API nativa usada. A UI de cada engine é **gerada do contrato**; lista de opções escrita no
  código de uma engine diverge na primeira mudança. (TASK-SPIKE-028)
- **Calibração por engine e tema no contrato** (`base`, `ajuste`, `cena`), não espalhada pelo código.
- **Teste que prende o app ao contrato** (`include_str!` do JSON num teste) evita a engine de referência sair dele.
  (TASK-SPIKE-020)
- **Efeito sem equivalente:** fica indisponível com o motivo escrito ("depende do bloom", "o deferred não tem MSAA"),
  nunca some e nunca é imitado por outro efeito com o mesmo nome.

## 2. Unidades de luz e exposição não batem

- **Tonemapper:** o ACES do Three multiplica a cor por 1/0,6; exposição 0,6 iguala ao ACES fitted do Bevy e do
  Babylon. (TASK-SPIKE-008)
- **Luz ambiente:** o Three divide a hemisférica por π; a hemisférica PBR do Babylon não: × π para a mesma luz.
  (TASK-SPIKE-008)
- **Exposição física × artística:** sob `Exposure::BLENDER` do Bevy (~0,001 de ganho linear) as intensidades viram
  números enormes (IBL ~420, key ~5.200). Converta por exposição, não por "parecer igual". (TASK-RF-032, TASK-RF-041)
- **Exposição automática** (Unreal) apaga a diferença entre temas e entre presets; trave-a para comparar.
  (TASK-SPIKE-028)
- **Emissão no renderizador de compatibilidade** da Godot ignora os atributos de câmera e satura LEDs: ganho emissivo
  próprio (0,0002) nesse renderizador. (TASK-SPIKE-016)
- **Luz de área exagera** em algumas engines: a cor base escura não basta, o ajuste é na força da luz por engine.
  (TASK-RF-058)
- **Eixo da luz de área:** no Three ela emite no −Z local, o mesmo eixo do `cena.json`; confira em cada engine.
  (TASK-SPIKE-008)

## 3. Limites que cortam luzes em silêncio

- Babylon: `PBRMaterial` aceita 4 luzes por padrão (suba `maxSimultaneousLights`); no WebGPU, no máximo 8 por material,
  e as últimas da lista são ignoradas. (TASK-SPIKE-007, TASK-SPIKE-009)
- Duas luzes direcionais no Unreal disputam o sombreamento e o sol da atmosfera. (TASK-SPIKE-028)
- Conte as luzes que **afetam** cada material, não as que existem na cena.

## 4. Materiais e glTF

- **Cores numa versão só.** As cores vêm de uma tabela (o tema escuro da engine de referência), nunca do material do
  glTF exportado em outra iluminação; claro/escuro muda **só a luz**. Senão cada engine "corrige" a cor e a paridade
  some.
- **Nome semântico no nó pai:** malhas importadas do Blender ficam como filhas; ao reestilizar, procure o nome no pai.
  (TASK-RF-036)
- **Material compartilhado é reaplicado a cada malha:** qualquer simplificação de tema precisa ser idempotente.
  (TASK-SPIKE-007)
- **Metal sem IBL fica preto, e com a própria cor base fica branco:** no perfil mínimo, metais precisam de cor fixa
  por grupo. (TASK-SPIKE-007)
- **Eixos:** importadores convertem mão (glTFast nega X e ajusta o quatérnio). Valide visualmente o sentido de giro e
  a posição de peças assimétricas. Winding de faces também muda (Babylon right-handed).
- **Extensões de compressão** que uma engine não lê (meshopt, quantização, basisu): mantenha a versão sem
  compressão como original. (TASK-SPIKE-005)
- **Luzes e cores do spawn não são as efetivas** se um painel recolore no primeiro quadro; meça depois dele.
  (TASK-SPIKE-005)

## 5. Pós-processamento: dependências escondidas

- Lens flare depende da intensidade do bloom (Unreal); reflexos de Lumen exigem o GI do Lumen; o Lumen por software
  exige campos de distância, que ligam DFAO e sombras por campo juntos. (TASK-SPIKE-028)
- A escalabilidade da engine reescreve cvars de sombra, AA, neblina e reflexos: aplique o preset de escalabilidade
  primeiro e os seus ajustes depois. (TASK-SPIKE-028)
- Neblina volumétrica com auto-emissão vira véu sobre a cena; restrinja a luz volumétrica aos holofotes.
  (TASK-RF-036, TASK-RF-041)
- SSAO/SSR/TAA juntos estouram o limite de bytes por amostra do pré-passe no Babylon WebGPU (`setMaximumLimits`).
  (TASK-SPIKE-009)
- Ver também `iluminacao-e-pos-pbr`.

## 6. Comparar imagens

- **Mesma câmera, mesma resolução, mesmo instante da simulação** (simulação determinística, captura por tick).
- **O harness não pode mudar o estado:** o argumento de captura largava o sorteio numa engine e não na outra.
  (TASK-SPIKE-028)
- Compare em escala 1:1 ou por medida (luminância média por região: piso, tampo, estúdio). Mosaicos com escalas
  diferentes geram leitura errada. (TASK-SPIKE-028)
- Calibre uma grandeza por vez (força da IBL, depois área, depois holofotes) e grave o resultado no contrato.
- Configuração salva pelo jogo entre aberturas (painel salvo em `~/.config/...`) mascara a mudança do contrato:
  apague antes de validar. (TASK-SPIKE-028)

## 7. Ordem de trabalho que funcionou

1. Engine de referência primeiro, com o contrato saindo dela.
2. Uma segunda engine iguala e vira prova de que o contrato é suficiente.
3. As demais entram uma por vez, com capturas A/B da referência no mesmo instante.
4. Capacidade de cada engine conferida no código-fonte/pacote instalado da versão usada, nunca de memória.
