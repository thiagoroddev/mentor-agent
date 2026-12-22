/**
 * Qual IA esta rodando este comando: ferramenta, modelo e effort. A ferramenta sai do ambiente que ela cria
 * para os proprios comandos; modelo e effort, do registro local da sessao, quando ha' um. O que nao da' para
 * ler fica `null`, nunca palpite. **Nada alem desses tres campos sai daqui:** nem conta, nem sessao, nem conversa.
 */

import { closeSync, existsSync, fstatSync, openSync, readdirSync, readSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { QuemTrabalha } from './tipos.ts'

type Ambiente = Record<string, string | undefined>

export const NAO_IDENTIFICADA = 'nao-identificada'

/** So' marcas que a ferramenta poe nos comandos da IA. Marca de terminal de IDE fica fora: ali pode ser o humano. */
const MARCAS: Array<[ferramenta: string, variaveis: string[]]> = [
  ['claude', ['CLAUDECODE']],
  ['codex', ['CODEX_THREAD_ID', 'CODEX_SANDBOX', 'CODEX_CI']],
  ['antigravity', ['ANTIGRAVITY_AGENT']],
  ['gemini', ['GEMINI_CLI']],
  ['cursor', ['CURSOR_AGENT']],
]

/** Nome curto e sem surpresa: o valor vai para um arquivo versionado. */
export const nomeSeguro = (valor: unknown): string | null => {
  const texto = typeof valor === 'string' ? valor.trim() : ''
  return /^[\w.:/ -]{1,60}$/.test(texto) ? texto : null
}

// ---------------------------------------------------------------- modelo e effort

const LIDO_POR_VEZ = 256 * 1024
const LIDO_NO_MAXIMO = 4 * 1024 * 1024

/** O registro do Claude Code e' um JSON por linha, e cada resposta traz o modelo e o effort dela. Le' do fim. */
function doRegistroDoClaude(env: Ambiente, casa: string): Pick<QuemTrabalha, 'modelo' | 'effort'> | null {
  const sessao = env['CLAUDE_CODE_SESSION_ID']
  if (!sessao || !/^[\w-]+$/.test(sessao)) return null
  const projetos = join(env['CLAUDE_CONFIG_DIR'] || join(casa, '.claude'), 'projects')
  const arquivo = readdirSync(projetos).map((p) => join(projetos, p, `${sessao}.jsonl`)).find((p) => existsSync(p))
  if (!arquivo) return null
  const fd = openSync(arquivo, 'r')
  try {
    const tamanho = fstatSync(fd).size
    for (let lido = LIDO_POR_VEZ; ; lido *= 2) {
      const n = Math.min(lido, tamanho, LIDO_NO_MAXIMO)
      const pedaco = Buffer.alloc(n)
      readSync(fd, pedaco, 0, n, tamanho - n)
      const linhas = pedaco.toString('utf8').split('\n')
      if (n < tamanho) linhas.shift() // a primeira veio cortada
      for (const linha of linhas.reverse()) {
        if (!linha.includes('"assistant"')) continue
        try {
          const r = JSON.parse(linha) as { type?: string; effort?: unknown; message?: { model?: unknown } }
          const modelo = r.type === 'assistant' ? nomeSeguro(r.message?.model) : null // '<synthetic>' nao passa
          if (modelo) return { modelo, effort: nomeSeguro(r.effort) }
        } catch { /* linha ainda sendo escrita */ }
      }
      if (n === tamanho || n === LIDO_NO_MAXIMO) return null
    }
  } finally {
    closeSync(fd)
  }
}

/** O Codex guarda modelo e effort de cada conversa em `state_N.sqlite`; so' a linha desta conversa e' lida. */
function doBancoDoCodex(env: Ambiente, casa: string): Pick<QuemTrabalha, 'modelo' | 'effort'> | null {
  const conversa = env['CODEX_THREAD_ID']
  if (!conversa) return null
  const pasta = env['CODEX_HOME'] || join(casa, '.codex')
  const versao = (nome: string): number => Number(/^state_(\d+)\.sqlite$/.exec(nome)?.[1] ?? -1)
  const banco = readdirSync(pasta).filter((n) => versao(n) >= 0).sort((a, b) => versao(b) - versao(a))[0]
  if (!banco) return null
  // O Node 22 avisa na tela que o modulo e' experimental; o aviso se misturaria a' saida do comando.
  const avisar = process.emitWarning
  process.emitWarning = () => {}
  try {
    const { DatabaseSync } = process.getBuiltinModule('node:sqlite')
    const db = new DatabaseSync(join(pasta, banco), { readOnly: true })
    try {
      const r = db.prepare('select model, reasoning_effort from threads where id = ?').get(conversa) as { model?: unknown; reasoning_effort?: unknown } | undefined
      return r ? { modelo: nomeSeguro(r.model), effort: nomeSeguro(r.reasoning_effort) } : null
    } finally { db.close() }
  } finally { process.emitWarning = avisar }
}

/** Formato de outra ferramenta muda sem aviso: qualquer falha vira "nao sei", nunca erro do comando. */
function tentar<T>(ler: () => T | null): T | null {
  try { return ler() } catch { return null }
}

// ---------------------------------------------------------------- quem esta rodando

/**
 * @param env - Variaveis do processo
 * @param casa - Pasta do usuario, onde as ferramentas guardam o registro da sessao
 * @returns Ferramenta, modelo e effort. Com marca de duas ferramentas (uma chamou a outra) nao da' para saber
 *   qual delas roda o comando: as duas aparecem, sem modelo.
 */
export function identificar(env: Ambiente = process.env, casa: string = homedir()): QuemTrabalha {
  const ferramentas = MARCAS.filter(([, variaveis]) => variaveis.some((v) => env[v])).map(([nome]) => nome)
  if (ferramentas.length > 1) return { ia: ferramentas.join('+'), modelo: null, effort: null }
  // Padrao que outras ferramentas adotam: AI_AGENT="nome" ou "nome_versao_papel".
  const ia = ferramentas[0] ?? nomeSeguro(env['AI_AGENT']?.trim().split(/[_@/ ]/)[0]?.toLowerCase()) ?? NAO_IDENTIFICADA
  if (ia === 'claude') {
    const r = tentar(() => doRegistroDoClaude(env, casa))
    return { ia, modelo: r?.modelo ?? null, effort: r?.effort ?? nomeSeguro(env['CLAUDE_EFFORT']) }
  }
  const r = ia === 'codex' ? tentar(() => doBancoDoCodex(env, casa)) : null
  return { ia, modelo: r?.modelo ?? null, effort: r?.effort ?? null }
}

let daqui: QuemTrabalha | undefined
/** Uma leitura por comando: a ferramenta nao muda no meio dele. */
export const quemRoda = (): QuemTrabalha => (daqui ??= identificar())
