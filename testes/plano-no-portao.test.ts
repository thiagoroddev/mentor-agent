/**
 * O plano e' conferido quando se apresenta, nao quando se fecha. Em campo, um terco dos impedimentos do
 * `finalizar` era campo do plano, descoberto com o codigo pronto. O que se protege aqui: a conferencia nunca
 * cobra menos nem mais que o fechamento, e a aprovacao do humano so' se grava sobre plano completo.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "./vitest-local.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ID = "TASK-RF-902";
const REGISTRO = `docs-mentor/tarefas/abertas/${ID}.json`;

const gravar = (pasta: string, rel: string, texto: string) => {
  mkdirSync(dirname(join(pasta, rel)), { recursive: true });
  writeFileSync(join(pasta, rel), texto);
};
const mentor = (pasta: string, ...args: string[]) => {
  const r = spawnSync(process.execPath, [join(RAIZ, "mentor.mjs"), ...args], { cwd: RAIZ, encoding: "utf8", env: { ...process.env, MENTOR_RAIZ: pasta } });
  return { status: r.status, saida: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};
const conferir = (pasta: string) => mentor(pasta, "plano", "conferir", ID);
const ler = (pasta: string, rel = REGISTRO) => JSON.parse(readFileSync(join(pasta, rel), "utf8"));
const mudar = (pasta: string, fn: (t: any) => void, rel = REGISTRO) => { const t = ler(pasta, rel); fn(t); gravar(pasta, rel, JSON.stringify(t, null, 2)); };
/** Itens da lista logo abaixo da linha que contem o titulo. */
const itens = (saida: string, titulo: string): string[] => {
  const l = saida.split("\n");
  const i = l.findIndex((x) => x.includes(titulo));
  const resto = i < 0 ? [] : l.slice(i + 1);
  const fim = resto.findIndex((x) => !x.startsWith("  - "));
  return (fim < 0 ? resto : resto.slice(0, fim)).map((x) => x.slice(4).trim());
};
const FALTAS = "que barram o fechamento", DEPOIS = "Ainda nao existe";

const PLANO = () => ({
  muda: ["src/soma.ts: soma"], impacto: "soma", riscos: ["nenhum"], dependencias_novas: [], proporcionalidade: "do tamanho do pedido",
  criterios_aceite: [{ texto: "soma duas entregas", teste: "testes/soma.test.ts > soma" }],
  problema_canonico: "sem nome canonico", pedido_original: "somar as entregas", solucao_sugerida: null, alternativas_profissionais: [],
  discordancia: { o_que_faria_diferente: "Nada a objetar", o_que_preocupa: "Nada a objetar", o_que_existe_pronto_80_porcento: "Nenhuma conhecida" },
} as any);

