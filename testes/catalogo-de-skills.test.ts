/**
 * Skill aprendida nao se perde: a de uso raro sai da lista das ferramentas e continua a um passo, pelo
 * catalogo, com a diferenca para as parecidas (pedido do mantenedor em 22/12/26).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "./vitest-local.ts";
import { avisosDoCatalogo, estadoDasSkills, fichaDaSkill, itensDoCatalogo, problemasDasSkills, sincronizarSkills } from "../.mentor/scripts/instalar.mjs";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DESTINOS = [".agents/skills", ".claude/skills"];
type Relatorio = { copiadas: string[]; atualizadas: string[]; removidas: string[]; guardadas: string[]; avisos: string[]; recusas: string[] };

const skill = (nome: string, ficha: Record<string, string> = {}, corpo = "conteudo") =>
  ["---", `name: ${nome}`, `description: descricao de ${nome}`, ...(Object.keys(ficha).length ? ["metadata:", ...Object.entries(ficha).map(([k, v]) => `  ${k}: ${v}`)] : []), "---", "", corpo, ""].join("\n");

const projeto = (skills: Record<string, string>, prova: (p: { raiz: string; gravar: (rel: string, texto: string) => void; ler: (rel: string) => string; existe: (rel: string) => boolean; gerar: () => Relatorio }) => void) => {
  const raiz = realpathSync(mkdtempSync(join(tmpdir(), "catalogo-")));
  const gravar = (rel: string, texto: string) => { mkdirSync(dirname(join(raiz, rel)), { recursive: true }); writeFileSync(join(raiz, rel), texto); };
  try {
    for (const [rel, texto] of Object.entries(skills)) gravar(`${rel}/SKILL.md`, texto);
    prova({ raiz, gravar, ler: (rel) => readFileSync(join(raiz, rel), "utf8"), existe: (rel) => existsSync(join(raiz, rel)), gerar: () => sincronizarSkills(raiz) as Relatorio });
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
};
const JOGO = { grupo: "jogos", carga: "sob-demanda", "serve-para": "Medir quadros.", diferenca: "Log de sistema é `logs`." };
const LOGS = { grupo: "código", carga: "sempre", "serve-para": "Escolher logs.", diferenca: "Quadro de jogo é `medir-fps`." };

describe("catálogo de skills e carga sob demanda", () => {
  it("CAT-1: a guardada não vira cópia, e o catálogo diz o nome, para que serve, a diferença e onde abrir", () => {
    projeto({ ".mentor/skills/medir-fps": skill("medir-fps", JOGO), ".mentor/skills/logs": skill("logs", LOGS) }, (p) => {
      p.gerar();
      for (const d of DESTINOS) {
        expect(readdirSync(join(p.raiz, d)).sort()).toEqual([".mentor-skills.json", "catalogo-de-skills", "logs"]);
        const [, cabeca, corpo] = p.ler(`${d}/catalogo-de-skills/SKILL.md`).split(/^---$/m);
        expect(cabeca).toMatch(/jogos \(medir-fps\)/);
        expect(corpo).toMatch(/\*\*medir-fps\*\* \(guardada\): Medir quadros\./);
        expect(corpo).toMatch(/Diferença: Log de sistema é `logs`\./);
        expect(corpo).toContain("`.mentor/skills/medir-fps/SKILL.md`");
        expect(corpo).toMatch(/\*\*logs\*\*: Escolher logs\./);
      }
      expect(p.existe(".mentor/skills/medir-fps/SKILL.md")).toBe(true);
      expect(problemasDasSkills(estadoDasSkills(p.raiz))).toEqual([]);
    });
  });

  it("CAT-2: atualizar guarda a cópia antiga sem tocar na fonte nem na cópia editada", () => {
    projeto({ ".mentor/skills/medir-fps": skill("medir-fps"), ".mentor/skills/fisica": skill("fisica") }, (p) => {
      p.gerar();
      expect(p.existe(".agents/skills/medir-fps/SKILL.md")).toBe(true);
      p.gravar(".claude/skills/fisica/SKILL.md", skill("fisica", {}, "aprendizado escrito na copia"));
      p.gravar(".mentor/skills/medir-fps/SKILL.md", skill("medir-fps", JOGO));
      p.gravar(".mentor/skills/fisica/SKILL.md", skill("fisica", JOGO));
      expect(problemasDasSkills(estadoDasSkills(p.raiz)).map((x: { problema: string }) => x.problema).join("\n")).toMatch(/se abre pelo catalogo/);
      const r = p.gerar();
      expect(r.removidas).toEqual([]);
      expect(r.guardadas).toContain(".agents/skills/medir-fps");
      expect(p.existe(".agents/skills/medir-fps")).toBe(false);
      expect(p.existe(".mentor/skills/medir-fps/SKILL.md")).toBe(true);
      expect(p.ler(".claude/skills/fisica/SKILL.md")).toContain("aprendizado escrito na copia");
      expect(r.avisos.join("\n")).toMatch(/fisica: a skill agora se abre pelo catalogo, mas a copia foi editada; preservada/);
    });
  });

  it("CAT-3: mudar uma ficha deixa o catálogo desatualizado até o gerar", () => {
    projeto({ ".mentor/skills/medir-fps": skill("medir-fps", JOGO) }, (p) => {
      p.gerar();
      p.gravar(".mentor/skills/medir-fps/SKILL.md", skill("medir-fps", { ...JOGO, "serve-para": "Medir outra coisa." }));
      expect(problemasDasSkills(estadoDasSkills(p.raiz)).map((x: { onde: string }) => x.onde)).toEqual(DESTINOS.map((d) => `${d}/catalogo-de-skills`));
      p.gerar();
      expect(p.ler(".claude/skills/catalogo-de-skills/SKILL.md")).toContain("Medir outra coisa.");
      expect(p.gerar().atualizadas).toEqual([]);
    });
  });

  it("CAT-4: o projeto traz de volta uma skill ou um grupo por contexto.skills_sempre_visiveis", () => {
    for (const valor of ["medir-fps", "jogos"]) {
      projeto({ ".mentor/skills/medir-fps": skill("medir-fps", JOGO) }, (p) => {
        p.gravar("docs-mentor/contexto.json", JSON.stringify({ skills_sempre_visiveis: [valor] }));
        p.gerar();
        expect(p.existe(".agents/skills/medir-fps/SKILL.md")).toBe(true);
      });
    }
  });

  it("CAT-5: skill do projeto sem ficha continua visível, entra no catálogo e gera aviso", () => {
    projeto({ "docs-mentor/skills/rota": skill("rota"), ".mentor/skills/logs": skill("logs", LOGS) }, (p) => {
      p.gerar();
      expect(p.existe(".claude/skills/rota/SKILL.md")).toBe(true);
      expect(p.ler(".claude/skills/catalogo-de-skills/SKILL.md")).toMatch(/## sem grupo[^]*\*\*rota\*\*: descricao de rota/);
      const avisos = avisosDoCatalogo(p.raiz).join("\n");
      expect(avisos).toMatch(/1 skill\(s\) sem ficha completa.*: rota\./);
      expect(avisos).toMatch(/logs cita medir-fps, que nao existe/);
    });
  });

  it("CAT-6: pasta com o nome do catálogo é recusada, sem ser sobrescrita", () => {
    projeto({ "docs-mentor/skills/catalogo-de-skills": skill("catalogo-de-skills", {}, "meu texto"), ".mentor/skills/logs": skill("logs", LOGS) }, (p) => {
      expect(p.gerar().recusas.join("\n")).toMatch(/nome reservado ao catalogo/);
      expect(p.ler("docs-mentor/skills/catalogo-de-skills/SKILL.md")).toContain("meu texto");
      expect(p.existe(".agents/skills/logs/SKILL.md")).toBe(true);
    });
  });

  it("CAT-7: a ficha é lida com descrição dobrada, aspas, CRLF e texto que parece chave", () => {
    const ficha = fichaDaSkill('---\r\nname: x\r\ndescription: >-\r\n  Primeira linha\r\n  carga: sob-demanda nao vale aqui\r\nmetadata:\r\n  grupo: "jogos"\r\n  serve-para: Frase longa\r\n    que continua.\r\n  carga: sempre\r\n---\r\ncorpo\r\nmetadata:\r\n  grupo: errado\r\n');
    expect(ficha).toEqual({ descricao: "Primeira linha carga: sob-demanda nao vale aqui", grupo: "jogos", guardada: false, servePara: "Frase longa que continua.", diferenca: "" });
    expect(fichaDaSkill("sem frontmatter").grupo).toBe("");
  });

  it("CAT-8: toda skill do pacote tem ficha completa, cita só skill que existe e difere das outras do grupo", () => {
    const itens = itensDoCatalogo({ raiz: RAIZ, docs: join(RAIZ, "nao-existe") });
    expect(itens).toHaveLength(readdirSync(join(RAIZ, ".mentor/skills")).length);
    expect(avisosDoCatalogo({ raiz: RAIZ, docs: join(RAIZ, "nao-existe") })).toEqual([]);
    for (const i of itens) {
      if (!/`[a-z0-9-]+`/.test(i.diferenca)) throw new Error(`${i.nome}: a diferenca nao cita nenhuma skill parecida`);
      if (i.servePara.length > 160) throw new Error(`${i.nome}: serve-para com ${i.servePara.length} caracteres`);
      if (/: |\s#/.test(i.servePara + i.diferenca)) throw new Error(`${i.nome}: dois-pontos ou # quebram o YAML da ficha`);
    }
    expect(new Set(itens.map((i) => i.servePara)).size).toBe(itens.length);
    expect(itens.filter((i) => i.grupo === "jogos").every((i) => i.guardada)).toBe(true);
  });

  it("CAT-9: a descrição do catálogo cabe no formato, com muitas skills guardadas, e não quebra o YAML", () => {
    const muitas = Object.fromEntries(Array.from({ length: 60 }, (_, n) => [`.mentor/skills/skill-de-nome-comprido-${n}`, skill(`skill-de-nome-comprido-${n}`, JOGO)]));
    projeto(muitas, (p) => {
      p.gerar();
      const descricao = /^description: (.*)$/m.exec(p.ler(".agents/skills/catalogo-de-skills/SKILL.md"))![1]!;
      expect(descricao.length <= 1024).toBe(true);
      expect(descricao).toMatch(/jogos \(60 skills\)/);
      expect(/: |\s#/.test(descricao)).toBe(false);
    });
  });

  it("CAT-10: o comando skills acha por assunto, sem acento, e mostra a guardada", () => {
    projeto({ ".mentor/skills/luz": skill("luz", { ...JOGO, "serve-para": "Montar iluminação." }), ".mentor/skills/logs": skill("logs", LOGS) }, (p) => {
      p.gravar("docs-mentor/contexto.json", "{}");
      const r = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), "skills", "iluminacao"], { cwd: RAIZ, encoding: "utf8", env: { ...process.env, MENTOR_RAIZ: p.raiz } });
      expect(r.status).toBe(0);
      expect(r.stdout).toMatch(/luz \(guardada\): Montar iluminação\./);
      expect(r.stdout).toMatch(/1 de 2 skills; 1 guardada\(s\)/);
    });
  });
});
