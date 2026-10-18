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

const CENARIOS: Array<() => Cenario | Promise<Cenario>> = [
  ciclo, epico, recusas, tdd, verificacao, saude, entrega, lanc, campo, pacote,
  rascunho, auditoria, referencias, offsets, invariantes, postura, requisitos,
  robustez, skills, evidencia, concorrencia, cadenciaEValidacao, meritoEDiscordancia,
  pausaERetomada, auditoriaInteligente, auditoriaPorTarefa, travas, wipEMerge, laboratorio,
  governancaFatiamento, testesDeUnidade, carregamento, trabalhoParalelo,
]

const apenasUnidade = process.argv.includes('--unidade') || process.argv.includes('--rapido')
const cenariosParaRodar: Array<() => Cenario | Promise<Cenario>> = apenasUnidade ? [testesDeUnidade] : CENARIOS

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

console.log(
  falharam === 0
    ? `\n${cenariosParaRodar.length} cenario(s), todos verdes.${apenasUnidade ? ' (modo unidade / rapido)' : ' Os projetos gerados ficam em testes/exemplos/.'}`
    : `\n${falharam} de ${cenariosParaRodar.length} cenario(s) falharam.`,
)
process.exitCode = falharam === 0 ? 0 : 1
