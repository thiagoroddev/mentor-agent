#!/usr/bin/env node
import { rodar as ciclo } from './cenarios/01-ciclo-basico.ts'
import { rodar as epico } from './cenarios/02-epico-fatiado.ts'
import { rodar as recusas } from './cenarios/03-recusas.ts'
import { rodar as tdd } from './cenarios/04-tdd.ts'
import { rodar as verificacao } from './cenarios/05-verificacao.ts'
import { rodar as saude } from './cenarios/06-doctor.ts'
import { rodar as entrega } from './cenarios/07-entrega.ts'
import { rodar as lanc } from './cenarios/08-lancamento.ts'
import { rodar as campo } from './cenarios/09-campo.ts'
import { rodar as pacote } from './cenarios/10-pacote.ts'
import { rodar as rascunho } from './cenarios/11-rascunho.ts'
import { rodar as auditoria } from './cenarios/12-auditoria.ts'
import { rodar as referencias } from './cenarios/13-referencias.ts'
import { rodar as offsets } from './cenarios/14-offsets-de-id.ts'
import { rodar as invariantes } from './cenarios/15-invariantes-e-glossario.ts'
import { rodar as postura } from './cenarios/16-postura-ativa-e-legados.ts'
import { rodar as requisitos } from './cenarios/17-cli-requisitos-e-referencias.ts'
import { rodar as robustez } from './cenarios/18-robustez-gates-e-absorcao.ts'
import { rodar as skills } from './cenarios/19-skills-nativas-e-seguranca.ts'
import { rodar as evidencia } from './cenarios/20-evidencia-externa-e-narrativa.ts'
import { rodar as concorrencia } from './cenarios/21-concorrencia-git-e-dispensas.ts'
import { rodar as cadenciaEValidacao } from './cenarios/22-cadencia-diff-e-validacao-manual.ts'
import { rodar as meritoEDiscordancia } from './cenarios/23-merito-tecnico-e-discordancia.ts'
import { rodar as pausaERetomada } from './cenarios/24-pausa-e-retomada-de-tarefas.ts'
import { rodar as auditoriaInteligente } from './cenarios/25-auditoria-inteligente-e-validacao-concreta.ts'
import { rodar as auditoriaPorTarefa } from './cenarios/26-auditoria-por-tarefa.ts'
import { rodar as travas } from './cenarios/27-travas-de-fechamento-e-entrega.ts'
import { rodar as wipEMerge } from './cenarios/28-wip-e-merge.ts'
import { rodar as laboratorio } from './cenarios/29-laboratorio-e-hipotese.ts'
import { rodar as governancaFatiamento } from './cenarios/30-governanca-fatiamento-e-concorrencia.ts'
import { rodar as testesDeUnidade } from './cenarios/31-testes-de-unidade.ts'
import { rodar as carregamento } from './cenarios/32-carregamento-nas-ferramentas.ts'
import { rodar as trabalhoParalelo } from './cenarios/33-trabalho-paralelo.ts'
import type { Cenario } from './apoio.ts'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { encerrarRodada, RAIZ_REPO } from './apoio.ts'
import { identidadeDoWorktree } from '../.mentor/scripts/posse-de-execucao.ts'

const CENARIOS: Array<() => Cenario | Promise<Cenario>> = [
  ciclo, epico, recusas, tdd, verificacao, saude, entrega, lanc, campo, pacote,
  rascunho, auditoria, referencias, offsets, invariantes, postura, requisitos,
  robustez, skills, evidencia, concorrencia, cadenciaEValidacao, meritoEDiscordancia,
  pausaERetomada, auditoriaInteligente, auditoriaPorTarefa, travas, wipEMerge, laboratorio,
  governancaFatiamento, testesDeUnidade, carregamento, trabalhoParalelo,
]

const apenasUnidade = process.argv.includes('--unidade') || process.argv.includes('--rapido')
const manter = process.argv.includes('--manter')
const cenariosParaRodar: Array<() => Cenario | Promise<Cenario>> = apenasUnidade ? [testesDeUnidade] : CENARIOS

/**
 * Guarda de vazamento (TASK-TEST-001). A suite roda em pastas temporarias e nao pode mudar nada do
 * repositorio do pacote nem a posse no .git comum, que e' compartilhada por todos os worktrees. Antes
 * e depois da rodada: o `git status` com o hash do conteudo de cada arquivo listado (um arquivo ja
 * modificado e regravado nao muda a linha do status), o mtime de cada arquivo e a arvore de
 * `<git-common-dir>/mentor/posse`.
 */
