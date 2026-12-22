---
name: build-e-exportacao-de-jogos
description: Builds e exportações de jogos (desktop, Android, web) em Godot, Unity, Unreal e Bevy com o que funciona no editor e quebra no executável: stripping de shaders, assets só por caminho, cache de PSO, caminhos relativos, SDKs Android, chaves, configurações salvas, memória do linker e worktrees. Use ao exportar, empacotar, automatizar build headless ou investigar "no editor funciona".
metadata:
  grupo: jogos
  carga: sob-demanda
  serve-para: Gerar o executável do jogo e resolver o que funciona no editor e quebra fora dele.
  diferenca: Trata de empacotar. Rodar bem no navegador é `jogos-na-web-webgpu-webgl`; esteira de CI é `github-ci`.
---

# Habilidade · Build e exportação de jogos

Aprendido exportando a mesma cena para Linux, Android e web em quatro engines, quase sempre por linha de comando
(headless), e rodando o executável de fora da pasta do projeto. O padrão do erro é sempre o mesmo: **o editor tem
coisas que o executável não tem**.

Formato: **Sintoma** · **Causa** · **Faça**. Entre parênteses, a tarefa de origem no repositório `motor_fisica_bolas`.

## 1. O que o editor tem e o executável não

- **Shaders removidos (stripping).** Unity: variantes de `INSTANCING_ON` e de pós-processamento removidas porque
  nenhuma cena "usa". *Faça:* manter o stripping de instancing ligado só com um material-modelo que use a variante,
  um Volume Profile que referencie os efeitos e `m_StripUnusedPostProcessingVariantsAndResources = 0`.
  (TASK-SPIKE-025)
- **Assets carregados só por caminho não são cozidos.** Unreal: sem `+DirectoriesToAlwaysCook` a pasta gerada não
  vai para o pacote. Vale para qualquer engine com "cook"/"addressables": o que não é referenciado por uma cena não
  vai. (TASK-SPIKE-028)
- **Cache de PSO/pipeline:** no Vulkan do Unreal, com o precaching padrão, o cache em arquivo vem desligado; cada
  câmera nova engasga na primeira vista. Gere e empacote o cache, ou aqueça antes de medir. (TASK-SPIKE-028)
- **Raiz dos assets.** O binário do Bevy rodado direto não acha `assets/` sem `BEVY_ASSET_ROOT=$PWD` (ou
  `CARGO_MANIFEST_DIR` em versões antigas). (TASK-RF-042, TASK-RF-060)
- **`ProjectDir` do exportado é outra pasta:** caminhos para arquivos do repositório (scripts, resultados) precisam
  ser procurados subindo a árvore ou vir por argumento. (TASK-SPIKE-028)
- **Shipping não escreve log no terminal:** diagnostique por um arquivo de registro próprio ou por um build
  Development. (TASK-SPIKE-028)
- **Tamanho do pacote:** some pelo sistema de arquivos físico; o gerenciador da engine pode ler através do `.pak`.
  (TASK-SPIKE-028)
- **Configuração salva entre aberturas** (`~/.config/<empresa>/<jogo>/Saved/...`): quem abre vê a configuração da
  última vez, não o padrão novo. Apague ao validar uma mudança de padrão. (TASK-SPIKE-028)
- **Rede local bloqueada no build:** Unity bloqueia HTTP por padrão (`PlayerSettings.insecureHttpOption`).
  (TASK-SPIKE-025)

## 2. Caminhos e chaves

- **Godot:** o caminho de saída do `--export-*` e o do `export_presets.cfg` são relativos ao projeto, não à pasta de
  onde se chama. (TASK-SPIKE-012, TASK-SPIKE-019)
- **Chave de assinatura fora do preset:** a do laboratório entra por variáveis de ambiente
  (`GODOT_ANDROID_KEYSTORE_DEBUG_*`), nunca no arquivo versionado. (TASK-SPIKE-012)
- **Atalhos e links:** o navegador não abre programa local; links para o desktop viram comando copiável e atalhos
  `.desktop`. (TASK-SPIKE-011)

