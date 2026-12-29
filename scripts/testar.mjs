// Testes da agenda e da junção de progresso. Rode com: npm test
import assert from 'node:assert/strict';
import * as A from '../agenda.js';
import { daV1, juntar, limpar, novo } from '../estado.js';

const H = [0, 6, 6, 6, 6, 6, 6];
const base = { cargo: 'todos', horas: H, inicio: '2027-01-04', hoje: '2027-01-04' };
const leitor = (o) => (k) => o[k];
const testes = {
  'toda tarefa do plano cabe na agenda, uma vez só, com as horas certas'() {
    for (const c of A.CARGOS) {
      const p = A.planejar({ ...base, cargo: c.id, ler: leitor({}) });
      const soma = {};
      for (const d of Object.values(p.dias)) for (const i of d.itens) soma[i.t.k] = (soma[i.t.k] || 0) + i.h;
      const alvo = A.tarefasDoCargo(c.id);
      assert.equal(Object.keys(soma).length, alvo.length, c.id);
      for (const t of alvo) assert.ok(Math.abs(soma[t.k] - t.h) < 1e-6, t.k);
    }
  },
  'nenhum dia passa muito das horas pedidas e domingo fica livre'() {
    const p = A.planejar({ ...base, ler: leitor({}) });
    for (const [d, x] of Object.entries(p.dias)) {
      const h = x.itens.reduce((a, i) => a + i.h, 0);
      assert.ok(h <= H[A.data(d).getDay()] + 0.6, `${d}: ${h}`);
    }
  },
  'Python vem antes de Java, .NET e IA; álgebra linear termina antes de probabilidade'() {
    const { modulos: m } = A.planejar({ ...base, ler: leitor({}) });
    assert.ok(m.py.fim < m.java.ini && m.java.fim <= m.dotnet.ini && m.dotnet.fim < m.llmapi.ini);
    for (const c of ['todos', 'cientista', 'engia']) {
      const x = A.planejar({ ...base, cargo: c, ler: leitor({}) }).modulos;
      assert.ok(x.linalg.fim <= x.prob.ini, c);
    }
  },
  'semana 12 é de revisão, sem matéria nova'() {
    const p = A.planejar({ ...base, ler: leitor({}) });
    const dia = A.somaDias('2027-01-04', 77);
    assert.ok(p.dias[dia].revisao && p.dias[dia].itens.every((i) => i.t.etapa === 'e0'));
  },
  'atraso não acumula: a tarefa perdida volta no dia seguinte e o dia não incha'() {
    const p = A.planejar({ ...base, ler: leitor({}) });
    const q = A.planejar({ ...base, hoje: '2027-01-07', ler: leitor({}) });
    assert.deepEqual(q.dias['2027-01-07'].itens.map((i) => i.t.k), p.dias['2027-01-04'].itens.map((i) => i.t.k));
    assert.ok(!q.dias['2027-01-06'] && q.fim > p.fim);
  },
  'tarefa feita hoje conta nas horas do dia; dia cheio não traz mais nada; extra traz'() {
    const o = {};
    const p = A.planejar({ ...base, ler: leitor(o) });
    for (const i of p.dias['2027-01-04'].itens) if (i.acaba) o['t:' + i.t.k] = '2027-01-04';
      else o['g:' + i.t.k] = { '2027-01-04': i.h };
    assert.equal(A.planejar({ ...base, ler: leitor(o) }).dias['2027-01-04'].itens.length, 0);
    const h = () => A.tarefasDoCargo('todos').reduce((a, t) => a + A.horasNoDia(leitor(o), t, '2027-01-04'), 0);
    const mais = () => A.planejar({ ...base, ler: leitor(o), meta: h() + 1 }).dias['2027-01-04'].itens.reduce((a, i) => a + i.h, 0);
    assert.ok(mais() >= 0.8 && mais() < 1.3);
    for (const t of A.TAREFAS.algo.slice(0, 3)) o['t:' + t.k] = '2027-01-04'; // passou muito da dose diária
    assert.ok(mais() >= 0.8 && mais() < 1.3);
  },
  'continuar amanhã reduz o que falta'() {
    const t = A.TAREFAS.py.find((x) => x.h > 3);
    assert.ok(Math.abs(A.resta(leitor({ ['g:' + t.k]: { '2027-01-04': 2 } }), t) - (t.h - 2)) < 1e-9);
  },
  'recordação aparece 1 dia depois do tópico e some do dia ao ser feita'() {
    const o = {};
    for (const t of A.TAREFAS.tools.filter((x) => x.top === 'tools.0')) o['t:' + t.k] = '2027-01-05';
    assert.equal(A.recordacoes(leitor(o), 'todos', '2027-01-05').length, 0);
    assert.equal(A.recordacoes(leitor(o), 'todos', '2027-01-06')[0].id, 'tools.0');
    o['r:tools.0'] = [1, '2027-01-06'];
    assert.equal(A.recordacoes(leitor(o), 'todos', '2027-01-07').length, 0);
  },
  'sem horas na semana não trava'() {
    assert.equal(A.planejar({ ...base, horas: [0, 0, 0, 0, 0, 0, 0], ler: leitor({}) }).fim, null);
  },
  'juntar é igual nos dois sentidos, fica com o mais novo e respeita o zerar'() {
    const a = { ...novo(), reg: { 't:py.0:e0': ['2027-01-04', 10], 's:abc': [1, 5] } };
    const b = { ...novo(), reg: { 't:py.0:e0': [0, 20], 'd:abc': [1, 7] } };
    assert.deepEqual(juntar(a, b), juntar(b, a));
    assert.equal(juntar(a, b).reg['t:py.0:e0'][0], 0);
    assert.equal(Object.keys(juntar(a, b).reg).length, 3);
    assert.deepEqual(juntar(a, { ...novo(), zero: 30 }).reg, {});
  },
  'progresso da primeira versão continua valendo'() {
    const s = daV1({ paceHours: 30, selectedRole: 'Data Engineer', completedModules: { 'f01-m1': true, 'f01-m2': false }, completedCapstones: { f06: true }, notes: { f06: 'minha nota' }, savedResources: {}, updatedAt: '2026-12-29T10:00:00Z' });
    assert.equal(s.reg['v1:f01-m1'][0], 1);
    assert.ok(!s.reg['v1:f01-m2']);
    assert.equal(s.reg['t:f06:c0'][0], 'ja');
    assert.equal(s.reg['n:py'][0], 'minha nota');
    assert.deepEqual(s.reg['cfg:horas'][0], [0, 5, 5, 5, 5, 5, 5]);
  },
  'arquivo estranho é recusado e registro inválido é descartado'() {
    assert.throws(() => limpar({ oi: 1 }));
    assert.deepEqual(limpar({ v: 2, reg: { 't:py.0:e0': ['<img>', 1], 'x:y': [1, 1], 'cfg:inicio': ['amanhã', 1] } }).reg, {});
  },
};
let ruim = 0;
for (const [n, f] of Object.entries(testes))
  try {
    f();
    console.log('ok   ', n);
  } catch (e) {
    ruim++;
    console.log('FALHA', n, '\n     ', e.message);
  }
process.exit(ruim ? 1 : 0);
