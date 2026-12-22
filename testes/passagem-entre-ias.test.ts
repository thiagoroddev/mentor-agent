/**
 * Troca de IA no meio da tarefa. Quem sai pode cair sem pausar nem commitar (caso real: TASK-RF-085 do
 * eu-roteirizo, parada com 3% de tokens), entao quem chega le' tudo do disco e do git. O comando roda de
 * verdade, com pasta principal, worktree e posse: o que importa e' o que a proxima IA ve na tela.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "./vitest-local.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ID = "TASK-RF-901";
const RAMO = `task/${ID}`;
const REGISTRO = `docs-mentor/tarefas/abertas/${ID}.json`;

const git = (cwd: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const gravar = (pasta: string, rel: string, texto: string) => {
  mkdirSync(dirname(join(pasta, rel)), { recursive: true });
  writeFileSync(join(pasta, rel), texto);
};
const mentor = (pasta: string, ...args: string[]) => {
  const r = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), ...args], { cwd: RAIZ, encoding: "utf8", env: { ...process.env, MENTOR_RAIZ: pasta } });
  return { status: r.status, saida: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};
const passagem = (pasta: string, ...args: string[]) => mentor(pasta, "passagem", ...args).saida;
const lerTarefa = (pasta: string) => JSON.parse(readFileSync(join(pasta, REGISTRO), "utf8"));
const mudarTarefa = (pasta: string, fn: (t: any) => void) => {
  const t = lerTarefa(pasta);
  fn(t);
  gravar(pasta, REGISTRO, JSON.stringify(t, null, 2));
};
/** So' plano completo recebe a aprovacao gravada (plano-no-portao.test.ts). */
const completarPlano = (pasta: string) => mudarTarefa(pasta, (t) => {
  t.plano.criterios_aceite[0] = { texto: "abre sem entregas", teste: "t0", evidencia: { comando: null, codigo_saida: 0, saida: "ok", executado_em: "20/12/26 12:00" } };
  t.plano.discordancia = { o_que_faria_diferente: "Nada a objetar", o_que_preocupa: "Nada a objetar", o_que_existe_pronto_80_porcento: "Nenhuma" };
});
const commit = (pasta: string, msg: string) => { git(pasta, "add", "-A"); git(pasta, "commit", "-q", "-m", msg); };
const linha = (saida: string, inicio: string) => saida.split("\n").find((l) => l.trim().startsWith(inicio)) ?? "";

/** Pasta principal com a tarefa so' aberta, e worktree onde ela esta em execucao, com posse, sem nada commitado. */
const cenario = () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "passagem-")));
  git(base, "init", "-q", "--bare", "-b", "main", join(base, "remoto.git"));
  const principal = join(base, "principal");
  git(base, "clone", "-q", join(base, "remoto.git"), principal);
  for (const [k, v] of [["user.name", "t"], ["user.email", "t@t"], ["core.autocrlf", "false"]]) git(principal, "config", k!, v!);
  const contexto = JSON.parse(readFileSync(join(RAIZ, ".mentor/esquemas/contexto.json"), "utf8"));
  contexto.gates = { testes: { comando: 'node -e "console.log(1)"' } };
  contexto._meta.versao_do_pacote = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")).version;
  contexto.versionamento = { ...contexto.versionamento, ramo_principal: "main", worktree_por_tarefa: true };
  gravar(principal, "docs-mentor/contexto.json", JSON.stringify(contexto, null, 2));
  gravar(principal, "src/tela.ts", "export const tela = 1\n");
  gravar(principal, REGISTRO, JSON.stringify({
    id: ID, tipo: "RF", titulo: "Somar entregas", estado: "aberta", cerimonia: "Standard", fila: "ciclo", fatia_de: null,
    depende_de: [], requisitos: [], origem: "titulo-autossuficiente", esforco: { humano: "P", ia: "P" }, valor: "importante", urgencia: "normal",
    ordem: null, criada_em: "20/12/26 10:00", iniciada_em: null, commit_base: null, gates: {}, achados: [], adrs: [], tarefas_geradas: [], divida_tecnica: [],
    plano: {
      muda: ["src/soma.ts: soma", "src/tela.ts: mostra"], impacto: null, riscos: [], dependencias_novas: [], proporcionalidade: null,
      criterios_aceite: [{ texto: "PREENCHER: criterio", teste: "" }, { texto: "soma duas entregas", teste: "t1" }, { texto: "mostra na tela", teste: "t2" }],
      habilidades: { execucao: [{ nome: "react-enxuto", motivo: "tela" }] },
    },
  }, null, 2));
  commit(principal, "inicio");
  git(principal, "push", "-q", "origin", "main");
  const pasta = join(base, "wt");
  git(principal, "worktree", "add", "-q", pasta, "-b", RAMO, "main");
  mudarTarefa(pasta, (t) => { t.estado = "em-execucao"; t.iniciada_em = "20/12/26 11:00"; t.commit_base = git(pasta, "rev-parse", "HEAD"); });
  mentor(pasta, "posse", "migrar");
  return { base, principal, pasta, limpar: () => rmSync(base, { recursive: true, force: true }) };
};
const com = (fn: (c: ReturnType<typeof cenario>) => void) => () => {
  const c = cenario();
  try { fn(c); } finally { c.limpar(); }
};

