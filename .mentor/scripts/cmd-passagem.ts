/**
 * Passagem de uma IA para outra no meio da tarefa.
 *
 * Quem sai pode cair sem aviso (os tokens acabaram), entao quem **chega** monta a passagem, do disco e do
 * git. O que so' existe na conversa (o que o humano autorizou, o que vinha a seguir) tem de ser gravado na
 * hora; o que ninguem gravou aparece como nao gravado, nunca como "sim".
 */

import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { agora, caminhoCorrespondeDeclaracao, caminhos, extrairCaminhosDeclarados, lerJson } from './arquivos.ts'
import { resolverPlano, type PlanoResolvido } from './cmd-plano.ts'
import { arquivosDaTarefa, arquivosEntreArvores, contaNoPlano, hashDaArvoreAtual, localizar, principalAFrente } from './cmd-tarefa.ts'
import { avisoDosAchados } from './achados.ts'
import { anotarAutoria, linhaDeAutoria } from './autoria.ts'
import { faltasParaApresentar, linhasDaConferencia } from './conferir-plano.ts'
import { atualizarTarefaAtomicamente } from './executor-gates.ts'
import { lerPanorama, textoDoPanorama, versaoMaisNova, worktreesPorRamo, type Panorama, type TarefaAberta } from './panorama.ts'
import { identidadeDoWorktree, listarReservas, pastaDePosse, type IdentidadeDoWorktree } from './posse-de-execucao.ts'
import { ATOS_AUTORIZAVEIS, MARCADOR, ROTULOS_QUE_NAO_FECHAM, type AtoAutorizavel, type Contexto, type RegistroGate, type Tarefa } from './tipos.ts'
import { carregarContexto, carregarTarefas } from './vistas.ts'

const TAMANHO_MAXIMO = 400
const MINUTOS_DE_ESCRITA_RECENTE = 10
const COMANDO = 'node mentor.mjs'

const viva = (t: Tarefa) => t.estado === 'em-execucao' || t.estado === 'pausada'

function textoCurto(valor: string | undefined, falta: string): string {
  const texto = (valor ?? '').trim().replace(/\s+/g, ' ')
  if (!texto || texto === 'true') throw new Error(falta)
  if (texto.length > TAMANHO_MAXIMO) throw new Error(`Texto com ${texto.length} caracteres (maximo ${TAMANHO_MAXIMO}). A passagem e' lida inteira a cada troca: grave so' o essencial.`)
  return texto
}

/** O que o humano aprova no portao 1. Evidencia de criterio fica de fora: ela muda durante a execucao. */
const digestDoPlano = (p: PlanoResolvido): string =>
  createHash('sha256').update(JSON.stringify([p.muda, p.criterios_aceite.map((c) => c.texto), p.dependencias_novas, p.impacto])).digest('hex')

function exigirAberta(id: string, tarefa: Tarefa): void {
  if (tarefa.estado === 'concluida' || tarefa.estado === 'cancelada') {
    throw new Error(`${id} esta "${tarefa.estado}": o registro ja foi fechado e commitado, e mudar agora deixaria a pasta suja.`)
  }
}

// ---------------------------------------------------------------- gravar

export function autorizar(id: string, ato: string | undefined, frase: string | undefined): void {
  const uso = `Use: ${COMANDO} task autorizar ${id} <${ATOS_AUTORIZAVEIS.join('|')}> --frase "<palavras do humano>"`
  if (!(ATOS_AUTORIZAVEIS as readonly string[]).includes(ato ?? '')) throw new Error(`Portao invalido: "${ato ?? ''}". ${uso}`)
  const dita = textoCurto(frase, `Falta --frase com as palavras do humano. Autorizacao sem o que ele disse e' deducao. ${uso}`)
  const { tarefa } = localizar(id)
  exigirAberta(id, tarefa)
  const plano = ato === 'executar' ? linhasDaConferencia(tarefa) : null
  // Antes de gravar, para a aprovacao valer para o plano completo e nao para o que ainda vai mudar.
  if (plano && !plano.pronto) {
    throw new Error([...plano.linhas, 'Nada foi gravado. Complete e rode o mesmo comando de novo, com a mesma frase. Se completar mudou arquivos, criterios, dependencias ou impacto, mostre a diferenca ao humano antes.'].join('\n'))
  }
  const sobre = ato === 'executar' ? digestDoPlano(resolverPlano(tarefa)) : hashDaArvoreAtual()
  atualizarTarefaAtomicamente(id, (t) => {
    t.autorizacoes = [...(t.autorizacoes ?? []), { ato: ato as AtoAutorizavel, em: agora().log, frase: dita, sobre }]
  })
  anotarAutoria(id)
  console.log(`${id} · autorizacao gravada: ${ato}, "${dita}"`)
  for (const linha of plano?.linhas.slice(1) ?? []) console.log(linha)
}

