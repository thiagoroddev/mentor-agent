/**
 * Fechar a tarefa de dentro da pasta dela. No Windows a pasta em que um processo esta' parado nao se apaga, e o
 * proprio mentor estava: a tarefa era entregue, os arquivos sumiam, e o comando saia com erro dizendo que nao
 * achou o projeto. O que se protege aqui: tarefa entregue nunca sai como falha, o que sobra e' dito com o motivo,
 * e programa do usuario que so' tem a pasta aberta (editor, IDE) nunca e' encerrado.
 */
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { alvosNoWindows, comecouAApagar, removerWorktreeIntegrado } from "../.mentor/scripts/integracao.ts";
import { processosDoWindows } from "../.mentor/scripts/processos-windows.ts";
import { describe, expect, it } from "./vitest-local.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ID = "TASK-BG-902", RAMO = `task/${ID}`;
const WINDOWS = process.platform === "win32";

const git = (cwd: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const gravar = (pasta: string, rel: string, texto: string) => {
  mkdirSync(dirname(join(pasta, rel)), { recursive: true });
  writeFileSync(join(pasta, rel), texto);
};
/** Como na vida real: parado no worktree e sem MENTOR_RAIZ. */
const finalizar = (pasta: string) => {
  const { MENTOR_RAIZ: _, ...env } = process.env;
  const r = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), "task", "finalizar", ID, "--commit", `fix(${ID}): fecha`], { cwd: pasta, encoding: "utf8", env });
  return { status: r.status, saida: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};
/** Programa de fora da pasta que avisa quando esta' pronto. */
const abrir = (programa: string, args: string[], cwd: string) => new Promise<ChildProcess>((ok, falhou) => {
  const p = spawn(programa, args, { cwd, stdio: ["ignore", "pipe", "ignore"] });
  p.on("error", falhou);
  p.stdout!.once("data", () => ok(p));
});
const fechar = (p: ChildProcess) => new Promise<void>((ok) => {
  if (p.exitCode !== null || p.signalCode !== null) return ok();
  p.once("exit", () => ok());
  p.kill("SIGKILL");
});

/** Remoto, pasta principal e worktree com a tarefa concluida e ainda fora da main. */
const com = (prova: (c: { base: string; remoto: string; principal: string; pasta: string }) => void | Promise<void>) => async () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "fechar-")));
  try {
    const remoto = join(base, "remoto.git"), principal = join(base, "principal"), pasta = join(base, "wt");
    git(base, "init", "-q", "--bare", "-b", "main", remoto);
    git(base, "clone", "-q", remoto, principal);
    for (const [k, v] of [["user.name", "t"], ["user.email", "t@t"], ["core.autocrlf", "false"]]) git(principal, "config", k!, v!);
    gravar(principal, ".gitignore", "node_modules\n");
    gravar(principal, "a/preso.txt", "a\n");
    gravar(principal, "a/vizinho.txt", "a\n");
    gravar(principal, "z/fim.txt", "z\n");
    gravar(principal, "docs-mentor/contexto.json", JSON.stringify({ versionamento: { ramo_principal: "main", worktree_por_tarefa: true, fechar_inclui_push: true } }));
    gravar(principal, `docs-mentor/tarefas/concluidas/2026-12-22--10h00--${ID}.json`, JSON.stringify({ id: ID, tipo: "BG", titulo: "t", estado: "concluida", cerimonia: "Standard" }));
    git(principal, "add", "-A"); git(principal, "commit", "-q", "-m", "inicio"); git(principal, "push", "-q", "origin", "main");
    git(principal, "worktree", "add", "-q", pasta, "-b", RAMO, "main");
    gravar(pasta, "b.txt", "tarefa\n");
    git(pasta, "add", "-A"); git(pasta, "commit", "-q", "-m", `feat(${ID}): b`);
    await prova({ base, remoto, principal, pasta });
  } finally { rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }
};
const entregue = (c: { remoto: string; principal: string }) => {
  expect(git(c.remoto, "log", "--format=%s", "-1", "main")).toBe(`feat(${ID}): b`);
  expect(git(c.principal, "branch", "--list", RAMO)).toBe("");
  expect(git(c.principal, "status", "--porcelain")).toBe("");
};

