// Agenda do Atlas: transforma o currículo em tarefas com horas e distribui essas tarefas nos dias.
// Funções puras, sem tela nem armazenamento, para dar para testar no Node (scripts/testar.mjs).
import { ETAPAS, MODULOS, PROJETOS } from './data/trilha.js';

export const HORAS_PROJETO = 20;
export const HORAS_PROVA = 2;
export const REVISAO_DIA = 1 / 3; // 20 minutos de Anki e recordação
export const REVISAO_A_CADA = 12; // semanas
const INTERVALOS = [1, 7, 30, 90];
const TRILHAS = ['linalg', 'algo'];
// Módulos que só começam depois que a trilha diária indicada terminar.
const EXIGE = { prob: ['linalg'], math: ['linalg'], dl: ['linalg'], sysdesign: ['algo'] };

export const CARGOS = [
  { id: 'todos', nome: 'Plano completo', area: 'Todas', texto: 'Todas as etapas, na ordem que mais cedo te deixa empregável.', mods: null },
  { id: 'analista', nome: 'Analista de dados', area: 'Análise de dados', texto: 'O caminho mais curto até a primeira vaga em dados.', mods: 'tools py sql analise vagas exper' },
  { id: 'engdados', nome: 'Engenharia de dados', area: 'Engenharia de dados', texto: 'Nuvem, pipelines, Spark e tempo real, com Java para entender o que roda por baixo.', mods: 'tools py sql analise vagas cloud pipelines spark fluxo gov craft agentcode arqsoft java redes db sysdesign algo' },
  { id: 'cientista', nome: 'Ciência de dados e ML', area: 'Ciência de dados', texto: 'Estatística, experimentos, modelos e operação em produção.', mods: 'tools py sql analise vagas cloud craft agentcode prob math exper mlops dl linalg' },
  { id: 'engia', nome: 'Engenharia de IA', area: 'Engenharia de IA', texto: 'Back-end sólido, LLMs, RAG, agentes, avaliação e segurança.', mods: 'tools py sql vagas cloud craft agentcode arqsoft backend web llmapi rag agents evals sec prob linalg sysdesign algo llmops genaisd fde' },
  { id: 'fullstack', nome: 'Full stack com IA', area: 'Engenharia de IA', texto: 'Produto de ponta a ponta: TypeScript, Java, .NET e IA aplicada.', mods: 'tools py sql vagas cloud craft agentcode arqsoft backend web java dotnet llmapi rag agents evals sec db sysdesign algo genaisd' },
].map((c) => ({ ...c, mods: c.mods ? c.mods.split(' ') : null }));

export const MOD = Object.fromEntries(MODULOS.map((m) => [m.id, m]));
export const ETAPA = Object.fromEntries(ETAPAS.map((e) => [e.id, e]));
export const TOPICO = {};

// ---------- tarefas ----------
const semTag = (h) => h.replace(/<[^>]+>/g, '');

