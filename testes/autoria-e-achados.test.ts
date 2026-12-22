/**
 * Quem trabalhou na tarefa se grava sozinho, e o achado se confere na forma inteira. O que se protege aqui: a
 * marca nunca vem de palpite, nada alem de ferramenta, modelo e effort chega ao registro, e formato estranho de
 * outra ferramenta vira "nao sei" em vez de derrubar o comando.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { problemasDosAchados } from "../.mentor/scripts/achados.ts";
import { linhaDeAutoria, marcarAutoria } from "../.mentor/scripts/autoria.ts";
import { porIA } from "../.mentor/scripts/cmd-campo.ts";
import { identificar } from "../.mentor/scripts/quem-roda.ts";
import { describe, expect, it } from "./vitest-local.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ID = "TASK-RF-903";
const REGISTRO = `docs-mentor/tarefas/abertas/${ID}.json`;
const SESSAO = "11111111-2222-3333-4444-555555555555", CONVERSA = "conversa-secreta-9";
const EMAIL = "pessoa@exemplo.test";

const gravar = (pasta: string, rel: string, texto: string) => {
  mkdirSync(dirname(join(pasta, rel)), { recursive: true });
  writeFileSync(join(pasta, rel), texto);
};
const ler = (pasta: string) => JSON.parse(readFileSync(join(pasta, REGISTRO), "utf8"));
const mudar = (pasta: string, fn: (t: any) => void) => { const t = ler(pasta); fn(t); gravar(pasta, REGISTRO, JSON.stringify(t, null, 2)); };
/** O ambiente de quem roda a suite tambem tem marca de IA: sai toda, e cada teste poe a sua. */
const LIMPO = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(AI_AGENT|CLAUDE|CODEX|ANTIGRAVITY|GEMINI|CURSOR)/i.test(k)));
const como = (ia: Record<string, string>) => (pasta: string, ...args: string[]) => {
  const r = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), ...args], { cwd: RAIZ, encoding: "utf8", env: { ...LIMPO, ...ia, MENTOR_RAIZ: pasta } });
  return { status: r.status, saida: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};
const quem = (t: any): string[] => (t.autoria ?? []).map((a: any) => `${a.ia}/${a.modelo}/${a.effort}`);

const resposta = (model: string, effort?: string) => JSON.stringify({ type: "assistant", effort, sessionId: SESSAO, message: { model, content: "segredo da conversa" } });
const registroDoClaude = (casa: string, ...linhas: string[]) => gravar(casa, `projects/pasta-do-projeto/${SESSAO}.jsonl`, linhas.join("\n"));
const claude = (casa: string) => ({ CLAUDECODE: "1", CLAUDE_CODE_SESSION_ID: SESSAO, CLAUDE_CONFIG_DIR: casa, CLAUDE_CODE_USER_EMAIL: EMAIL });
const bancoDoCodex = (casa: string, nome: string, modelo: string | null, effort: string | null) => {
  mkdirSync(casa, { recursive: true });
  const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
  const db = new DatabaseSync(join(casa, nome));
  db.exec("create table threads (id text, title text, model text, reasoning_effort text)");
  for (const [id, m, e] of [["outra", "modelo-errado", "low"], [CONVERSA, modelo, effort]]) db.prepare("insert into threads values (?, 'segredo da conversa', ?, ?)").run(id!, m!, e!);
  db.close();
};
const codex = (casa: string) => ({ CODEX_THREAD_ID: CONVERSA, CODEX_HOME: casa });

