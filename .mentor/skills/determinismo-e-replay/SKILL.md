---
name: determinismo-e-replay
description: Simulação determinística bit a bit, replay e reprodução de partidas/sorteios entre máquinas, plataformas (x86_64, wasm32, Android) e engines. Use ao criar passo fixo de física, sementes, gravação de replay, lockstep, comparação nativo × web, ou ao investigar "o replay divergiu".
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Fazer a simulação dar o mesmo resultado em qualquer máquina, com semente, passo fixo e replay.
  diferenca: Trata de repetir o resultado. Como os corpos batem e quicam é `fisica-de-contato-na-pratica`; ligar o núcleo a uma engine é `nucleo-de-simulacao-compartilhado`.
---

# Habilidade · Determinismo e replay na prática

Aprendido num motor de sorteio caótico (60 bolas num globo girando, 240 Hz) que precisa dar **o mesmo resultado bit a
bit** no Rust nativo, no wasm32 do navegador e em núcleos chamados por Godot, Unity e Unreal. Num sistema caótico,
1 bit de diferença vira outro resultado em segundos; por isso cada item abaixo custou uma investigação.

Formato: **Armadilha** · **Por quê** · **Faça** · **Prove**. Entre parênteses, a tarefa de origem no repositório
`motor_fisica_bolas`.

## 1. Arquitetura que funciona

- **Núcleo puro, sem engine:** a física mora numa biblioteca sem relógio, sem arquivo, sem thread, sem alocação
  dependente de plataforma. Engines (e a web por Worker) só pedem `passo(n)` e leem o estado.
- **Tempo injetado:** o núcleo recebe o passo e o "agora"; nunca lê `Instant::now`/`SystemTime`. Benchmarks recebem
  um relógio por parâmetro. (TASK-REF-003)
- **Trava por lint, não por disciplina:** `disallowed_types`/`disallowed_methods` (clippy) proíbem `Instant`,
  `SystemTime`, `std::fs`, `thread::spawn` e as transcendentais da `std` no crate do núcleo. `cargo check` no wasm32
  **não** prova nada: essas APIs compilam e só falham ao executar. (TASK-REF-003)
- **Gate de determinismo próprio:** roda N sorteios de referência no nativo e no wasm32 e compara digests. Um gate
  que não roda as duas plataformas não prova portabilidade. (TASK-TEST-002)

## 2. Armadilhas de ponto flutuante

- **Transcendentais da libc diferem.** `exp` da glibc (nativo) e a da libm (wasm32 via `compiler_builtins`) diferem no
  último bit em alguns argumentos. *Faça:* todas as transcendentais por uma única implementação (`libm` em Rust puro)
  num módulo `math::det`. *Prove:* troque `det::exp` pela da `std` e veja o gate falhar: o nativo divergiu em 3 de 10
  casos, o wasm32 ficou igual. (TASK-REF-004, TASK-TEST-002)
- **A divergência só aparece em parte dos casos.** Com a `exp` errada, as sementes 1 e 2 batiam. *Faça:* referência
  com ≥ 10 sementes e ambientes variados (clima extremo, altitude). (TASK-TEST-002)
- **`powi` pode não ser `x*x`.** `powi(2)` e `powi(3)` por multiplicação na ordem do `__powidf2` dão os mesmos bits de
  `x*x` e `x*(x*x)`; fixe isso com um teste. (TASK-REF-004)
- **FMA silenciosa.** O clang do Android contrai `a*b+c` em FMA por padrão; entre linguagens, a mesma conta só bate
  com a mesma ordem de operações, só `sqrt` e `-ffp-contract=off`. (TASK-SPIKE-011)
- **`clamp` propaga NaN.** Limites com `clamp` não protegem de NaN vindo de arquivo; valide finitude na fronteira de
  entrada e recuse com mensagem. (TASK-BG-011)
- **Flag de linker no lugar errado.** Em projeto que compila para wasm32, flag de linker nativo vai em
  `[target.'cfg(target_os = "linux")']`, nunca em `[build]`; o `cargo check` não acusa, só o link. (TASK-TEST-002)

