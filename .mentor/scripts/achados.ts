/**
 * Achado da tarefa (nucleo §6): a forma e' fechada, e quem escrevia o JSON a' mao inventava a sua. No
 * `motor_fisica_bolas`, 24 de 30 fugiam dela em 22/12/2026. Sem `classe`, a trava que segura tarefa dependente
 * de premissa refutada (`task puxar`) nao enxerga o achado.
 */

import { atualizarTarefaAtomicamente } from './executor-gates.ts'
import { CLASSES_DE_ACHADO, DESTINOS_DE_ACHADO } from './tipos.ts'
import type { Achado, Tarefa } from './tipos.ts'

const cheio = (valor: unknown): valor is string => typeof valor === 'string' && valor.trim().length > 0
const CLASSES = Object.entries(CLASSES_DE_ACHADO).map(([n, o]) => `${n} ${o}`).join('; ')

/** O que barra o fechamento em cada achado. */
export function problemasDosAchados(tarefa: Tarefa): string[] {
  const problemas: string[] = []
  ;(tarefa.achados ?? []).forEach((bruto, i) => {
    const a = (bruto && typeof bruto === 'object' ? bruto : {}) as Partial<Achado> & Record<string, unknown>
    if (typeof a.classe !== 'number' || !(a.classe in CLASSES_DE_ACHADO)) {
      problemas.push(`achado[${i}] sem "classe" em numero, de 1 a 5 (${CLASSES}). O que nao cabe nelas nao e' achado: vira tarefa, ou nota na narrativa`)
    }
    if (!cheio(a.descricao)) {
      const onde = ['texto', 'problema'].find((k) => cheio(a[k]))
      problemas.push(`achado[${i}] sem "descricao"${onde ? `: o texto esta em "${onde}"` : ''}`)
    }
    if (!DESTINOS_DE_ACHADO.includes(a.destino as never)) {
      problemas.push(`achado[${i}] com destino invalido "${a.destino}". Aceitos: ${DESTINOS_DE_ACHADO.join(' | ')}`)
    }
    if (!cheio(a.ref)) problemas.push(`achado[${i}] sem "ref": o ID criado, ou o motivo do descarte`)
  })
  return problemas
}

/** Uma linha para os comandos do dia a dia: avisa enquanto e' barato consertar. */
export function avisoDosAchados(tarefa: Tarefa): string | null {
  const problemas = problemasDosAchados(tarefa)
  return problemas.length ? `${problemas.length} problema(s) nos achados, que barram o fechamento. O primeiro: ${problemas[0]}` : null
}

/** `task achado`: grava na forma certa, em qualquer tarefa ainda aberta (anotar nao pede tarefa nova, nucleo §5). */
export function registrarAchado(id: string, flags: Record<string, string | undefined>): void {
  const texto = (nome: string): string => (flags[nome] === 'true' ? '' : (flags[nome] ?? '').trim())
  const achado = { classe: Number(texto('classe')), descricao: texto('descricao'), destino: texto('destino'), ref: texto('ref') } as Achado
  const problemas = problemasDosAchados({ achados: [achado] } as unknown as Tarefa).map((p) => p.replace('achado[0] ', ''))
  if (problemas.length) {
    throw new Error(`Achado nao gravado:\n  - ${problemas.join('\n  - ')}\nUse: node mentor.mjs task achado ${id} --classe <1-5> --descricao "..." --destino <${DESTINOS_DE_ACHADO.join('|')}> --ref "<ID criado, ou motivo do descarte>"`)
  }
  const tarefa = atualizarTarefaAtomicamente(id, (t) => {
    if (t.estado === 'concluida' || t.estado === 'cancelada') throw new Error(`${id} esta "${t.estado}": registre o achado numa tarefa aberta.`)
    t.achados = [...(t.achados ?? []), achado]
  })
  console.log(`${id} · achado[${tarefa.achados.length - 1}] gravado: classe ${achado.classe}, ${achado.destino} (${achado.ref})`)
}
