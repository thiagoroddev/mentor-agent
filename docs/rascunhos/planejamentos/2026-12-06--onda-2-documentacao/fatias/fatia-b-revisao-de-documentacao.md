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
