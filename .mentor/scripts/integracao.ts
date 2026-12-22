/**
 * Integracao da tarefa ao fechar (TASK-CHORE-069).
 *
 * Fechar uma tarefa num worktree passou a ser um comando so': trazer a main para o ramo, fechar,
 * levar o ramo a main da pasta principal, enviar e limpar. Antes, so' o fechamento era comando; o
 * resto dependia de a IA lembrar, e tarefas concluidas ficaram dias fora da main.
 *
 * Cada passo para sem perder nada: conflito em codigo desfaz o merge, e worktree e ramo so' sao
 * apagados depois de conferido que o ramo esta na main (e na origin, quando ha remoto).
 */

import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, rmdirSync, unlinkSync } from 'node:fs'
import { basename, join, relative, resolve, sep } from 'node:path'
import { type ProcessoDoWindows, processosDoWindows } from './processos-windows.ts'

const git = (cwd: string, ...args: string[]) => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' })
  return { ok: r.status === 0, saida: (r.stdout ?? '').trim(), erro: (r.stderr ?? '').trim() || r.error?.message || '' }
}

const exigir = (cwd: string, ...args: string[]): string => {
  const r = git(cwd, ...args)
  if (!r.ok) throw new Error(`git ${args.join(' ')}: ${r.erro}`)
  return r.saida
}

/** Mensagem do commit de fechamento: `<tipo>(<ID>): <descricao>`, a convencao do nucleo §2. */
export function conferirMensagemDeCommit(id: string, mensagem: string | undefined): string {
  if (!mensagem || mensagem === 'true') throw new Error(`Informe a mensagem do commit de fechamento: --commit "<tipo>(${id}): <descricao>".`)
  const escapado = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (!new RegExp(`^[a-z]+\\(${escapado}\\): \\S`).test(mensagem)) {
    throw new Error(`A mensagem do commit precisa seguir <tipo>(${id}): <descricao>. Recebida: "${mensagem}".`)
  }
  return mensagem
}

/** Pasta do worktree que esta no ramo principal: a arvore de integracao. `resolve`: o git do Windows escreve `C:/x`. */
export function arvoreDeIntegracao(raiz: string, ramoPrincipal: string): string | null {
  const lista = git(raiz, 'worktree', 'list', '--porcelain')
  if (!lista.ok) return null
  let atual: string | null = null
  for (const linha of lista.saida.split('\n')) {
    if (linha.startsWith('worktree ')) atual = linha.slice('worktree '.length)
    else if (linha === `branch refs/heads/${ramoPrincipal}` && atual) return resolve(atual)
  }
  return null
}

/** A pasta principal precisa estar no ramo principal e sem alteracao rastreada: outra sessao pode estar nela. */
export function conferirArvoreDeIntegracao(arvore: string, ramoPrincipal: string): void {
  const ramo = exigir(arvore, 'rev-parse', '--abbrev-ref', 'HEAD')
  if (ramo !== ramoPrincipal) throw new Error(`A pasta principal (${arvore}) esta no ramo "${ramo}", nao em "${ramoPrincipal}". Volte-a para ${ramoPrincipal} antes de fechar.`)
  const sujos = exigir(arvore, 'status', '--porcelain', '--untracked-files=no')
  if (sujos) throw new Error(`A pasta principal (${arvore}) tem alterações não commitadas, talvez de outra sessão:\n${sujos}\nNada foi fechado.`)
}

export const temRemoto = (raiz: string): boolean => git(raiz, 'remote', 'get-url', 'origin').ok

const conflitos = (raiz: string): string[] => exigir(raiz, 'diff', '--name-only', '--diff-filter=U').split('\n').filter(Boolean)

/**
 * Traz `origin/<principal>` e `<principal>` para o ramo da tarefa. Conflito so' em arquivo gerado e'
 * resolvido por `resolverGerados`; conflito em codigo desfaz o merge e lanca, sem mudar nada.
 */