describe("fechar a tarefa de dentro da pasta dela", () => {
  it("WIN-1: rodado no proprio worktree, entrega, apaga pasta e ramo e sai sem erro", com((c) => {
    const r = finalizar(c.pasta);
    if (r.status !== 0) throw new Error(r.saida);
    expect(r.saida).toContain(`worktree e ramo ${RAMO} apagados`);
    expect(existsSync(c.pasta)).toBe(false);
    entregue(c);
  }));

  it("WIN-2: com um programa de fora parado na pasta, a tarefa fecha e o comando diz o que falta", com(async (c) => {
    const parado = await abrir(process.execPath, ["-e", "console.log(1); setInterval(() => {}, 1000)"], c.pasta);
    try {
      const r = finalizar(c.pasta);
      expect(r.status).toBe(0);
      entregue(c);
      expect(existsSync(c.pasta)).toBe(WINDOWS); // nos outros sistemas ele e' encerrado e a pasta sai
      if (!WINDOWS) return;
      expect(r.saida).toContain("ficou vazia");
      expect(r.saida.includes("worktree e ramo")).toBe(false);
      expect(readdirSync(c.pasta)).toEqual([]);
      expect(parado.exitCode).toBe(null); // nao da' para saber o que ele e': nao se encerra
    } finally { await fechar(parado); }
  }));

  it("WIN-3: arquivo preso nao deixa o resto para tras, e o destino de um atalho sobrevive", com(async (c) => {
    if (!WINDOWS) return; // so' o Windows prende arquivo aberto
    gravar(c.base, "fora/guardado.txt", "fica\n");
    symlinkSync(join(c.base, "fora"), join(c.pasta, "node_modules"), "junction");
    const arquivo = join(c.pasta, "a/preso.txt").replace(/'/g, "''");
    const preso = await abrir("powershell.exe", ["-NoProfile", "-Command", `$f = [IO.File]::Open('${arquivo}', 'Open', 'Read', 'Read'); 'aberto'; Start-Sleep 60`], c.base);
    try {
      const r = finalizar(c.pasta);
      expect(r.status).toBe(0);
      expect(r.saida).toMatch(/1 arquivo\(s\) em uso ficaram em .*\(preso\.txt\)/);
      expect(readdirSync(c.pasta)).toEqual(["a"]);
      expect(readdirSync(join(c.pasta, "a"))).toEqual(["preso.txt"]);
      expect(readFileSync(join(c.base, "fora/guardado.txt"), "utf8")).toBe("fica\n");
      entregue(c);
    } finally { await fechar(preso); }
  }));

  it("WIN-4: no Windows so' se encerra o que roda da pasta; editor, IDE e a propria sessao ficam", () => {
    const P = "F:\\repos\\wt";
    const p = (pid: number, pai: number, executavel: string, linha = "") => ({ pid, pai, executavel, linha });
    const node = "C:\\Program Files\\nodejs\\node.exe";
    const alvos = alvosNoWindows([
      p(1, 0, "C:\\ide\\Code.exe", `"C:\\ide\\Code.exe" ${P}\\src\\a.ts`), p(2, 1, "C:\\bash.exe"), p(3, 2, `${P}\\node_modules\\claude.exe`), p(4, 3, "C:\\bash.exe"),
      p(5, 4, node, `node mentor.mjs`), // quem fecha
      p(6, 4, node, `node ${P}\\filtro.mjs`), // divide a linha de comando
      p(10, 9, `${P}\\target\\debug\\jogo.exe`),
      p(11, 9, node, `"${node}" "f:/repos/wt/node_modules/.bin/../vite/bin/vite.js" --port 3000`),
      p(12, 9, "C:\\Python\\python.exe", `python ${P}\\servidor.py`),
      p(20, 9, node, `node C:\\mcp\\arquivos.js ${P}`), // recebe a pasta, nao roda dela
      p(21, 9, "C:\\ide\\Code.exe", `Code.exe ${P}\\src\\a.ts`),
      p(22, 9, `${P}2\\jogo.exe`), p(23, 9, node, `node ${P}2\\x.mjs`), p(24, 9, "", ""),
    ], P, 5);
    expect(alvos).toEqual([10, 11, 12]);
    expect(alvosNoWindows([p(5, 4, node), p(4, 5, node), p(10, 9, `${P}\\x.exe`)], P, 5)).toEqual([10]); // PID reaproveitado: volta nos pais nao trava
  });

  it("WIN-5: a tabela de processos do Windows traz este processo, com pai, programa e linha", () => {
    if (!WINDOWS) return;
    const eu = processosDoWindows().find((p) => p.pid === process.pid)!;
    expect(eu.pai).toBe(process.ppid);
    expect(eu.executavel.toLowerCase()).toBe(process.execPath.toLowerCase());
    expect(eu.linha.length > 0).toBe(true);
  });

  it("WIN-6: se o git recusa apagar, nada muda e o motivo aparece", com((c) => {
    git(c.principal, "merge", "-q", "--ff-only", RAMO); git(c.principal, "push", "-q", "origin", "main");
    gravar(c.pasta, "novo.txt", "ainda nao commitado\n");
    const antes = process.cwd();
    process.chdir(c.pasta);
    try {
      expect(() => removerWorktreeIntegrado(c.principal, c.pasta, RAMO, "main", true)).toThrow(/git worktree remove: .*/);
      expect(resolve(process.cwd())).toBe(resolve(c.pasta));
    } finally { process.chdir(antes); }
    expect(readFileSync(join(c.pasta, "novo.txt"), "utf8")).toBe("ainda nao commitado\n");
    expect(existsSync(join(c.pasta, "z/fim.txt"))).toBe(true);
    expect(git(c.principal, "branch", "--list", RAMO).includes(RAMO)).toBe(true);
  }));

  it("WIN-7: git que recusa por outro defeito nao vira licenca para o mentor apagar a pasta", com((c) => {
    git(c.principal, "merge", "-q", "--ff-only", RAMO); git(c.principal, "push", "-q", "origin", "main");
    rmSync(join(c.pasta, ".git"));
    gravar(c.pasta, ".git", "estragado\n");
    gravar(c.pasta, "novo.txt", "ainda nao commitado\n");
    expect(() => removerWorktreeIntegrado(c.principal, c.pasta, RAMO, "main", true)).toThrow();
    expect(readFileSync(join(c.pasta, "novo.txt"), "utf8")).toBe("ainda nao commitado\n");
    expect(existsSync(join(c.pasta, "z/fim.txt"))).toBe(true);
  }));

  it("WIN-8: so' com as duas provas o mentor termina de apagar o que o git comecou", com((c) => {
    expect(comecouAApagar(c.principal, c.pasta)).toBe(false); // worktree inteiro
    const elo = readFileSync(join(c.pasta, ".git"), "utf8");
    const trocarElo = (texto: string) => { rmSync(join(c.pasta, ".git")); gravar(c.pasta, ".git", texto); }; // oculto no Windows: nao se sobrescreve
    trocarElo("estragado\n");
    expect(comecouAApagar(c.principal, c.pasta)).toBe(false); // nao abre, mas o git ainda o conhece
    expect(comecouAApagar(c.base, c.pasta)).toBe(false); // o git nem respondeu
    const outro = join(c.base, "outro");
    git(c.base, "clone", "-q", c.remoto, outro);
    expect(comecouAApagar(c.principal, outro)).toBe(false); // fora da lista, mas e' repositorio vivo
    trocarElo(elo);
    rmSync(join(c.principal, ".git/worktrees/wt"), { recursive: true });
    expect(comecouAApagar(c.principal, c.pasta)).toBe(true); // o que sobra quando o git para no meio
  }));
});
