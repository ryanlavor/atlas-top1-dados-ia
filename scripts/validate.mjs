// Confere a integridade dos dados do Atlas. Rode com: npm run validate
import assert from 'node:assert/strict';
import { ETAPAS, MODULOS, PROJETOS } from '../data/trilha.js';
import { RECURSOS, MIDIA } from '../data/recursos.js';
import { FREQ, REQ, VAGAS } from '../data/mercado.js';
import { COBERTURA, FONTES } from '../data/cobertura.js';
import { CARGOS, TODAS, tarefasDoCargo } from '../agenda.js';

const mods = new Set(MODULOS.map((m) => m.id));
const unico = (l, n) => assert.equal(new Set(l).size, l.length, `${n} repetido`);
unico(RECURSOS.map((r) => r.id), 'id de recurso');
unico(RECURSOS.map((r) => r.url), 'endereço de recurso');
unico(TODAS.map((t) => t.k), 'id de tarefa');
const rec = new Set(RECURSOS.map((r) => r.id));
for (const r of RECURSOS) {
  assert.ok(/^https:\/\//.test(r.url) && new URL(r.url), r.url);
  assert.ok(r.nome && r.mods.length && r.mods.every((m) => mods.has(m)), `módulo inexistente em ${r.nome}`);
}
for (const f of ['Livro', 'Curso / Aula', 'Vídeo / Palestra', 'Seminário', 'Podcast', 'Paper / Doc']) assert.ok(RECURSOS.some((r) => r.tipo === f), `falta o formato ${f}`);
assert.deepEqual(ETAPAS.flatMap((e) => e.mods).sort(), [...mods].sort(), 'módulo fora das etapas');
for (const m of MODULOS) {
  assert.ok(m.rec.length && m.rec.every((r) => rec.has(r)), `recurso inexistente em ${m.id}`);
  for (const t of m.topicos) for (const k of ['n', 'jr', 'pl', 'sr', 'top', 'estudo', 'pratica']) assert.ok(t[k], `${t.id} sem ${k}`);
  // O conteúdo entra na página como HTML: só <b> é aceito.
  for (const t of m.topicos) assert.ok(!/<(?!\/?b>)[a-z/]/i.test(t.estudo + t.pratica), `HTML inesperado em ${t.id}`);
}
for (const p of PROJETOS) assert.ok(p.criteria.length && p.checkpoint && mods.has(p.mod) && mods.has(p.apos), p.id);
for (const m of MIDIA) assert.ok(rec.has(m.id));
for (const c of CARGOS) assert.ok(!c.mods || c.mods.every((m) => mods.has(m)), c.id);
for (const c of COBERTURA) assert.ok(c.mods.every((m) => mods.has(m)), c.topico);
for (const l of Object.values(REQ).flat()) assert.ok(mods.has(l), l);
for (const g of Object.values(FREQ)) for (const a of Object.values(g)) for (const k in a.r) assert.ok(REQ[k], `requisito sem módulo: ${k}`);
for (const v of VAGAS) assert.ok(/^https:\/\//.test(v.u));
assert.ok(FONTES.length);
console.log(`ok: ${ETAPAS.length} etapas, ${MODULOS.length} módulos, ${MODULOS.reduce((a, m) => a + m.topicos.length, 0)} tópicos, ${TODAS.length} tarefas, ${Math.round(tarefasDoCargo('todos').reduce((a, t) => a + t.h, 0))} h, ${RECURSOS.length} recursos (${RECURSOS.filter((r) => r.cursoPago).length} cursos pagos), ${VAGAS.length} vagas`);