type Fotografia = Map<string, string>

function hashDoArquivo(caminho: string): string {
  try {
    return statSync(caminho).isFile() ? createHash('sha256').update(readFileSync(caminho)).digest('hex').slice(0, 16) : 'pasta'
  } catch {
    return 'ausente'
  }
}

function fotografar(): Fotografia | null {
  const identidade = identidadeDoWorktree(RAIZ_REPO)
  if (!identidade) return null
  const foto: Fotografia = new Map()
  const r = spawnSync('git', ['status', '--porcelain=v1', '-z', '--untracked-files=all'], { cwd: RAIZ_REPO, encoding: 'utf8' })
  const campos = (r.stdout ?? '').split('\0').filter(Boolean)
  for (let i = 0; i < campos.length; i++) {
    const estado = campos[i]!.slice(0, 2)
    const arquivo = campos[i]!.slice(3)
    if (estado.includes('R') || estado.includes('C')) i++
    foto.set(arquivo, `${estado} ${hashDoArquivo(join(RAIZ_REPO, arquivo))}`)
  }
  // Regravar com o mesmo conteudo tambem e' vazamento: os testes de unidade regeneravam as vistas do
  // docs/ real, iguais por acaso. O mtime de cada arquivo do repositorio pega isso.
  const listados = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: RAIZ_REPO, encoding: 'utf8' })
  for (const arquivo of (listados.stdout ?? '').split('\0').filter(Boolean)) {
    let mtime = 'ausente'
    try { mtime = String(statSync(join(RAIZ_REPO, arquivo)).mtimeMs) } catch {}
    foto.set(arquivo, `${foto.get(arquivo) ?? ''} ${mtime}`)
  }
  const posse = join(identidade.comum, 'mentor', 'posse')
  const visitar = (pasta: string): void => {
    for (const nome of existsSync(pasta) ? readdirSync(pasta) : []) {
      if (nome === '.trava') continue
      const caminho = join(pasta, nome)
      if (statSync(caminho).isDirectory()) visitar(caminho)
      else foto.set(`<git-common-dir>/mentor/posse/${relative(posse, caminho)}`, hashDoArquivo(caminho))
    }
  }
  visitar(posse)
  return foto
}

function vazamentos(antes: Fotografia, depois: Fotografia): string[] {
  const chaves = [...new Set([...antes.keys(), ...depois.keys()])].sort()
  return chaves
    .filter((k) => antes.get(k) !== depois.get(k))
    .map((k) => `${k}: ${antes.has(k) ? (depois.has(k) ? 'alterado' : 'removido') : 'criado'}`)
}

const fotoAntes = fotografar()

let falharam = 0
for (const rodar of cenariosParaRodar) {
  let c: Cenario
  try {
    c = await rodar()
  } catch (erro) {
    falharam++
    console.log(`  QUEBROU ${rodar.name}`)
    console.log(`    - ${erro instanceof Error ? erro.message : String(erro)}`)
    continue
  }
  if (c.falhas.length === 0) {
    console.log(`  ok   ${c.nome}`)
  } else {
    falharam++
    console.log(`  FALHOU ${c.nome}`)
    for (const f of c.falhas) console.log(`    - ${f}`)
  }
}

const mantida = encerrarRodada(manter)
const fotoDepois = fotografar()
const vazou = fotoAntes && fotoDepois ? vazamentos(fotoAntes, fotoDepois) : []
if (vazou.length) {
  console.log(`  FALHOU guarda de vazamento: a suite mudou ${vazou.length} arquivo(s) fora da pasta temporaria`)
  for (const v of vazou.slice(0, 30)) console.log(`    - ${v}`)
  if (vazou.length > 30) console.log(`    - ... e mais ${vazou.length - 30}`)
}

const resumo = falharam === 0
  ? `${cenariosParaRodar.length} cenario(s), todos verdes.${apenasUnidade ? ' (modo unidade / rapido)' : ''}`
  : `${falharam} de ${cenariosParaRodar.length} cenario(s) falharam.`
console.log(`\n${resumo}${vazou.length ? ' A guarda de vazamento reprovou a rodada.' : ''}`)
if (mantida) console.log(`Projetos gerados mantidos em ${mantida}`)
else if (!apenasUnidade) console.log('Projetos gerados apagados (--manter preserva).')
process.exitCode = falharam === 0 && vazou.length === 0 ? 0 : 1