export function gravarProximoPasso(id: string, texto: string | undefined): void {
  const passo = textoCurto(texto, `Falta o texto. Use: ${COMANDO} task proximo ${id} "<o que fazer primeiro>"`)
  exigirAberta(id, localizar(id).tarefa)
  const arvore_hash = hashDaArvoreAtual()
  atualizarTarefaAtomicamente(id, (t) => { t.proximo_passo = { texto: passo, em: agora().log, arvore_hash } })
  anotarAutoria(id)
  console.log(`${id} · proximo passo gravado.`)
}

/** Chamado depois dos comandos que so' acontecem com o plano ja aprovado: e' quando da' para cobrar. */
export function lembrarDoPortao1(id: string): void {
  const { tarefa } = localizar(id)
  if (tarefa.estado !== 'em-execucao') return
  const { faltas } = faltasParaApresentar(tarefa)
  const achados = avisoDosAchados(tarefa)
  if (achados) console.log(`! ${achados}`)
  if (faltas.length) console.log(`! O plano tem ${faltas.length} falta(s) que barram o fechamento: ${COMANDO} plano conferir ${id}`)
  if (tarefa.autorizacoes?.some((a) => a.ato === 'executar')) return
  console.log(`! A aprovacao do plano nao esta gravada, e a proxima IA nao tem como saber dela: ${COMANDO} task autorizar ${id} executar --frase "<palavras do humano>"`)
}

// ---------------------------------------------------------------- ler

