/**
 * O fechamento nao apaga calado o que o git ignora (campo do motor_fisica_bolas, 20/12/26, TASK-SPIKE-028).
 *
 * `git worktree remove` recusa arquivo nao rastreado, mas apaga o ignorado sem avisar. O comando roda de
 * verdade aqui, com remoto, pasta principal e worktree: a funcao certa que ninguem chama nao protege nada.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "./vitest-local.ts";
import { ignoradosEmRisco, removerWorktreeIntegrado } from "../.mentor/scripts/integracao.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ID = "TASK-BG-901";
const RAMO = `task/${ID}`;

const git = (cwd: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const gravar = (pasta: string, rel: string, texto: string) => {
  mkdirSync(dirname(join(pasta, rel)), { recursive: true });
  writeFileSync(join(pasta, rel), texto);
};
const finalizar = (pasta: string, ...flags: string[]) => {
  const r = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), "task", "finalizar", ID, "--commit", `fix(${ID}): fecha`, ...flags], {
    cwd: RAIZ, encoding: "utf8", env: { ...process.env, MENTOR_RAIZ: pasta },
  });
  return { status: r.status, saida: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};

/** Remoto, pasta principal na main e worktree da tarefa, com `exportado/`, `.env`, `dist/` e `node_modules/` ignorados. */
const cenario = (opcoes: { estado?: string; push?: boolean; descartaveis?: unknown } = {}) => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "ignorados-")));
  const remoto = join(base, "remoto.git");
  git(base, "init", "-q", "--bare", "-b", "main", remoto);
  const principal = join(base, "principal");
  git(base, "clone", "-q", remoto, principal);
  git(principal, "config", "user.name", "t");
  git(principal, "config", "user.email", "t@t");
  git(principal, "config", "core.autocrlf", "false");
  gravar(principal, ".gitignore", "exportado/\n.env\ndist/\nnode_modules\ntarget/\n*.medida\n.mentor-saidas/\n");
  gravar(principal, "docs-mentor/contexto.json", JSON.stringify({
    versionamento: { ramo_principal: "main", worktree_por_tarefa: true, fechar_inclui_push: opcoes.push ?? true, ignorados_descartaveis: opcoes.descartaveis ?? [] },
  }));
  const estado = opcoes.estado ?? "concluida";
  const onde = estado === "concluida" ? `concluidas/2026-12-22--10h00--${ID}.json` : `abertas/${ID}.json`;
  gravar(principal, `docs-mentor/tarefas/${onde}`, JSON.stringify({ id: ID, tipo: "BG", titulo: "t", estado, cerimonia: "Standard" }));
  git(principal, "add", "-A");
  git(principal, "commit", "-q", "-m", "inicio");
  git(principal, "push", "-q", "origin", "main");
  const pasta = join(base, "wt");
  git(principal, "worktree", "add", "-q", pasta, "-b", RAMO, "main");
  gravar(pasta, "b.txt", "tarefa\n");
  git(pasta, "add", "-A");
  git(pasta, "commit", "-q", "-m", `feat(${ID}): b`);
  return { base, remoto, principal, pasta, limpar: () => rmSync(base, { recursive: true, force: true }) };
};
const com = (opcoes: Parameters<typeof cenario>[0], prova: (c: ReturnType<typeof cenario>) => void) => {
  const c = cenario(opcoes);
  try { prova(c); } finally { c.limpar(); }
};

