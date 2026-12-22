---
name: diagnostico-de-bugs-em-jogos
description: Diagnóstico de defeitos em jogos e simulações (física, render, desempenho, captura, testes) a partir dos erros reais que a IA cometeu e corrigiu. Use antes de afirmar a causa de um bug, de culpar a engine, de declarar um teste ou gate como prova, ou de comparar duas execuções.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Achar a causa real de um defeito em jogo ou simulação antes de afirmar qual é.
  diferenca: Comece por ela quando a causa é desconhecida. Só FPS baixo é `medicao-de-desempenho-em-jogos`; só quebra fora do editor é `build-e-exportacao-de-jogos`; bug fora de jogo é `spike-e-investigacao`.
---

# Habilidade · Diagnóstico de bugs em jogos

Esta habilidade junta os diagnósticos errados que a IA deu durante o desenvolvimento de um motor de física de bolas
(Rust/Bevy) e de um benchmark da mesma cena em Godot, Unity, Unreal, Babylon.js e Three.js, e como cada um foi
corrigido. A regra que atravessa todos: **hipótese não é diagnóstico até uma medida separar as alternativas**.

Formato de cada item: **Sintoma** · **Causa real** · **Faça** · **Prove**. Entre parênteses, a tarefa de origem no
repositório `motor_fisica_bolas`.

## 1. Regras de ouro

1. **Meça a grandeza que o mecanismo controla, não o efeito final.** O efeito final pode estar mascarado por outro
   mecanismo (limite de junta, clamp, saturação do tonemapper).
2. **Olhe o dado bruto antes de culpar a engine.** Série de quadros com marcas de eventos, log de contato, captura
   em escala 1:1.
3. **Confira o seu próprio harness.** Argumentos de captura, cenário de teste e scripts de medida mentem tanto
   quanto o código do jogo.
4. **Um teste só prova o que ele derruba.** Prove por mutação: quebre de propósito o que ele vigia e veja falhar.
5. **Capacidade de engine se confere no disco** (código-fonte, pacote instalado), nunca na memória do modelo nem em
   documentação de outra versão.
6. **Ao errar, diga que errou e corrija o registro.** Diagnóstico errado que fica escrito vira decisão errada depois.

## 2. Diagnósticos errados que aconteceram

- **Engasgo atribuído ao renderizador.** *Sintoma:* com 7 globos, um quadro de ~40 ms no começo da medida; a IA
  atribuiu à compilação de pipeline (PSO) da primeira câmera. *Causa real:* era o quadro do reinício dos 7 slots e
  da espera pelo primeiro bloco da física, contado na série. *Faça:* marque eventos (largada, troca de câmera,
  reinício) na mesma linha do tempo da série de quadros e cruze o índice do quadro longo com eles. *Prove:* mova o
  início da série para depois do evento e veja o engasgo sumir. (TASK-SPIKE-028)
- **Diferença de estado culpada na paridade entre engines.** *Sintoma:* bolas dentro do globo numa engine e nos
  tubos na outra, no mesmo instante. *Causa real:* o argumento de captura (`-captura_em`) também largava o sorteio.
  *Faça:* leia o que cada argumento do seu harness dispara; crie um modo explícito "não larga" para captura.
  *Prove:* com o modo novo, as duas engines mostram o mesmo estado. (TASK-SPIKE-028)
- **Leitura errada de imagem.** *Sintoma:* "o enquadramento está 1,8× diferente". *Causa real:* comparação feita num
  mosaico com escalas diferentes. *Faça:* compare capturas na mesma resolução, lado a lado em escala 1:1, ou por
  ferramenta (luminância por região). (TASK-SPIKE-028)
- **Mola com sinal invertido escondida.** *Sintoma:* num motor de física a perna parecia certa, no outro a coxa
  girava ~70°. *Causa real:* a mola passiva de torção do quadril tinha o sinal trocado; no Rapier o limite da junta
  escondia o erro. A primeira atribuição (tornozelo) também estava errada. *Faça:* meça a torção que a mola controla,
  com limiar apertado (abertura > 0,45 rad e torção < 0,15 rad). (TASK-SPIKE-001)
- **Hipótese certa descartada por medida incompleta.** *Sintoma:* bola ganhando energia na parede; a penetração
  medida (0,7 a 6,8 mm) "descartava" o contato. *Causa real:* a medida olhava só o plano do contato, e o problema
  era o canto (dois planos na mesma janela). *Faça:* meça em todos os planos/corpos candidatos. (TASK-BG-003)
- **Alerta descartado como artefato de amostragem.** *Sintoma:* detector com amostras de 50 ms disparou 5 vezes
  "bola passou do pino". *Causa real:* os 5 eram reais (com atrito reduzido). *Faça:* antes de chamar de artefato,
  reescreva o detector no passo exato da física (cruzamento do plano a cada subpasso). (TASK-SPIKE-002)
