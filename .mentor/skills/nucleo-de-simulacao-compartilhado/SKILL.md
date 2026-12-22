---
name: nucleo-de-simulacao-compartilhado
description: Um núcleo de simulação/regras de jogo (Rust ou C/C++) usado por várias engines e plataformas via ABI C, GDExtension, P/Invoke, plugin do Unreal, wasm num Web Worker e Android, com as armadilhas reais de abortar a engine, travas, slots, threads, ordem de ponto flutuante e build desatualizado. Use ao expor lógica de jogo por FFI, ligar um núcleo a uma engine ou à web, ou depurar crash/travamento na fronteira.
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Usar as mesmas regras e a mesma física em várias engines, por FFI ou wasm.
  diferenca: Compartilha o código da simulação. Igualar a imagem entre engines é `portar-cena-entre-engines`; contrato de API comum é `contratos-de-api`.
---

# Habilidade · Núcleo de simulação compartilhado entre engines

Aprendido com um núcleo de física em Rust (`nucleo_bolas`) exposto por ABI C (`nucleo_nativo`) para Godot
(GDExtension), Unity (P/Invoke), Unreal (C++) e Android, e compilado para wasm32 num Web Worker para Babylon.js,
Three.js e Bevy web. O mesmo sorteio precisa sair bit a bit em todos.

Formato: **Sintoma** · **Causa** · **Faça**. Entre parênteses, a tarefa de origem no repositório `motor_fisica_bolas`.
Determinismo em si: ver `determinismo-e-replay`.

## 1. Desenho da fronteira

- **ABI C mínima e estável:** criar/encerrar sessão por *slot* inteiro, `passo(n)`, ler estado para um buffer do
  chamador, versão da ABI. Nada de ponteiro do núcleo guardado na engine.
- **Insumos como struct simples** (números e `&str`/`const char*`), sem tipos do app (serde, catálogos) no núcleo.
  (TASK-REF-005)
- **Quadro de estado versionado** (v1, v2) entre Worker e página; campo novo é versão nova. Lacunas ficam declaradas
  (ex.: travas fora do quadro v1). (TASK-SPIKE-004, TASK-SPIKE-005)
- **Uma fonte de verdade para limites:** o número de slots estava 7 no código e 10 no contrato, no cabeçalho C e na
  Unity; o slot 9 devolvia 0. Gere o cabeçalho, ou teste que código, cabeçalho e contrato batem. (TASK-BG-017)

## 2. Nunca derrubar a engine

- **`panic` atravessando a ABI aborta o processo** (`SIGABRT`, "non-unwinding panic") e leva o editor junto. Toda
  função exportada valida a entrada (índice fora, slot inexistente, ponteiro nulo) e devolve código de erro/0;
  `catch_unwind` na borda como rede. (TASK-BG-016)
- **NaN/infinito vindo da engine:** valide finitude na entrada; `clamp` não protege. (TASK-BG-011)
- **Servidor de medidas que cai com URL malformada** derruba a coleta inteira; trate o erro por pedido. Para testar
  pedidos crus, não use `fetch` (o Node normaliza o caminho): use um socket. (TASK-BG-014)

## 3. Threads e travas

- **Trava global presa durante o `join`:** reiniciar um globo travava os outros 6 enquanto a thread dele terminava.
  Tire a sessão do mapa sob a trava, solte a trava e só então faça o `join`. (TASK-BG-018)
- **Testes em paralelo compartilham estado global** (mapa de sessões): cada teste usa um slot próprio e não depende de
  a trava estar livre num instante exato. (TASK-BG-018)
- **Primeiro bloco é caro:** ~85 ms para os primeiros 15 quadros; a engine começa o relógio depois do primeiro bloco,
  senão acumula esperas. (TASK-SPIKE-011)
- **Web Worker:** a física roda no Worker e a página só desenha; `r` (custo/tempo simulado) médio abaixo de 1 não
  basta, porque picos passam do tempo real; dê folga inicial. (TASK-SPIKE-004)

## 4. Linguagens e compiladores

- **Microteste de soma bit a bit** em cada linguagem antes de ligar a engine: Rust, C++ (0,98×), C# (1,57×) e
  GDScript (112,5× mais lento). Lógica pesada fica no núcleo, nunca reescrita em script. (TASK-SPIKE-011)
- **Mesma ordem de operações, só `sqrt`, sem FMA** (`-ffp-contract=off` no clang do Android) para somas iguais entre
  linguagens. (TASK-SPIKE-011)
- **Alvos de 32 bits / wasm32-emscripten:** bindings podem falhar em asserções de alinhamento (`godot-core`);
  feature de marshal e patch local fora do lockfile versionado. (TASK-SPIKE-016)
- **APIs que compilam no wasm32 e falham ao executar** (`Instant::now`, `std::fs`, `thread::spawn`): proíba por lint
  no crate do núcleo. (TASK-REF-003)
- **`doctest = false`** num crate sem exemplos de documentação, para não confundir o gate com "0 tests".
  (TASK-REF-002, TASK-SPIKE-019)

## 5. Build desatualizado em cada engine

- **Cada engine empacota uma cópia** da biblioteca (`.so`, `.dll`, `.wasm`, plugin). Uma engine com o núcleo antigo
  dá resultados "quase certos". *Faça:* cada build registra o digest dos casos de referência do núcleo atual e o
  registro de medida confere (`digest_ok`); a rodada adulterada tem de ser recusada. (TASK-BG-015)
- **Ferramenta auxiliar** que precisa de funções do app: recorte por marcadores num `build.rs` mantém uma fonte única
  sem tocar o produto. (TASK-SPIKE-005)

## 6. Checklist de uma engine nova

1. Microteste de soma bit a bit na linguagem da engine.
2. Sorteio de referência pela ABI com digest igual ao do núcleo.
3. Entradas inválidas devolvem erro, sem abortar.
4. Reiniciar um slot com os outros rodando, sem travar.
5. Build exportado (não só o editor) carregando a biblioteca certa, com o digest conferido.
