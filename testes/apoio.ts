import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const RAIZ_REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Relogio congelado: sem isso, cada rodada mudaria toda data e o diff do git viraria ruido. */
export const RELOGIO = '2026-08-29T14:00:00'

/**
 * A secao que o `finalizar` exige fora do perfil compacto (TASK-DOC-006, 0.18.0). O `iniciar` a
 * cria com marcadores; o cenario que troca o plano inteiro precisa traze-la junto.
 */
export const DISCORDANCIA_SEM_OBJECAO = {
  o_que_faria_diferente: 'Nada a objetar',
  o_que_preocupa: 'Nada a objetar',
  o_que_existe_pronto_80_porcento: 'Nenhuma conhecida',
}

export interface Cenario {
  nome: string
  pasta: string
  falhas: string[]
}

/** Pasta desta rodada da suite, em tmpdir: todos os `abrirCenario` ficam dentro dela. */
let rodada: string | null = null

function pastaDaRodada(): string {
  rodada ??= mkdtempSync(join(tmpdir(), 'mentor-testes-'))
  return rodada
}

/** Apaga a pasta da rodada, ou devolve o caminho dela quando `manter` (para ler os projetos gerados). */
export function encerrarRodada(manter: boolean): string | null {
  if (!rodada) return null
  if (manter) return rodada
  rmSync(rodada, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  rodada = null
  return null
}

const DATA_FIXA = '2026-08-29T14:00:00Z'

/**
 * Cada cenario nasce numa pasta nova da rodada, com repositorio git proprio (TASK-TEST-001). Antes os
 * projetos viviam em `testes/exemplos/`, dentro do git do pacote: cada rodada regravava arquivos
 * rastreados com o SHA do HEAD, a posse ia para o `.git` real e duas suites em worktrees diferentes
 * disputavam a mesma pasta de posse. O commit inicial vazio tem data e autor fixos, entao o SHA e'
 * o mesmo em toda rodada.
 */
export function abrirCenario(nome: string): Cenario {
  const pasta = mkdtempSync(join(pastaDaRodada(), `${nome}-`))
  const env = { ...process.env, GIT_AUTHOR_DATE: DATA_FIXA, GIT_COMMITTER_DATE: DATA_FIXA }
  const git = (...args: string[]) => {
    const r = spawnSync('git', args, { cwd: pasta, encoding: 'utf8', env })
    if (r.status !== 0) throw new Error(`git ${args.join(' ')} no cenario ${nome}: ${r.stderr}`)
  }
  git('init', '-q', '-b', 'main')
  git('config', 'user.name', 'mentor-testes')
  git('config', 'user.email', 'testes@mentor.invalid')
  git('config', 'commit.gpgsign', 'false')
  git('commit', '-q', '--allow-empty', '-m', 'inicio do cenario')
  return { nome, pasta, falhas: [] }
}

/**
 * Cenario em tmpdir sem git: o que acontece num projeto **sem versionamento**, ou quando o proprio
 * cenario monta o repositorio do jeito que precisa.
 */
export function abrirCenarioTemporario(nome: string): Cenario {
  return { nome, pasta: mkdtempSync(join(tmpdir(), `mentor-${nome}-`)), falhas: [] }
}

export function fecharTemporario(c: Cenario): void {
  rmSync(c.pasta, { recursive: true, force: true })
}

/**
 * Projeto minimo em tmpdir com MENTOR_RAIZ apontado para ele durante `fn`, para teste de unidade que
 * chama funcao do pacote resolvendo a raiz por `caminhos()`. Sem isso a raiz e' o cwd, que e' este
 * repositorio, e o teste gravava no docs/ real (TASK-TEST-001).
 */
export function comProjetoTemporario<T>(fn: (raiz: string) => T): T {
  const raiz = mkdtempSync(join(tmpdir(), 'mentor-unidade-'))
  const anterior = process.env['MENTOR_RAIZ']
  try {
    const init = spawnSync(process.execPath, [join(RAIZ_REPO, 'mentor.mjs'), 'init'], {
      cwd: RAIZ_REPO, encoding: 'utf8', env: { ...process.env, MENTOR_RAIZ: raiz, MENTOR_AGORA: RELOGIO },
    })
    if (init.status !== 0) throw new Error(`init do projeto temporario falhou: ${init.stdout}${init.stderr}`)
    process.env['MENTOR_RAIZ'] = raiz
    return fn(raiz)
  } finally {
    if (anterior === undefined) delete process.env['MENTOR_RAIZ']
    else process.env['MENTOR_RAIZ'] = anterior
    rmSync(raiz, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  }
}

export interface Resultado {
  codigo: number
  saida: string
}

export function mentor(c: Cenario, ...args: string[]): Resultado {
  const r = spawnSync(process.execPath, [join(RAIZ_REPO, 'mentor.mjs'), ...args], {
    encoding: 'utf8',
    cwd: RAIZ_REPO,
    env: { ...process.env, MENTOR_RAIZ: c.pasta, MENTOR_AGORA: RELOGIO },
    // A simulacao do protocolo Git sem refs precisa entregar EOF, como um push vazio.
    ...(args[0] === 'hooks' && args.includes('--pre-push') ? { input: '', timeout: 30_000 } : {}),
  })
  return { codigo: r.status ?? 1, saida: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() }
}

/**
 * Revisao de task sem achados (TASK-CHORE-051), o que a IA registra antes do Portao 2. No perfil
 * estrito, que e' o dos exemplos, o finalizar de tarefa que toca codigo a exige.
 */
export function revisarTask(c: Cenario, id: string): Resultado {
  const pasta = mkdtempSync(join(tmpdir(), 'mentor-revisao-'))
  try {
    writeFileSync(join(pasta, 'revisao.json'), JSON.stringify({ achados: [] }))
    return mentor(c, 'task', 'revisar', id, '--registrar', join(pasta, 'revisao.json'))
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
}

function tentarLer(caminho: string): string {
  for (let i = 0; i < 5; i++) {
    try {
      return readFileSync(caminho, 'utf8')
    } catch (e: any) {
      if (i < 4 && (e.code === 'EBUSY' || e.code === 'UNKNOWN' || e.code === 'EPERM')) {
        const t = Date.now() + 50
        while (Date.now() < t) {}
        continue
      }
      throw e
    }
  }
  return readFileSync(caminho, 'utf8')
}

function tentarEscrever(caminho: string, conteudo: string): void {
  for (let i = 0; i < 5; i++) {
    try {
      writeFileSync(caminho, conteudo, 'utf8')
      return
    } catch (e: any) {
      if (i < 4 && (e.code === 'EBUSY' || e.code === 'UNKNOWN' || e.code === 'EPERM')) {
        const t = Date.now() + 50
        while (Date.now() < t) {}
        continue
      }
      throw e
    }
  }
  writeFileSync(caminho, conteudo, 'utf8')
}

export function ler(c: Cenario, relativo: string): string {
  return tentarLer(join(c.pasta, relativo))
}

export function lerJson<T>(c: Cenario, relativo: string): T {
  return JSON.parse(ler(c, relativo)) as T
}

export function escrever(c: Cenario, relativo: string, conteudo: string): void {
  const destino = join(c.pasta, relativo)
  mkdirSync(dirname(destino), { recursive: true })
  tentarEscrever(destino, conteudo)
}

export function apagar(c: Cenario, relativo: string): void {
  rmSync(join(c.pasta, relativo), { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
}

export function confere(c: Cenario, condicao: boolean, oQue: string): void {
  if (!condicao) c.falhas.push(oQue)
}

/** A checagem mais usada: o comando disse o que devia dizer. */
export function dizQue(c: Cenario, r: Resultado, trecho: string, oQue: string): void {
  if (!r.saida.includes(trecho)) {
    c.falhas.push(`${oQue}\n      esperava conter: ${trecho}\n      saiu:            ${r.saida.split('\n').slice(0, 4).join(' | ') || '(nada)'}`)
  }
}
