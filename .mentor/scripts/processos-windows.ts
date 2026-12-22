/** Tabela de processos do Windows, onde nao ha' `/proc` nem `ps`. */

import { spawnSync } from 'node:child_process'

export interface ProcessoDoWindows { pid: number; pai: number; executavel: string; linha: string }

const CONSULTA = '[Console]::OutputEncoding = [Text.Encoding]::UTF8; Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId, ExecutablePath, CommandLine | ConvertTo-Json -Compress'

/** Sem resposta do sistema a lista vem vazia: ninguem e' encerrado, e o fechamento diz qual arquivo ficou preso. */
export function processosDoWindows(): ProcessoDoWindows[] {
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', CONSULTA], { encoding: 'utf8', timeout: 15_000, windowsHide: true, maxBuffer: 64 * 1024 * 1024 })
  try {
    const itens = [JSON.parse(r.stdout)].flat() as Array<{ ProcessId: number; ParentProcessId: number; ExecutablePath: string | null; CommandLine: string | null }>
    return itens.map((p) => ({ pid: p.ProcessId, pai: p.ParentProcessId, executavel: p.ExecutablePath ?? '', linha: p.CommandLine ?? '' }))
  } catch { return [] }
}
