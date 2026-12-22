---
name: pipeline-blender-gltf
description: Pipeline de assets 3D de jogo por script no Blender (bpy/bmesh) até glTF/GLB para várias engines e para a web: gerador idempotente, normais, z-fighting, colisor × malha, compressão (meshopt, quantização, brotli) e validação. Use ao gerar ou corrigir modelos por script, exportar glTF, comprimir para web ou investigar sombreamento errado, faces piscando e peças desalinhadas.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Gerar, corrigir e comprimir modelos 3D por script no Blender até o glTF.
  diferenca: Trata do modelo. Imagem escura, lavada ou borrada na cena é `iluminacao-e-pos-pbr`; levar a cena a outra engine é `portar-cena-entre-engines`.
---

# Habilidade · Pipeline Blender → glTF por script

Aprendido gerando o globo de sorteio, a mesa, a catraca de acrílico e um estúdio de TV por script Python no Blender,
exportados em glTF para Bevy, Godot, Unity, Unreal, Babylon.js e Three.js.

Formato: **Sintoma** · **Causa** · **Faça**. Entre parênteses, a tarefa de origem no repositório `motor_fisica_bolas`.

## 1. Princípios

- **Gerador único:** toda mudança visual se faz no script e se regera o `.glb`; nunca editar o `.glb` à mão (a próxima
  regeração apaga). O `.blend` de entrada pode morar fora do git; passe-o por argumento (`--entrada`).
- **Idempotente:** o script apaga e recria os objetos que gera (por prefixo de nome), sem duplicar se o `.blend` for
  salvo com eles. (TASK-RF-050)
- **Asserções no script:** alturas e folgas medidas no modelo atual viram `assert` com mensagem clara; se o modelo
  mudar, o script falha alto. (TASK-RF-056)
- **Validador da Khronos** (glTF Validator) com 0 erros e 0 avisos em cada versão exportada. (TASK-RF-056)

## 2. Armadilhas do Blender por script

- **Sai com código 0 quando o script falha.** Rode com `blender -b --python-exit-code 1 --python script.py`, senão a
  automação acha que deu certo. (TASK-RF-056)
- **`matrix_world` velha:** ao anexar filho a um pai recém-posicionado, chame `view_layer.update()` antes; senão o
  filho herda a posição antiga e sobe junto. (TASK-RF-056)
- **`BVHTree` do depsgraph não vê a malha editada** no mesmo passo; monte a árvore a partir do `bmesh` editado.
  (TASK-RF-056)
- **Alça AUTO de Bézier faz barriga** ao descer para um trecho plano; alças horizontais deixam o trecho reto.
  (TASK-RF-056)
- **Variável `_` reaproveitada** entre laços aninhados quebrou um laço de folga; dê nomes. (TASK-RF-056)
- **Margem de corte menor que meio segmento** recria a tampa no mesmo lugar. (TASK-RF-056)
- **Nós de shader por tipo, não por nome:** nomes são traduzidos na interface
  (`n.type == "BSDF_PRINCIPLED"`).

## 3. Normais e sombreamento

- **Tampas planas escuras em cilindros procedurais:** aplique Edge Split (~35°) e `bmesh.ops.recalc_face_normals` antes
  de exportar. (TASK-RF-033)
- **Malha não-manifold:** `recalc_face_normals` pode deixar triângulos invertidos; em chapas alinhadas a um eixo, force
  o sinal da normal pelo plano depois de triangular. Faz diferença em material transparente (blend). (TASK-RF-043)
- **Z-fighting em faces de dois lados:** material com `use_backface_culling = False` (doubleSided no glTF) faz faces
  coplanares de normais opostas brigarem no Z-buffer quando vistas por dentro. Tampas coplanares de raios diferentes
  não saem com "remove doubles": remova a ilha interna. (TASK-RF-037)

## 4. Malha visual × colisor

- Desalinhamentos pequenos (5,7°, 24,5 mm) entre a malha e o colisor analítico geram interpenetração visual e
  prateleiras fantasmas. Sobreposição em raio-X no Blender e gizmos dos colisores no jogo mostram na hora.
  (TASK-RF-031, TASK-RF-032)
- Exporte do script as medidas que a física usa (alturas, raios, posições de pino) em vez de copiar números.

## 5. Exportação e compressão

- **Duas versões:** a original sem compressão (universal, para engines nativas) e a compacta para web (meshopt +
  quantização + brotli). Algumas engines não leem `EXT_meshopt_compression`, `KHR_mesh_quantization` nem
  `KHR_texture_basisu` (Bevy 0.20). (TASK-SPIKE-005)
- **Regravar o `.glb` do Blender com glTF-Transform piora o brotli** (atributos intercalados): a versão sem compressão
  é a que saiu do Blender. (TASK-SPIKE-005)
- **`meshopt()` assa a dequantização nos nós com malha e sem filhos:** nó animado (rotor, roda) precisa ter a malha
  num filho, senão a pose quebra. (TASK-SPIKE-007)
- **Contagem de triângulos depois do `dedup`** subconta por malha; conte pelos nós. (TASK-SPIKE-005)
- **Nome semântico fica no nó pai** do glTF; a engine reestiliza procurando no pai. (TASK-RF-036)
- **Peças com pivô próprio** (roda, garfo) para animação ou sandbox: pivô no lugar certo no Blender, não corrigido na
  engine. (TASK-RF-056)
- Textura LED/telão embutida no glb (1024×512) mantém o asset portátil num arquivo só. (TASK-RF-033)

## 6. Mapeamento de UV de primitivas da engine

- Esfera UV do Bevy 0.20 tem os polos em Z; projeção esférica com a mesma convenção elimina distorção polar.
  (TASK-RF-022, TASK-RF-032)
- Faces laterais do `Cuboid` do Bevy mapeiam a textura em pé: uma faixa 512×32 virou listras. Para painéis, use
  malha própria do Blender. (TASK-RF-022)
