/**
 * As regras do plano, num lugar so'. O `finalizar` barra por elas; `plano conferir`, `task iniciar`,
 * `task autorizar <ID> executar` e a passagem mostram as mesmas antes do codigo. Viviam dentro do `finalizar`,
 * e nos dois projetos medidos em 22/12/2026 um terco dos impedimentos do fechamento (204 de 626) era campo do
 * plano, descoberto com o codigo ja' pronto.
 *
 * Regra nova do plano entra aqui, nunca no `finalizar`: o que so' ele cobra volta a aparecer tarde.
 */

import { isAbsolute, resolve } from 'node:path'
import { caminhos, existe, extrairCaminhosDeclarados } from './arquivos.ts'
import { problemasDeFormaDoPlano, resolverPlano } from './cmd-plano.ts'
import { escopoExclusivoDoMentor } from './cobertura-incremental.ts'
import { problemasDaFormaDaSaida, problemasDoTesteDeContrato } from './laboratorio.ts'
import { politicaDaTarefa } from './politica-rigor.ts'
import { problemasDaFormaDasRestricoes, validarRestricoesNoFechamento } from './restricoes.ts'
import { MARCADOR, METODOS_COM_VERMELHO } from './tipos.ts'
import type { Contexto, MetodoDeTeste, PerfilTarefa, Plano, Tarefa } from './tipos.ts'
import { carregarContexto, carregarTarefas } from './vistas.ts'

const COMANDO = 'node mentor.mjs'

export interface ConferenciaDoPlano {
  /** Falta no que esta escrito: se resolve antes de mostrar o plano ao humano. */
  faltas: string[]
  /** O que a propria tarefa ainda vai produzir (artefato, teste de contrato, ADR): so' o fechamento barra. */
  ateFechar: string[]
}

/** O JSON e' escrito a' mao pela IA: campo de tipo errado conta como vazio, em vez de derrubar o comando. */
const cheio = (valor: unknown): boolean => typeof valor === 'string' && valor.trim().length > 0
const semMarcador = (valor: unknown): boolean => cheio(valor) && !(valor as string).includes(MARCADOR)
const temItens = (valor: unknown): boolean => Array.isArray(valor) && valor.length > 0

/** Confere o tipo e a existencia do catalogo de casos sem passar dado invalido ao path.resolve. */
export function problemasDoCatalogoDeCasos(
  casos: unknown,
  raiz: string,
  arquivoExiste: (caminho: string) => boolean = existe,
): string[] {
  if (casos == null || casos === '') return []
  if (typeof casos !== 'string') {
    const forma = Array.isArray(casos) ? 'lista de cenarios' : typeof casos
    return [`meio_de_validacao.casos invalido: esperado caminho textual do catalogo; recebido ${forma}`]
  }
  const caminho = isAbsolute(casos) ? casos : resolve(raiz, casos)
  return arquivoExiste(caminho)
    ? []
    : [`meio_de_validacao: catalogo de casos declarado nao encontrado no disco: ${casos}`]
}

const CAMPOS_DA_DISCORDANCIA = [
  'o_que_faria_diferente',
  'o_que_preocupa',
  'o_que_existe_pronto_80_porcento',
] as const

/** Valida a secao obrigatoria do plano e aponta chaves ausentes ou vazias pelo nome do contrato. */
export function problemasDaDiscordancia(perfil: PerfilTarefa | null | undefined, discordancia: unknown): string[] {
  if (perfil === 'compacto') return []

  const valores = discordancia && typeof discordancia === 'object' && !Array.isArray(discordancia)
    ? discordancia as Record<string, unknown>
    : {}
  const ausentes = CAMPOS_DA_DISCORDANCIA.filter((campo) => !cheio(valores[campo]))
  if (!ausentes.length) return []
  return [`plano sem secao "discordancia" completa; campos ausentes ou vazios: ${ausentes.join(', ')}`]
}

export function marcadoresEm(valor: unknown, onde: string, achados: string[]): void {
  if (typeof valor === 'string') { if (valor.includes(MARCADOR)) achados.push(onde); return }
  if (Array.isArray(valor)) { valor.forEach((v, i) => marcadoresEm(v, `${onde}[${i}]`, achados)); return }
  if (valor && typeof valor === 'object') {
    for (const [k, v] of Object.entries(valor as Record<string, unknown>)) marcadoresEm(v, `${onde}.${k}`, achados)
  }
}