const com = (fn: (pasta: string) => void) => () => {
  const pasta = realpathSync(mkdtempSync(join(tmpdir(), "plano-")));
  try {
    const git = (...args: string[]) => { const r = spawnSync("git", args, { cwd: pasta, encoding: "utf8" }); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim(); };
    git("init", "-q", "-b", "main");
    for (const [k, v] of [["user.name", "t"], ["user.email", "t@t"], ["core.autocrlf", "false"]]) git("config", k!, v!);
    const contexto = JSON.parse(readFileSync(join(RAIZ, ".mentor/esquemas/contexto.json"), "utf8"));
    contexto.gates = { testes: { comando: 'node -e "process.exit(require(\'fs\').existsSync(\'verde\')?0:1)"' } };
    contexto._meta.versao_do_pacote = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")).version;
    contexto.qualidade = { ...contexto.qualidade, metodo_de_teste: "teste-depois" };
    gravar(pasta, "docs-mentor/contexto.json", JSON.stringify(contexto, null, 2));
    gravar(pasta, REGISTRO, JSON.stringify({
      id: ID, tipo: "RF", titulo: "Somar entregas", estado: "aberta", cerimonia: "Standard", perfil: "completo", fila: "ciclo", fatia_de: null,
      depende_de: [], requisitos: [], origem: "titulo-autossuficiente", esforco: { humano: "P", ia: "P" }, valor: "importante", urgencia: "normal", ordem: null,
      criada_em: "20/12/26 10:00", iniciada_em: null, commit_base: null, validacao: "nao_requer", gates: {}, achados: [], adrs: [], tarefas_geradas: [], divida_tecnica: [], plano: PLANO(),
    }, null, 2));
    git("add", "-A"); git("commit", "-q", "-m", "inicio");
    mudar(pasta, (t) => { t.estado = "em-execucao"; t.iniciada_em = "20/12/26 11:00"; t.commit_base = git("rev-parse", "HEAD"); });
    fn(pasta);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
};

/** Uma quebra por regra do plano: [o que estragar, o que a mensagem diz]. Toda regra nova entra aqui. */
const QUEBRAS: Array<[string, (t: any) => void, string]> = [
  ["marcador", (t) => { t.plano.impacto = "PREENCHER: modulos"; }, "nao preenchido em plano.impacto"],
  ["criterio", (t) => { t.plano.criterios_aceite[0].teste = " "; }, "criterio[0] sem teste nomeado"],
  ["discordancia", (t) => { t.plano.discordancia = "nada"; }, 'secao "discordancia" completa'],
  ["problema canonico", (t) => { t.plano.problema_canonico = ""; }, 'sem "problema_canonico"'],
  ["pedido", (t) => { t.plano.pedido_original = ""; }, 'sem "pedido_original"'],
  ["alternativas", (t) => { t.plano.solucao_sugerida = "use um laco"; }, "compara 0 alternativa"],
  ["validacao sem motivo", (t) => { t.plano.meio_de_validacao = { tipo: "manual", porque_nao_automatizado: null }; }, '"porque_nao_automatizado"'],
  ["casos em lista", (t) => { t.plano.meio_de_validacao = { tipo: "manual", porque_nao_automatizado: "visual", casos: ["a"] }; }, "casos invalido"],
  ["composicao", (t) => { t.fatia_de = "TASK-RF-900"; }, 'secao "composicao"'],
  ["composicao incompleta", (t) => { t.fatia_de = "TASK-RF-900"; t.plano.composicao = { a_direcao_se_mantem: true, o_que_esta_fatia_entrega: "soma", porque: "" }; }, "composicao.porque"],
  ["restricao", (t) => { t.plano.restricoes_reavaliadas = [{ restricao: "so' offline", reconfirmada: true, onde_foi_escrita: "README" }]; }, '"o_que_elimina_nesta_tarefa"'],
  ["estado da arte", (t) => { t.esforco.ia = "G"; }, 'exige secao "estado_da_arte"'],
  ["reguas", (t) => { t.tipo = "SPIKE"; t.plano.criterios_aceite[0].texto = "reduz a latencia"; }, "tres reguas"],
  ["saida do spike", (t) => { t.tipo = "SPIKE"; t.plano.saida_do_laboratorio = { tipo: "importavel", artefato: "", teste_de_contrato: null }; }, 'importavel sem "artefato"'],
  ["plano referenciado", (t) => { t.plano_ref = { arquivo: "docs-mentor/nao-existe.md", sha256: "0", secao: null }; }, "revisao divergente"],
  ["contrato 2: decisoes", (t) => { t.plano.versao = 2; }, '"decisoes_aplicaveis"'],
  ["contrato 2: reuso", (t) => { t.plano.versao = 2; t.plano.reuso = { novos: [{ artefato: "x" }] }; }, '"reuso.novos"'],
  ["contrato 2: habilidades", (t) => { t.plano.versao = 2; t.plano.habilidades = {}; }, 'secao "habilidades" exige itens'],
  ["contrato 2: avaliacao", (t) => { t.plano.versao = 2; t.plano.avaliacao = { execucao: { effort: "alto" } }; }, "avaliacao.execucao exige"],
];

describe("plano conferido no portao 1", () => {
  it("PLN-1: cada falta do plano aparece na conferencia, com o mesmo texto que o fechamento usa", com((pasta) => {
    expect(conferir(pasta).status).toBe(0);
    const registro = readFileSync(join(pasta, REGISTRO), "utf8");
    for (const [nome, quebrar, diz] of QUEBRAS) {
      gravar(pasta, REGISTRO, registro);
      mudar(pasta, quebrar);
      const r = conferir(pasta);
      const faltas = itens(r.saida, FALTAS);
      if (r.status !== 1 || !faltas.some((f) => f.includes(diz))) throw new Error(`${nome}: a conferencia nao apontou "${diz}"\n${r.saida}`);
    }
  }));

  it("PLN-2: o fechamento cobra do plano exatamente o que a conferencia mostrou, e nada quando ela aprova", com((pasta) => {
    const cobranca = () => itens(mentor(pasta, "task", "finalizar", ID).saida, `Nao da para fechar ${ID}`);
    const JUNTAS = ["marcador", "criterio", "discordancia", "pedido", "alternativas", "validacao sem motivo", "estado da arte", "contrato 2: decisoes"];
    const semPlano = cobranca(); // narrativa e gate: do andamento, nao do plano
    expect(semPlano.some((x) => /plano|criterio|discordancia/.test(x))).toBe(false);
    mudar(pasta, (t) => { for (const [nome, quebrar] of QUEBRAS) if (JUNTAS.includes(nome)) quebrar(t); });
    const mostradas = itens(conferir(pasta).saida, FALTAS);
    expect(mostradas.length > 8).toBe(true);
    expect(cobranca().filter((x) => !semPlano.includes(x)).sort()).toEqual([...mostradas].sort());
  }));

  it("PLN-3: o que a tarefa ainda vai produzir nao impede apresentar, mas o fechamento barra", com((pasta) => {
    mudar(pasta, (t) => {
      t.plano.meio_de_validacao = { tipo: "manual", porque_nao_automatizado: "visual", artefato: "relatorio.md", casos: "casos.json" };
      t.plano.restricoes_reavaliadas = [{ restricao: "so' offline", onde_foi_escrita: "README", o_que_elimina_nesta_tarefa: "nuvem", reconfirmada: false }];
    });
    const r = conferir(pasta);
    const depois = itens(r.saida, DEPOIS);
    expect(r.status).toBe(0);
    expect(depois.length).toBe(3);
    const cobrado = mentor(pasta, "task", "finalizar", ID).saida;
    for (const d of depois) expect(cobrado).toContain(d);
    gravar(pasta, "relatorio.md", "feito\n");
    expect(itens(conferir(pasta).saida, DEPOIS).length).toBe(2);
    mudar(pasta, (t) => { t.tipo = "SPIKE"; t.plano = { ...PLANO(), saida_do_laboratorio: { tipo: "importavel", artefato: "tabela.json", teste_de_contrato: "testes/nao-existe.test.ts > le" } }; });
    expect(conferir(pasta).status).toBe(0);
    expect(itens(conferir(pasta).saida, DEPOIS).join()).toContain("teste de contrato");
  }));

  it("PLN-4: a aprovacao do plano so' se grava com ele completo; fechar e enviar nao dependem disso", com((pasta) => {
    mudar(pasta, (t) => { delete t.plano.discordancia; });
    const r = mentor(pasta, "task", "autorizar", ID, "executar", "--frase", "pode começar");
    expect(r.status).toBe(1);
    expect(r.saida).toContain('secao "discordancia" completa');
    expect(r.saida).toContain("mesma frase");
    expect(ler(pasta).autorizacoes).toBe(undefined);
    expect(mentor(pasta, "task", "autorizar", ID, "push", "--frase", "pode enviar").status).toBe(0);
    mudar(pasta, (t) => { t.plano.discordancia = PLANO().discordancia; });
    expect(mentor(pasta, "task", "autorizar", ID, "executar", "--frase", "pode começar").status).toBe(0);
    expect(ler(pasta).autorizacoes.map((a: any) => a.ato)).toEqual(["push", "executar"]);
  }));

  it("PLN-5: criterio, gate e passagem avisam da falta sem barrar, e calam quando o plano se completa", com((pasta) => {
    gravar(pasta, "verde", "");
    mudar(pasta, (t) => { delete t.plano.discordancia; });
    const aviso = `plano conferir ${ID}`;
    const criterio = mentor(pasta, "task", "criterio", ID, "0", "--saida", "ok");
    expect(criterio.status).toBe(0);
    expect(criterio.saida).toContain(aviso);
    expect(mentor(pasta, "task", "gate", ID, "testes").saida).toContain(aviso);
    expect(mentor(pasta, "passagem").saida).toContain("FALTA NO PLANO, e barra o fechamento: 1");
    mudar(pasta, (t) => { t.plano.discordancia = PLANO().discordancia; });
    expect(mentor(pasta, "task", "criterio", ID, "0", "--saida", "ok").saida.includes(aviso)).toBe(false);
    expect(mentor(pasta, "passagem").saida.includes("FALTA NO PLANO")).toBe(false);
  }));

  it("PLN-6: iniciar com plano ja' escrito mostra o que falta; sem plano, diz como conferir", com((pasta) => {
    const voltar = (plano: any) => mudar(pasta, (t) => { t.estado = "aberta"; t.iniciada_em = null; t.commit_base = null; t.plano = plano; });
    voltar({ ...PLANO(), problema_canonico: "" });
    const cheio = mentor(pasta, "task", "iniciar", ID);
    expect(cheio.status).toBe(0);
    expect(itens(cheio.saida, FALTAS).length).toBe(1);
    voltar({ muda: [], criterios_aceite: [] });
    const vazio = mentor(pasta, "task", "iniciar", ID);
    expect(vazio.status).toBe(0);
    expect(vazio.saida).toContain(`plano conferir ${ID}`);
    expect(vazio.saida.includes(FALTAS)).toBe(false);
    expect(conferir(pasta).status).toBe(1); // o esqueleto recem-criado e' so' marcador
  }));

  it("PLN-7: com tdd, lembra do vermelho antes do codigo, e so' enquanto ele falta", com((pasta) => {
    const LEMBRA = "--esperando-vermelho";
    expect(conferir(pasta).saida.includes(LEMBRA)).toBe(false); // metodo teste-depois nao pede
    mudar(pasta, (c) => { c.qualidade.metodo_de_teste = "tdd"; c.politica_de_processo = { ...c.politica_de_processo, perfil: "estrito" }; }, "docs-mentor/contexto.json");
    expect(conferir(pasta).saida).toContain(LEMBRA);
    expect(mentor(pasta, "task", "autorizar", ID, "executar", "--frase", "vai").saida).toContain(LEMBRA);
    mudar(pasta, (t) => { t.tipo = "SPIKE"; });
    expect(conferir(pasta).saida.includes(LEMBRA)).toBe(false);
    mudar(pasta, (t) => { t.tipo = "RF"; });
    expect(mentor(pasta, "task", "gate", ID, "testes", "--esperando-vermelho").saida).toContain("vermelho registrado");
    expect(conferir(pasta).saida.includes(LEMBRA)).toBe(false);
  }));

  it("PLN-8: do epico se cobra o plano do epico; plano vazio ou com campo de tipo errado nao derruba o comando", com((pasta) => {
    mudar(pasta, (t) => { t.plano = { muda: [], criterios_aceite: [] }; });
    expect(itens(conferir(pasta).saida, FALTAS).join()).toContain("ainda nao escrito");
    mudar(pasta, (t) => { t.plano = null; });
    expect(itens(conferir(pasta).saida, FALTAS).join()).toContain("ainda nao escrito");
    mudar(pasta, (t) => { t.plano = { ...PLANO(), criterios_aceite: ["texto solto"], solucao_sugerida: { a: 1 }, discordancia: { o_que_preocupa: 3 }, versao: 2, reuso: { novos: [null] }, decisoes_aplicaveis: [null] }; });
    const torto = itens(conferir(pasta).saida, FALTAS).join();
    expect(torto).toContain("criterio[0] sem teste");
    expect(torto).toContain('"reuso.novos"');
    const fatia = "docs-mentor/tarefas/abertas/TASK-RF-903.json";
    gravar(pasta, fatia, JSON.stringify({ ...ler(pasta), id: "TASK-RF-903", estado: "aberta", fatia_de: ID, plano: PLANO() }));
    mudar(pasta, (t) => { t.plano = null; t.plano_do_epico = { objetivo: "PREENCHER: objetivo" }; });
    expect(itens(conferir(pasta).saida, FALTAS)).toEqual(["marcador PREENCHER: nao preenchido em plano_do_epico.objetivo"]);
    mudar(pasta, (t) => { t.plano_do_epico.objetivo = "somar"; });
    expect(conferir(pasta).status).toBe(0);
    expect(mentor(pasta, "plano", "conferir").status).toBe(1);
  }));
});