export function trazerPrincipal(raiz: string, ramoPrincipal: string, resolverGerados: () => void): void {
  const refs: string[] = []
  if (temRemoto(raiz)) {
    exigir(raiz, 'fetch', '-q', 'origin')
    if (git(raiz, 'rev-parse', '--verify', '-q', `origin/${ramoPrincipal}`).ok) refs.push(`origin/${ramoPrincipal}`)
  }
  refs.push(ramoPrincipal)
  for (const ref of refs) {
    const merge = git(raiz, 'merge', '--no-edit', '-q', ref)
    if (merge.ok) continue
    // Sem conflito e sem MERGE_HEAD o merge nem comecou (sem identidade git, alteracao local que seria
    // sobrescrita): seguir faria a main parecer integrada (TASK-CHORE-073).
    if (!conflitos(raiz).length && !git(raiz, 'rev-parse', '-q', '--verify', 'MERGE_HEAD').ok) {
      throw new Error(`O merge de ${ref} não começou e o ramo não mudou: ${merge.erro}`)
    }
    if (conflitos(raiz).length) resolverGerados()
    const restantes = conflitos(raiz)
    if (restantes.length) {
      git(raiz, 'merge', '--abort')
      throw new Error(`Conflito ao trazer ${ref} para o ramo, em: ${restantes.join(', ')}. O merge foi desfeito e a tarefa continua aberta: resolva no ramo e rode o finalizar de novo.`)
    }
    const fechar = git(raiz, 'commit', '--no-edit', '-q')
    if (!fechar.ok && git(raiz, 'rev-parse', '-q', '--verify', 'MERGE_HEAD').ok) {
      git(raiz, 'merge', '--abort')
      throw new Error(`O merge de ${ref} não pôde ser concluído: ${fechar.erro}. Ele foi desfeito.`)
    }
  }
}

/**
 * Leva o ramo a main da pasta principal (fast-forward) e envia. Se a main ou a origin andaram,
 * traz de novo para o ramo e tenta outra vez.
 */
export function integrarEEnviar(
  raiz: string,
  arvore: string,
  ramo: string,
  ramoPrincipal: string,
  opcoes: { push: boolean; resolverGerados: () => void; tentativas?: number },
): { hash: string; enviado: boolean } {
  const tentativas = opcoes.tentativas ?? 3
  let ultimoErro = ''
  for (let i = 0; i < tentativas; i++) {
    if (i > 0) trazerPrincipal(raiz, ramoPrincipal, opcoes.resolverGerados)
    const ff = git(arvore, 'merge', '--ff-only', '-q', ramo)
    if (!ff.ok) { ultimoErro = ff.erro; continue }
    const hash = exigir(arvore, 'rev-parse', '--short', 'HEAD')
    if (!opcoes.push || !temRemoto(arvore)) return { hash, enviado: false }
    const envio = git(arvore, 'push', '-q', 'origin', ramoPrincipal)
    if (envio.ok) return { hash, enviado: true }
    ultimoErro = envio.erro
    git(raiz, 'fetch', '-q', 'origin')
  }
  throw new Error(`Não foi possível levar ${ramo} para ${ramoPrincipal} e enviar depois de ${tentativas} tentativa(s): ${ultimoErro}. A tarefa ficou concluída no ramo; rode o finalizar de novo para retomar a integração.`)
}

/** O processo atual e seus ancestrais: a propria sessao que pediu o fechamento. */
const ancestrais = (): Set<number> => {
  const vistos = new Set<number>([process.pid])
  let pid = process.ppid
  while (pid > 1 && !vistos.has(pid)) {
    vistos.add(pid)
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, 'utf8')
      pid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1])
    } catch {
      const r = spawnSync('ps', ['-o', 'ppid=', '-p', String(pid)], { encoding: 'utf8' })
      pid = Number((r.stdout ?? '').trim())
      if (!Number.isFinite(pid)) break
    }
  }
  return vistos
}

