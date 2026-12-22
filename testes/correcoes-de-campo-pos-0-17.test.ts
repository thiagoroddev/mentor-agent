/**
 * Correcoes de campo do Eu Roteirizo levadas ao repositorio depois da 0.17.0.
 *
 * Nasceram em docs-mentor/melhorias-do-pacote.test.ts de la' (TASK-DOC-006, TASK-BG-095).
 * O import e' o vitest-local; o cenario e' o mesmo.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "./vitest-local.ts";
import { fatosDeCriterioSemTeste, linhasDoCriterioNoDossie } from "../.mentor/scripts/cmd-auditar.ts";
import { digestDoCodigo, escopoDaTarefa, estadoDaRevisao } from "../.mentor/scripts/cmd-revisar.ts";
import { baseDoEscopoDaTarefa } from "../.mentor/scripts/cmd-tarefa.ts";
import { problemasDaDiscordancia, problemasDoCatalogoDeCasos } from "../.mentor/scripts/conferir-plano.ts";
import { escopoExclusivoDoMentor, nomesAlteradosLocais } from "../.mentor/scripts/cobertura-incremental.ts";
import { categoriasSensiveis } from "../.mentor/scripts/sensivel.ts";
import type { CriterioDeAceite, Tarefa } from "../.mentor/scripts/tipos.ts";

describe("TASK-DOC-006: validacao do catalogo de casos no fechamento", () => {
  it("D006-1: lista no campo casos produz impedimento legivel, sem falha de path.resolve", () => {
    const problemas = problemasDoCatalogoDeCasos(["cenário A", "cenário B"], "/projeto");
    expect(problemas).toEqual(["meio_de_validacao.casos invalido: esperado caminho textual do catalogo; recebido lista de cenarios"]);
  });

  it("D006-2: caminho textual relativo continua validado contra a raiz do projeto", () => {
    const caminhos: string[] = [];
    const problemas = problemasDoCatalogoDeCasos("docs/casos.json", "/projeto", (caminho) => {
      caminhos.push(caminho);
      return true;
    });
    expect(caminhos).toEqual([resolve("/projeto/docs/casos.json")]);
    expect(problemas).toEqual([]);
  });
});

describe("TASK-DOC-006: validacao das chaves da discordancia", () => {
  it("D006-3: aceita as tres chaves canonicas e 'Nada a objetar'", () => {
    expect(
      problemasDaDiscordancia("completo", {
        o_que_faria_diferente: "Nada a objetar",
        o_que_preocupa: "Nada a objetar",
        o_que_existe_pronto_80_porcento: "Nada conhecido",
      })
    ).toEqual([]);
  });

  it("D006-4: identifica a chave canonica quando a variante com underscore e enviada", () => {
    expect(
      problemasDaDiscordancia("completo", {
        o_que_faria_diferente: "Diferente",
        o_que_preocupa: "Preocupa",
        o_que_existe_pronto_80_por_cento: "Existe algo pronto",
      })
    ).toEqual(['plano sem secao "discordancia" completa; campos ausentes ou vazios: o_que_existe_pronto_80_porcento']);
  });

  it("D006-5: trata uma secao ausente como incompleta e preserva a dispensa do perfil compacto", () => {
    expect(problemasDaDiscordancia("completo", undefined)).toEqual([
      'plano sem secao "discordancia" completa; campos ausentes ou vazios: o_que_faria_diferente, o_que_preocupa, o_que_existe_pronto_80_porcento',
    ]);
    expect(problemasDaDiscordancia("compacto", undefined)).toEqual([]);
  });
});

describe("TASK-BG-095: finalizar e revisao medem a tarefa desde o merge-base depois de trazer a main", () => {
  const g = (cwd: string, ...args: string[]) => {
    const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd, encoding: "utf8" });
    if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const commitar = (raiz: string, arquivo: string, texto: string) => {
    mkdirSync(join(raiz, arquivo, ".."), { recursive: true });
    writeFileSync(join(raiz, arquivo), texto);
    g(raiz, "add", "-A");
    g(raiz, "commit", "-q", "-m", arquivo);
  };
  const cenario = (comMerge: boolean) => {
    const base = mkdtempSync(join(tmpdir(), "bg-095-"));
    const principal = join(base, "principal");
    mkdirSync(principal);
    g(principal, "init", "-q", "-b", "main");
    commitar(principal, "inicio.ts", "1\n");
    const inicio = g(principal, "rev-parse", "HEAD");
    const wt = join(base, "wt");
    g(principal, "worktree", "add", "-q", wt, "-b", "task/x", "main");
    commitar(principal, "src/outra-tarefa.ts", "export const outra = 1\n");
    if (comMerge) g(wt, "merge", "-q", "main");
    mkdirSync(join(wt, ".mentor/scripts"), { recursive: true });
    writeFileSync(join(wt, ".mentor/scripts/x.ts"), "export const x = 1\n");
    const tarefa = { id: "TASK-X", commit_base: inicio, revisao_de_task: null } as unknown as Tarefa;
    return { base, principal, wt, inicio, tarefa, limpar: () => rmSync(base, { recursive: true, force: true }) };
  };

  it("C095-1: com a main trazida, a tarefa so de .mentor/ segue melhoria do Mentor e a revisao nao ve o codigo da outra", () => {
    const c = cenario(true);
    try {
      const baseDaTarefa = baseDoEscopoDaTarefa(c.wt, c.inicio, "main");
      expect(baseDaTarefa).not.toBe(c.inicio);
      expect(escopoExclusivoDoMentor(nomesAlteradosLocais(c.wt, baseDaTarefa))).toBe(true);
      const escopo = escopoDaTarefa(c.wt, baseDaTarefa);
      expect(escopo.map((a) => a.caminho)).toEqual([".mentor/scripts/x.ts"]);
      expect(escopoDaTarefa(c.wt, c.inicio).map((a) => a.caminho)).toContain("src/outra-tarefa.ts");
      const revisada = { ...c.tarefa, revisao_de_task: { digest_do_codigo: digestDoCodigo(c.wt, escopo), achados: [] } } as unknown as Tarefa;
      expect(estadoDaRevisao(c.wt, revisada, "main").situacao).toBe("atual");
    } finally {
      c.limpar();
    }
  });

  it("C095-2: sem trazer a main, e na pasta principal, a base continua o commit_base", () => {
    const c = cenario(false);
    try {
      expect(baseDoEscopoDaTarefa(c.wt, c.inicio, "main")).toBe(c.inicio);
      expect(baseDoEscopoDaTarefa(c.principal, c.inicio, "main")).toBe(c.inicio);
    } finally {
      c.limpar();
    }
  });
});

describe("mencao negada nao classifica a tarefa", () => {
  const tarefa = (impacto: string, muda: string[] = []): Tarefa =>
    ({ titulo: "ajuste", tipo: "BG", plano: { muda, impacto } }) as Tarefa;

  it("sem formula ou persistencia nao marca calculo nem persistencia", () => {
    expect(categoriasSensiveis(tarefa("sem avaliador, fórmula ou persistência novos"))).toEqual([]);
  });

  it("persistencia afirmada marca, e a negacao seguinte nao apaga a anterior", () => {
    expect(categoriasSensiveis(tarefa("persistência nova, sem cálculo"))).toEqual(["persistencia"]);
  });

  it("arquivo declarado continua contando mesmo quando a frase nega", () => {
    expect(categoriasSensiveis(tarefa("sem persistência nova", ["src/storage.ts - so o arquivo"]))).toEqual(["persistencia"]);
  });
});

describe("dossie distingue criterio sem evidencia de criterio ja executado", () => {
  const criterios: CriterioDeAceite[] = [
    { texto: "com comando", teste: "nao se aplica: cenario", evidencia: { comando: "node ok", codigo_saida: 0, saida: "ok", executado_em: "01/12/26 14:00" } },
    { texto: "so texto", teste: "nao se aplica: nota", evidencia: { comando: null, saida: "escrito a mao" } },
    { texto: "vazio", teste: "nao se aplica: nada" },
    { texto: "falhou", teste: "nao se aplica: recusa", evidencia: { comando: "node ruim", codigo_saida: 1, saida: "erro" } },
    { texto: "teste de verdade", teste: "src/a.test.ts > faz", evidencia: { comando: "npm test", codigo_saida: 0, saida: "passou" } },
  ];

  it("so o sem evidencia e nao verificado; texto e codigo diferente de zero saem a parte", () => {
    expect(fatosDeCriterioSemTeste("TASK-X", criterios)).toEqual([
      'TASK-X: 1 criterio(s) "nao se aplica" sem evidencia. Criterio sem verificacao reproduzivel e\' criterio NAO VERIFICADO',
      'TASK-X: 1 criterio(s) "nao se aplica" so com evidencia em texto, sem comando executado',
      "TASK-X: criterio \"nao se aplica\" executou com codigo 1: falhou",
    ]);
  });

  it("cada criterio mostra a evidencia gravada, ou diz que nao ha", () => {
    expect(linhasDoCriterioNoDossie(criterios[0]!)).toContain("comando `node ok`, codigo 0");
    expect(linhasDoCriterioNoDossie(criterios[2]!)).toContain("sem evidencia");
  });
});

describe("TASK-RF-112: sugestao de validacao manual pede o comando com --prefix", () => {
  it("o nucleo pede o comando de inicializacao apontando para o worktree", () => {
    const nucleo = readFileSync(join(process.cwd(), ".mentor/nucleo.md"), "utf8");
    expect(nucleo).toContain("npm --prefix <caminho-do-worktree> run dev:lab");
  });
});