export function dividir(html) {
  const out = [];
  let buf = '';
  let negrito = 0;
  let par = 0;
  const push = () => {
    const x = buf.trim();
    buf = '';
    if (x) out.push({ html: x, opc: /^(Para o (nível )?top|Para ir além|Opcional|Quer Rust)/i.test(semTag(x)) });
  };
  for (let i = 0; i < html.length; i++) {
    if (html.startsWith('<b>', i)) negrito++;
    if (html.startsWith('</b>', i)) negrito = Math.max(0, negrito - 1);
    if (html[i] === '(') par++;
    if (html[i] === ')') par = Math.max(0, par - 1);
    buf += html[i];
    if (html[i] === '.' && !negrito && !par && (i === html.length - 1 || /^ +[A-ZÁÉÍÓÚÂÊÔÃÕÇ<"(0-9]/.test(html.slice(i + 1, i + 4)))) push();
  }
  push();
  return out;
}

// Peso relativo de uma tarefa: mais capítulos, mais tempo.
export function peso(it) {
  const t = semTag(it.html);
  let w = 1 + Math.min(5, (t.match(/\d{1,3}/g) || []).filter((n) => +n < 200).length * 0.35);
  for (const r of t.match(/\d+ a \d+/g) || []) {
    const [a, b] = r.split(' a ').map(Number);
    if (b > a && b - a < 40) w += Math.min(5, (b - a) * 0.35);
  }
  if (/inteir|todos os|todas as/i.test(t)) w += 2;
  return it.opc ? w * 0.6 : w;
}

function tarefasDoModulo(m) {
  const lista = [];
  for (const t of m.topicos) {
    TOPICO[t.id] = { ...t, mod: m.id };
    dividir(t.estudo).forEach((x, i) => lista.push({ k: `${t.id}:e${i}`, mod: m.id, top: t.id, tipo: 'Estudo', ...x, w: peso(x) }));
    dividir(t.pratica).forEach((x, i) => lista.push({ k: `${t.id}:p${i}`, mod: m.id, top: t.id, tipo: 'Prática', ...x, w: peso(x) * 1.5 }));
  }
  const hEntrega = m.h && m.entregas.length ? m.h * 0.15 : 0;
  const soma = lista.reduce((a, x) => a + x.w, 0);
  for (const x of lista) {
    x.h = ((m.h - hEntrega) * x.w) / soma;
    delete x.w;
  }
  m.entregas.forEach((e, i) => lista.push({ k: `${m.id}:d${i}`, mod: m.id, top: null, tipo: 'Entrega', html: e, h: hEntrega / m.entregas.length }));
  return lista;
}

function tarefasDoProjeto(p) {
  return [
    ...p.criteria.map((c, i) => ({ k: `${p.id}:c${i}`, mod: p.mod, proj: p.id, top: null, tipo: 'Projeto', html: c, h: HORAS_PROJETO / p.criteria.length })),
    { k: `${p.id}:prova`, mod: p.mod, proj: p.id, top: null, tipo: 'Prova', html: p.checkpoint, h: HORAS_PROVA },
  ];
}

export const TAREFAS = Object.fromEntries(MODULOS.map((m) => [m.id, tarefasDoModulo(m)]));
export const TAREFAS_PROJETO = Object.fromEntries(PROJETOS.map((p) => [p.id, tarefasDoProjeto(p)]));
export const PROJETO = Object.fromEntries(PROJETOS.map((p) => [p.id, p]));
export const TODAS = [...Object.values(TAREFAS), ...Object.values(TAREFAS_PROJETO)].flat();
export const TAREFA = Object.fromEntries(TODAS.map((t) => [t.k, t]));

export const cargoDe = (id) => CARGOS.find((c) => c.id === id) || CARGOS[0];
export const modulosDoCargo = (id) => {
  const c = cargoDe(id);
  return MODULOS.filter((m) => !c.mods || c.mods.includes(m.id) || m.id === 'radar').map((m) => m.id);
};
export const projetosDoCargo = (id) => {
  const mods = modulosDoCargo(id);
  return PROJETOS.filter((p) => mods.includes(p.mod));
};
export function tarefasDoCargo(id) {
  return [...modulosDoCargo(id).flatMap((m) => TAREFAS[m]), ...projetosDoCargo(id).flatMap((p) => TAREFAS_PROJETO[p.id])].filter((t) => t.h > 0);
}

// ---------- datas ----------
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const data = (s) => new Date(`${s}T12:00:00`);
export const somaDias = (s, n) => {
  const d = data(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const segunda = (s) => somaDias(s, -((data(s).getDay() + 6) % 7));
export const semanaDoPlano = (inicio, dia) => Math.round((data(segunda(dia)) - data(segunda(inicio))) / 6048e5) + 1;
export const ehRevisao = (inicio, dia) => {
  const n = semanaDoPlano(inicio, dia);
  return n > 0 && n % REVISAO_A_CADA === 0;
};

// ---------- progresso ----------
// ler(chave) devolve o valor guardado. t:<tarefa> = data em que foi feita, ou 'ja' (já sabia). g:<tarefa> = {data: horas}.
export const feita = (ler, t) => !!ler('t:' + t.k);
export const gasto = (ler, t) => Object.values(ler('g:' + t.k) || {}).reduce((a, h) => a + h, 0);
export const resta = (ler, t) => (feita(ler, t) ? 0 : Math.max(Math.min(0.5, t.h), t.h - gasto(ler, t)));
export function horasNoDia(ler, t, dia) {
  const g = ler('g:' + t.k) || {};
  if (ler('t:' + t.k) !== dia) return g[dia] || 0;
  const outros = Object.entries(g).reduce((a, [d, h]) => a + (d === dia ? 0 : h), 0);
  return Math.max(g[dia] || 0, Math.min(0.5, t.h), t.h - outros);
}
export function progresso(ler, tarefas) {
  let h = 0;
  let ok = 0;
  let n = 0;
  for (const t of tarefas) {
    h += t.h;
    if (feita(ler, t)) {
      ok += t.h;
      n++;
    } else ok += Math.min(t.h * 0.95, gasto(ler, t));
  }
  return { h, ok, n, total: tarefas.length, pct: h ? (ok / h) * 100 : 0 };
}

// ---------- fila e planejamento ----------
export function filas(cargo) {
  const mods = modulosDoCargo(cargo);
  const projs = projetosDoCargo(cargo);
  const principal = [];
  for (const e of ETAPAS) {
    if (e.id === 'e0') continue;
    const daEtapa = e.mods.filter((m) => mods.includes(m));
    const pend = projs.filter((p) => e.mods.includes(p.apos));
    daEtapa.forEach((m, i) => {
      principal.push(...TAREFAS[m].map((t) => ({ ...t, etapa: e.id })));
      const ultimo = i === daEtapa.length - 1;
      for (const p of pend.filter((x) => x.apos === m || (ultimo && !daEtapa.includes(x.apos)))) principal.push(...TAREFAS_PROJETO[p.id].map((t) => ({ ...t, etapa: e.id })));
    });
  }
  const trilhas = Object.fromEntries(TRILHAS.filter((m) => mods.includes(m)).map((m) => [m, TAREFAS[m].map((t) => ({ ...t, etapa: 'e0' }))]));
  return { principal, trilhas };
}

/**
 * Distribui o que falta a partir de hoje. Atraso não acumula: o que não foi feito volta para a frente da fila.
 * horas = [dom, seg, …, sáb]. meta = total de horas que a pessoa quer fazer hoje, quando pede mais do que o previsto. Devolve {dias, etapas: {id: {ini, fim}}, fim, restam}.
 */
export function planejar({ ler, cargo, horas, inicio, hoje, meta = 0 }) {
  const f = filas(cargo);
  const abre = (lista) => lista.filter((t) => !feita(ler, t)).map((t) => ({ t, r: resta(ler, t) }));
  const principal = abre(f.principal);
  const trilhas = Object.fromEntries(Object.entries(f.trilhas).map(([k, v]) => [k, abre(v)]));
  const restam = [...principal, ...Object.values(trilhas).flat()].reduce((a, x) => a + x.r, 0);
  const dias = {};
  const etapas = {};
  const modulos = {};
  let fim = null;
  if (!horas.some((h) => h > 0)) return { dias, etapas, modulos, fim, restam };

  const feitoHoje = (lista) => lista.reduce((a, t) => a + horasNoDia(ler, t, hoje), 0);
  const feitoTotal = feitoHoje(f.principal) + Object.values(f.trilhas).reduce((a, l) => a + feitoHoje(l), 0);
  const comeca = inicio > hoje ? inicio : hoje;
  let ip = 0;
  const it = Object.fromEntries(Object.keys(trilhas).map((k) => [k, 0]));
  const acabou = () => ip >= principal.length && Object.entries(trilhas).every(([k, v]) => it[k] >= v.length);

  for (let dia = comeca, n = 0; !acabou() && n < 40000; dia = somaDias(dia, 1), n++) {
    const total = horas[data(dia).getDay()];
    const plano = (dias[dia] = { itens: [], horas: total, revisao: ehRevisao(inicio, dia) });
    if (!total && !(dia === hoje && meta)) continue;
    const doDia = dia === hoje;
    const consome = (fila, idx, orc) => {
      while (orc > 0.02 && idx < fila.length) {
        const x = fila[idx];
        let h = Math.min(orc, x.r);
        if (x.r - h < 0.25) h = x.r; // não deixa migalha para amanhã
        else if (h < 0.2 && plano.itens.length) break;
        plano.itens.push({ t: x.t, h, acaba: h >= x.r - 1e-9 });
        x.r -= h;
        orc -= h;
        const marca = (o, k) => ((o[k] ||= { ini: dia }).fim = dia);
        marca(etapas, x.t.etapa);
        marca(modulos, x.t.mod);
        fim = dia;
        if (x.r <= 1e-9) idx++;
      }
      return [idx, orc];
    };
    let orc = total - (total >= 2 ? REVISAO_DIA : 0);
    for (const k of Object.keys(trilhas)) {
      const cota = Math.max(0.25, total / 12);
      if (!f.trilhas[k].length) continue;
      const ja = doDia ? feitoHoje(f.trilhas[k]) : 0;
      if (it[k] >= trilhas[k].length) {
        if (doDia) orc -= ja;
        continue;
      }
      const usa = Math.min(orc, Math.max(0, cota - ja));
      if (usa > 0.1) [it[k]] = consome(trilhas[k], it[k], usa);
      orc -= Math.max(cota, ja);
    }
    const maisHoje = doDia ? meta - feitoTotal - plano.itens.reduce((a, i) => a + i.h, 0) : 0;
    if (plano.revisao && maisHoje <= 0) continue;
    if (doDia) orc = Math.max(orc - feitoHoje(f.principal), maisHoje);
    while (orc > 0.1 && ip < principal.length) {
      // Trilha que o próximo módulo exige e ainda não terminou passa na frente.
      const trava = (EXIGE[principal[ip].t.mod] || []).find((k) => trilhas[k] && it[k] < trilhas[k].length);
      const antes = [ip, trava && it[trava], orc];
      if (trava) [it[trava], orc] = consome(trilhas[trava], it[trava], orc);
      else {
        // Só até o fim do módulo atual, para a exigência do próximo ser conferida.
        const mod = principal[ip].t.mod;
        let ate = ip;
        while (ate < principal.length && principal[ate].t.mod === mod) ate++;
        [ip, orc] = consome(principal.slice(0, ate), ip, orc);
      }
      if (antes[0] === ip && antes[1] === (trava && it[trava]) && antes[2] === orc) break;
    }
    if (ip >= principal.length && orc > 0.1) for (const k of Object.keys(trilhas)) [it[k], orc] = consome(trilhas[k], it[k], orc);
  }
  return { dias, etapas, modulos, fim, restam };
}

// ---------- recordação espaçada ----------
export function recordacoes(ler, cargo, hoje, max = 3) {
  const out = [];
  for (const m of modulosDoCargo(cargo))
    for (const tp of MOD[m].topicos) {
      const ts = TAREFAS[m].filter((t) => t.top === tp.id && !t.opc);
      const datas = ts.map((t) => ler('t:' + t.k));
      if (!datas.length || datas.some((d) => !d) || datas.every((d) => d === 'ja')) continue;
      const [n, ult] = ler('r:' + tp.id) || [0, datas.filter((d) => d !== 'ja').sort().at(-1)];
      if (n >= INTERVALOS.length) continue;
      const vence = somaDias(ult, INTERVALOS[n]);
      if (vence <= hoje) out.push({ id: tp.id, n, vence });
    }
  return out.sort((a, b) => a.vence.localeCompare(b.vence)).slice(0, max);
}
