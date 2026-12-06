# TASK-CHORE-024 · Fatia B: revisao de documentacao (habilidade revisao-de-documentacao e passo na revisao geral)

Plano de referencia: docs/rascunhos/planejamentos/2026-12-06--onda-2-documentacao/fatias/fatia-b-revisao-de-documentacao.md
<!-- mentor:plano:inicio sha256="7b74a6b62f63ae50705152a4b1b907800f2dff04d7375a8cc5fae671e90c7a54" -->

# Fatia B: revisão de documentação

Junta as candidatas 1 e 2 (decisão D1). Carga M, complexidade moderada (incerteza: o critério precisa ser
aplicável sem virar gerador de tarefa DOC), perfil geral, effort médio. Pode correr junto da A.

## Resultado observável

Depois da revisão de código de uma revisão geral, a IA confere a documentação vigente contra o mesmo SHA e
registra no mesmo `RG-NNN`, em seção própria, o que o código desmente, o que falta registrar e a reorganização
proposta. Propõe; só executa com tarefa aprovada.

## Mudança prevista

- `.mentor/skills/revisao-de-documentacao/SKILL.md` (novo, alvo ≤ 4.500 caracteres). Gatilho na `description`:
  revisar documentação, docs desatualizados, depois da revisão de código na revisão geral, ao chegar num projeto
  com documentação prévia. Conteúdo:
  1. **Inventário** dos documentos vigentes: README, pasta do produto, `referencias.json`; o que é histórico
     (rascunho, estudo humano, pesquisa datada) não entra.
  2. **Conferência contra o código**, por afirmação verificável: comando, flag, caminho, tecla, valor, nome de
     tipo. Fonte de verdade: o código e, de preferência, o **catálogo testado** (`atalhos.rs`, saída do `--help`).
     Exemplo trabalhado: as teclas do sorteio do motor.
  3. **Lacunas**: o que o código tem e nenhum documento responde, quando é caro de derivar (modo sem ficha,
     mapa modo → arquivos).
  4. **Critério "só o necessário"**, tirado de `ANALISE-DOCUMENTACAO.md` §1–2 e §6: manter o que o código não
     diz (invariante, decisão, nome do domínio); manter enxuto e conferido o derivável-mas-caro; propor corte do
     derivável barato (estrutura de pastas, descrição de struct). Teste do "apague mentalmente o arquivo".
     Preferir apontar para catálogo testado a copiar lista. Documento que a pessoa quis não se corta: propõe-se.
  5. **Saída**: achado `RG-NNN-Axx` na seção "Documentação" com nível, documento e linha, afirmação, evidência no código e proposta.
     Não edita documento do produto durante a revisão.
- `.mentor/processos/revisao-geral.md`: passo novo entre o 4 e o 5, curto (alvo ≤ 600 caracteres; margem atual
  876), que manda aplicar a habilidade ao mesmo SHA e registrar na seção "Documentação" do `RG-NNN`, com
  achados citáveis como `--origem`. Hoje `cmd-fila.ts:67` só reconhece o sufixo `-A\d+`: recomendo manter `Axx`
  na seção "Documentação" (zero código); `Dxx` exigiria mudar a regex e o teste dela.
- `.mentor/skills/revisao/SKILL.md`: uma linha na seção "Revisão geral" apontando para a habilidade nova.
- `.mentor/nucleo.md` §9, só se couber sem mexer no teto: acrescentar "documentação" à linha de habilidades. Se
  não couber, a `description` da skill é o gatilho e o núcleo fica intacto.
- `testes/cenarios/19-skills-nativas-e-seguranca.ts`: a skill nova entra no catálogo de skills nativas que o cenário confere (frontmatter).
- `testes/exemplos/**`: regenerados pela suíte completa.
- `CHANGELOG.md`: `[Não publicado] > Adicionado`.

Não muda: tabela de áreas de `revisao.md` (D2), modo leve da revisão de task.

## Critérios de aceite

1. A habilidade é copiada para `.agents/skills/` e `.claude/skills/` pela sincronização existente e o `verificar`
   (carregamento e tetos) passa. Prova: `node mentor.mjs verificar` (família carregamento).
2. **Ensaio de campo, somente leitura:** aplicada ao `motor_fisica_bolas` no SHA anterior ao `e32d757`, a
   habilidade encontra a divergência das teclas do sorteio entre README e `src/sorteio/atalhos.rs` sem que se
   diga onde olhar. Prova: achados do ensaio no Desfecho. Se não encontrar, a habilidade volta para revisão.
3. No mesmo ensaio, a proposta não sugere documentar estrutura de pastas nem descrição de struct.
4. `npm run verify` verde.

## Riscos

- Habilidade virar fábrica de tarefa DOC (o caso `esquadro-agents` da análise): mitigado pelo critério 3 e por
  "propõe, não executa".
- Revisão geral ficar cara demais: a habilidade declara cobertura (completa, amostrada) como o resto do RG.

<!-- mentor:plano:fim -->

## Revisão do plano durante a execução

- `plano.muda` ganhou `testes/cenarios/19-skills-nativas-e-seguranca.ts` (a skill nova entra no catálogo de skills
  nativas que o cenário confere), `testes/cenarios/32-carregamento-nas-ferramentas.ts` (o B4 conta as skills do
  catálogo: 11 → 12) e `testes/exemplos/**` (regenerados pela suíte completa).
- A skill usa exemplos genéricos ("catálogo de atalhos com teste", "enum de modos") e não cita o motor_fisica_bolas:
  regra de projeto não entra no pacote, e citar o caso entregaria a resposta do ensaio.