## 3. Armadilhas de tempo

- **O passo da engine é arredondado.** `Time::<Fixed>::from_hz(240)` guarda 1/240 s arredondado ao nanossegundo. O
  passo de um sistema caótico vem da **configuração da simulação**, nunca do relógio da engine. *Prove:* monte o
  núcleo com as mesmas entradas que o app e compare os bits depois de N ticks. (TASK-BG-010)
- **Esperar também integra física.** Bolas "paradas" nos tubos nunca param bit a bit; qualquer espera que roda a
  física vira entrada do sorteio. Para um atraso não mudar nada, **congele o estado inteiro, relógios incluídos**:
  tempo absoluto em ponto flutuante entra nas comparações de fase. (TASK-BG-008)
- **Largada manual = largada automática.** A condição de espera repete a conta do passo operação por operação, para
  o Espaço cair no mesmo subpasso da largada automática. Teste: "início tardio igual ao automático". (TASK-BG-008)
- **Câmera lenta muda o resultado** se mudar o tamanho do passo. Câmera lenta = menos passos por quadro, nunca
  passos menores. (TASK-BG-005)
- **Digest no subpasso certo.** O digest só bate com a referência se for tirado no subpasso em que o evento termina,
  não no fim do tick (que pode ter vários subpassos). (TASK-SPIKE-022)
- **Entrada discreta entre quadro e passo fixo:** escolha explicitamente quem é a autoridade temporal da tecla
  (quadro de render ou passo fixo) e registre o tick da entrada. (TASK-DOC-005)

## 4. Sementes e entradas externas

- **Semente como u64 em texto** no arquivo (JSON perde precisão acima de 2^53). `u64::MAX` precisa voltar igual.
  (TASK-BG-009)
- **Floats do registro em bits** (hex do `to_bits`), não em decimal: `-0.0`, subnormais e `0.1 + 0.2` voltam iguais.
  (TASK-BG-009)
- **Entradas do mundo real são entradas da simulação.** Clima (temperatura, umidade, gravidade local) muda o
  resultado: grave-as no registro e congele-as na reprodução. Uma consulta de rede atrasada não pode mudar um
  sorteio em andamento. (TASK-RF-045, TASK-BG-006, TASK-BG-013)
- **Insumos gravados depois não provam a semente.** Só um compromisso prévio (hash publicado antes) prova que a
  semente não foi escolhida por tentativa. (TASK-RF-055)
- **Antes de mover código que gera hash/semente**, grave uma caracterização com vetores literais contra o código
  antigo e exija os mesmos valores. (TASK-REF-005)
- **Ruído com gerador próprio:** se uma função de ruído não reinicia o gerador, repetir um voo exige recriar a
  condição com a mesma semente. (TASK-RF-022)

## 5. Replay

- O registro guarda: versão do formato, semente, entradas externas em bits, ticks das entradas do jogador e o
  resultado esperado. A reprodução trava toda variável livre (rpm, cidade, clima, teclas de ajuste).
- Recuse com mensagem: formato desconhecido, JSON inválido, bits inválidos, lista vazia, número não finito.
- Na divergência, mostre o esperado e o obtido por globo/entidade, não só "diverge".
- **Gravação atômica:** temporário na mesma pasta do destino, com o PID no nome, e `rename`. (TASK-REF-007)

## 6. Como medir uma hipótese sem sujar o repositório

`git archive HEAD` do núcleo e da configuração para uma pasta temporária, um binário com dependência por caminho,
e o benchmark reproduz bit a bit. Benchmarks que gravam relatório relativo à pasta atual rodam de uma pasta
temporária. (TASK-BG-008, TASK-CHORE-005)

## 7. Desempenho de um núcleo determinístico

A libm não custou desempenho mensurável (razão custo/tempo real 0,286 a 0,31). Os ganhos reais vieram de algoritmo:
esferas envolventes pré-calculadas, descarte por `length_squared`, repouso antecipado, reuso de geometria no
Velocity-Verlet e `max_delta = 1/30 s` levaram a razão de 0,708 a 0,358 **mantendo os bits**. (TASK-RF-031, TASK-REF-004)