describe("fechar a tarefa não apaga calado o que o git ignora", () => {
  it("IGN-1: para antes de fechar, lista o arquivo e não muda nada", () => {
    com({ estado: "em-execucao" }, (c) => {
      gravar(c.pasta, "exportado/jogo.exe", "executavel");
      const antes = git(c.pasta, "rev-parse", "HEAD");
      const r = finalizar(c.pasta);
      expect(r.status).toBe(1);
      expect(r.saida).toMatch(/exportado \(1 arquivo\(s\), 10 B\)/);
      expect(r.saida).toMatch(/--descartar-ignorados/);
      expect(readFileSync(join(c.pasta, "exportado/jogo.exe"), "utf8")).toBe("executavel");
      expect(git(c.pasta, "rev-parse", "HEAD")).toBe(antes);
      expect(existsSync(join(c.pasta, `docs-mentor/tarefas/abertas/${ID}.json`))).toBe(true);
      expect(git(c.remoto, "log", "--format=%s", "-1", "main")).toBe("inicio");
    });
  });

  it("IGN-2: com --descartar-ignorados integra, limpa e mostra o que apagou", () => {
    com({}, (c) => {
      gravar(c.pasta, "exportado/jogo.exe", "executavel");
      const r = finalizar(c.pasta, "--descartar-ignorados");
      expect(r.status).toBe(0);
      expect(r.saida).toMatch(/Ignorados apagados[^]*exportado/);
      expect(existsSync(c.pasta)).toBe(false);
      expect(git(c.remoto, "log", "--format=%s", "-1", "main")).toBe(`feat(${ID}): b`);
    });
  });

  it("IGN-3: o que um comando refaz e o que já está igual na pasta principal não atrapalham", () => {
    com({ descartaveis: ["dist"] }, (c) => {
      gravar(c.pasta, "node_modules/x/i.js", "1");
      gravar(c.pasta, "pacote/node_modules/y/i.js", "1");
      gravar(c.pasta, ".mentor-saidas/log.txt", "1");
      gravar(c.pasta, "dist/app.js", "1");
      gravar(c.pasta, "target/CACHEDIR.TAG", "Signature: 8a477f597d28d172789f06886806bc55");
      gravar(c.pasta, "target/debug/app", "1");
      gravar(c.principal, ".env", "SEGREDO=1");
      gravar(c.pasta, ".env", "SEGREDO=1");
      expect(finalizar(c.pasta).status).toBe(0);
      expect(existsSync(c.pasta)).toBe(false);
    });
  });

  it("IGN-4: .env diferente do da pasta principal conta, e só a parte que muda numa pasta também", () => {
    com({}, (c) => {
      gravar(c.principal, ".env", "SEGREDO=1");
      gravar(c.pasta, ".env", "SEGREDO=2");
      gravar(c.principal, "exportado/igual.bin", "igual");
      gravar(c.pasta, "exportado/igual.bin", "igual");
      gravar(c.pasta, "exportado/nova.medida", "nova");
      gravar(c.pasta, "dist/app.js", "1");
      const itens = ignoradosEmRisco(c.principal, c.pasta).map((i) => `${i.caminho}:${i.arquivos}`).sort();
      expect(itens).toEqual([".env:1", "dist:1", "exportado:1"]);
    });
  });

  it("IGN-5: sem envio automático o worktree fica; depois do push, o mesmo comando confere e limpa", () => {
    com({ push: false }, (c) => {
      gravar(c.pasta, "exportado/jogo.exe", "executavel");
      const primeira = finalizar(c.pasta);
      expect(primeira.status).toBe(0);
      expect(primeira.saida).toMatch(/rode este comando de novo para limpar/);
      expect(existsSync(join(c.pasta, "exportado/jogo.exe"))).toBe(true);
      git(c.principal, "push", "-q", "origin", "main");
      const segunda = finalizar(c.pasta);
      expect(segunda.status).toBe(1);
      expect(existsSync(join(c.pasta, "exportado/jogo.exe"))).toBe(true);
      expect(finalizar(c.pasta, "--descartar-ignorados").status).toBe(0);
      expect(existsSync(c.pasta)).toBe(false);
      expect(git(c.principal, "branch", "--list", RAMO)).toBe("");
    });
  });

  it("IGN-6: a própria remoção confere, mesmo chamada por outro caminho", () => {
    com({}, (c) => {
      gravar(c.pasta, "sub/a.medida", "1");
      git(c.principal, "merge", "-q", "--ff-only", RAMO);
      git(c.principal, "push", "-q", "origin", "main");
      expect(() => removerWorktreeIntegrado(c.principal, c.pasta, RAMO, "main", true)).toThrow(/sub\/a\.medida/);
      expect(existsSync(join(c.pasta, "sub/a.medida"))).toBe(true);
    });
  });

  it("IGN-8: lista escrita como texto solto para com a explicação, em vez de descartar por letra", () => {
    com({ descartaveis: "dist" }, (c) => {
      gravar(c.pasta, "dist/app.js", "1");
      const r = finalizar(c.pasta);
      expect(r.status).toBe(1);
      expect(r.saida).toMatch(/precisa ser uma lista de textos/);
      expect(existsSync(join(c.pasta, "dist/app.js"))).toBe(true);
    });
  });

  it("IGN-7: atalho para outra pasta não conta, e o destino dele sobrevive à limpeza", () => {
    com({}, (c) => {
      gravar(c.principal, "exportado/original.bin", "original");
      symlinkSync(join(c.principal, "exportado"), join(c.pasta, "dist"), "junction");
      expect(ignoradosEmRisco(c.principal, c.pasta)).toEqual([]);
    });
  });
});