const naPasta = (fn: (pasta: string) => void) => () => {
  const pasta = realpathSync(mkdtempSync(join(tmpdir(), "autoria-")));
  try { fn(pasta); } finally { rmSync(pasta, { recursive: true, force: true }); }
};
/** Projeto com a tarefa em execucao e tudo commitado. `ias` fica fora do repositorio. */
const com = (fn: (pasta: string, ias: string, git: (...a: string[]) => string) => void) => naPasta((base) => {
  const pasta = join(base, "projeto"), ias = join(base, "ias");
  mkdirSync(pasta);
  const git = (...args: string[]) => { const r = spawnSync("git", args, { cwd: pasta, encoding: "utf8" }); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim(); };
  git("init", "-q", "-b", "main");
  for (const [k, v] of [["user.name", "t"], ["user.email", "t@t"], ["core.autocrlf", "false"]]) git("config", k!, v!);
  const contexto = JSON.parse(readFileSync(join(RAIZ, ".mentor/esquemas/contexto.json"), "utf8"));
  contexto.gates = { testes: { comando: 'node -e "console.log(1)"' } };
  contexto._meta.versao_do_pacote = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")).version;
  contexto.qualidade = { ...contexto.qualidade, metodo_de_teste: "teste-depois" };
  gravar(pasta, "docs-mentor/contexto.json", JSON.stringify(contexto, null, 2));
  gravar(pasta, REGISTRO, JSON.stringify({
    id: ID, tipo: "RF", titulo: "Somar entregas", estado: "aberta", cerimonia: "Standard", perfil: "completo", fila: "ciclo", fatia_de: null,
    depende_de: [], requisitos: [], origem: "titulo-autossuficiente", esforco: { humano: "P", ia: "P" }, valor: "importante", urgencia: "normal", ordem: null,
    criada_em: "20/12/26 10:00", iniciada_em: null, commit_base: null, validacao: "nao_requer", gates: {}, achados: [], adrs: [], tarefas_geradas: [], divida_tecnica: [],
    plano: {
      muda: ["src/soma.ts: soma"], impacto: "soma", riscos: ["nenhum"], dependencias_novas: [], proporcionalidade: "do tamanho do pedido",
      criterios_aceite: [{ texto: "soma duas", teste: "t1" }, { texto: "soma tres", teste: "t2" }],
      problema_canonico: "sem nome canonico", pedido_original: "somar", solucao_sugerida: null, alternativas_profissionais: [],
      discordancia: { o_que_faria_diferente: "Nada a objetar", o_que_preocupa: "Nada a objetar", o_que_existe_pronto_80_porcento: "Nenhuma conhecida" },
    },
  }, null, 2));
  git("add", "-A"); git("commit", "-q", "-m", "inicio");
  mudar(pasta, (t) => { t.estado = "em-execucao"; t.iniciada_em = "20/12/26 11:00"; t.commit_base = git("rev-parse", "HEAD"); });
  fn(pasta, ias, git);
});
const ACHADO = () => ({ classe: 3, descricao: "consulta sem indice", destino: "descartado", ref: "tabela pequena" } as any);