const git = (raiz: string, ...args: string[]): string => {
  const r = spawnSync('git', ['-c', 'core.quotepath=false', ...args], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  return r.status === 0 ? (r.stdout ?? '').trim() : ''
}

const alguns = (itens: string[], limite = 6): string =>
  itens.slice(0, limite).join(', ') + (itens.length > limite ? ` (+${itens.length - limite})` : '')

const cortar = (texto: string, limite = 140): string => (texto.length > limite ? `${texto.slice(0, limite - 1)}…` : texto)

const semCommit = (raiz: string): string[] =>
  [...new Set([git(raiz, 'diff', '--name-only', '--relative', 'HEAD', '--'), git(raiz, 'ls-files', '--others', '--exclude-standard')]
    .flatMap((s) => s.split('\n')).filter(Boolean))]

function linhasDoTrabalhoSemCommit(raiz: string, docs: string, emExecucao = false): string[] {
  const pendentes = semCommit(raiz)
  const codigo = pendentes.filter((a) => !a.startsWith(`${docs}/`))
  const registros = pendentes.length - codigo.length
  const linhas = codigo.length
    ? [`SEM COMMIT: ${codigo.length} arquivo(s) com mudança que só existe nesta pasta: ${alguns(codigo)}${registros ? `; e ${registros} registro(s) em ${docs}/` : ''}.${emExecucao ? ' A última edição pode ter ficado pela metade.' : ''}`]
    : [registros ? `Código todo commitado; ${registros} registro(s) em ${docs}/ sem commit.` : 'Nada sem commit.']
  const escritas = codigo.map((a) => { try { return statSync(join(raiz, a)).mtimeMs } catch { return 0 } })
  const minutos = Math.floor((Date.now() - Math.max(0, ...escritas)) / 60_000)
  if (escritas.length && minutos < MINUTOS_DE_ESCRITA_RECENTE) {
    linhas.push(`ATENÇÃO: último arquivo mexido há ${minutos} min. Confirme com o humano que a outra IA parou: duas na mesma pasta se sobrescrevem.`)
  }
  return linhas
}

/** Situacao de um gate declarado: `pronto` so' quando aprovado e rodado no codigo de agora. */
function situacaoDoGate(nome: string, g: RegistroGate | undefined, mudouDesde: (hash: string) => string[] | null, valem: (arquivos: string[]) => string[]): { texto: string; pronto: boolean } {
  if (!g?.rotulo) return { texto: `${nome} não rodado`, pronto: false }
  if (g.rotulo !== 'APROVADO' && g.rotulo !== 'APROVADO com ressalva') return { texto: `${nome} ${g.rotulo}`, pronto: !ROTULOS_QUE_NAO_FECHAM.includes(g.rotulo) }
  if (!g.arvore_hash || !g.arvore_sem_documentos) return { texto: `${nome} ${g.rotulo} (sem como conferir se o código mudou depois)`, pronto: true }
  const mudaram = mudouDesde(g.arvore_hash)
  if (mudaram === null) return { texto: `${nome} ${g.rotulo}, mas não deu para comparar com o código de agora: rode de novo`, pronto: false }
  const pesam = valem(mudaram)
  return pesam.length
    ? { texto: `${nome} VENCIDO (${pesam.length} arquivo(s) mudaram depois: ${alguns(pesam, 3)})`, pronto: false }
    : { texto: `${nome} ${g.rotulo}`, pronto: true }
}

/** Itens de `decisoes_aplicaveis`, que o plano aceita como lista ou como objeto com motivo de ausencia. */
const adrsDoPlano = (p: PlanoResolvido): string[] => {
  const d = p.decisoes_aplicaveis
  return (Array.isArray(d) ? d : (d?.itens ?? [])).map((i) => i.adr).filter(Boolean)
}

function linhasDaTarefa(raiz: string, docs: string, ctx: Contexto, tarefa: Tarefa, identidade: IdentidadeDoWorktree | null): string[] {
  const id = tarefa.id
  const plano = resolverPlano(tarefa)
  const linhas = [`${id} · ${tarefa.titulo}${tarefa.fatia_de ? ` (fatia de ${tarefa.fatia_de})` : ''}`]
  linhas.push(tarefa.estado === 'pausada'
    ? `Estado: pausada em ${tarefa.pausada_em ?? '?'}. Motivo: ${tarefa.pausa_motivo ?? 'não gravado'}`
    : `Estado: em execução desde ${tarefa.pausas?.at(-1)?.retomada_em ?? tarefa.iniciada_em ?? '?'}`)
  const autoria = linhaDeAutoria(tarefa.autoria)
  if (autoria) linhas.push(autoria)
  if (identidade) {
    linhas.push(`Ramo ${identidade.ramo ?? '(nenhum)'}, último commit ${git(raiz, 'log', '-1', '--format=%h de %cd: %s', '--date=format:%d/%m/%y %H:%M') || 'nenhum'}`)
    linhas.push(...linhasDoTrabalhoSemCommit(raiz, docs, tarefa.estado === 'em-execucao'))
  } else linhas.push('Fora de git: não dá para saber o que mudou nem se os gates ainda valem.')

  const atual = identidade ? hashDaArvoreAtual() : null
  const mudouDesde = (hash: string): string[] | null => (hash === atual ? [] : atual ? arquivosEntreArvores(hash, atual) : null)
  const codigoDesde = (hash: string | null): string[] | null => (hash ? (mudouDesde(hash)?.filter((a) => !a.startsWith(`${docs}/`)) ?? null) : null)

  linhas.push('', 'AUTORIZAÇÕES (cada uma vale por um ato; as que faltam se pedem ao humano)')
  const dada = (ato: AtoAutorizavel) => tarefa.autorizacoes?.filter((a) => a.ato === ato).at(-1)
  const execucao = dada('executar')
  const planoMudou = execucao ? execucao.sobre !== digestDoPlano(plano) : false
  linhas.push(execucao
    ? `  executar o plano: sim, em ${execucao.em}: "${execucao.frase}"${planoMudou ? '. O PLANO MUDOU DEPOIS: mostre a diferença antes de seguir' : ''}`
    : '  executar o plano: NÃO GRAVADA. Pergunte antes de mudar código')
  for (const [ato, nome] of [['finalizar', 'fechar e commitar'], ['push', 'enviar (push)']] as const) {
    const a = dada(ato)
    const depois = a ? codigoDesde(a.sobre) : []
    linhas.push(!a ? `  ${nome}: não`
      : `  ${nome}: sim, em ${a.em}: "${a.frase}"${depois === null ? '. Não deu para conferir se o código mudou depois' : depois.length ? `. O CÓDIGO MUDOU DEPOIS (${alguns(depois, 3)}): peça de novo` : ''}`)
  }

  const { arquivos, naoRastreados } = identidade ? arquivosDaTarefa(tarefa, ctx) : { arquivos: new Set<string>(), naoRastreados: new Set<string>() }
  const mudados = [...arquivos].filter(contaNoPlano)
  const itens = plano.muda.filter((m) => m?.trim() && !m.includes(MARCADOR))
  const faltam = itens.filter((m) => { const d = extrairCaminhosDeclarados([m]); return !mudados.some((a) => caminhoCorrespondeDeclaracao(a, d)) })
  const declarados = extrairCaminhosDeclarados(itens)
  const fora = mudados.filter((a) => !caminhoCorrespondeDeclaracao(a, declarados))
  linhas.push('', itens.length
    ? `PLANO: ${itens.length - faltam.length} de ${itens.length} itens já têm mudança.${faltam.length ? ` Sem mudança: ${alguns(faltam.map((m) => extrairCaminhosDeclarados([m]).find((d) => /[./]/.test(d)) ?? cortar(m, 60)))}.` : ''}`
    : 'PLANO: ainda não escrito.')
  if (itens.length && fora.length) linhas.push(`  Fora do plano, e o finalizar vai cobrar: ${fora.length} arquivo(s): ${alguns(fora)}.`)

  const { faltas } = itens.length ? faltasParaApresentar(tarefa) : { faltas: [] }
  if (faltas.length) linhas.push(`  FALTA NO PLANO, e barra o fechamento: ${faltas.length}, a começar por: ${cortar(faltas[0]!)}. Lista: ${COMANDO} plano conferir ${id}`)

  // O indice e' o do plano, o mesmo que 'task criterio' recebe: numera antes de filtrar.
  const criterios = plano.criterios_aceite.map((c, i) => ({ c, i })).filter(({ c }) => c?.texto && !c.texto.includes(MARCADOR))
  const pendentes = criterios.filter(({ c }) => !c.evidencia || (c.evidencia.codigo_saida ?? 0) !== 0)
  linhas.push(`CRITÉRIOS: ${criterios.length - pendentes.length} de ${criterios.length} com evidência.${pendentes.length ? ' Faltam:' : ''}`)
  for (const { c, i } of pendentes.slice(0, 5)) linhas.push(`  [${i}] ${cortar(c.texto)}${c.evidencia ? ` (última evidência FALHOU, código ${c.evidencia.codigo_saida})` : ''}`)
  if (pendentes.length > 5) linhas.push(`  (+${pendentes.length - 5})`)

  const valem = (lista: string[]) => lista.filter((a) => !naoRastreados.has(a) || caminhoCorrespondeDeclaracao(a, declarados))
  const gates = Object.entries(ctx.gates ?? {}).filter(([nome, g]) => g?.comando && nome !== 'validacao_manual')
    .map(([nome]) => ({ nome, ...situacaoDoGate(nome, tarefa.gates?.[nome], mudouDesde, valem) }))
  linhas.push(`GATES: ${gates.map((g) => g.texto).join(' · ') || 'nenhum declarado pelo projeto'}`)

  const achados = avisoDosAchados(tarefa)
  if (achados) linhas.push(`ACHADOS: ${achados}`)

  const skills = (plano.habilidades?.execucao ?? []).map((h) => h.nome).filter(Boolean)
  const adrs = adrsDoPlano(plano)
  linhas.push('', `PARA CODAR IGUAL: skills ${skills.length ? skills.join(', ') : `não declaradas no plano (escolha em ${COMANDO} skills)`}${adrs.length ? `; decisões ${adrs.join(', ')}` : ''}. Plano completo: ${docs}/tarefas/abertas/${id}.md`)

  const passo = tarefa.proximo_passo
  if (passo) {
    const depois = codigoDesde(passo.arvore_hash)
    linhas.push(`PRÓXIMO PASSO, gravado em ${passo.em}: ${passo.texto}`)
    if (depois?.length) linhas.push(`  Depois disso já mudaram ${depois.length} arquivo(s) (${alguns(depois, 3)}): confira se o passo já começou.`)
  } else {
    const gate = gates.find((g) => !g.pronto)
    linhas.push(`PRÓXIMO PASSO, deduzido (ninguém gravou): ${
      !itens.length ? 'escrever o plano e apresentar ao humano'
        : !execucao ? 'confirmar com o humano se o plano foi aprovado'
          : pendentes[0] ? `atender o critério [${pendentes[0].i}]`
            : gate ? `rodar ${COMANDO} task gate ${id} ${gate.nome}`
              : `rodar ${COMANDO} task revisar ${id}, apresentar o resultado e pedir para fechar`}`)
  }

  const semPosse = identidade !== null && !listarReservas(pastaDePosse(identidade)).some((r) => r.tarefa === id && r.worktree === identidade.gitDir)
  if (tarefa.estado === 'pausada') {
    const atraso = principalAFrente()
    linhas.push(`PARA CONTINUAR: ${atraso ? `git merge ${atraso.ref} (${atraso.commits} commit(s) novos lá), depois ` : ''}${COMANDO} task retomar ${id}`)
  } else if (semPosse) linhas.push(`PARA CONTINUAR: ${COMANDO} task retomar ${id} (a tarefa está sem dono nesta pasta)`)
  return linhas
}

/** Onde a tarefa esta de verdade, quando nao e' nesta pasta. */
function emOutroLugar(raiz: string, docs: string, id: string, identidade: IdentidadeDoWorktree | null, principal: string): string | null {
  if (!identidade) return null
  const reserva = listarReservas(pastaDePosse(identidade)).find((r) => r.tarefa === id)
  if (reserva) return reserva.worktree === identidade.gitDir ? null : `na pasta ${reserva.caminho}`
  const outra = versaoMaisNova(raiz, id, docs, principal)
  if (!outra) return null
  if (outra.estado === 'concluida' || outra.estado === 'cancelada') return `${outra.estado === 'cancelada' ? 'CANCELADA' : 'concluída'} em ${outra.ref}`
  const pasta = worktreesPorRamo(raiz).get(outra.ref)
  return pasta ? `na pasta ${pasta}` : `no ramo ${outra.ref}, que não está aberto em nenhuma pasta`
}

/**
 * O panorama le' o que esta commitado. Quem caiu antes do primeiro commit, ou pausou (a pausa se grava
 * depois do commit dela), nao aparece la' ou aparece com o estado antigo: vale a posse e o JSON no disco.
 */
function abertasDeVerdade(panorama: Panorama, identidade: IdentidadeDoWorktree, docs: string): TarefaAberta[] {
  const noDisco = (pasta: string, id: string): Tarefa | null => {
    const arquivo = join(pasta, identidade.projeto, docs, 'tarefas', 'abertas', `${id}.json`)
    try { return lerJson<Tarefa>(arquivo) } catch { return null }
  }
  const abertas = panorama.abertas.map((t): TarefaAberta => {
    const agoraNoDisco = t.worktree ? noDisco(t.worktree, t.id) : null
    if (!agoraNoDisco || !viva(agoraNoDisco)) return t
    return { ...t, situacao: agoraNoDisco.estado as 'em-execucao' | 'pausada', motivo: agoraNoDisco.estado === 'pausada' ? (agoraNoDisco.pausa_motivo ?? null) : null }
  })
  const semRamoCommitado = listarReservas(pastaDePosse(identidade))
    .filter((r) => !abertas.some((t) => t.id === r.tarefa) && !panorama.possesOrfas.includes(r.tarefa))
    .map((r): TarefaAberta => ({ id: r.tarefa, situacao: 'em-execucao', ramo: r.ramo ?? '?', worktree: r.caminho, ultimoCommit: 'nenhum desta tarefa', motivo: null }))
  return [...abertas, ...semRamoCommitado]
}

export function passagem(pedido?: string): number {
  const c = caminhos()
  const ctx = carregarContexto()
  const docs = relative(c.raiz, c.docs).replace(/\\/g, '/')
  const identidade = identidadeDoWorktree(c.raiz)
  const principal = (ctx['versionamento'] as { ramo_principal?: string | null } | undefined)?.ramo_principal ?? 'main'
  const panorama = identidade ? lerPanorama(c.raiz, principal, docs) : { abertas: [], possesOrfas: [], temRemoto: false }

  if (pedido) {
    const { tarefa } = localizar(pedido)
    const onde = emOutroLugar(c.raiz, docs, pedido, identidade, principal)
    if (onde) console.log(`${pedido} está ${onde}.${/^(CANCELADA|concluída)/.test(onde) ? ' Não há o que continuar.' : ` Continue por lá: ${COMANDO} passagem`}`)
    else if (!viva(tarefa)) console.log(`${pedido} está "${tarefa.estado}": não há trabalho no meio para passar.`)
    else console.log(linhasDaTarefa(c.raiz, docs, ctx, tarefa, identidade).join('\n'))
    return 0
  }

  const vivas = carregarTarefas().filter(viva).map((t) => ({ t, onde: emOutroLugar(c.raiz, docs, t.id, identidade, principal) }))
  // Com um worktree por tarefa, a pasta principal nao executa: o que consta la' sem dono e' resto, e cabe numa linha.
  const naoExecutaAqui = identidade?.integracao === true && (ctx['versionamento'] as { worktree_por_tarefa?: boolean } | undefined)?.worktree_por_tarefa === true
  const semDono = naoExecutaAqui ? vivas.filter((v) => !v.onde).map((v) => v.t) : []
  const aqui = naoExecutaAqui ? [] : vivas.filter((v) => !v.onde).map((v) => v.t)
  if (aqui.length) console.log(aqui.map((t) => linhasDaTarefa(c.raiz, docs, ctx, t, identidade).join('\n')).join('\n\n'))
  else {
    console.log('Nenhuma tarefa em andamento nesta pasta.')
    if (identidade) console.log(linhasDoTrabalhoSemCommit(c.raiz, docs).join('\n'))
  }
  const outras = (identidade ? abertasDeVerdade(panorama, identidade, docs) : []).filter((t) => !vivas.some((v) => v.t.id === t.id))
  for (const t of semDono) console.log(`${t.id} · ${t.titulo}: consta "${t.estado}" desde ${t.iniciada_em ?? '?'}, sem pasta nem dono. Detalhes: ${COMANDO} passagem ${t.id}`)
  for (const { t, onde } of vivas) if (onde) console.log(`${t.id} está ${onde}; a cópia desta pasta é velha.`)
  if (outras.length || panorama.possesOrfas.length) {
    console.log(`\n${textoDoPanorama({ ...panorama, abertas: outras }).join('\n').replace('Tarefas abertas no repositório', 'Em outros lugares do repositório')}`)
    if (!aqui.length) console.log(`Para continuar uma delas, abra a IA na pasta dela e rode: ${COMANDO} passagem`)
  }
  return 0
}
