/**
 * Mapa pergunta -> documento em referencias.json (TASK-CHORE-025, Fatia C da Onda 2).
 *
 * O motor_fisica_bolas usava `titulo` como pergunta e `sistema: mapa-da-documentacao` por convencao; o pacote
 * nao sabia disso. Agora a pergunta e' campo, a vista tem secao propria e o verificar cobra a pergunta so' das
 * entradas do mapa, para referencias externas antigas continuarem valendo.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "./vitest-local.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const mentor = (raiz: string, ...comando: string[]) => {
  const r = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), ...comando], {
    cwd: RAIZ,
    encoding: "utf8",
    env: { ...process.env, MENTOR_RAIZ: raiz },
  });
  return { status: r.status, saida: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};

const escrever = (raiz: string, arquivo: string, texto: string) => {
  mkdirSync(join(raiz, arquivo, ".."), { recursive: true });
  writeFileSync(join(raiz, arquivo), texto);
};

const comProjeto = (prefixo: string, corpo: (projeto: string) => void) => {
  const projeto = mkdtempSync(join(tmpdir(), prefixo));
  try {
    mentor(projeto, "init");
    corpo(projeto);
  } finally {
    if (resolve(projeto).startsWith(resolve(tmpdir()) + sep)) rmSync(projeto, { recursive: true, force: true });
  }
};

const vista = (projeto: string) => readFileSync(join(projeto, "docs-mentor", "referencias.md"), "utf8");
const refsJson = (projeto: string) => JSON.parse(readFileSync(join(projeto, "docs-mentor", "referencias.json"), "utf8"));

describe("mapa da documentacao na vista", () => {
  it("C-1: ref nova --pergunta grava a pergunta e a vista lista pergunta -> documento com link que resolve", () => {
    comProjeto("mentor-mapa-", (projeto) => {
      escrever(projeto, "docs/2 — Modos/Globo de sorteio.md", "# Globo\n");
      const r = mentor(projeto, "ref", "nova", "--id", "MAPA-GLOBO", "--onde", "docs/2 — Modos/Globo de sorteio.md",
        "--sistema", "mapa-da-documentacao", "--pergunta", "Como rodar o globo e onde estao os atalhos?");
      expect(r.status, r.saida).toBe(0);
      expect(refsJson(projeto)[0].pergunta).toBe("Como rodar o globo e onde estao os atalhos?");
      const md = vista(projeto);
      expect(md).toContain("## Mapa da documentacao");
      expect(md).toContain("| Como rodar o globo e onde estao os atalhos? | [`docs/2 — Modos/Globo de sorteio.md`](<../docs/2 — Modos/Globo de sorteio.md>) | `MAPA-GLOBO` |");
      expect(md).not.toContain("| ID | Descricao |");
      expect(mentor(projeto, "verificar").saida).not.toContain("referencias.md: link");
      expect(mentor(projeto, "ref", "listar").saida).toContain("Como rodar o globo");
    });
  }, 30_000);

  it("C-2: mapa e referencias externas convivem em secoes separadas, sem repetir entrada", () => {
    comProjeto("mentor-mapa-misto-", (projeto) => {
      escrever(projeto, "README.md", "# Projeto\n");
      escrever(projeto, "legado/req.json", "[]\n");
      mentor(projeto, "ref", "nova", "--id", "MAPA-README", "--onde", "README.md", "--pergunta", "Quais sao os comandos?");
      mentor(projeto, "ref", "nova", "--id", "RF-012", "--onde", "legado/req.json", "--sistema", "esquadro-agents");
      const md = vista(projeto);
      expect(md.indexOf("## Mapa da documentacao")).toBeLessThan(md.indexOf("## Referencias externas"));
      expect(md.split("MAPA-README").length - 1).toBe(1);
      expect(md).toContain("| `RF-012` | - | [`legado/req.json`](<../legado/req.json>) | esquadro-agents |");
    });
  }, 30_000);
});

describe("compatibilidade sem pergunta", () => {
  it("C-3: referencias.json antigo gera a mesma tabela de antes e nenhum achado novo", () => {
    comProjeto("mentor-mapa-antigo-", (projeto) => {
      escrever(projeto, "arquivo-historico/docs/requisitos/requisitos.json", "[]\n");
      escrever(projeto, "docs-mentor/referencias.json", JSON.stringify([
        { id: "RF-012", onde: "arquivo-historico/docs/requisitos/requisitos.json", sistema: "esquadro-agents", titulo: null, registrado_em: "30/08/26" },
      ], null, 2));
      mentor(projeto, "gerar");
      expect(vista(projeto)).toBe([
        "# Referencias e Documentos do Projeto",
        "",
        "<!-- Gerado por `node mentor.mjs gerar`. Nao edite a mao: a proxima geracao sobrescreve. -->",
        "",
        "> Mapa de links para documentos historicos, externos e complementares do projeto.",
        "",
        "| ID | Descricao | Link / Localizacao | Sistema |",
        "|---|---|---|---|",
        "| `RF-012` | - | [`arquivo-historico/docs/requisitos/requisitos.json`](<../arquivo-historico/docs/requisitos/requisitos.json>) | esquadro-agents |",
        "",
      ].join("\n"));
      const saida = mentor(projeto, "verificar").saida;
      expect(saida).not.toContain("sem pergunta");
      expect(saida).not.toContain("referencias.md");
    });
  }, 30_000);
});

describe("mapa sem pergunta", () => {
  it("C-4: entrada do mapa sem pergunta vira achado no verificar; com pergunta, nao", () => {
    comProjeto("mentor-mapa-sem-pergunta-", (projeto) => {
      escrever(projeto, "README.md", "# Projeto\n");
      const ref = { id: "MAPA-README", onde: "README.md", sistema: "mapa-da-documentacao", titulo: "Quais sao os comandos?", registrado_em: "06/12/26" };
      escrever(projeto, "docs-mentor/referencias.json", JSON.stringify([ref], null, 2));
      expect(mentor(projeto, "verificar").saida).toContain("referencia MAPA-README do mapa-da-documentacao sem pergunta");
      escrever(projeto, "docs-mentor/referencias.json", JSON.stringify([{ ...ref, pergunta: ref.titulo }], null, 2));
      expect(mentor(projeto, "verificar").saida).not.toContain("sem pergunta");
    });
  }, 30_000);

  it("C-5: ref nova recusa entrada do mapa sem --pergunta e nao grava nada", () => {
    comProjeto("mentor-mapa-recusa-", (projeto) => {
      escrever(projeto, "README.md", "# Projeto\n");
      const r = mentor(projeto, "ref", "nova", "--id", "MAPA-README", "--onde", "README.md", "--sistema", "mapa-da-documentacao");
      expect(r.status).not.toBe(0);
      expect(r.saida).toContain("sem --pergunta");
      const caminho = join(projeto, "docs-mentor", "referencias.json");
      const gravado = (() => { try { return JSON.parse(readFileSync(caminho, "utf8")); } catch { return []; } })();
      expect(gravado).toEqual([]);
    });
  }, 30_000);
});