/** Fatia de epico diz no plano como se encaixa nele. */
export function problemasDaComposicao(tarefa: Tarefa): string[] {
  if (!tarefa.fatia_de) return []
  const comp = tarefa.plano?.composicao
  if (!comp) return [`tarefa e' fatia do epico ${tarefa.fatia_de} mas plano nao contem secao "composicao"`]
  const problemas: string[] = []
  if (typeof comp.a_direcao_se_mantem !== 'boolean') {
    problemas.push('plano.composicao.a_direcao_se_mantem deve ser booleano (true ou false)')
  }
  if (!semMarcador(comp.o_que_esta_fatia_entrega)) problemas.push('plano.composicao.o_que_esta_fatia_entrega deve ser preenchido sem marcador')
  if (!semMarcador(comp.porque)) problemas.push('plano.composicao.porque deve ser preenchido sem marcador')
  return problemas
}

/**
 * Coordenadora e' o pai fatiado: tem plano_do_epico e ao menos uma fatia direta. Nao se executa,
 * entao nao tem estado em execucao, gates, commit_base nem diff proprios: a evidencia vive nas fatias.
 * Sem as duas condicoes, a tarefa segue o fechamento normal e nao ganha dispensa por engano.
 */
export function fatiasDiretas(tarefa: Tarefa, todas: Tarefa[]): Tarefa[] | null {
  if (!tarefa.plano_do_epico) return null
  const fatias = todas.filter((t) => t.fatia_de === tarefa.id)
  return fatias.length ? fatias : null
}

/** Campos que so' o contrato versao 2 em diante exige. */
function faltasDoContratoV2(plano: Plano): string[] {
  const faltas: string[] = []

  const dec = plano.decisoes_aplicaveis
  if (!dec) {
    faltas.push('plano versao 2 exige "decisoes_aplicaveis" preenchido (ou justificativa explicita de ausencia)')
  } else if (Array.isArray(dec)) {
    if (dec.length === 0) {
      faltas.push('plano versao 2 exige "decisoes_aplicaveis" com pelo menos uma decisao ou justificativa explicita de ausencia')
    } else if (dec.some((d) => !cheio(d?.adr) || !cheio(d?.aplicacao))) {
      faltas.push('itens em "decisoes_aplicaveis" exigem "adr" e "aplicacao" preenchidos')
    }
  } else if (typeof dec === 'object' && !cheio(dec.motivo_ausencia)) {
    faltas.push('objeto "decisoes_aplicaveis" exige "motivo_ausencia" preenchido quando nao ha diretrizes aplicaveis')
  }

  const reu = plano.reuso
  if (!reu) {
    faltas.push('plano versao 2 exige secao "reuso" preenchida (existentes, novos ou motivo_sem_reuso)')
  } else {
    if (!temItens(reu.existentes) && !temItens(reu.novos) && !cheio(reu.motivo_sem_reuso)) {
      faltas.push('secao "reuso" exige lista de existentes, lista de novos ou "motivo_sem_reuso"')
    }
    if (Array.isArray(reu.novos) && reu.novos.some((n) => !cheio(n?.artefato) || !cheio(n?.local) || !cheio(n?.motivo))) {
      faltas.push('cada item em "reuso.novos" exige artefato, local e motivo preenchidos')
    }
  }

  const hab = plano.habilidades
  if (!hab) {
    faltas.push('plano versao 2 exige secao "habilidades" preenchida (planejamento e/ou execucao)')
  } else if (!temItens(hab.planejamento) && !temItens(hab.execucao)) {
    faltas.push('secao "habilidades" exige itens em planejamento ou execucao')
  }

  const av = plano.avaliacao
  if (!av) {
    faltas.push('plano versao 2 exige secao "avaliacao" preenchida (planejamento e/ou execucao)')
  } else {
    if (!av.planejamento && !av.execucao) faltas.push('secao "avaliacao" exige dados em planejamento ou execucao')
    for (const [fase, dados] of Object.entries(av)) {
      if (!dados) continue
      if (!dados.complexidade || !dados.dimensao_dominante || !dados.justificativa || !dados.perfil_modelo || !dados.effort) {
        faltas.push(`avaliacao.${fase} exige complexidade, dimensao_dominante, justificativa, perfil_modelo e effort`)
      }
    }
  }
  return faltas
}

/**
 * Tudo o que o fechamento cobra do plano.
 * @param tarefa - Tarefa com o plano a conferir
 * @param ctx - Contexto do projeto
 * @param tarefas - Todas as tarefas, para contar restricao ja' reconfirmada antes
 * @returns O que falta no texto do plano, e o que a tarefa ainda precisa produzir ate' fechar
 */
