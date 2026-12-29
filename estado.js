// Progresso guardado como registros {chave: [valor, momento]}. Juntar duas máquinas é ficar com o registro mais novo
// de cada chave, então sincronizar nunca apaga o que foi feito do outro lado.
import { PROJETOS } from './data/trilha.js';
import { RECURSOS } from './data/recursos.js';
import { TAREFAS_PROJETO } from './agenda.js';

const CHAVE = 'atlas_top1_dados_ia_v1';
const CHAVE_GIST = 'atlas_top1_gist_creds_v1';
const ARQUIVO = 'atlas-top1-progress.json';
const VALIDA = /^(t|g|r|s|d|n|f|v1|cfg):[\w.:-]{1,60}$/;
const DIA = /^\d{4}-\d{2}-\d{2}$/;

export const novo = () => ({ v: 2, zero: 0, reg: {} });

function valorOk(k, v) {
  if (v === 0 || v === null) return true;
  const [p] = k.split(':');
  if (p === 't') return v === 'ja' || DIA.test(v);
  if (p === 'g') return typeof v === 'object' && Object.entries(v).every(([d, h]) => DIA.test(d) && h >= 0 && h <= 24);
  if (p === 'r') return Array.isArray(v) && v.length === 2 && Number.isInteger(v[0]) && DIA.test(v[1]);
  if (p === 'n') return typeof v === 'string' && v.length < 50000;
  if (k === 'cfg:horas') return Array.isArray(v) && v.length === 7 && v.every((h) => typeof h === 'number' && h >= 0 && h <= 16);
  if (k === 'cfg:inicio') return DIA.test(v);
  return v === 1 || (typeof v === 'string' && v.length < 40);
}

export function limpar(x) {
  if (!x || typeof x !== 'object') throw new Error('arquivo sem progresso do Atlas');
  if (x.v !== 2) return daV1(x);
  const s = novo();
  s.zero = Number(x.zero) || 0;
  for (const [k, r] of Object.entries(x.reg || {})) if (VALIDA.test(k) && Array.isArray(r) && Number.isFinite(r[1]) && valorOk(k, r[0])) s.reg[k] = [r[0], r[1]];
  return s;
}

export function juntar(a, b) {
  const s = novo();
  s.zero = Math.max(a.zero, b.zero);
  for (const o of [a, b]) for (const [k, r] of Object.entries(o.reg)) if (r[1] > s.zero && (!s.reg[k] || r[1] > s.reg[k][1])) s.reg[k] = r;
  return s;
}

// Primeira versão do Atlas (módulos f01-m1…) → registros. Nada do que estava marcado se perde.
export function daV1(x) {
  const conhecida = ['completedModules', 'savedResources', 'paceHours', 'completedCapstones'].some((k) => k in x);
  if (!conhecida) throw new Error('arquivo sem progresso do Atlas');
  const s = novo();
  const t = Date.parse(x.updatedAt) || 1;
  const por = (k, v) => (s.reg[k] = [v, t]);
  const ligados = (o) => Object.keys(o || {}).filter((k) => o[k]);
  const rec = Object.fromEntries(RECURSOS.filter((r) => r.v1).map((r) => [r.v1, r.id]));
  for (const m of ligados(x.completedModules)) if (/^f\d\d-m\d$/.test(m)) por('v1:' + m, 1);
  for (const [origem, letra] of [[x.savedResources, 's'], [x.consumedResources, 'd']]) for (const r of ligados(origem)) if (rec[r]) por(`${letra}:${rec[r]}`, 1);
  for (const p of PROJETOS) {
    const ts = TAREFAS_PROJETO[p.id];
    if (x.completedCapstones?.[p.id]) ts.filter((y) => y.tipo === 'Projeto').forEach((y) => por('t:' + y.k, 'ja'));
    if (x.completedCheckpoints?.[p.id]) por('t:' + ts.at(-1).k, 'ja');
    const nota = x.notes?.[p.id];
    if (nota && typeof nota === 'string') {
      const k = 'n:' + p.mod;
      por(k, (s.reg[k] ? s.reg[k][0] + '\n\n' : '') + nota);
    }
  }
  const cargo = { 'Data Engineer': 'engdados', 'ML Engineer': 'cientista', 'AI Engineer': 'engia', 'Full-Stack AI': 'fullstack' }[x.selectedRole];
  if (cargo) por('cfg:cargo', cargo);
  if (x.theme === 'dark') por('cfg:tema', 'dark');
  if (x.paceHours && x.paceHours !== 20) {
    const h = Math.round((x.paceHours / 6) * 2) / 2;
    por('cfg:horas', [0, h, h, h, h, h, h]);
  }
  return s;
}

