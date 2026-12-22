/**
 * Quem trabalhou em cada tarefa, na ordem das trocas. A passagem mostra quem estava aqui, e o relatorio de
 * campo compara as IAs. Quem grava sao os comandos que andam a tarefa: em 22/12/2026, 449 de 850 commits dos
 * dois projetos medidos nao diziam qual IA os fez, porque a marca dependia de ela lembrar.
 */

import { agora, lerJson } from './arquivos.ts'
import { atualizarTarefaAtomicamente, localizarArquivoDaTarefa } from './executor-gates.ts'
import { NAO_IDENTIFICADA, nomeSeguro, quemRoda } from './quem-roda.ts'
import type { Autoria, QuemTrabalha, Tarefa } from './tipos.ts'

// ---------------------------------------------------------------- gravar

const compativel = (a: string | null, b: string | null): boolean => a === null || b === null || a === b

/** Ferramenta sem marca propria so' se conhece por declaracao, que vale ate' outra aparecer: senao seria pedida a cada comando. */
const mesmaFerramenta = (ultima: Autoria, quem: QuemTrabalha): boolean =>
  ultima.ia === quem.ia || (quem.ia === NAO_IDENTIFICADA && Boolean(ultima.declarado?.includes('ia')))

/**
 * Anota quem mexeu na tarefa agora. Mesma IA, modelo e effort: so' estende o periodo. Mudou algum: entra um
 * periodo novo, na ordem, e a lista conta a historia das trocas.
 * @returns `true` quando comecou um periodo novo
 */
export function marcarAutoria(tarefa: Tarefa, quem: QuemTrabalha = quemRoda(), em: string = agora().log): boolean {
  const ultima = tarefa.autoria?.at(-1)
  if (ultima && mesmaFerramenta(ultima, quem) && compativel(ultima.modelo, quem.modelo) && compativel(ultima.effort, quem.effort)) {
    Object.assign(ultima, { ate: em, modelo: ultima.modelo ?? quem.modelo, effort: ultima.effort ?? quem.effort })
    return false
  }
  tarefa.autoria = [...(tarefa.autoria ?? []), { ...quem, de: em, ate: em }]
  return true
}

/** O pedido sai uma vez por periodo, e so' quando o registro da sessao nao respondeu. */
export function pedirModelo(tarefa: Tarefa): void {
  const ultima = tarefa.autoria?.at(-1)
  if (!ultima || ultima.modelo) return
  const falta = ultima.ia === NAO_IDENTIFICADA ? '--ferramenta <nome> ' : ''
  console.log(`! Nao identifiquei o modelo. Se voce e' uma IA e sabe o seu: node mentor.mjs task ia ${tarefa.id} ${falta}--modelo "<modelo>" --effort <nivel>`)
}

const viva = (t: Tarefa): boolean => t.estado === 'em-execucao' || t.estado === 'pausada'

/** Para os comandos que gravam a tarefa por conta propria: anota depois deles. */
export function anotarAutoria(id: string): void {
  const arquivo = localizarArquivoDaTarefa(id)
  if (!arquivo || !viva(lerJson<Tarefa>(arquivo))) return // tarefa fechada ja' foi commitada: nao se toca
  let nova = false
  const tarefa = atualizarTarefaAtomicamente(id, (t) => { nova = marcarAutoria(t) })
  if (nova) pedirModelo(tarefa)
}

/** `task ia`: a IA diz o que o ambiente nao disse. O que foi lido do ambiente vale mais do que a declaracao. */
export function declararAutoria(id: string, flags: Record<string, string | undefined>): void {
  const lido = quemRoda()
  const pedido = { ia: nomeSeguro(flags.ferramenta)?.toLowerCase() ?? null, modelo: nomeSeguro(flags.modelo), effort: nomeSeguro(flags.effort) }
  if ([flags.ferramenta, flags.modelo, flags.effort].some((f) => f === 'true') || !(pedido.ia || pedido.modelo || pedido.effort)) {
    throw new Error(`Use: node mentor.mjs task ia ${id} --modelo "<modelo>" --effort <nivel> [--ferramenta <nome>] (letras, numeros e . : / - ate' 60)`)
  }
  const quem: QuemTrabalha = {
    ia: lido.ia === NAO_IDENTIFICADA ? (pedido.ia ?? lido.ia) : lido.ia,
    modelo: lido.modelo ?? pedido.modelo,
    effort: lido.effort ?? pedido.effort,
  }
  const declarados = (['ia', 'modelo', 'effort'] as const).filter((campo) => quem[campo] !== lido[campo])
  const tarefa = atualizarTarefaAtomicamente(id, (t) => {
    if (!viva(t)) throw new Error(`${id} esta "${t.estado}": so' se declara quem trabalha em tarefa em execucao ou pausada.`)
    // O periodo aberto sem nome e' o desta mesma IA, que so' agora se apresentou.
    const ultima = t.autoria?.at(-1)
    if (ultima && ultima.ia === lido.ia && ultima.ia !== quem.ia && !ultima.modelo) ultima.ia = quem.ia
    marcarAutoria(t, quem)
    const atual = t.autoria!.at(-1)!
    if (declarados.length) atual.declarado = [...new Set([...(atual.declarado ?? []), ...declarados])]
  })
  console.log(`${id} · trabalhando agora: ${descrever(tarefa.autoria!.at(-1)!)}${declarados.length ? '' : '. Vale o que foi lido da sessao'}`)
}

// ---------------------------------------------------------------- mostrar

const descrever = (a: QuemTrabalha & Pick<Autoria, 'declarado'>): string => {
  const detalhes = [a.modelo, a.effort, a.declarado?.length ? 'declarado' : null].filter(Boolean)
  return `${a.ia}${detalhes.length ? ` (${detalhes.join(', ')})` : ''}`
}

/** Uma linha para a passagem: as ultimas trocas, da mais antiga para a mais nova. */
export function linhaDeAutoria(autoria: Autoria[] | undefined): string | null {
  if (!autoria?.length) return null
  const ultimas = autoria.slice(-4)
  const antes = autoria.length - ultimas.length
  return `Trabalharam aqui: ${antes ? `(+${antes} antes) ` : ''}${ultimas.map((a) => `${descrever(a)} de ${a.de} a ${a.ate}`).join(' → ')}`
}