- **Expectativa do teste errada, código certo.** *Sintoma:* teste esperava fator 0,966; o código dava 0,967.
  *Causa:* conta da expectativa errada (1 + 0,0035 × (10,6 − 20)). *Faça:* refaça a conta à mão antes de mexer no
  código. (TASK-RF-048)
- **FPS baixo atribuído à física ou ao rig.** *Causa real:* build de debug sem otimização das dependências da
  engine. *Faça:* nunca compare desempenho fora do perfil release. (TASK-SPIKE-001)
- **Queda de FPS atribuída às malhas.** *Causa real:* compositor Wayland com monitores de taxas mistas quantizando
  1 de cada 5 quadros. Ver `medicao-de-desempenho-em-jogos`. (TASK-RF-042)
- **Medida derrubada pela máquina.** *Sintoma:* a mesma combinação caiu de 163 para 85 FPS. *Causa real:* uma build
  da Unity de outra sessão ocupava a CPU. *Faça:* `ps -eo pcpu,comm --sort=-pcpu | head` antes de comparar números;
  quando a máquina está ocupada, compare efeitos e imagens, não FPS. (TASK-SPIKE-028)

## 3. Testes e gates que não provam nada

- **Teste que já passa antes da correção.** O cenário não reproduzia o defeito (sala e bola diferentes do
  experimento). *Faça:* rode o teste novo contra o código antigo e exija vermelho. (TASK-BG-002)
- **Teste de efeito que outro caminho já produz.** A prova por mutação mostrou duas vezes que o teste não
  discriminava. *Faça:* troque a regra por uma versão quebrada (`starts_with("")`, sempre falso) e veja o teste cair.
  (TASK-RF-003, TASK-RF-046, TASK-RF-049)
- **Teste que vigia o valor em vez do comportamento.** Um quique ×1,6 não derrubou o teste do pino; um experimento
  confirmou que o pino segura mesmo assim. Isso é aceitável quando o teste vigia o comportamento que importa, mas
  confira que o fator não é ignorado (mesma semente, muda só o fator, a trajetória muda). (TASK-TEST-001)
- **Compilou, então é portátil?** `cargo check` no `wasm32-unknown-unknown` passa com `Instant::now`, `std::fs` e
  `thread::spawn`, que só falham ao executar. Quem barra é um lint (`disallowed_types`/`disallowed_methods`).
  (TASK-REF-003)
- **Falso negativo do gate.** Doc-tests vazios imprimem "running 0 tests" e um gate que procura `0 tests` recusa a
  execução inteira com centenas de testes passando. *Faça:* `doctest = false` no crate sem exemplos, ou leia o
  resumo agregado. (TASK-REF-002)
- **Gate verde que não leu nada.** Comando montado de memória sai com código 0 tendo checado zero arquivos. Rode o
  comando declarado pelo projeto e olhe no log se ele reexaminou o código (cache pode responder em < 1 s).
  (TASK-BG-015, TASK-BG-016)
- **Gate que estoura o tempo compilando.** O limite de 300 s do gate de testes estourou numa compilação a frio, com
  a CPU dividida. Não é falha de teste: compile antes (`cargo test --no-run`) e rode o gate de novo.
  (TASK-REF-008, TASK-SPIKE-028)

## 4. Ferramentas que destroem trabalho ou sujam o repositório

- **Script que grava no caminho errado** apagou um arquivo novo ainda fora do git: arquivo não versionado não tem
  rede. Confira o destino antes de escrever; faça commit cedo de arquivo novo. (TASK-SPIKE-022)
- **Autosave e benchmarks headless gravando em arquivo versionado** (telemetria relativa à pasta atual). Rode
  medidas de uma pasta temporária; pause a sessão antes de a bola parar. (TASK-BG-001, TASK-CHORE-004)
- **`pkill -f <nome>` mata o próprio shell** quando o nome aparece na linha de comando dele. Use o PID. (TASK-SPIKE-028)
- **`<copia.json>` literal num roteiro bash vira redirecionamento.** Dê o caminho real no roteiro do humano. (TASK-BG-011)
- **`/tmp` e a pasta de rascunho somem** (reboot, limpeza). Evidência de "antes" se compara com artefato versionado
  ou guardado fora. (TASK-CHORE-005, TASK-SPIKE-028)
- **`git rm --cached` num arquivo de estado** vira exclusão no disco de quem faz `git pull`. (TASK-BG-012)
- **Captura de tela temporária rouba o foco** da janela do humano durante a validação. (TASK-RF-022)

## 5. Roteiro curto

1. Reproduza com o mínimo (uma bola, um globo, uma câmera) e grave a semente.
2. Liste as hipóteses e, para cada uma, a medida que a derruba.
3. Instrumente no passo da física ou no quadro, com marcas de evento; olhe o dado bruto.
4. Corrija; rode o teste contra o código antigo (vermelho) e o novo (verde); faça a mutação.
5. Escreva a causa real e, se houver, o diagnóstico errado que veio antes.
