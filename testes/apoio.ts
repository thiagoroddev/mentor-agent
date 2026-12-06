import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { identidadeDoWorktree, pastaDePosse } from '../.mentor/scripts/posse-de-execucao.ts'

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

/**
 * Apaga as duas geracoes de documentos: cada cenario precisa provar sozinho o que cria. A posse da
 * vaga do exemplo (um projeto em subpasta deste repositorio, com registro proprio no .git) vai junto.
 */
export function abrirCenario(nome: string): Cenario {
  const pasta = join(RAIZ_REPO, 'testes', 'exemplos', nome)
  rmSync(join(pasta, 'docs'), { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  rmSync(join(pasta, 'docs-mentor'), { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  rmSync(join(pasta, 'arquivo-historico'), { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  mkdirSync(pasta, { recursive: true })
  const identidade = identidadeDoWorktree(pasta)
  if (identidade?.projeto) {
    const posse = pastaDePosse(identidade)
    rmSync(posse, { recursive: true, force: true })
    // O exemplo nasce sem tarefa em execucao. Sem a marca, o primeiro iniciar migraria lendo a copia
    // deste exemplo em todos os worktrees do repositorio, e uma rodada vermelha noutro checkout
    // prenderia a vaga aqui.
    mkdirSync(posse, { recursive: true })
    writeFileSync(join(posse, '.iniciado'), JSON.stringify({ em: '29/08/26 14:00', reservadas: [], copias_antigas: [] }, null, 2) + '\n')
  }
  return { nome, pasta, falhas: [] }
}

/**
 * Cenario fora do repositorio. Existe para um caso so': provar o que acontece num projeto **sem
 * versionamento**. Os exemplos normais vivem dentro deste repositorio, entao o git do pai os cobre.
 */
export function abrirCenarioTemporario(nome: string): Cenario {
  return { nome, pasta: mkdtempSync(join(tmpdir(), `mentor-${nome}-`)), falhas: [] }
}

export function fecharTemporario(c: Cenario): void {
  rmSync(c.pasta, { recursive: true, force: true })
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