describe("qual IA trabalhou", () => {
  it("AUT-1: a ferramenta sai da marca que ela poe no comando; sem marca ou com duas, nao ha' palpite", naPasta((casa) => {
    const ia = (env: Record<string, string>) => identificar(env, casa).ia;
    expect(ia({ CLAUDECODE: "1" })).toBe("claude");
    for (const v of ["CODEX_THREAD_ID", "CODEX_SANDBOX", "CODEX_CI"]) expect(ia({ [v]: "x" })).toBe("codex");
    expect(ia({ ANTIGRAVITY_AGENT: "1" })).toBe("antigravity");
    expect(ia({ GEMINI_CLI: "1" })).toBe("gemini");
    expect(ia({ CURSOR_AGENT: "1" })).toBe("cursor");
    expect(ia({ CURSOR_TRACE_ID: "x", TERM_PROGRAM: "vscode" })).toBe("nao-identificada"); // terminal do humano na IDE
    expect(ia({ AI_AGENT: "Cline_1-2_agent" })).toBe("cline");
    expect(ia({ AI_AGENT: "claude-code_2_agent", CLAUDECODE: "1" })).toBe("claude");
    expect(ia({ AI_AGENT: "<x>|y" })).toBe("nao-identificada");
    registroDoClaude(casa, resposta("claude-opus-5-6", "high"));
    expect(identificar({ ...claude(casa), CODEX_CI: "1" }, casa)).toEqual({ ia: "claude+codex", modelo: null, effort: null });
  }));

  it("AUT-2: no Claude Code vale a ultima resposta de verdade do registro desta sessao", naPasta((casa) => {
    const lido = () => identificar(claude(casa), casa);
    expect(lido()).toEqual({ ia: "claude", modelo: null, effort: null }); // sem registro nenhum
    expect(identificar({ ...claude(casa), CLAUDE_EFFORT: "low" }, casa).effort).toBe("low");
    registroDoClaude(casa, resposta("claude-haiku-5-5", "low"), resposta("claude-opus-5-6", "xhigh"), resposta("<synthetic>"),
      JSON.stringify({ type: "user", respondeA: "assistant", message: { model: "nao-e-resposta" } }), '{"type":"assistant","message":{"mod');
    expect(lido()).toEqual({ ia: "claude", modelo: "claude-opus-5-6", effort: "xhigh" });
    // A saida de um comando grande empurra a resposta para longe do fim do arquivo.
    registroDoClaude(casa, resposta("claude-haiku-5-5", "low"), resposta("claude-opus-5-6", "xhigh"), JSON.stringify({ type: "user", saida: "x".repeat(700_000) }));
    expect(lido().modelo).toBe("claude-opus-5-6");
    gravar(casa, "projects/fora.jsonl", resposta("de-outro-lugar"));
    expect(identificar({ ...claude(casa), CLAUDE_CODE_SESSION_ID: "../fora" }, casa).modelo).toBe(null);
  }));

  it("AUT-3: no Codex vale a linha desta conversa, no banco mais novo; banco estranho vira 'nao sei'", naPasta((casa) => {
    expect(identificar(codex(casa), casa)).toEqual({ ia: "codex", modelo: null, effort: null });
    bancoDoCodex(casa, "state_9.sqlite", "gpt-velho", "low");
    bancoDoCodex(casa, "state_10.sqlite", "gpt-6.1-sol", "high");
    expect(identificar(codex(casa), casa)).toEqual({ ia: "codex", modelo: "gpt-6.1-sol", effort: "high" });
    expect(identificar({ ...codex(casa), CODEX_THREAD_ID: "nao-existe" }, casa).modelo).toBe(null);
    gravar(casa, "state_11.sqlite", "isto nao e' um banco");
    const avisar = process.emitWarning;
    expect(identificar(codex(casa), casa)).toEqual({ ia: "codex", modelo: null, effort: null });
    expect(process.emitWarning === avisar).toBe(true); // calou so' durante a leitura, mesmo quando ela falha
  }));

  it("AUT-4: a mesma IA estende o periodo; trocar ferramenta, modelo ou effort abre outro, na ordem", () => {
    const t = { achados: [] } as any;
    const q = (ia: string, modelo: string | null, effort: string | null) => ({ ia, modelo, effort });
    expect(marcarAutoria(t, q("claude", null, null), "1")).toBe(true);
    expect(marcarAutoria(t, q("claude", "opus", "high"), "2")).toBe(false); // so' agora se soube o modelo
    expect(marcarAutoria(t, q("claude", null, null), "3")).toBe(false);
    expect(t.autoria).toEqual([{ ia: "claude", modelo: "opus", effort: "high", de: "1", ate: "3" }]);
    expect(marcarAutoria(t, q("claude", "opus", "low"), "4")).toBe(true);
    expect(marcarAutoria(t, q("claude", "sonnet", "low"), "5")).toBe(true);
    expect(marcarAutoria(t, q("codex", "sonnet", "low"), "6")).toBe(true);
    expect(quem(t)).toEqual(["claude/opus/high", "claude/opus/low", "claude/sonnet/low", "codex/sonnet/low"]);
    marcarAutoria(t, q("claude", "opus", "high"), "7");
    expect(linhaDeAutoria(t.autoria)).toBe("Trabalharam aqui: (+1 antes) claude (opus, low) de 4 a 4 → claude (sonnet, low) de 5 a 5 → codex (sonnet, low) de 6 a 6 → claude (opus, high) de 7 a 7");
    expect(linhaDeAutoria(undefined)).toBe(null);
  });

  it("AUT-5: os comandos do dia a dia gravam sozinhos, a passagem mostra, e nada alem dos tres campos vaza", com((pasta, ias) => {
    registroDoClaude(ias, resposta("claude-opus-5-6", "xhigh"));
    bancoDoCodex(join(ias, "codex"), "state_5.sqlite", "gpt-6.1-sol", "high");
    const umaIA = como(claude(ias)), outraIA = como(codex(join(ias, "codex")));
    const r = umaIA(pasta, "task", "criterio", ID, "0", "--saida", "ok");
    expect(r.saida.includes("task ia")).toBe(false); // ja' sabe o modelo: nao pergunta
    expect(quem(ler(pasta))).toEqual(["claude/claude-opus-5-6/xhigh"]);
    const g = outraIA(pasta, "task", "gate", ID, "testes");
    expect(g.saida.includes("ExperimentalWarning")).toBe(false);
    expect(quem(ler(pasta))).toEqual(["claude/claude-opus-5-6/xhigh", "codex/gpt-6.1-sol/high"]);
    umaIA(pasta, "task", "autorizar", ID, "executar", "--frase", "pode comecar");
    outraIA(pasta, "task", "proximo", ID, "somar tres");
    expect(ler(pasta).autoria.length).toBe(4);
    expect(umaIA(pasta, "passagem", ID).saida).toContain("claude (claude-opus-5-6, xhigh) de ");
    expect(ler(pasta).autoria.length).toBe(4); // so' olhar nao e' trabalhar

    expect(outraIA(pasta, "task", "finalizar", ID).status).toBe(1);
    const recusas = readFileSync(join(pasta, "docs-mentor/tarefas/recusas.jsonl"), "utf8");
    expect(JSON.parse(recusas.trim().split("\n").at(-1)!).por).toEqual({ ia: "codex", modelo: "gpt-6.1-sol", effort: "high" });
    for (const segredo of [EMAIL, SESSAO, CONVERSA, "segredo"]) expect((JSON.stringify(ler(pasta)) + recusas).includes(segredo)).toBe(false);
  }));

  it("AUT-6: o que nao da' para ler se pede uma vez, e a resposta fica marcada como declarada", com((pasta, ias) => {
    const antigravity = como({ ANTIGRAVITY_AGENT: "1" });
    expect(antigravity(pasta, "task", "criterio", ID, "0", "--saida", "ok").saida).toContain(`task ia ${ID} --modelo`);
    expect(antigravity(pasta, "task", "criterio", ID, "1", "--saida", "ok").saida.includes("task ia")).toBe(false);
    for (const args of [[], ["--modelo"], ["--modelo", "a|b"]]) expect(antigravity(pasta, "task", "ia", ID, ...args).status).toBe(1);
    expect(antigravity(pasta, "task", "ia", ID, "--modelo", "gemini-3-pro", "--effort", "high", "--ferramenta", "outra").status).toBe(0);
    antigravity(pasta, "task", "proximo", ID, "somar tres");
    expect(quem(ler(pasta))).toEqual(["antigravity/gemini-3-pro/high"]); // a ferramenta lida vale mais que a declarada
    expect(ler(pasta).autoria[0].declarado).toEqual(["modelo", "effort"]);

    registroDoClaude(ias, resposta("claude-opus-5-6", "xhigh"));
    expect(como(claude(ias))(pasta, "task", "ia", ID, "--modelo", "outro-modelo").saida).toContain("Vale o que foi lido");
    expect(ler(pasta).autoria.at(-1)).toEqual({ ...ler(pasta).autoria.at(-1), modelo: "claude-opus-5-6", effort: "xhigh" });
    expect("declarado" in ler(pasta).autoria.at(-1)).toBe(false);

    const semMarca = como({});
    expect(semMarca(pasta, "task", "proximo", ID, "algo").saida).toContain("--ferramenta <nome>");
    semMarca(pasta, "task", "ia", ID, "--ferramenta", "Aider", "--modelo", "m1");
    expect(semMarca(pasta, "task", "proximo", ID, "outro").saida.includes("task ia")).toBe(false); // ja' respondeu
    expect(quem(ler(pasta)).slice(2)).toEqual(["aider/m1/null"]); // corrige o periodo sem nome, nao abre outro
    expect(ler(pasta).autoria.at(-1).declarado).toEqual(["ia", "modelo"]);
    antigravity(pasta, "task", "proximo", ID, "outro");
    antigravity(pasta, "task", "ia", ID, "--modelo", "gemini-3-pro");
    semMarca(pasta, "task", "proximo", ID, "outro"); // declarou so' o modelo: a ferramenta era lida, e quem veio depois e' outro
    expect(quem(ler(pasta)).slice(3)).toEqual(["antigravity/gemini-3-pro/null", "nao-identificada/null/null"]);
    mudar(pasta, (t) => { t.estado = "cancelada"; });
    expect(semMarca(pasta, "task", "ia", ID, "--modelo", "m2").status).toBe(1);
  }));

  it("AUT-7: a pausa grava quem pausou sem sujar a pasta antes da conferencia", com((pasta, ias, git) => {
    registroDoClaude(ias, resposta("claude-opus-5-6", "xhigh"));
    git("add", "-A"); git("commit", "-q", "-m", "em execucao");
    const r = como(claude(ias))(pasta, "task", "pausar", ID, "--motivo", "tokens acabaram");
    if (r.status !== 0) throw new Error(r.saida);
    expect(ler(pasta).estado).toBe("pausada");
    expect(quem(ler(pasta))).toEqual(["claude/claude-opus-5-6/xhigh"]);
  }));

  it("AUT-9: iniciar, revisar, retomar e finalizar tambem gravam, e a tarefa fechada guarda a historia inteira", com((pasta, ias, git) => {
    registroDoClaude(ias, resposta("claude-opus-5-6", "xhigh"));
    const claudeAqui = como(claude(ias)), gemini = como({ GEMINI_CLI: "1" }), cursor = como({ CURSOR_AGENT: "1" });
    const certo = (r: { status: number | null; saida: string }) => { if (r.status !== 0) throw new Error(r.saida); return r.saida; };
    mudar(pasta, (t) => { t.estado = "aberta"; t.iniciada_em = null; t.commit_base = null; t.achados = [{ texto: "solto" }]; });
    git("add", "-A"); git("commit", "-q", "-m", "plano"); git("switch", "-q", "-c", "task/soma");
    const inicio = certo(gemini(pasta, "task", "iniciar", ID));
    expect(inicio).toContain(`task ia ${ID} --modelo`);
    expect(inicio).toContain("problema(s) nos achados");
    expect(quem(ler(pasta))).toEqual(["gemini/null/null"]);
    mudar(pasta, (t) => { t.achados = [ACHADO()]; });
    gravar(pasta, "src/soma.ts", "export const soma = 1\n");
    git("add", "-A"); git("commit", "-q", "-m", "soma");
    gravar(ias, "revisao.json", JSON.stringify({ achados: [] }));
    certo(claudeAqui(pasta, "task", "revisar", ID, "--registrar", join(ias, "revisao.json")));
    expect(quem(ler(pasta)).at(-1)).toBe("claude/claude-opus-5-6/xhigh");
    certo(claudeAqui(pasta, "task", "pausar", ID, "--motivo", "tokens acabaram", "--commit"));
    expect(certo(cursor(pasta, "task", "retomar", ID))).toContain(`task ia ${ID} --modelo`);
    expect(quem(ler(pasta)).at(-1)).toBe("cursor/null/null");
    for (const i of ["0", "1"]) certo(cursor(pasta, "task", "criterio", ID, i, "--saida", "ok"));
    certo(cursor(pasta, "task", "gate", ID, "testes"));
    gravar(pasta, `docs-mentor/tarefas/abertas/${ID}.md`, "# Somar\n\n## Desfecho\n\nSomou duas e tres entregas, conferido na tela.\n");
    certo(claudeAqui(pasta, "task", "finalizar", ID, "--validacao-dispensada"));
    const pastaFechada = join(pasta, "docs-mentor/tarefas/concluidas");
    const fechada = JSON.parse(readFileSync(join(pastaFechada, readdirSync(pastaFechada).find((n) => n.endsWith(`${ID}.json`))!), "utf8"));
    expect(quem(fechada)).toEqual(["gemini/null/null", "claude/claude-opus-5-6/xhigh", "cursor/null/null", "claude/claude-opus-5-6/xhigh"]);
  }));

  it("AUT-8: o relatorio de campo conta tarefas e recusas por IA, sem inventar o que e' de antes", () => {
    const a = { ia: "claude", modelo: "opus", effort: "high" }, b = { ia: "codex", modelo: null, effort: null };
    const p = (q: any) => ({ ...q, de: "1", ate: "2" });
    expect(porIA([{} as any], [])).toEqual(["Nenhuma tarefa com autoria gravada: ela comeca na 0.20.0."]);
    const s = porIA([{ autoria: [p(a), p(b), p(a)] }, { autoria: [p(a)] }, {}] as any, [{ por: a }, { por: a }, {}] as any).join("\n");
    expect(s).toContain("| claude | opus | high | 2 | 2 |");
    expect(s).toContain("| codex | - | - | 1 | 0 |");
    expect(s).toContain("1 de 2 tarefa(s) passaram por mais de uma ferramenta");
  });
});