/** Processos que rodam de dentro da pasta: pasta atual em `/proc` (Linux) ou o caminho na linha de comando. */
export function processosDaPasta(pasta: string): number[] {
  const alvo = resolve(pasta)
  const dentro = (caminho: string) => caminho === alvo || caminho.startsWith(alvo + sep)
  const achados = new Set<number>()
  if (existsSync('/proc')) {
    for (const nome of readdirSync('/proc')) {
      if (!/^\d+$/.test(nome)) continue
      try {
        if (dentro(readlinkSync(`/proc/${nome}/cwd`))) { achados.add(Number(nome)); continue }
      } catch { /* processo de outro usuario ou ja encerrado */ }
      try {
        if (readFileSync(`/proc/${nome}/cmdline`, 'utf8').split('\0').some(dentro)) achados.add(Number(nome))
      } catch { /* idem */ }
    }
  } else {
    const r = spawnSync('ps', ['-eo', 'pid=,args='], { encoding: 'utf8' })
    for (const linha of (r.stdout ?? '').split('\n')) {
      const [pid, ...args] = linha.trim().split(/\s+/)
      if (pid && args.some(dentro)) achados.add(Number(pid))
    }
  }
  return [...achados]
}

const esperar = (ms: number): void => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms) }

/** Rodam o arquivo que recebem. Editor e IDE ficam de fora: tambem recebem caminho, e o Windows os mataria sem deixar salvar. */
const INTERPRETADORES = new Set(['node', 'bun', 'deno', 'python', 'pythonw', 'py', 'ruby', 'java', 'php'])

/**
 * No Windows nao da' para ler a pasta atual de outro processo, e encerrar e' na hora, sem aviso ao programa.
 * Por isso so' conta o que com certeza roda de dentro da pasta: executavel dela, ou interpretador com arquivo dela.
 * Ficam a propria sessao (ancestrais) e quem divide a linha de comando com ela (mesmo pai, como o `| tail`).
 */
export function alvosNoWindows(tabela: ProcessoDoWindows[], pasta: string, eu: number): number[] {
  const normal = (caminho: string) => caminho.replace(/[\\/]+/g, '\\').toLowerCase()
  const dentro = (caminho: string) => normal(caminho).startsWith(`${normal(pasta)}\\`)
  const paiDe = new Map(tabela.map((p) => [p.pid, p.pai]))
  const preservar = new Set<number>()
  for (let pid: number | undefined = eu; pid && !preservar.has(pid); pid = paiDe.get(pid)) preservar.add(pid)
  return tabela.filter((p) => {
    if (preservar.has(p.pid) || p.pai === paiDe.get(eu)) return false
    if (dentro(p.executavel)) return true
    const programa = normal(p.executavel).split('\\').at(-1)!.replace(/\.exe$/, '')
    return INTERPRETADORES.has(programa) && [...p.linha.matchAll(/"([^"]*)"|(\S+)/g)].some((m) => dentro(m[1] ?? m[2]!))
  }).map((p) => p.pid)
}

/** Grupo de processos (pgrp): os processos de uma mesma linha de comando compartilham o grupo. */
const grupoDe = (pid: number): number | null => {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf8')
    return Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[2])
  } catch {
    const r = spawnSync('ps', ['-o', 'pgid=', '-p', String(pid)], { encoding: 'utf8' })
    const grupo = Number((r.stdout ?? '').trim())
    return Number.isFinite(grupo) && grupo > 0 ? grupo : null
  }
}

const alvosPorGrupo = (pasta: string): number[] => {
  const preservar = ancestrais()
  const meuGrupo = grupoDe(process.pid)
  return processosDaPasta(pasta).filter((pid) => !preservar.has(pid) && (meuGrupo === null || grupoDe(pid) !== meuGrupo))
}