## 3. Android

- A Godot 4.8 exige versões exatas do SDK (`build-tools` 36.1.0, `android-36`, `cmdline-tools/latest`) e o caminho do
  Java nas configurações do editor; `JAVA_HOME` não basta. (TASK-SPIKE-012)
- Alguns dados de sistema (RAM do processo, temperatura) vêm como −1; ler `/proc`/`/sys` por Java/JNI. Chamar
  `Paths.get` pelo `JavaClass` colide com o `Object.get` do GDScript: use `FileSystems.getDefault().getPath`.
  (TASK-SPIKE-012, TASK-SPIKE-019)
- `/proc` e `/sys` informam tamanho 0 ou 4096: leia até o fim em vez de confiar no tamanho. (TASK-SPIKE-028)
- **Orientação do aparelho muda o desempenho:** o celular em pé rodava a GPU a 31,6 ms; deitado, com os mesmos pixels,
  18 a 20 ms. 40 FPS fixos eram VSync de 120 Hz ÷ 3. (TASK-SPIKE-019)
- Biblioteca nativa: `-ffp-contract=off` no clang do Android se a física precisa bater com o desktop. (TASK-SPIKE-011)
- Para wasm32/32 bits, bindings podem quebrar em asserções de alinhamento (`godot-core` `RustVariant` 8 × 4); patch
  local fora do lockfile versionado. (TASK-SPIKE-016)

## 4. Web

- O renderizador da web pode ser outro: o template Unity deixava a web no nível "Mobile" sem SSR/SSAO; vincular o
  renderizador de PC falhava no pré-processamento; um efeito com `#pragma only_renderers` sem webgpu dava "Kernel not
  found". Renderizador web dedicado resolveu. (TASK-SPIKE-027)
- Bundlers (esbuild) descartam módulos que só se registram por efeito colateral (Babylon): importe explicitamente.
  (TASK-SPIKE-007)
- Ver `jogos-na-web-webgpu-webgl`.

## 5. Máquina, cache e repositório

- **Linker sem memória:** depuração completa das dependências passou de 6,7 GB; `line-tables-only` nelas. O primeiro
  build depois de mudar o perfil leva 5 a 7 min, uma vez. (TASK-CHORE-005)
- **Perfil de membro do workspace é ignorado** pelo cargo: perfis vão no `Cargo.toml` da raiz. (TASK-SPIKE-019)
- **Pasta de build compartilhada** fora do checkout evita recompilar tudo em cada worktree (ADR de pasta do cargo).
- **Compilação a frio estoura timeouts de gate:** compile antes (`--no-run`) quando outra build (Unity, Unreal) ocupa
  a CPU. (TASK-REF-008, TASK-BG-021)
- **Worktree removido apaga o que é ignorado:** exportações, `Intermediate/`, `Library/`, `DerivedDataCache` somem
  com o worktree. Mova para a pasta principal antes de remover. (TASK-SPIKE-028)
- **Código de laboratório em pasta ignorada** se perde num clone novo; versione com `git add -f` ou mova a cena para
  pasta rastreada. (TASK-SPIKE-001, TASK-SPIKE-004, TASK-SPIKE-019)
- **Importação por cima colide nomes** (Unreal Interchange): apague a pasta gerada antes de reimportar.
  (TASK-SPIKE-028)
- **Indexador do sistema** (GNOME tracker) saturou o disco durante a compilação e travou a máquina. (TASK-SPIKE-012)
- **`pkill -f`** mata o próprio shell se o padrão aparece no comando; use PID. (TASK-SPIKE-028)

## 6. Roteiro de verificação de um build novo

1. Rode o executável **de outra pasta**, sem variáveis do editor.
2. Abra cada efeito/opção que depende de variante de shader e confira na imagem.
3. Confira log/registro: assets que faltaram, shaders que falharam, cache de PSO criado.
4. Apague a configuração salva e abra de novo.
5. Meça só depois do aquecimento (ver `medicao-de-desempenho-em-jogos`).