describe("forma do achado", () => {
  it("ACH-1: classe, descricao, destino e ref sao cobrados, e a mensagem diz onde o texto foi parar", () => {
    const p = (...achados: any[]) => problemasDosAchados({ achados } as any);
    expect(p(ACHADO())).toEqual([]);
    expect(p()).toEqual([]);
    for (const classe of [undefined, "3", 0, 6, 2.5, "toString"]) expect(p({ ...ACHADO(), classe })[0]).toContain('achado[0] sem "classe"');
    expect(p({ ...ACHADO(), descricao: " " })).toEqual(['achado[0] sem "descricao"']);
    expect(p({ ...ACHADO(), descricao: undefined, texto: "x" })).toEqual(['achado[0] sem "descricao": o texto esta em "texto"']);
    expect(p({ ...ACHADO(), destino: "corrigir" })[0]).toContain("destino invalido");
    expect(p({ ...ACHADO(), ref: 7 })[0]).toContain('sem "ref"');
    expect(p(ACHADO(), null, "solto").length).toBe(8); // item que nem objeto e' nao derruba o comando
  });

  it("ACH-2: o achado torto avisa durante o trabalho e barra o fechamento", com((pasta) => {
    const m = como({ CLAUDECODE: "1" });
    expect(m(pasta, "passagem", ID).saida.includes("ACHADOS")).toBe(false);
    mudar(pasta, (t) => { t.achados = [{ texto: "consulta sem indice", destino: "tarefa", ref: "TASK-RNF-004" }]; });
    for (const args of [["passagem", ID], ["task", "criterio", ID, "0", "--saida", "ok"], ["task", "gate", ID, "testes"]]) {
      const r = m(pasta, ...args);
      expect(r.status).toBe(0);
      expect(r.saida).toContain("2 problema(s) nos achados, que barram o fechamento");
    }
    const r = m(pasta, "task", "finalizar", ID);
    expect(r.status).toBe(1);
    expect(r.saida).toContain('achado[0] sem "classe"');
    expect(r.saida).toContain('o texto esta em "texto"');
  }));

  it("ACH-3: task achado grava na forma certa em tarefa aberta, e recusa a errada sem gravar", com((pasta) => {
    const m = como({ CLAUDECODE: "1" });
    const certo = ["--classe", "3", "--descricao", "consulta sem indice", "--destino", "tarefa", "--ref", "TASK-RNF-004"];
    for (const tira of [0, 2, 4, 6]) {
      const r = m(pasta, "task", "achado", ID, ...certo.filter((_, i) => i !== tira && i !== tira + 1));
      expect(r.status).toBe(1);
      expect(r.saida).toContain("Achado nao gravado");
    }
    expect(m(pasta, "task", "achado", ID, ...certo.slice(0, 7)).status).toBe(1); // --ref sem valor
    expect(ler(pasta).achados).toEqual([]);
    mudar(pasta, (t) => { t.estado = "aberta"; t.achados = [ACHADO()]; });
    expect(m(pasta, "task", "achado", ID, ...certo).saida).toContain("achado[1] gravado");
    expect(ler(pasta).achados).toEqual([ACHADO(), { classe: 3, descricao: "consulta sem indice", destino: "tarefa", ref: "TASK-RNF-004" }]);
    mudar(pasta, (t) => { t.estado = "cancelada"; });
    expect(m(pasta, "task", "achado", ID, ...certo).status).toBe(1);
  }));
});