/**
 * Encerra o que roda da pasta (laboratorio, servidor de desenvolvimento), nunca a propria sessao: nem
 * os ancestrais nem o grupo de processos de quem chamou. Sem o grupo, o `| tail` da propria chamada
 * do finalizar foi encerrado e a linha final se perdeu (TASK-CHORE-070).
 */
export function encerrarProcessosDaPasta(pasta: string): number[] {
  const alvos = process.platform === 'win32' ? alvosNoWindows(processosDoWindows(), resolve(pasta), process.pid) : alvosPorGrupo(pasta)
  for (const pid of alvos) {
    try { process.kill(pid, 'SIGTERM') } catch { /* ja encerrado */ }
  }
  const limite = Date.now() + 2000
  const vivo = (pid: number) => { try { process.kill(pid, 0); return true } catch { return false } }
  while (Date.now() < limite && alvos.some(vivo)) esperar(100)
  for (const pid of alvos.filter(vivo)) {
    try { process.kill(pid, 'SIGKILL') } catch { /* ja encerrado */ }
  }
  return alvos
}

/** O que um comando refaz sozinho: dependencias, caches de ferramenta e os logs do proprio mentor. */
const REFAZIVEIS = ['node_modules', '__pycache__', '.mentor-saidas', '.DS_Store', 'Thumbs.db', '*.tsbuildinfo']

/** Acima disso a pasta nao e' percorrida ate' o fim: o tamanho vira "mais de", e a comparacao, "diferente". */
const LIMITE_DE_ARQUIVOS = 20_000

export interface IgnoradoEmRisco { caminho: string; arquivos: number; bytes: number; parcial: boolean }
export interface OpcoesDeIgnorados { descartar?: boolean; descartaveis?: string[] }

/** `dist` casa a pasta com esse nome em qualquer nivel; `a/b` casa o caminho e o que ha dentro; `*.log`, o final. */
const casaPadrao = (caminho: string, padrao: string): boolean => {
  const p = padrao.trim().replace(/\\/g, '/').replace(/^\/|\/$/g, '')
  if (!p) return false
  if (p.startsWith('*.')) return caminho.endsWith(p.slice(1))
  return p.includes('/') ? caminho === p || caminho.startsWith(`${p}/`) : caminho.split('/').includes(p)
}

/** Arquivos comuns da pasta. Atalho (link ou juncao) fica de fora: o git apaga o atalho, nunca o destino. */
function arquivosDe(caminho: string): { arquivos: string[]; parcial: boolean } {
  const arquivos: string[] = []
  const fila = [caminho]
  while (fila.length) {
    const atual = fila.pop()!
    const st = lstatSync(atual)
    if (st.isSymbolicLink()) continue
    if (st.isDirectory()) { for (const nome of readdirSync(atual)) fila.push(join(atual, nome)) }
    else if (arquivos.push(atual) >= LIMITE_DE_ARQUIVOS) return { arquivos, parcial: true }
  }
  return { arquivos, parcial: false }
}

const mesmoConteudo = (a: string, b: string): boolean => {
  if (!existsSync(b)) return false
  const [sa, sb] = [lstatSync(a), lstatSync(b)]
  return sb.isFile() && sa.size === sb.size && readFileSync(a).equals(readFileSync(b))
}

/**
 * O que o git ignora e so' existe neste worktree. O `git worktree remove` protege arquivo nao
 * rastreado, mas apaga o ignorado sem dizer nada: exportacao de engine, medicao, `.env`
 * (campo do motor_fisica_bolas, TASK-SPIKE-028, 20/12/26). Fora da lista: o que um comando refaz
 * (REFAZIVEIS, pasta com CACHEDIR.TAG e `versionamento.ignorados_descartaveis`) e o que ja' esta'
 * igual na pasta principal.
 */