// ---------- armazenamento ----------
let S = novo();
const ouvintes = [];
export const estado = () => S;
export const aoMudar = (f) => ouvintes.push(f);
export const ler = (k) => S.reg[k]?.[0];
let relogio = 0;
const agora = () => (relogio = Math.max(Date.now(), relogio + 1));

function guardar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(S));
    return true;
  } catch {
    return false;
  }
}
export function carregar() {
  const bruto = localStorage.getItem(CHAVE);
  if (!bruto) return;
  try {
    const x = JSON.parse(bruto);
    if (x.v !== 2) localStorage.setItem(CHAVE + '_antigo', bruto); // cópia de segurança da primeira versão
    S = limpar(x);
    guardar();
  } catch {
    localStorage.setItem(CHAVE + '_ilegivel', bruto);
  }
}
export function gravar(k, v) {
  S.reg[k] = [v, agora()];
  const ok = guardar();
  ouvintes.forEach((f) => f(ok));
}
export function receber(x) {
  S = juntar(S, limpar(x));
  guardar();
}
export function zerar() {
  S = novo();
  S.zero = agora();
  guardar();
  ouvintes.forEach((f) => f(true));
}
// Outra aba aberta no mesmo navegador.
export function aoMudarFora(f) {
  addEventListener('storage', (e) => {
    if (e.key !== CHAVE || !e.newValue) return;
    try {
      S = juntar(S, limpar(JSON.parse(e.newValue)));
      f();
    } catch {
      /* conteúdo de outra versão: ignora */
    }
  });
}

// ---------- link de transferência ----------
const b64 = (bytes) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
};
const deB64 = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const passar = async (bytes, fluxo) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(fluxo)).arrayBuffer());

export async function gerarLink(base) {
  const bytes = new TextEncoder().encode(JSON.stringify(S));
  return `${base}#r2=${b64(await passar(bytes, new CompressionStream('deflate-raw')))}`;
}
export async function abrirLink(hash) {
  if (hash.startsWith('#r2=')) return limpar(JSON.parse(new TextDecoder().decode(await passar(deB64(hash.slice(4)), new DecompressionStream('deflate-raw')))));
  if (hash.startsWith('#restore=')) {
    const c = JSON.parse(new TextDecoder().decode(deB64(hash.slice(9))));
    const m = (a = []) => Object.fromEntries(a.map((k) => [k, true]));
    return daV1({ paceHours: c.p, selectedRole: c.r, theme: c.t, completedModules: m(c.m), completedCapstones: m(c.c), completedCheckpoints: m(c.k), savedResources: m(c.s), consumedResources: m(c.d), updatedAt: new Date().toISOString() });
  }
  return null;
}

// ---------- nuvem pessoal (GitHub Gist) ----------
export const credenciais = () => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_GIST)) || {};
  } catch {
    return {};
  }
};
export const salvarCredenciais = (c) => (c ? localStorage.setItem(CHAVE_GIST, JSON.stringify(c)) : localStorage.removeItem(CHAVE_GIST));

async function api(token, caminho, metodo = 'GET', corpo) {
  const r = await fetch('https://api.github.com/gists' + caminho, {
    method: metodo,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...(corpo && { 'Content-Type': 'application/json' }) },
    body: corpo && JSON.stringify(corpo),
  });
  if (r.ok) return r.json();
  throw new Error({ 401: 'o GitHub recusou o token; confira se ele não venceu', 403: 'o token não tem permissão para Gists', 404: 'Gist não encontrado, ou o token não tem o escopo gist' }[r.status] || `o GitHub respondeu ${r.status}`);
}
// Baixa, junta e envia. Sem ID, procura um Gist do Atlas na conta antes de criar outro.
export async function sincronizar() {
  let { token, gistId } = credenciais();
  if (!token) throw new Error('falta o token do GitHub');
  if (!gistId) {
    const lista = await api(token, '?per_page=100');
    gistId = lista.find((g) => g.files?.[ARQUIVO])?.id;
  }
  let remoto = null;
  if (gistId) {
    const arq = (await api(token, '/' + encodeURIComponent(gistId))).files?.[ARQUIVO];
    if (arq?.truncated) throw new Error('o arquivo na nuvem passou de 1 MB; use o backup em arquivo');
    if (arq?.content) {
      remoto = arq.content;
      receber(JSON.parse(remoto));
    }
  }
  const content = JSON.stringify(S);
  if (content !== remoto) {
    const g = await api(token, gistId ? '/' + encodeURIComponent(gistId) : '', gistId ? 'PATCH' : 'POST', { description: 'Atlas Top 1%: progresso de estudos', ...(!gistId && { public: false }), files: { [ARQUIVO]: { content } } });
    gistId = g.id;
  }
  salvarCredenciais({ token, gistId, ultima: Date.now() });
}
