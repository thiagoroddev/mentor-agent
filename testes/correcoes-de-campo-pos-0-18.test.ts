/**
 * Correcoes de campo do motor_fisica_bolas depois da 0.18.0 (TASK-CHORE-023, Fatia A da Onda 2).
 *
 * Origem: docs-mentor/melhorias-do-pacote.md de la', entradas de 25/10, 05/12 e 06/12/26. O projeto tem
 * documentacao em pastas com espaco, travessao, acento, parenteses e crase no nome, e foi isso que quebrou
 * a vista de referencias, a revisao de task e o escopo do finalizar.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "./vitest-local.ts";
import { digestDoCodigo, escopoDaTarefa, estadoDaRevisao } from "../.mentor/scripts/cmd-revisar.ts";
import { artefatosLocaisForaDaTarefa } from "../.mentor/scripts/cmd-tarefa.ts";
import { basesDoEscopoDaTarefa } from "../.mentor/scripts/cobertura-incremental.ts";
import type { Tarefa } from "../.mentor/scripts/tipos.ts";
import { destinoDeLink, emCodigo } from "../.mentor/scripts/vistas.ts";
import { roteiroDeAtualizacao } from "../.mentor/scripts/instalar.mjs";
import { manifestoAtualizado } from "../.mentor/scripts/cmd-pacote.ts";
import { identidadeDoWorktree, pastaDePosse } from "../.mentor/scripts/posse-de-execucao.ts";
import { abrirCenario, fecharTemporario } from "./apoio.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CAMINHO_DIFICIL = "docs/DOC IMPLEMENTADO - SINTEZE/2 — Síntese/Catálogo (`BALL_PROFILES`).md";

const mentor = (raiz: string, ...comando: string[]) => {
  const r = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), ...comando], {
    cwd: RAIZ,
    encoding: "utf8",
    env: { ...process.env, MENTOR_RAIZ: raiz },
  });
  return { status: r.status, saida: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};

const git = (raiz: string, ...args: string[]) => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: raiz, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

const escrever = (raiz: string, arquivo: string, texto: string) => {
  mkdirSync(join(raiz, arquivo, ".."), { recursive: true });
  writeFileSync(join(raiz, arquivo), texto);
};

const limpar = (pasta: string) => {
  if (resolve(pasta).startsWith(resolve(tmpdir()) + sep)) rmSync(pasta, { recursive: true, force: true });
};

describe("vista de referencias com caminho dificil (06/12/26)", () => {
  it("A-1: destino entre <> e crase codificada; codigo em linha aguenta crase no texto", () => {
    expect(destinoDeLink("../a b/c (`x`).md")).toBe("<../a b/c (%60x%60).md>");
    expect(destinoDeLink("../50% | <b>.md")).toBe("<../50%25 %7C %3Cb%3E.md>");
    expect(emCodigo("a/b.md")).toBe("`a/b.md`");
    expect(emCodigo("c (`x`).md")).toBe("`` c (`x`).md ``");
  });

  it("A-2: link gerado resolve no verificar; o mesmo link para arquivo apagado vira achado", () => {
    const projeto = mkdtempSync(join(tmpdir(), "mentor-ref-dificil-"));
    try {
      mentor(projeto, "init");
      escrever(projeto, CAMINHO_DIFICIL, "# Catalogo\n");
      const nova = mentor(projeto, "ref", "nova", "--id", "MAPA-CAT", "--onde", CAMINHO_DIFICIL, "--titulo", "Quais bolas existem?");
      expect(nova.status, nova.saida).toBe(0);
      const vista = readFileSync(join(projeto, "docs-mentor", "referencias.md"), "utf8");
      expect(vista).toContain("](<../docs/DOC IMPLEMENTADO - SINTEZE/2 — Síntese/Catálogo (%60BALL_PROFILES%60).md>)");

      const antes = mentor(projeto, "verificar").saida;
      expect(antes).not.toContain("referencias.md: link");

      unlinkSync(join(projeto, CAMINHO_DIFICIL));
      const depois = mentor(projeto, "verificar").saida;
      expect(depois).toContain("referencia MAPA-CAT aponta para");
      expect(depois).toMatch(/referencias\.md: link "\.\.\/docs\/DOC IMPLEMENTADO .*" nao resolve/);
    } finally {
      limpar(projeto);
    }
  }, 30_000);

  it("A-3: link com espaco fora de <> e' acusado; titulo entre aspas nao", () => {
    const projeto = mkdtempSync(join(tmpdir(), "mentor-ref-espaco-"));
    try {
      mentor(projeto, "init");
      escrever(projeto, "docs/a b.md", "# A\n");
      escrever(projeto, "docs/50%.md", "# P\n");
      escrever(projeto, "docs-mentor/rascunhos/ideias/2026-12-06--x.md", "[a](../../../docs/a b.md) e [t](../../../docs/a%20b.md \"titulo\") e [p](<../../../docs/50%.md>)\n");
      const saida = mentor(projeto, "verificar").saida;
      expect(saida).toContain('link "../../../docs/a b.md" tem espaco fora de <>');
      expect(saida).not.toContain("titulo\" tem espaco");
      expect(saida).not.toContain('link "../../../docs/a%20b.md" nao resolve');
      expect(saida).not.toContain("URIError");
      expect(saida).not.toContain('link "../../../docs/50%.md" nao resolve');
    } finally {
      limpar(projeto);
    }
  }, 30_000);

  // Campo, motor_fisica_bolas, 06/12/26 na 0.19.0: exemplo de link citado em crase dupla virou achado.
  it("A-3b: link citado em codigo em linha ou bloco cercado nao e' examinado; fora de codigo continua", () => {
    const projeto = mkdtempSync(join(tmpdir(), "mentor-ref-codigo-"));
    try {
      mentor(projeto, "init");
      escrever(projeto, "docs-mentor/rascunhos/ideias/2026-12-07--x.md", [
        "Simples: `[s](../simples a.md)`.",
        "Dupla: `` [d](../dupla a/Catalogo (`X`).md) `` e quebrada `[q](../quebra",
        "a.md)` na linha.",
        "",
        "```md",
        "[c](../crases a.md)",
        "```",
        "",
        "~~~",
        "[t](../til a.md)",
        "~~~",
        "",
        "Real: [r](../real a.md)",
        "",
      ].join("\n"));
      const saida = mentor(projeto, "verificar").saida;
      expect(saida).toContain('link "../real a.md" tem espaco fora de <>');
      for (const citado of ["simples a.md", "dupla a/", "quebra", "crases a.md", "til a.md", "X`"]) {
        expect(saida, saida).not.toContain(citado);
      }
    } finally {
      limpar(projeto);
    }
  }, 30_000);
});

describe("caminho nao-ASCII vindo do git (25/10 e 05/12/26)", () => {
  it("A-4: revisao de task le travessao e acento literalmente e ignora .md nao rastreado", () => {
    const raiz = mkdtempSync(join(tmpdir(), "mentor-quotepath-"));
    try {
      git(raiz, "init", "-q", "-b", "main");
      escrever(raiz, "src/2 — Síntese/bola.ts", "export const a = 1\n");
      git(raiz, "add", "-A");
      git(raiz, "commit", "-q", "-m", "inicio");
      const base = git(raiz, "rev-parse", "HEAD");
      escrever(raiz, "src/2 — Síntese/bola.ts", "export const a = 1\nexport const b = 2\n");
      escrever(raiz, "src/2 — Síntese/nova.ts", "export const c = 3\n");
      escrever(raiz, "docs/2 — Síntese/ficha.md", "# Ficha\n");
      const caminhos = escopoDaTarefa(raiz, base).map((a) => a.caminho);
      expect(caminhos).toEqual(["src/2 — Síntese/bola.ts", "src/2 — Síntese/nova.ts"]);
    } finally {
      limpar(raiz);
    }
  });

  it("A-5: escopo do finalizar nomeia o caminho literal, sem escape octal", () => {
    const projeto = mkdtempSync(join(tmpdir(), "mentor-escopo-acento-"));
    try {
      mentor(projeto, "init");
      git(projeto, "init", "-q", "-b", "main");
      git(projeto, "add", ".");
      git(projeto, "commit", "-q", "-m", "inicio");
      mentor(projeto, "task", "nova", "--tipo", "CHORE", "--titulo", "Ajuste", "--esforco", "P/P", "--origem", "titulo-autossuficiente");
      mentor(projeto, "task", "puxar", "TASK-CHORE-001");
      mentor(projeto, "task", "iniciar", "TASK-CHORE-001");
      escrever(projeto, "src/Síntese — x.ts", "export const x = 1\n");
      const r = mentor(projeto, "task", "finalizar", "TASK-CHORE-001");
      expect(r.status).not.toBe(0);
      expect(r.saida).toContain("src/Síntese — x.ts");
      expect(r.saida).not.toContain("\\303");
    } finally {
      limpar(projeto);
    }
  }, 45_000);
});

describe("instalar pela raiz de um projeto instalado (06/12/26)", () => {
  it("A-6: para com codigo 1, aponta o npx e nao toca o .mentor do projeto", () => {
    const projeto = mkdtempSync(join(tmpdir(), "mentor-instalar-raiz-"));
    try {
      const copia = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), "instalar", "--destino", projeto], { cwd: RAIZ, encoding: "utf8" });
      expect(copia.status, `${copia.stdout}${copia.stderr}`).toBe(0);
      const marca = join(projeto, ".mentor", "nucleo.md");
      const nucleo = readFileSync(marca, "utf8");
      const r = spawnSync(process.execPath, [join(projeto, "mentor.mjs"), "instalar", "--forcar"], { cwd: projeto, encoding: "utf8" });
      const saida = `${r.stdout ?? ""}${r.stderr ?? ""}`;
      expect(r.status, saida).toBe(1);
      expect(saida).toContain("npx mentor instalar --forcar");
      expect(saida).not.toContain("cannot be the same");
      expect(existsSync(marca)).toBe(true);
      expect(readFileSync(marca, "utf8")).toBe(nucleo);
    } finally {
      limpar(projeto);
    }
  }, 45_000);
});

describe("atualizacao de versao e' Light (TASK-BG-002, 06/12/26)", () => {
  const PASSOS = [
    "npm i -D github:thiagoroddev/mentor-agent#vX.Y.Z",
    "npx mentor instalar --forcar",
    "node mentor.mjs gerar",
    "node mentor.mjs verificar",
    "chore(light): atualizar mentor-agent para vX.Y.Z",
  ];
  // O roteiro da 0.18.0 mandava abrir tarefa CHORE: 11 min e 4 recusas do finalizar no motor_fisica_bolas.
  const DA_TAREFA = ["task nova", "task puxar", "task iniciar", "task finalizar", "task gate"];

  it("roteiro do aviso: os passos Light, sem tarefa nem gates do produto", () => {
    const texto = roteiroDeAtualizacao().join("\n");
    for (const passo of PASSOS) expect(texto).toContain(passo);
    for (const velho of DA_TAREFA) expect(texto).not.toContain(velho);
  });

  it("instalar --forcar real: imprime o roteiro e continua destacando a lei trocada", () => {
    const projeto = mkdtempSync(join(tmpdir(), "mentor-atualizar-light-"));
    try {
      const copia = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), "instalar", "--destino", projeto], { cwd: RAIZ, encoding: "utf8" });
      expect(copia.status, `${copia.stdout}${copia.stderr}`).toBe(0);
      writeFileSync(join(projeto, ".mentor", "processos", "inicializacao.md"), "versao antiga\n");
      const r = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), "instalar", "--destino", projeto, "--forcar"], { cwd: RAIZ, encoding: "utf8" });
      const saida = `${r.stdout ?? ""}${r.stderr ?? ""}`;
      expect(r.status, saida).toBe(0);
      for (const passo of PASSOS) expect(saida).toContain(passo);
      for (const velho of DA_TAREFA) expect(saida).not.toContain(velho);
      expect(saida).toContain("ATENCAO: esta atualizacao troca leis do projeto");
      expect(saida).toContain(".mentor/processos/inicializacao.md");
      // O roteiro sai antes do ATENCAO, que ele manda ler.
      expect(r.stdout.indexOf("chore(light)")).toBeLessThan(r.stdout.indexOf("ATENCAO"));
    } finally {
      limpar(projeto);
    }
  }, 45_000);

  it("documentos: processos/inicializacao.md e README descrevem o caminho Light", () => {
    // Ate' o titulo seguinte, dado por extenso: o bloco bash do README tem comentario comecando com "#".
    const secao = (arquivo: string, titulo: string, seguinte: string | null) => {
      const texto = readFileSync(join(RAIZ, arquivo), "utf8");
      const inicio = texto.indexOf(titulo);
      expect(inicio, `${arquivo} sem "${titulo}"`).toBeGreaterThan(-1);
      return texto.slice(inicio, seguinte === null ? undefined : texto.indexOf(seguinte, inicio));
    };
    const roteiros = [
      secao(".mentor/processos/inicializacao.md", "## Atualização do mentor-agent no projeto", null),
      secao("README.md", "### Atualizar uma instalacao existente", "### Remover o mentor de um projeto"),
    ];
    for (const roteiro of roteiros) {
      for (const passo of ["npm i -D github:thiagoroddev/mentor-agent#v", "npx mentor instalar --forcar", "node mentor.mjs gerar", "node mentor.mjs verificar", "chore(light)"]) {
        expect(roteiro).toContain(passo);
      }
      expect(roteiro).not.toContain("task nova");
      expect(roteiro).not.toContain("task finalizar");
    }
  });
});

describe("arquivo de trabalho alheio no finalizar (06/12/26)", () => {
  const lab = ["laboratorio/**"];

  it("A-7: arquivo de trabalho fora do laboratorio sai com indicacao explicita; codigo e configuracao nao", () => {
    const blend = "assets/cena.blend";
    expect(artefatosLocaisForaDaTarefa([blend], new Set([blend]), lab)).toEqual([blend]);
    for (const arquivo of ["src/nova.ts", "src/lib.rs", "config/app.toml", "dados.json", "Makefile", ".env.local", "README.md"]) {
      expect(() => artefatosLocaisForaDaTarefa([arquivo], new Set([arquivo]), lab)).toThrow();
    }
    expect(() => artefatosLocaisForaDaTarefa([blend], new Set(), lab)).toThrow();
    expect(() => artefatosLocaisForaDaTarefa(["laboratorio/cena.blend"], new Set(["laboratorio/cena.blend"]), lab)).toThrow();
  });

  it("A-8: impedimento de escopo separa o nao rastreado e sugere .git/info/exclude", () => {
    const projeto = mkdtempSync(join(tmpdir(), "mentor-alheio-"));
    try {
      mentor(projeto, "init");
      git(projeto, "init", "-q", "-b", "main");
      git(projeto, "add", ".");
      git(projeto, "commit", "-q", "-m", "inicio");
      mentor(projeto, "task", "nova", "--tipo", "CHORE", "--titulo", "Ajuste", "--esforco", "P/P", "--origem", "titulo-autossuficiente");
      mentor(projeto, "task", "puxar", "TASK-CHORE-001");
      mentor(projeto, "task", "iniciar", "TASK-CHORE-001");
      escrever(projeto, "assets/cena.blend", "binario");
      const r = mentor(projeto, "task", "finalizar", "TASK-CHORE-001");
      expect(r.status).not.toBe(0);
      expect(r.saida).toContain("assets/cena.blend");
      expect(r.saida).toContain(".git/info/exclude");
    } finally {
      limpar(projeto);
    }
  }, 45_000);
});

describe("task revisar desconta merge de ramo irmao na pausa (TASK-BG-003, 06/12/26)", () => {
  // O caso da Onda 2: a 023 pausou com WIP, a 027 (outro worktree, ainda fora da main) entrou por merge
  // e a 023 retomou. O merge-base com a main nao muda, e a revisao atribuia a 023 os arquivos da 027.
  const commitar = (raiz: string, arquivo: string, texto: string) => {
    escrever(raiz, arquivo, texto);
    git(raiz, "add", "-A");
    git(raiz, "commit", "-q", "-m", arquivo);
  };
  const cenario = () => {
    const base = mkdtempSync(join(tmpdir(), "bg-003-"));
    const principal = join(base, "principal");
    const wt = join(base, "wt");
    const irmao = join(base, "irmao");
    mkdirSync(principal);
    git(principal, "init", "-q", "-b", "main");
    commitar(principal, "src/comum.ts", "a\nb\nc\nd\ne\n");
    const inicio = git(principal, "rev-parse", "HEAD");
    git(principal, "worktree", "add", "-q", wt, "-b", "task/023", "main");
    git(principal, "worktree", "add", "-q", irmao, "-b", "task/027", "main");
    const pausa = (commitPausa: string, commitRetomada: string) =>
      ({ id: "TASK-X", commit_base: inicio, pausas: [{ commit_pausa: commitPausa, commit_retomada: commitRetomada }], revisao_de_task: null }) as unknown as Tarefa;
    return { base, wt, irmao, inicio, pausa };
  };

  it("irmao fora da main: o escopo tem so os arquivos e as linhas da tarefa, e o estado da revisao usa as mesmas bases", () => {
    const c = cenario();
    try {
      escrever(c.irmao, "src/comum.ts", "a\nb\nc\nd\nE\n");
      commitar(c.irmao, "src/da-027.ts", "export const b = 1\n");
      escrever(c.wt, "src/comum.ts", "A\nb\nc\nd\ne\n");
      commitar(c.wt, "src/da-023.ts", "export const a = 1\n");
      const commitPausa = git(c.wt, "rev-parse", "HEAD");
      git(c.wt, "merge", "-q", "--no-edit", "task/027");
      const tarefa = c.pausa(commitPausa, git(c.wt, "rev-parse", "HEAD"));
      escrever(c.wt, "src/comum.ts", "A\nb\nC\nd\nE\n");
      escrever(c.wt, "src/depois.ts", "export const c = 1\n");

      const escopo = escopoDaTarefa(c.wt, basesDoEscopoDaTarefa(c.wt, tarefa, "main"));
      expect(escopo).toEqual([
        { caminho: "src/comum.ts", novo: false, linhas: [[1, 1], [3, 3]] },
        { caminho: "src/da-023.ts", novo: false, linhas: [[1, 1]] },
        { caminho: "src/depois.ts", novo: true, linhas: [[1, 1]] },
      ]);
      const revisada = { ...tarefa, revisao_de_task: { digest_do_codigo: digestDoCodigo(c.wt, escopo), achados: [] } } as unknown as Tarefa;
      expect(estadoDaRevisao(c.wt, revisada, "main").situacao).toBe("atual");
    } finally {
      limpar(c.base);
    }
  });

  it("merge reverso: pai que ja contem commit da tarefa nao vira base e nenhuma linha dela some", () => {
    const c = cenario();
    try {
      commitar(c.wt, "src/da-023.ts", "export const a = 1\n");
      const commitPausa = git(c.wt, "rev-parse", "HEAD");
      git(c.irmao, "checkout", "-q", "-B", "task/derivado", commitPausa);
      commitar(c.irmao, "src/derivado.ts", "export const d = 1\n");
      git(c.wt, "merge", "-q", "--no-ff", "--no-edit", "task/derivado");
      const tarefa = c.pausa(commitPausa, git(c.wt, "rev-parse", "HEAD"));

      expect(basesDoEscopoDaTarefa(c.wt, tarefa, "main")).toEqual([c.inicio]);
      expect(escopoDaTarefa(c.wt, basesDoEscopoDaTarefa(c.wt, tarefa, "main")).map((a) => a.caminho)).toContain("src/da-023.ts");
    } finally {
      limpar(c.base);
    }
  });
});

describe("suite isolada em pasta temporaria (TASK-TEST-001, 07/12/26)", () => {
  it("manifesto idempotente: gerado_em so muda quando versao ou algum hash muda", () => {
    const arquivos = { "nucleo.md": "1111", "scripts/cli.ts": "2222" };
    const anterior = { versao: "1.0.0", gerado_em: "2026-01-01T00:00:00.000Z", arquivos };
    const agora = "2026-12-07T08:00:00.000Z";

    expect(manifestoAtualizado(anterior, "1.0.0", { ...arquivos }, agora)).toEqual(anterior);
    expect(manifestoAtualizado(anterior, "1.0.1", arquivos, agora).gerado_em).toBe(agora);
    expect(manifestoAtualizado(anterior, "1.0.0", { ...arquivos, "scripts/cli.ts": "3333" }, agora).gerado_em).toBe(agora);
    expect(manifestoAtualizado(anterior, "1.0.0", { "nucleo.md": "1111" }, agora).gerado_em).toBe(agora);
    expect(manifestoAtualizado(anterior, "1.0.0", { ...arquivos, "novo.md": "4444" }, agora).gerado_em).toBe(agora);
    expect(manifestoAtualizado(null, "1.0.0", arquivos, agora)).toEqual({ versao: "1.0.0", gerado_em: agora, arquivos });
  });

  it("abrirCenario: fora do repositorio do pacote, com git e posse proprios, uma pasta por abertura", () => {
    const a = abrirCenario("isolamento");
    const b = abrirCenario("isolamento");
    try {
      expect(relative(RAIZ, a.pasta).startsWith("..")).toBe(true);
      expect(a.pasta === b.pasta).toBe(false);
      const id = identidadeDoWorktree(a.pasta);
      expect(id?.comum).toBe(realpathSync(join(a.pasta, ".git")));
      expect(id?.projeto).toBe("");
      expect(relative(realpathSync(a.pasta), pastaDePosse(id!)).startsWith("..")).toBe(false);
      expect(identidadeDoWorktree(b.pasta)?.comum === id?.comum).toBe(false);
    } finally {
      fecharTemporario(a);
      fecharTemporario(b);
    }
  });
});