export function conferirPlano(tarefa: Tarefa, ctx: Contexto, tarefas: Tarefa[]): ConferenciaDoPlano {
  const c = caminhos()
  const faltas: string[] = []
  const ateFechar: string[] = []
  const plano = (tarefa.plano ?? {}) as Plano
  const resolvido = resolverPlano(tarefa)
  const compacto = tarefa.perfil === 'compacto'
  const ehSpike = tarefa.tipo === 'SPIKE'
  const temCriterioDeMedicao = resolvido.criterios_aceite.some((cr) =>
    /\b(melhor|ganh|otimiz|reduz|desempenho|latenci|taxa|bench|med)/i.test(cr?.texto || ''),
  )

  if (tarefa.plano_ref) {
    if (!resolvido.revisao_valida) faltas.push(`plano referenciado com revisao divergente: ${resolvido.diagnosticos.join(', ')}`)
  } else {
    const paraVerificar: Record<string, unknown> = { ...plano }
    if (ehSpike && !temCriterioDeMedicao) delete paraVerificar.reguas_de_medicao
    const marcadores: string[] = []
    marcadoresEm(paraVerificar, 'plano', marcadores)
    if (marcadores.length) faltas.push(`marcador ${MARCADOR} nao preenchido em ${marcadores.join(', ')}`)
  }

  // Meio de validacao alternativo (quando testes automatizados nao alcancam o comportamento)
  const mv = plano.meio_de_validacao
  if (mv && mv.tipo !== 'testes_automatizados') {
    if (!semMarcador(mv.porque_nao_automatizado)) {
      faltas.push('meio_de_validacao nao automatizado exige "porque_nao_automatizado" preenchido sem marcador')
    }
    if (mv.artefato && !existe(isAbsolute(mv.artefato) ? mv.artefato : resolve(c.raiz, mv.artefato))) {
      ateFechar.push(`meio_de_validacao: artefato declarado nao encontrado no disco: ${mv.artefato}`)
    }
    const casos = problemasDoCatalogoDeCasos(mv.casos, c.raiz)
    ;(typeof mv.casos === 'string' ? ateFechar : faltas).push(...casos)
  }

  faltas.push(...problemasDaComposicao(tarefa))

  // M3: Governanca de restricoes fundadoras
  faltas.push(...problemasDaFormaDasRestricoes(tarefa))
  ateFechar.push(...validarRestricoesNoFechamento(tarefa, tarefas, c))

  // Todo criterio de aceite nomeia um teste. Vale em qualquer metodo, ate' em `teste-depois`.
  if (!ehSpike) {
    (plano.criterios_aceite ?? []).forEach((cr, i) => {
      if (!cheio(cr?.teste)) faltas.push(`criterio[${i}] sem teste nomeado. Saida honesta: "nao se aplica: <motivo>"`)
    })
  }

  // M2: Problema canônico obrigatório no plano (dispensado em perfil compacto)
  if (!compacto && plano.problema_canonico !== undefined && !cheio(plano.problema_canonico)) {
    faltas.push('plano sem "problema_canonico": declare o nome canonico na literatura (ex: TSP, VRP, CRDT) ou "sem nome canonico"')
  }

  // M7: Discordancia obrigatoria nos perfis completos; diagnostica as chaves do contrato que faltam.
  faltas.push(...problemasDaDiscordancia(tarefa.perfil, plano.discordancia))

  // 0.10.0: a sugestao do humano e' hipotese. Em perfil compacto, dispensa comparar 2 alternativas de mercado
  if (!compacto && plano.pedido_original !== undefined && !cheio(plano.pedido_original)) {
    faltas.push('plano sem "pedido_original": registre as palavras do humano antes da reformulacao')
  }
  if (!compacto && cheio(plano.solucao_sugerida)) {
    const completas = (Array.isArray(plano.alternativas_profissionais) ? plano.alternativas_profissionais : [])
      .filter((a) => cheio(a?.pratica) && cheio(a?.pegaria_o_caso) && cheio(a?.custo))
    if (completas.length < 2) {
      faltas.push(
        `o humano sugeriu uma solucao e o plano compara ${completas.length} alternativa(s) profissional(is): a sugestao e' hipotese, e exige pelo menos duas praticas consolidadas com pratica, pegaria_o_caso e custo`,
      )
    }
  }

  if (ehSpike) {
    faltas.push(...problemasDaFormaDaSaida(tarefa))
    ateFechar.push(...problemasDoTesteDeContrato(tarefa, ctx, c.raiz))
    // M4: Três réguas para spike de medição
    const r = plano.reguas_de_medicao
    if (temCriterioDeMedicao && (!cheio(r?.piso) || !cheio(r?.teto) || !cheio(r?.padrao))) {
      faltas.push('spike de medicao sem as tres reguas obrigatorias em reguas_de_medicao (piso, teto e padrao)')
    }
  }

  // M1 & M8: Estado da arte e custo de oportunidade em G/XG
  faltas.push(...problemasDeFormaDoPlano(plano, tarefa.esforco?.ia === 'G' || tarefa.esforco?.ia === 'XG'))
  if (plano.versao && plano.versao >= 2) faltas.push(...faltasDoContratoV2(plano))
  return { faltas, ateFechar }
}