describe("passagem entre IAs", () => {
  it("PAS-1: a IA caiu sem pausar nem commitar, e a passagem mostra onde parou", com(({ pasta }) => {
    gravar(pasta, "src/soma.ts", "export const soma =");
    gravar(pasta, "solto.ts", "x\n");
    const s = passagem(pasta);
    expect(linha(s, "SEM COMMIT")).toContain("2 arquivo(s)");
    expect(linha(s, "SEM COMMIT")).toContain("src/soma.ts");
    expect(linha(s, "ATENÇÃO")).toContain("outra IA parou");
    expect(linha(s, "executar o plano")).toContain("NÃO GRAVADA");
    expect(linha(s, "PLANO")).toContain("1 de 2 itens");
    expect(linha(s, "PLANO")).toContain("src/tela.ts");
    expect(linha(s, "Fora do plano")).toContain("solto.ts");
    expect(linha(s, "CRITÉRIOS")).toContain("0 de 2");
    expect(linha(s, "[1]")).toContain("soma duas entregas"); // o indice e' o do plano, com o PREENCHER na posicao 0
    expect(linha(s, "GATES")).toContain("testes não rodado");
    expect(linha(s, "PARA CODAR IGUAL")).toContain("react-enxuto");
    expect(linha(s, "PRÓXIMO PASSO")).toContain("deduzido");
    expect(linha(s, "PRÓXIMO PASSO")).toContain("confirmar com o humano");
  }));

  it("PAS-2: da pasta principal, a tarefa que nunca foi commitada aparece com a pasta dela", com(({ principal }) => {
    const s = passagem(principal);
    expect(s).toContain("Nenhuma tarefa em andamento nesta pasta");
    expect(linha(s, `- ${ID}`)).toContain("wt");
    expect(passagem(principal, ID)).toContain("wt");
    const r = mentor(principal, "task", "retomar", ID);
    expect(r.status).toBe(1);
    expect(r.saida).toContain(`passagem ${ID}`);
  }));

  it("PAS-3: a aprovacao do plano passa com a frase do humano, e avisa se o plano mudou depois", com(({ pasta }) => {
    expect(mentor(pasta, "task", "criterio", ID, "1", "--saida", "ok").saida).toContain(`task autorizar ${ID} executar`);
    completarPlano(pasta);
    expect(mentor(pasta, "task", "autorizar", ID, "executar", "--frase", "pode começar").status).toBe(0);
    const lembrete = mentor(pasta, "task", "criterio", ID, "2", "--saida", "ok", "--proximo", "ligar a soma na tela").saida;
    expect(lembrete.includes("task autorizar")).toBe(false);
    let s = passagem(pasta);
    expect(linha(s, "executar o plano")).toContain('"pode começar"');
    expect(linha(s, "executar o plano").includes("MUDOU")).toBe(false); // evidencia nova nao e' plano novo
    expect(linha(s, "CRITÉRIOS")).toContain("3 de 3");
    expect(linha(s, "PRÓXIMO PASSO, gravado")).toContain("ligar a soma na tela");
    mudarTarefa(pasta, (t) => t.plano.muda.push("src/outra.ts: surpresa"));
    s = passagem(pasta);
    expect(linha(s, "executar o plano")).toContain("O PLANO MUDOU DEPOIS");
  }));

  it("PAS-4: autorizacao de fechar e gate valem para o codigo que existia, nao para o de agora", com(({ pasta }) => {
    gravar(pasta, "src/soma.ts", "export const soma = 1\n");
    mentor(pasta, "task", "gate", ID, "testes");
    mentor(pasta, "task", "autorizar", ID, "finalizar", "--frase", "pode fechar");
    gravar(pasta, "docs-mentor/rascunhos/nota.md", "documento nao e' codigo\n");
    let s = passagem(pasta);
    expect(linha(s, "fechar e commitar")).toContain('"pode fechar"');
    expect(linha(s, "fechar e commitar").includes("MUDOU")).toBe(false);
    expect(linha(s, "GATES")).toContain("testes APROVADO");
    expect(linha(s, "enviar (push)")).toContain("não");
    gravar(pasta, "src/soma.ts", "export const soma = 2\n");
    s = passagem(pasta);
    expect(linha(s, "fechar e commitar")).toContain("O CÓDIGO MUDOU DEPOIS (src/soma.ts)");
    expect(linha(s, "GATES")).toContain("testes VENCIDO");
  }));

  it("PAS-5: autorizacao sem a frase do humano, de portao inventado ou em tarefa fechada e' recusada", com(({ pasta }) => {
    for (const args of [["executar"], ["executar", "--frase"], ["tudo", "--frase", "vai"], ["push", "--frase", "x".repeat(401)]]) {
      expect(mentor(pasta, "task", "autorizar", ID, ...args).status).toBe(1);
    }
    expect(lerTarefa(pasta).autorizacoes).toBe(undefined);
    mudarTarefa(pasta, (t) => { t.estado = "cancelada"; });
    expect(mentor(pasta, "task", "autorizar", ID, "push", "--frase", "pode enviar").status).toBe(1);
    expect(mentor(pasta, "task", "proximo", ID, "algo").status).toBe(1);
  }));

  it("PAS-6: retomar onde a outra IA caiu mostra a passagem e nao mexe no registro", com(({ pasta }) => {
    const antes = readFileSync(join(pasta, REGISTRO), "utf8");
    const r = mentor(pasta, "task", "retomar", ID);
    expect(r.status).toBe(0);
    expect(r.saida).toContain("ja esta em execucao nesta pasta");
    expect(r.saida).toContain("AUTORIZAÇÕES");
    expect(readFileSync(join(pasta, REGISTRO), "utf8")).toBe(antes);
  }));

  it("PAS-7: tarefa sem dono e' assumida; copia velha de merge e' recusada e aponta a pasta certa", com(({ base, principal, pasta }) => {
    commit(pasta, `wip(${ID}): a`);
    const velha = join(base, "velha");
    git(principal, "worktree", "add", "-q", velha, "-b", "outro", RAMO);
    mudarTarefa(pasta, (t) => { t.titulo = "Somar entregas do dia"; });
    commit(pasta, `wip(${ID}): b`);
    expect(mentor(velha, "task", "retomar", ID).saida).toContain("ja tem dono");
    mentor(pasta, "posse", "liberar", ID, "--motivo", "teste");
    expect(linha(passagem(pasta), "PARA CONTINUAR")).toContain("sem dono");

    const recusa = mentor(velha, "task", "retomar", ID);
    expect(recusa.status).toBe(1);
    expect(recusa.saida).toContain(`em ${RAMO}, que tem versao mais nova`);
    expect(linha(passagem(velha), `${ID} está`)).toContain("wt");

    const assumida = mentor(pasta, "task", "retomar", ID);
    expect(assumida.saida).toContain("assumida nesta pasta");
    expect(assumida.status).toBe(0);
    expect(linha(mentor(pasta, "posse").saida, ID)).toContain("wt");
  }));

  it("PAS-8: pasta da outra IA apagada, a recusa diz como liberar", com(({ base, principal, pasta }) => {
    commit(pasta, `wip(${ID}): a`);
    git(principal, "worktree", "remove", "--force", pasta);
    const nova = join(base, "nova");
    git(principal, "worktree", "add", "-q", nova, RAMO);
    const recusa = mentor(nova, "task", "retomar", ID);
    expect(recusa.status).toBe(1);
    expect(recusa.saida).toContain(`posse liberar ${ID}`);
    mentor(nova, "posse", "liberar", ID, "--motivo", "pasta apagada");
    expect(mentor(nova, "task", "retomar", ID).status).toBe(0);
  }));

  it("PAS-9: a pausa leva o proximo passo no commit, e a pasta principal ve o motivo", com(({ principal, pasta }) => {
    gravar(pasta, "src/soma.ts", "export const soma = 1\n");
    const r = mentor(pasta, "task", "pausar", ID, "--motivo", "tokens acabaram", "--proximo", "criar a tela", "--commit");
    expect(r.saida).toContain("pausada com sucesso");
    expect(JSON.parse(git(pasta, "show", `HEAD:${REGISTRO}`)).proximo_passo.texto).toBe("criar a tela");
    const s = passagem(pasta);
    expect(linha(s, "Estado")).toContain("tokens acabaram");
    expect(linha(s, "PARA CONTINUAR")).toContain(`task retomar ${ID}`);
    expect(linha(passagem(principal), `- ${ID}`)).toContain("tokens acabaram");
  }));

  it("PAS-10: o doctor aponta a passagem quando ha tarefa em execucao nesta pasta, e so' nela", com(({ principal, pasta }) => {
    expect(mentor(pasta, "doctor").saida).toContain("node mentor.mjs passagem");
    commit(pasta, `wip(${ID}): a`);
    git(principal, "merge", "-q", "--ff-only", RAMO); // o "em-execucao" chega na principal sem a posse
    expect(lerTarefa(principal).estado).toBe("em-execucao");
    expect(mentor(principal, "doctor").saida.includes("node mentor.mjs passagem")).toBe(false);
  }));

  it("PAS-11: a tarefa que so' mudou de fila na main continua sendo desta pasta; concluida la', nao", com(({ principal, pasta }) => {
    mentor(pasta, "task", "pausar", ID, "--motivo", "tokens acabaram", "--commit"); // pausada nao tem posse
    mudarTarefa(principal, (t) => { t.ordem = 1; });
    commit(principal, "chore(light): fila");
    expect(linha(passagem(pasta), "Estado")).toContain("tokens acabaram");
    git(principal, "checkout", "-q", "-b", "quebrado");
    gravar(principal, REGISTRO, "<<<<<<< HEAD\n{");
    commit(principal, "conflito commitado");
    git(principal, "checkout", "-q", "main");
    expect(linha(passagem(pasta), "Estado")).toContain("tokens acabaram");
    mudarTarefa(principal, (t) => { t.estado = "concluida"; });
    mkdirSync(join(principal, "docs-mentor/tarefas/concluidas"), { recursive: true });
    git(principal, "mv", REGISTRO, `docs-mentor/tarefas/concluidas/2026-12-22--10h00--${ID}.json`);
    commit(principal, `feat(${ID}): fecha`);
    git(principal, "branch", "herdeiro"); // ramo que so' herdou da main nao leva a culpa
    const s = passagem(pasta);
    expect(s).toContain("concluída em main");
    expect(s.includes("PARA CONTINUAR")).toBe(false);
    // Caso real: TASK-RF-085, pausada no ramo e cancelada na main. Continuar seria refazer o que o humano cancelou.
    const fechada = `docs-mentor/tarefas/concluidas/2026-12-22--10h00--${ID}`;
    git(principal, "mv", `${fechada}.json`, `${fechada}--CANCELADA.json`);
    gravar(principal, `${fechada}--CANCELADA.json`, JSON.stringify({ id: ID, estado: "cancelada" }));
    commit(principal, `docs(${ID}): cancela`);
    expect(passagem(pasta)).toContain("CANCELADA em main");
    expect(passagem(pasta, ID)).toContain("Não há o que continuar");
  }));

  it("PAS-12: na pasta principal, tarefa em execucao sem dono ocupa uma linha, nao a passagem inteira", com(({ principal, pasta }) => {
    mentor(pasta, "posse", "liberar", ID, "--motivo", "teste");
    commit(pasta, `wip(${ID}): a`);
    git(principal, "merge", "-q", "--ff-only", RAMO);
    const s = passagem(principal);
    expect(linha(s, `${ID} · Somar`)).toContain("sem pasta nem dono");
    expect(s.includes("AUTORIZAÇÕES")).toBe(false);
    expect(passagem(principal, ID)).toContain("AUTORIZAÇÕES");
  }));
});
