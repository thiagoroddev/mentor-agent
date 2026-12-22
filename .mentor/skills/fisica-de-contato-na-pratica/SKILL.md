---
name: fisica-de-contato-na-pratica
description: Contato e colisão em física de jogos (bolas, paredes, cantos, peças móveis, corpos articulados, pilhas densas) com as armadilhas reais de solver de penalidade, ganho de energia, túnel, contato enterrado e calibração de materiais. Use ao escrever ou depurar colisão, quique, atrito, rolamento ou ao calibrar materiais.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Escrever e calibrar colisão, quique, atrito e pilhas sem atravessar parede nem ganhar energia.
  diferenca: Trata de como os corpos se tocam. Resultado que muda entre máquinas é `determinismo-e-replay`.
---

# Habilidade · Física de contato na prática

Aprendido construindo um solver próprio de bolas (futsal, sorteio de borracha maciça, peças empurradas por um
carrinho, chute com pé articulado) e um globo com 60 bolas em pilha densa. Serve para solver próprio e também para
quem configura Rapier, Avian, PhysX ou Jolt: os sintomas são os mesmos.

Formato: **Sintoma** · **Causa** · **Faça** · **Prove**. Entre parênteses, a tarefa de origem no repositório
`motor_fisica_bolas`.

## 1. Testes que realmente pegam defeito de contato

- **Varredura de energia:** milhares de lançamentos aleatórios (3.000) contando os que ganham energia. Separa defeito
  novo de antigo: o ganho na parede já existia (60 casos antes, 68 depois da mudança). (TASK-BG-002)
- **Invariância de Galileu:** peça a *v* contra bola parada tem de dar o mesmo que bola a *v* contra peça parada.
  Barato e discriminante para contato com corpo em movimento. (TASK-RF-004)
- **Referência numérica antes de refatorar:** capture trajetórias e compare depois; prova que a extração não mudou o
  caminho no ar. (TASK-BG-002)
- **Teste no cenário real:** o teste da bola atravessando a parede passou antes da correção até usar a sala de 3 m e
  a bola de futsal do experimento. (TASK-BG-002)
- **Limite de teste chutado precisa de referência física** (a parede na mesma velocidade) antes de virar critério.
  (TASK-RF-003)
- **Com atuador, o balanço fecha descontando o trabalho dele;** e a varredura precisa garantir que o sorteio não
  nasça com a bola dentro da peça. (TASK-RF-004)

## 2. Armadilhas de solver

- **Bola apoiada atravessa a parede.** No ramo "no ar", o piso dá tempo de impacto zero com a bola apoiada e a parede
  nunca é testada. A parede precisa ser tratada dentro do ramo de rolamento. (TASK-BG-002)
- **Ganho de energia no canto.** Contato de penalidade com janela de vários passos precisa enxergar **todos** os planos
  durante a janela, não só o que abriu o contato. Medir a penetração só no plano do contato descartou a hipótese
  certa. (TASK-BG-003)
- **Ordem da soma de forças:** somar a partir do primeiro termo mantém idêntica a aritmética de um plano só e o
  benchmark byte a byte. (TASK-BG-003)
- **Qual contato é "o impacto"?** Num canto, o que termina por último pode não ser o impacto; registre o de maior
  velocidade de entrada. (TASK-BG-003)
- **Duas massas com passos diferentes.** Contato de penalidade que dura mais que o passo de quem integra o outro corpo
  precisa aplicar a reação em todo micropasso, não só no começo. Custo da janela por proximidade: ~1% de um núcleo.
  (TASK-RF-003)
- **Contato começando enterrado.** Toda troca instantânea de geometria perto da bola (trocar objeto, reiniciar,
  relançar) precisa de proteção contra contato que nasce com penetração, senão a bola é catapultada. Nos testes de
  chute, o pé começa recuado (x ≤ −0,30 m). (TASK-RF-004, TASK-RF-006)
