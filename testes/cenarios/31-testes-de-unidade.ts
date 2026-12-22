import '../regressoes-de-campo.test.ts'
import '../melhorias-0-13.test.ts'
import '../pre-push-0-14.test.ts'
import '../adrs-configuraveis.test.ts'
import '../adrs-formato-e-vigencia.test.ts'
import '../adrs-gerador-e-verificar.test.ts'
import '../contratos-planos-novos.test.ts'
import '../narrativa-e-memoria.test.ts'
import '../compacidade-de-evidencias.test.ts'
import '../heranca-hashes-e-revisao.test.ts'
import '../plano-status.test.ts'
import '../planejamento-skill-e-processo.test.ts'
import '../ui-e-test-design.test.ts'
import '../worktrees-paralelas.test.ts'
import '../resolvedor-paralelo.test.ts'
import '../desvincular-fatia.test.ts'
import '../correcoes-de-campo-0-17.test.ts'
import '../correcoes-de-campo-pos-0-17.test.ts'
import '../correcoes-de-campo-pos-0-18.test.ts'
import '../mapa-da-documentacao.test.ts'
import '../ignorados-no-fechamento.test.ts'
import '../catalogo-de-skills.test.ts'
import '../passagem-entre-ias.test.ts'
import '../plano-no-portao.test.ts'
import '../autoria-e-achados.test.ts'
import '../fechar-no-windows.test.ts'
import { executarSuites } from '../vitest-local.ts'
import type { Cenario } from '../apoio.ts'

/**
 * Os testes em formato describe/it: as regressoes que vieram do piloto e as melhorias que se provam
 * chamando a funcao. Os imports acima registram os testes; aqui eles rodam, e cada teste que falha
 * vira uma falha do cenario, com o nome do grupo na frente.
 */
export async function rodar(): Promise<Cenario> {
  const c: Cenario = { nome: '31-testes-de-unidade', pasta: '', falhas: [] }
  const { total, falhas } = await executarSuites()
  if (total === 0) c.falhas.push('nenhum teste registrado: os imports dos arquivos de teste nao rodaram')
  c.falhas.push(...falhas)
  return c
}