## Desfecho e Validação Real

**Entregue.** `.mentor/skills/revisao-de-documentacao/SKILL.md` (4.491 caracteres): inventário, conferência por
afirmação verificável contra a fonte testada, lacunas caras, critério das três classes de `ANALISE-DOCUMENTACAO.md`,
níveis de achado e o que não fazer. `processos/revisao-geral.md` ganhou o passo 5 (4.173 de 4.800 caracteres),
`skills/revisao` aponta para a skill nova e o §9 do núcleo diz "documentação" na linha das skills (14.123 de 15.100).

**Ensaio de campo (somente leitura) no motor_fisica_bolas, SHA `3ebbf7d`, pai do `e32d757`.** Apliquei os passos da
skill ao README inteiro, extraindo todas as flags e teclas, não só a região que eu sabia divergente.

- Inventário: README (27,5 KB), `docs/DOC IMPLEMENTADO - SINTEZE/` (44 vigentes), `docs/Pesquisas/` (294, datadas:
  fora), backup "não leia" (fora), `dicas-codigo.md` e `aplicado-no-codigo.md` (não examinados), `referencias.json` vazio.
- Achados (formato RG):
  - **A01 Bloqueante** · README §1, linha "Teclas" do globo: "`1`/`2` e `3`/`4` ajustam o rpm". No catálogo testado
    `src/sorteio/atalhos.rs`, `1..6` inicia só o globo N, e o rpm é `[ / ]` (roda) e `; / '` (hastes).
  - **A02 Bloqueante** · mesma linha: "`F2`/`F` (macro catraca/calha)". No catálogo, `F2` é Catraca e `F`, com `F9`,
    abre o painel de desempenho.
  - **A03 Bloqueante** · mesma linha: "`X`/`F10` oculta toda a HUD". No catálogo do sorteio é `H / F10`; `X` não existe
    no modo. (Na sala principal `X`/`F10` existe, `main.rs:949`: não é achado.)
  - **A04 Recomendação** · a linha copia parte do catálogo e já divergiu; faltam `Q`/`E`, `F4`, `V`, setas, `K`, `G`,
    `I`, `B`, `T`, `L`/`Shift+L`, `M`, `-`/`=`. Proposta: apontar para `src/sorteio/atalhos.rs` (testado por
    `catalogo_cobre_todas_as_teclas_tratadas`) e para a tecla `K`, que abre o painel, em vez de copiar a lista.
  - **A05 Recomendação** · lacuna cara: os modos `--falta` e `--biomecanica`, e `--help`, `--benchmark-sorteio`,
    `--sem-hud`/`--sem-audio`/`--sem-painel`, não aparecem no README. Proposta: tabela curta modo → comando tirada do
    `--help`, com ficha por modo.
  - **A06 Observação** · §1 diz "na raiz do projeto (`/run/media/th/SSD-Sandisk/...`)" e §6/§7 têm 4 links `file:///`
    para esse caminho de outra máquina: não abrem no GitHub nem aqui. Proposta: caminhos relativos. (Os links de §6
    só apareceram na segunda passada; a primeira, centrada em comandos e teclas, não os pegou.)
- Cobertura: README completo para comandos e teclas do globo; teclas da sala principal amostradas (F3–F6 conferem em
  `main.rs:1214-1225`); SINTEZE, `dicas-codigo.md` e `aplicado-no-codigo.md` não examinados.
- **Critério 2 cumprido:** A01–A03 são a divergência das teclas do sorteio. **Critério 3 cumprido:** nenhuma proposta
  de documentar estrutura de pastas ou struct; a única proposta de corte (A06) troca caminho absoluto por relativo.
- Conferência com o que a Onda 1 fez no `e32d757`: a tabela "Modos e comandos" com `--falta` e `--biomecanica`
  corresponde à A05. Os links `file:///` da A06 continuam lá: achado que a Onda 1 não pegou.
- **Viés declarado:** o ensaio foi feito por quem já sabia da divergência do sorteio. Para reduzir, o inventário
  cobriu todas as flags e teclas do README e registrou tudo o que achou, inclusive A05 e A06, que não eram esperados.
  Um ensaio cego, por sessão sem esse contexto, daria prova mais forte.

**Ajuste depois do ensaio.** O passo 2 da skill passou a dizer "caminho ou link": os links `file:///` da A06 só
apareceram na segunda passada (4.499 caracteres).

**Gates.** `task gates`: tipos e testes (`--unidade`) APROVADOS; `node mentor.mjs verificar` APROVADO; `npm run verify`
saiu 0, manifesto com 101 arquivos e 33 de 33 cenários. A primeira rodada falhou só no cenário 32 (o B4 contava 11
skills no catálogo); ajustado para 12 nesta tarefa.

```json mentor:memoria
{
  "resultado": "Skill revisao-de-documentacao e passo 5 da revisao geral; o ensaio no motor_fisica_bolas (3ebbf7d) achou as tres teclas do sorteio que o README desmentia, a lacuna dos modos --falta e --biomecanica e links file:/// para caminho de outra maquina.",
  "aprendizados": [
    "Conferir por afirmacao verificavel contra o catalogo testado acha divergencia que leitura corrida nao acha.",
    "Uma passada so por comandos e teclas deixa passar links quebrados em secoes de referencia; o inventario precisa listar tambem os links.",
    "Exemplo de projeto real dentro da skill do pacote vira regra de projeto e entrega a resposta do ensaio."
  ],
  "limites_conhecidos": [
    "O ensaio nao foi cego.",
    "A revisao de documentacao nao tem verificador automatico: depende da sessao seguir a skill."
  ]
}
```