- **Falso quique no descolamento:** segure o hand-off pé→voo até o pé sair de contato e prenda a altura mínima
  (r + 0,2 mm). (TASK-RF-021)
- **Atrito combinado pela média** entre bola e superfície, e sem resistência ao rolamento nos corpos: para parar a bola
  é preciso uma segunda superfície. Calibre o material da bola contra o mesmo material (borracha contra borracha)
  para servir também ao contato entre bolas. (TASK-RF-022, TASK-RF-024)
- **Ganho escondido no modelo de mola.** Um termo de "amassamento" punha o coeficiente de restituição efetivo em
  ~0,30 em impacto forte, qualquer que fosse o material. Superfície que absorve (rede de gol) precisa ser um **corpo
  que cede** (massa leve + mola + amortecedor), não um material. Para a bola de sorteio a catapulta foi zerada.
  (TASK-RF-022, TASK-RF-025)
- **Parâmetro declarado e não lido:** campos do perfil de material que o solver ignora. Confira no código quem lê
  cada campo antes de calibrar. (TASK-RF-024)

## 3. Geometria e pilhas densas

- **Tubo estreito prende a bola em órbita.** Com 3,5 mm de folga, resistência ao rolamento plana gerou aprisionamento
  giroscópico; contato côncavo conformal localizado nos tubos resolveu (queda em 0,33 a 0,53 s). (TASK-RF-031)
- **Colisor analítico × malha visual.** 5,7° de desalinhamento produziram interpenetração e "prateleiras fantasmas".
  Sobreposição em raio-X no editor 3D e um atalho de gizmos dos colisores reais no próprio jogo acham isso em
  segundos. (TASK-RF-031, TASK-RF-032)
- **Geometria que vira rampa.** Um pino de trava abaixo do equador da bola somado a uma rampa de 23° fazia a bola
  pular o pino. Pino acima do equador e rampa suave zeraram os pulos até no estresse. Batente fino (Ø 4 mm) basta se
  estiver acima do ponto de apoio. (TASK-BG-004, TASK-RF-043)
- **Bolsão onde a bola fica presa:** remova a aba que forma o "U" em vez de aumentar força. (TASK-RF-032)
- **Arcos/peças planas atrás de superfície curva:** obedeça `hypot(raio_x, z) < raio` para nunca cruzar. (TASK-RF-033)

## 4. Corpos articulados

- **Limite de junta esconde erro de sinal de mola.** Meça a grandeza que a mola controla (torção), não o efeito final.
  (TASK-SPIKE-001)
- **Torque excêntrico emerge da geometria:** apresentar a face medial/lateral do pé (yaw ±50°) gera giro e atrito
  tangencial sem impulso artificial. (TASK-RF-006)
- **FPS baixo nos protótipos de articulação** era build debug das engines, não o rig. (TASK-SPIKE-001)

## 5. Calibração de materiais

- Separe evidência de bancada, de atletas, de modelos e de robôs: população, aparato e limites diferentes. Uma
  comparação entre modos não valida um parâmetro universal. (TASK-DOC-003)
- Sem ensaio publicado, ancore no análogo normativo mais próximo e declare o alvo como derivado do modelo (ex.: bola
  de lacrosse maciça para a bola de sorteio; restituição 0,82 constante de 0,8 a 3,6 m/s). (TASK-RF-024, TASK-RF-025)
- Rigidez derivada de dureza Shore herda incerteza de até 1,6× entre modelos (Gent, BS 903, Qi-Joyce-Boyce).
  (TASK-RF-024)
- Rotação de máquinas reais raramente é pública: calibre por vídeo (altura das bolas, tempo entre capturas).
  (TASK-RF-026)
- Ensaios isolados (câmara fria, sem contato contínuo) separam a tabela de restituição dos outros efeitos.
  (TASK-RF-025)
- Respostas de ferramenta de pesquisa copiadas perdem as citações: só entram depois de conferidas no original.
  (TASK-RF-024)