/** O metodo do projeto, quando ele exige ver o gate de testes vermelho e isso ainda nao foi registrado nem dispensado. */
export function metodoQuePedeVermelho(ctx: Contexto, tarefa: Tarefa, gatesObrigatorios: string[]): MetodoDeTeste | null {
  const metodo = (ctx['qualidade'] as { metodo_de_teste?: MetodoDeTeste } | undefined)?.metodo_de_teste
  if (!metodo || !METODOS_COM_VERMELHO.includes(metodo) || tarefa.tipo === 'SPIKE') return null
  if (!gatesObrigatorios.includes('testes') || !ctx.gates['testes']?.comando) return null
  const gate = tarefa.gates?.['testes'] as (Tarefa['gates'][string] & { vermelho_dispensado_em?: string }) | undefined
  return gate?.vermelho_em || gate?.vermelho_dispensado?.dispensado_em || gate?.vermelho_dispensado_em ? null : metodo
}

/** O que impede apresentar o plano agora. Da coordenadora se cobra o plano do epico: ela nao se executa. */
export function faltasParaApresentar(tarefa: Tarefa): ConferenciaDoPlano {
  const tarefas = carregarTarefas()
  if (fatiasDiretas(tarefa, tarefas)) {
    const marcadores: string[] = []
    marcadoresEm(tarefa.plano_do_epico, 'plano_do_epico', marcadores)
    return { faltas: marcadores.length ? [`marcador ${MARCADOR} nao preenchido em ${marcadores.join(', ')}`] : [], ateFechar: [] }
  }
  const resolvido = resolverPlano(tarefa)
  if (!temItens(resolvido.muda) && !temItens(resolvido.criterios_aceite)) {
    return { faltas: ['plano ainda nao escrito: faltam "muda" (o que muda, arquivo por arquivo) e "criterios_aceite"'], ateFechar: [] }
  }
  return conferirPlano(tarefa, carregarContexto(), tarefas)
}

/** Vermelho nao se registra depois: com o codigo pronto o teste ja' nasce verde. Por isso o aviso sai antes. */
function avisoDoVermelho(tarefa: Tarefa): string | null {
  const ctx = carregarContexto()
  const muda = resolverPlano(tarefa).muda.filter((m) => typeof m === 'string')
  const declarados = extrairCaminhosDeclarados(muda)
  if (!declarados.length || escopoExclusivoDoMentor(declarados)) return null
  const { gates_obrigatorios } = politicaDaTarefa(ctx, { ...tarefa, plano: { ...tarefa.plano, muda } }, declarados)
  const metodo = metodoQuePedeVermelho(ctx, tarefa, gates_obrigatorios)
  return metodo && `COMECE PELO TESTE: o metodo "${metodo}" exige o gate visto vermelho antes de implementar: ${COMANDO} task gate ${tarefa.id} testes --esperando-vermelho`
}

/** O que mostrar a quem vai apresentar o plano ou acabou de receber o sim. */
export function linhasDaConferencia(tarefa: Tarefa): { pronto: boolean; linhas: string[] } {
  const { faltas, ateFechar } = faltasParaApresentar(tarefa)
  const linhas = faltas.length
    ? [`${tarefa.id} · o plano tem ${faltas.length} falta(s) que barram o fechamento. Complete antes de mostrar ao humano:`, ...faltas.map((f) => `  - ${f}`)]
    : [`${tarefa.id} · plano completo: nada escrito nele barra o fechamento.`]
  if (ateFechar.length) linhas.push('Ainda nao existe, e precisa existir ate\' fechar:', ...ateFechar.map((f) => `  - ${f}`))
  // No plano da propria tarefa, referencia quebrada nao barra o fechamento: so' avisa.
  const avisos = tarefa.plano_ref ? [] : resolverPlano(tarefa).diagnosticos.filter((d) => !faltas.includes(d))
  if (avisos.length) linhas.push('Avisos, que nao barram:', ...avisos.map((a) => `  - ${a}`))
  const vermelho = faltas.length ? null : avisoDoVermelho(tarefa)
  if (vermelho) linhas.push(vermelho)
  return { pronto: faltas.length === 0, linhas }
}