export function ignoradosEmRisco(arvore: string, pasta: string, descartaveis: string[] = []): IgnoradoEmRisco[] {
  const r = spawnSync('git', ['status', '--porcelain', '--ignored=matching', '--untracked-files=all', '-z'], { cwd: pasta, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  if (r.status !== 0) throw new Error(`git status --ignored: ${(r.stderr ?? '').trim() || r.error?.message}`)
  const padroes = [...REFAZIVEIS, ...descartaveis]
  const achados: IgnoradoEmRisco[] = []
  for (const linha of r.stdout.split('\0')) {
    if (!linha.startsWith('!! ')) continue
    const caminho = linha.slice(3).replace(/\/$/, '')
    const local = join(pasta, caminho)
    if (padroes.some((p) => casaPadrao(caminho, p)) || existsSync(join(local, 'CACHEDIR.TAG'))) continue
    const { arquivos, parcial } = arquivosDe(local)
    const soAqui = parcial ? arquivos : arquivos.filter((a) => !mesmoConteudo(a, join(arvore, relative(pasta, a))))
    if (!soAqui.length) continue
    achados.push({ caminho, arquivos: soAqui.length, bytes: soAqui.reduce((t, a) => t + lstatSync(a).size, 0), parcial })
  }
  return achados.sort((a, b) => b.bytes - a.bytes)
}

const tamanho = (bytes: number): string =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : bytes < 1024 ** 3 ? `${(bytes / 1024 ** 2).toFixed(1)} MB` : `${(bytes / 1024 ** 3).toFixed(1)} GB`

const listar = (itens: IgnoradoEmRisco[]): string => {
  const linhas = itens.slice(0, 15).map((i) => `    ${i.caminho} (${i.parcial ? 'mais de ' : ''}${i.arquivos} arquivo(s), ${tamanho(i.bytes)})`)
  if (itens.length > 15) linhas.push(`    e mais ${itens.length - 15} item(ns)`)
  return linhas.join('\n')
}

/** Decisao pendente do mantenedor, nao defeito da tarefa: fica fora do registro de recusas. */
export class IgnoradosPendentes extends Error {}

/** Barra antes de apagar o worktree. Com `descartar`, devolve o que vai se perder, para o comando mostrar. */
export function conferirIgnorados(arvore: string, pasta: string, opcoes: OpcoesDeIgnorados = {}): string | null {
  const itens = ignoradosEmRisco(arvore, pasta, opcoes.descartaveis)
  if (!itens.length) return null
  if (opcoes.descartar) return listar(itens)
  throw new IgnoradosPendentes(
    `o worktree será apagado, e o git ignora arquivos que só existem nele:\n${listar(itens)}\n` +
    `  Nada foi apagado. Escolha com o mantenedor:\n` +
    `    guardar: mova para a pasta principal (${arvore}) ou para fora do repositório, e rode de novo\n` +
    `    apagar desta vez: rode de novo com --descartar-ignorados\n` +
    `    apagar sempre, se um comando refaz: acrescente em versionamento.ignorados_descartaveis do contexto.json`,
  )
}

/** O ramo principal com esta tarefa ja' esta' no remoto: alguem enviou depois de um fechamento sem push. */
export function jaEnviado(arvore: string, ramo: string, ramoPrincipal: string): boolean {
  if (!temRemoto(arvore)) return false
  git(arvore, 'fetch', '-q', 'origin')
  return git(arvore, 'merge-base', '--is-ancestor', ramo, `origin/${ramoPrincipal}`).ok
}

/**
 * O git para no primeiro arquivo preso por outro programa, e a essa altura ja' esqueceu o worktree. Aqui ja' foi
 * conferido que nada se perde: termina o que der e devolve o que ficou preso. Atalho e' apagado, nunca o destino.
 */
function apagarSobra(pasta: string): string[] {
  const presos: string[] = []
  const apagar = (caminho: string): void => {
    for (const entrada of readdirSync(caminho, { withFileTypes: true })) {
      const item = join(caminho, entrada.name)
      if (entrada.isDirectory()) apagar(item)
      else try { unlinkSync(item) } catch { presos.push(item) }
    }
    try { rmdirSync(caminho) } catch { /* algo la' dentro, ou alguem parado nela */ }
  }
  apagar(pasta)
  // Programa recem-encerrado demora um instante para soltar a pasta.
  for (let i = 0; i < 10 && !presos.length && existsSync(pasta); i++) {
    esperar(100)
    try { rmdirSync(pasta) } catch { /* ainda presa */ }
  }
  return presos
}

/**
 * O git falhou depois de comecar a apagar, ou recusou antes? So' no primeiro caso o mentor pode terminar. Exige as
 * duas provas: o worktree saiu da lista do git, e o `.git` dele nao abre mais. Na duvida, nada se apaga.
 */
export function comecouAApagar(arvore: string, pasta: string): boolean {
  const lista = git(arvore, 'worktree', 'list', '--porcelain')
  const naLista = lista.saida.split('\n').some((l) => l.startsWith('worktree ') && resolve(l.slice('worktree '.length)).toLowerCase() === resolve(pasta).toLowerCase())
  return lista.ok && !naLista && !(existsSync(join(pasta, '.git')) && git(pasta, 'rev-parse', '--git-dir').ok)
}

/** O que dizer quando a pasta nao saiu inteira. A tarefa ja' esta' entregue: falta so' apagar o resto. */
function avisoDaSobra(pasta: string): string | null {
  if (!existsSync(pasta)) return null
  const presos = apagarSobra(pasta)
  if (!existsSync(pasta)) return null
  return presos.length
    ? `${presos.length} arquivo(s) em uso ficaram em ${pasta} (${presos.slice(0, 3).map((p) => basename(p)).join(', ')}). Está tudo entregue: feche o programa que os usa e apague a pasta.`
    : `A pasta ${pasta} ficou vazia, porque um terminal ou programa está parado nela. Está tudo entregue: saia dela e apague-a.`
}

/**
 * Apaga worktree e ramo so' se o ramo estiver na main (e na origin, se `exigirRemoto`). E' o unico
 * ato irreversivel do fechamento, e a conferencia vem antes dele.
 * @returns O que ficou por apagar, ou `null`. Nao e' erro: a tarefa ja' esta' entregue
 */
export function removerWorktreeIntegrado(arvore: string, pasta: string, ramo: string, ramoPrincipal: string, exigirRemoto: boolean, ignorados: OpcoesDeIgnorados = {}): string | null {
  if (!git(arvore, 'merge-base', '--is-ancestor', ramo, ramoPrincipal).ok) {
    throw new Error(`O ramo ${ramo} não está em ${ramoPrincipal}: worktree e ramo não foram apagados.`)
  }
  if (exigirRemoto && temRemoto(arvore)) {
    git(arvore, 'fetch', '-q', 'origin')
    if (!git(arvore, 'merge-base', '--is-ancestor', ramo, `origin/${ramoPrincipal}`).ok) {
      throw new Error(`O ramo ${ramo} não está em origin/${ramoPrincipal}: worktree e ramo não foram apagados.`)
    }
  }
  conferirIgnorados(arvore, pasta, ignorados)
  // O Windows nao apaga pasta com alguem parado nela, e o proprio mentor costuma estar.
  const partida = process.cwd()
  if (resolve(partida) === resolve(pasta) || resolve(partida).startsWith(resolve(pasta) + sep)) process.chdir(arvore)
  const remocao = git(arvore, 'worktree', 'remove', pasta)
  if (!remocao.ok && !comecouAApagar(arvore, pasta)) {
    process.chdir(partida)
    throw new Error(`git worktree remove: ${remocao.erro}`)
  }
  // Daqui em diante a tarefa esta' entregue e a pasta ja' foi: o que falhar e' aviso, nao recusa do fechamento.
  const sobra = avisoDaSobra(pasta)
  const semRamo = git(arvore, 'branch', '-d', ramo)
  return [sobra, semRamo.ok ? null : `O ramo ${ramo} não foi apagado: ${semRamo.erro}`].filter(Boolean).join('\n! ') || null
}
