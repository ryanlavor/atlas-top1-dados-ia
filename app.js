import { ETAPAS, MODULOS, V1_MODULOS } from './data/trilha.js';
import { RECURSOS, MIDIA } from './data/recursos.js';
import { FREQ, REQ, VAGAS } from './data/mercado.js';
import { COBERTURA, FONTES, SALARIOS } from './data/cobertura.js';
import * as A from './agenda.js';
import * as E from './estado.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const { ler, gravar } = E;
const ABAS = ['hoje', 'visao', 'trilha', 'biblioteca', 'mercado', 'sync'];
const REC = Object.fromEntries(RECURSOS.map((r) => [r.id, r]));
const HORAS_PADRAO = [0, 6, 6, 6, 6, 6, 6];
const PRESETS = [10, 20, 36, 45];
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

let aba = 'hoje';
let meta = { dia: '', h: 0 }; // horas pedidas além do previsto, só para hoje
let semanaVista = 0; // deslocamento em semanas
let mostrarBib = 48;
let vagaArea = null;
let vagaLugar = 'brasil';
let vagasTodas = false;

const hoje = () => A.iso(new Date());
const cargo = () => A.cargoDe(ler('cfg:cargo')).id;
const horas = () => ler('cfg:horas') || HORAS_PADRAO;
const inicio = () => ler('cfg:inicio') || '2027-01-04';
const plano = () => A.planejar({ ler, cargo: cargo(), horas: horas(), inicio: inicio(), hoje: hoje(), meta: meta.dia === hoje() ? meta.h : 0 });

// ---------- textos ----------
const fmt = (d, o) => A.data(d).toLocaleDateString('pt-BR', o);
const longa = (d) => { const s = fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }); return s[0].toUpperCase() + s.slice(1); };
const curta = (d) => fmt(d, { day: '2-digit', month: '2-digit' });
const mesAno = (d) => fmt(d, { month: 'short', year: 'numeric' }).replace('.', '').replace(' de ', ' ');
const num = (n) => Math.round(n).toLocaleString('pt-BR');
function tempo(h) {
  const m = Math.max(5, Math.round((h * 60) / 5) * 5);
  if (h <= 0.01) return '0 min';
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
}
const pct = (n) => (n > 0 && n < 1 ? '<1%' : `${Math.floor(n + 1e-9)}%`);
const barra = (n, nome = 'Progresso') => `<div class="progress-track" role="progressbar" aria-label="${esc(nome)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(n)}"><div class="progress-fill" style="width:${Math.min(100, n)}%"></div></div>`;

let timerToast;
function toast(t) {
  const el = $('#toast');
  el.textContent = t;
  el.hidden = false;
  clearTimeout(timerToast);
  timerToast = setTimeout(() => (el.hidden = true), 5000);
}

// ---------- texto em negrito vira link para o recurso ----------
const normal = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&amp;/g, '&').replace(/,? \d+[aª] ed\.?/g, '').replace(/[^a-z0-9.+#&]+/g, ' ').trim();
const nomes = RECURSOS.map((r) => [normal(r.nome), r]);
const memoria = new Map();
const APELIDO = { UDL: 'Understanding Deep Learning', 'DDIA, 2ª ed.': 'Designing Data-Intensive Applications' };
function acharRecurso(txt, mod) {
  const k = mod + '|' + txt;
  if (memoria.has(k)) return memoria.get(k);
  const b = normal(APELIDO[txt] || txt);
  let melhor = null;
  let nota = 0;
  if (b.length >= 3)
    for (const [n, r] of nomes) {
      const casa = n === b ? 9 : ` ${n} `.includes(` ${b} `) ? (n.startsWith(b) ? 5 : 2) : n.length > 6 && ` ${b} `.includes(` ${n} `) ? 4 : 0;
      if (!casa) continue;
      const doMod = r.mods.includes(mod);
      if (!doMod && casa < 5) continue;
      if (!doMod && b.length < 8) continue;
      const v = casa + (doMod ? 5 : 0) + (r.essencial ? 1 : 0) - (r.cursoPago ? 3 : 0);
      if (v > nota) [melhor, nota] = [r, v];
    }
  if (!melhor) {
    // Nome abreviado ou traduzido: aceita quando a maior parte das palavras bate com um recurso do módulo.
    const ps = b.split(' ').filter((x) => x.length > 2 && !/^(the|and|for|with|dos?|das?|com|uma?|vol|guia|aula|project|lab|parte|curso)$/.test(x));
    for (const [n, r] of ps.length ? nomes : []) {
      if (!r.mods.includes(mod) || r.cursoPago) continue;
      const v = ps.filter((x) => ` ${n} `.includes(` ${x} `)).length;
      if (v >= 2 && v / ps.length >= 0.6 && v / ps.length > nota) [melhor, nota] = [r, v / ps.length];
    }
  }
  memoria.set(k, melhor);
  return melhor;
}
const comLinks = (html, mod) => html.replace(/<b>(.*?)<\/b>/g, (t, x) => { const r = acharRecurso(x, mod); return r ? `<a class="fonte" href="${esc(r.url)}" target="_blank" rel="noopener" title="${esc(r.nome)}">${x}</a>` : t; });
export { acharRecurso };

// ---------- peças ----------
function linhaTarefa(t, { h = null, acaba = true, agenda = false } = {}) {
  const v = ler('t:' + t.k);
  const g = A.gasto(ler, t);
  const info = [t.tipo, t.opc && 'opcional', v === 'ja' ? 'já sabia' : v ? `feita em ${curta(v)}` : h != null ? (acaba ? tempo(h) : `${tempo(h)} hoje, de ${tempo(h + Math.max(0, A.resta(ler, t) - h))} que faltam`) : tempo(A.resta(ler, t)), !v && g && h == null && `${tempo(g)} já feitas`].filter(Boolean);
  const texto = t.proj || t.tipo === 'Entrega' ? esc(t.html) : comLinks(t.html, t.mod);
  return `<li class="tarefa${v ? ' feita' : ''}"><input type="checkbox" id="c-${esc(t.k)}" data-t="${esc(t.k)}" ${v ? 'checked' : ''} aria-describedby="i-${esc(t.k)}" />
    <div class="tarefa-corpo"><div class="tarefa-txt" data-rotulo="${esc(t.k)}">${texto}</div><div class="tarefa-info" id="i-${esc(t.k)}"><span>${info.join(' · ')}</span>${agenda && !v ? ` <button class="link-btn" type="button" data-amanha="${esc(t.k)}" data-h="${h}">Estudei ${tempo(h)}, continuo depois</button>` : ''}</div></div></li>`;
}
const tituloGrupo = (t) => (t.proj ? `Projeto: ${A.PROJETO[t.proj].title}` : t.top ? A.TOPICO[t.top].n : 'Entregas do módulo');
function agrupar(itens) {
  const g = [];
  for (const i of itens) {
    const k = i.t.mod + '|' + tituloGrupo(i.t);
    const u = g.find((x) => x.k === k);
    if (u) u.itens.push(i);
    else g.push({ k, t: i.t, itens: [i] });
  }
  return g;
}
function chipRecurso(r) {
  return `<li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.nome)}</a> <span class="meta">${esc([r.tipo, r.custo, r.idioma && r.idioma.split(/[ (]/)[0]].filter(Boolean).join(' · '))}</span></li>`;
}

// ---------- Hoje ----------
function midiaDaSemana(tipo, tema) {
  const n = Math.max(0, Math.round((A.data(A.segunda(hoje())) - A.data('2026-01-05')) / 6048e5));
  const l = MIDIA.map((m) => ({ ...m, r: REC[m.id] })).filter((m) => m.r.tipo === tipo);
  const dele = l.filter((m) => m.tema === tema);
  const pool = dele.length > 1 ? dele : l;
  return pool[n % pool.length]?.r;
}
// A matéria da etapa vem antes das doses diárias de matemática e algoritmos.
const naOrdem = (l) => [...l.filter((i) => i.t.etapa !== 'e0'), ...l.filter((i) => i.t.etapa === 'e0')];
function verHoje() {
  const d = hoje();
  const p = plano();
  const antes = inicio() > d;
  const dia = antes ? null : p.dias[d];
  const minhas = A.tarefasDoCargo(cargo());
  const feitas = minhas.filter((t) => ler('t:' + t.k) === d);
  const hFeitas = minhas.reduce((a, t) => a + A.horasNoDia(ler, t, d), 0);
  const itens = dia ? naOrdem(dia.itens) : [];
  const total = hFeitas + itens.reduce((a, i) => a + i.h, 0);
  const alvo = horas()[A.data(d).getDay()];
  const principal = itens.find((i) => i.t.etapa !== 'e0') || itens[0];
  const etapa = principal && A.ETAPA[principal.t.etapa];
  const tema = { e1: 'dados', e2: 'dados', e3: 'software', e4: 'ia', e5: 'ciencia', e6: 'software', e7: 'ia' }[etapa?.id] || 'dados';
  const rec = antes ? [] : A.recordacoes(ler, cargo(), d);
  const anki = ler('f:anki') === d;

  let corpo;
  if (antes) {
    const pri = p.dias[inicio()] || Object.values(p.dias).find((x) => x.itens.length);
    corpo = `<div class="card destaque"><h2 class="card-title">Seu plano começa ${esc(fmt(inicio(), { weekday: 'long', day: 'numeric', month: 'long' }))}</h2><p class="card-sub">Este é o primeiro dia. Quer adiantar? Comece hoje e todas as datas andam junto.</p><div class="acoes"><button class="btn btn-primary" type="button" data-comecar>Começar hoje</button><a class="btn btn-secondary" href="#visao">Ajustar horas e cargo</a></div></div>
      ${agrupar(naOrdem(pri?.itens || [])).map((g) => blocoGrupo(g, false)).join('')}`;
  } else {
    const grupos = agrupar(itens.map((i) => i));
    corpo = grupos.map((g) => blocoGrupo(g, true)).join('');
    if (!p.restam) corpo += `<div class="card destaque"><h2 class="card-title">Você terminou o plano</h2><p class="card-sub">Escolha outro cargo na visão geral para continuar por mais módulos.</p></div>`;
    else if (dia?.revisao) corpo = `<div class="card destaque"><h2 class="card-title">Semana de revisão</h2><p class="card-sub">Sem matéria nova. Zere o Anki, refaça os exercícios que você errou e dê acabamento ao último projeto público.</p></div>${corpo}`;
    else if (!itens.length) corpo += `<div class="card destaque"><h2 class="card-title">${hFeitas > 0.05 ? 'Meta do dia cumprida' : alvo ? 'Nada pendente para hoje' : 'Dia livre'}</h2><p class="card-sub">${hFeitas > 0.05 ? `Você estudou ${tempo(hFeitas)}. ` : ''}Se quiser seguir, eu trago a próxima tarefa.</p><div class="acoes"><button class="btn btn-secondary" type="button" data-extra>Trazer mais 1 hora</button></div></div>`;
    if (feitas.length) corpo += `<details class="card feitas" open><summary>Feitas hoje (${feitas.length})</summary><ul class="tarefas">${feitas.map((t) => linhaTarefa(t)).join('')}</ul></details>`;
  }

  const sem = midiaDaSemana('Seminário', tema);
  const pod = midiaDaSemana('Podcast', tema);
  const pagos = principal ? A.MOD[principal.t.mod].rec.map((i) => REC[i]).filter((r) => r.cursoPago) : [];
  $('#view-hoje').innerHTML = `
    <div class="section-head"><div><h1 class="page-title">${esc(longa(d))}</h1>
      <p class="section-sub">${etapa ? `${etapa.n ? `Etapa ${etapa.n}: ` : ''}${esc(etapa.titulo)}` : esc(A.cargoDe(cargo()).nome)}</p></div>
      ${antes ? '' : `<div class="placar"><strong>${tempo(hFeitas)}</strong> de ${tempo(total)}${barra(total ? (hFeitas / total) * 100 : 0, 'Horas de hoje')}</div>`}</div>
    <div class="duas">
      <div class="pilha">${corpo}</div>
      <aside class="pilha">
        ${antes ? '' : `<div class="card"><h2 class="card-title">Revisão, 20 min</h2><ul class="tarefas">
          <li class="tarefa${anki ? ' feita' : ''}"><input type="checkbox" id="c-anki" data-anki ${anki ? 'checked' : ''} /><label class="tarefa-corpo" for="c-anki">Anki: cartões que venceram</label></li>
          ${rec.map((r) => `<li class="tarefa"><input type="checkbox" id="r-${r.id}" data-r="${r.id}" data-n="${r.n}" /><label class="tarefa-corpo" for="r-${r.id}"><span class="tarefa-txt">Explique sem consultar: ${esc(A.TOPICO[r.id].n)}</span><span class="tarefa-info">Você deve conseguir: ${esc(A.TOPICO[r.id].pl)}</span></label></li>`).join('')}</ul>
          ${rec.length ? '' : '<p class="helper-text">Os tópicos que você termina voltam aqui em 1, 7, 30 e 90 dias.</p>'}</div>`}
        <div class="card"><h2 class="card-title">Fora da mesa</h2><ul class="lista">
          ${pod ? `<li><span class="meta">Podcast da semana, para o deslocamento</span><a href="${esc(pod.url)}" target="_blank" rel="noopener">${esc(pod.nome)}</a></li>` : ''}
          ${sem ? `<li><span class="meta">Seminário de sábado</span><a href="${esc(sem.url)}" target="_blank" rel="noopener">${esc(sem.nome)}</a></li>` : ''}</ul></div>
        ${pagos.length ? `<div class="card"><h2 class="card-title">Cursos pagos deste módulo</h2><p class="card-sub">Opcionais. As tarefas não dependem deles.</p><ul class="lista">${pagos.map(chipRecurso).join('')}</ul></div>` : ''}
      </aside>
    </div>
    ${verSemana(p)}`;
  rotular();
}
function blocoGrupo(g, agenda) {
  const m = A.MOD[g.t.mod];
  return `<div class="card"><div class="grupo-topo"><div><a class="meta" href="#trilha" data-abrir="${m.id}">${esc(m.nome)}</a><h2 class="card-title">${esc(tituloGrupo(g.t))}</h2></div><span class="badge badge-neutral">${tempo(g.itens.reduce((a, i) => a + i.h, 0))}</span></div>
    ${g.t.proj ? `<p class="card-sub">${esc(A.PROJETO[g.t.proj].description)}</p>` : ''}
    <ul class="tarefas">${g.itens.map((i) => (agenda ? linhaTarefa(i.t, { h: i.h, acaba: i.acaba, agenda: true }) : `<li class="tarefa"><div class="tarefa-corpo"><div class="tarefa-txt">${i.t.proj || i.t.tipo === 'Entrega' ? esc(i.t.html) : comLinks(i.t.html, i.t.mod)}</div><div class="tarefa-info">${i.t.tipo} · ${tempo(i.h)}</div></div></li>`)).join('')}</ul></div>`;
}
function verSemana(p) {
  const d0 = A.somaDias(A.segunda(inicio() > hoje() ? inicio() : hoje()), semanaVista * 7);
  const minhas = A.tarefasDoCargo(cargo());
  const linhas = Array.from({ length: 7 }, (_, i) => {
    const d = A.somaDias(d0, i);
    const feitos = d <= hoje() ? minhas.map((t) => ({ t, h: A.horasNoDia(ler, t, d) })).filter((x) => x.h > 0) : [];
    const prev = d >= hoje() ? p.dias[d]?.itens || [] : [];
    const g = agrupar([...feitos, ...naOrdem(prev)]);
    const h = [...feitos, ...prev].reduce((a, x) => a + x.h, 0);
    const vazio = d < inicio() ? 'Antes do início' : d < hoje() ? 'Sem registro' : p.dias[d]?.revisao ? 'Revisão' : horas()[A.data(d).getDay()] ? 'Dia concluído' : 'Livre';
    return `<li class="${d === hoje() ? 'hoje' : ''}"><span class="dia"><strong>${DIAS[A.data(d).getDay()]}</strong> ${curta(d)}</span><span class="dia-txt">${g.length ? g.map((x) => esc(tituloGrupo(x.t))).join('; ') : `<span class="meta">${vazio}</span>`}</span><span class="meta">${h ? tempo(h) : ''}</span></li>`;
  }).join('');
  const n = A.semanaDoPlano(inicio(), d0);
  return `<div class="card section-gap" id="semana"><div class="grupo-topo"><div><h2 class="card-title">Semana de ${curta(d0)} a ${curta(A.somaDias(d0, 6))}</h2><p class="card-sub">${n > 0 ? `Semana ${n} do plano. ` : ''}O que atrasar volta para o dia seguinte, sem acumular.</p></div>
    <div class="acoes sem-margem"><button class="btn btn-secondary btn-sm" type="button" data-semana="-1" aria-label="Semana anterior">←</button>${semanaVista ? '<button class="btn btn-secondary btn-sm" type="button" data-semana="0">Atual</button>' : ''}<button class="btn btn-secondary btn-sm" type="button" data-semana="1" aria-label="Próxima semana">→</button></div></div><ol class="semana">${linhas}</ol></div>`;
}
// Liga cada caixa ao texto dela sem pôr links dentro de <label>.
function rotular() {
  document.querySelectorAll('[data-rotulo]').forEach((el) => {
    el.id = 'l-' + el.dataset.rotulo;
    document.getElementById('c-' + el.dataset.rotulo)?.setAttribute('aria-labelledby', el.id);
  });
}

// ---------- Visão geral ----------
function verVisao() {
  const p = plano();
  const c = A.cargoDe(cargo());
  const mods = A.modulosDoCargo(c.id);
  const pr = A.progresso(ler, A.tarefasDoCargo(c.id));
  const hs = horas();
  const soma = hs.reduce((a, b) => a + b, 0);
  const atual = Object.values(p.dias).flatMap((d) => d.itens).find((i) => i.t.etapa !== 'e0')?.t.etapa;
  const linhas = ETAPAS.map((e) => {
    const ms = e.mods.filter((m) => mods.includes(m));
    if (!ms.length || (e.id === 'e0' && ms.every((m) => m === 'radar'))) return '';
    const ts = [...ms.flatMap((m) => A.TAREFAS[m]), ...A.projetosDoCargo(c.id).filter((x) => e.mods.includes(x.apos) || (e.mods.includes(x.mod) && !ETAPAS.some((y) => y.mods.includes(x.apos) && y !== e))).flatMap((x) => A.TAREFAS_PROJETO[x.id])].filter((t) => t.h);
    const g = A.progresso(ler, ts);
    const q = p.etapas[e.id];
    return `<li class="etapa${e.id === atual ? ' atual' : ''}"><span class="etapa-n mono" aria-hidden="true">${e.n || '↻'}</span><div class="etapa-corpo">
      <div class="grupo-topo"><div><h3>${esc(e.titulo)}</h3><p class="card-sub">${esc(e.sub)}</p></div><span class="etapa-data">${q ? `${mesAno(q.ini)} a ${mesAno(q.fim)}` : 'Concluída'}<br /><span class="mono">${num(g.h)} h</span></span></div>
      ${barra(g.pct, e.titulo)}<p class="etapa-mods">${ms.map((m) => `<a href="#trilha" data-abrir="${m}">${esc(A.MOD[m].nome)}</a>`).join(', ')}</p>
      <p class="meta">${e.n ? 'Ao terminar: ' : ''}${esc(e.alvo)}</p></div></li>`;
  }).join('');
  const f = document.activeElement?.id;
  $('#view-visao').innerHTML = `
    <div class="hero-card"><div><h1 class="hero-title">${esc(c.nome)}</h1><p class="hero-desc">${esc(c.texto)}</p>
        <div class="acoes"><a class="btn btn-primary" href="#hoje">Ver o que estudar hoje</a></div></div>
      <div class="hero-stats"><div class="stat-box"><span class="stat-value mono">${pct(pr.pct)}</span>${barra(pr.pct)}</div>
        <dl class="numeros"><div><dt>Horas feitas</dt><dd>${num(pr.ok)} de ${num(pr.h)}</dd></div><div><dt>Tarefas</dt><dd>${pr.n} de ${num(pr.total)}</dd></div><div><dt>Ritmo</dt><dd>${soma.toLocaleString('pt-BR')} h por semana</dd></div><div><dt>Término previsto</dt><dd>${p.fim ? mesAno(p.fim) : p.restam ? 'sem horas na semana' : 'concluído'}</dd></div></dl></div></div>
    <div class="grid-2 section-gap">
      <div class="card"><h2 class="card-title">Vaga que você quer</h2><p class="card-sub">O plano passa a ter só o que essa vaga pede. O que você já fez continua valendo.</p>
        <div class="pill-group">${A.CARGOS.map((x) => `<button class="pill" type="button" data-cargo="${x.id}" aria-pressed="${x.id === c.id}">${esc(x.nome)}<span class="mono"> ${num(A.tarefasDoCargo(x.id).reduce((a, t) => a + t.h, 0))} h</span></button>`).join('')}</div></div>
      <div class="card"><h2 class="card-title">Horas por dia</h2><p class="card-sub">Mude quando quiser: as datas se refazem na hora.</p>
        <div class="horas">${[1, 2, 3, 4, 5, 6, 0].map((i) => `<label for="h${i}">${DIAS[i]}<input class="input" id="h${i}" data-hora="${i}" type="number" inputmode="decimal" min="0" max="16" step="0.5" value="${hs[i]}" /></label>`).join('')}</div>
        <div class="linha-cfg"><div class="pill-group">${PRESETS.map((n) => `<button class="pill" type="button" data-preset="${n}" aria-pressed="${soma === n}">${n} h/sem</button>`).join('')}</div>
        <label class="campo" for="ini">Início<input class="input" id="ini" type="date" value="${inicio()}" /></label></div></div>
    </div>
    <div class="section-gap"><h2 class="section-title">Etapas</h2><ol class="etapas">${linhas}</ol></div>
    <div class="method-banner section-gap">
      <div><h3>Primeiro à mão, depois com IA</h3><p>Em conceito novo, desligue o autocompletar e escreva você. Use a IA para fazer perguntas e revisar, não para pular o esforço.</p></div>
      <div><h3>Só conta o que está no ar</h3><p>Cada módulo termina em entrega pública e cada projeto tem critérios de pronto e uma prova sem consulta.</p></div>
      <div><h3>Por que Python primeiro?</h3><p>Nas 181 vagas do Brasil e da América Latina, Python aparece em 77% e SQL em 73%. Java aparece em 4% e .NET em 2%, então eles entram depois, para dar base de arquitetura.</p></div>
    </div>`;
  if (f) document.getElementById(f)?.focus();
}

// ---------- Trilha ----------
const abertos = new Set();
function verTrilha() {
  const q = normal($('#buscaTrilha').value);
  const est = $('#estadoTrilha').value;
  const mods = A.modulosDoCargo(cargo());
  const p = plano();
  const v1 = Object.keys(E.estado().reg).filter((k) => k.startsWith('v1:') && ler(k)).map((k) => V1_MODULOS[k.slice(3)]).filter(Boolean);
  let achou = 0;
  const html = ETAPAS.map((e) => {
    const cs = e.mods.filter((m) => mods.includes(m)).map((m) => {
      const M = A.MOD[m];
      const g = A.progresso(ler, A.TAREFAS[m]);
      if (est === 'feito' && g.pct < 100) return '';
      if (est === 'fazer' && g.pct >= 100) return '';
      if (q && !normal([M.nome, M.why, ...M.topicos.flatMap((t) => [t.n, t.estudo.replace(/<[^>]+>/g, ''), t.pratica])].join(' ')).includes(q)) return '';
      achou++;
      const d = p.modulos[m];
      return `<details class="modulo" id="m-${m}" data-mod="${m}" ${abertos.has(m) ? 'open' : ''}><summary><span class="mod-nome">${esc(M.nome)}</span><span class="mod-meta">${M.h ? `${d ? `${mesAno(d.ini)} · ` : ''}${num(M.h)} h · ${pct(g.pct)}` : 'contínuo'}</span></summary><div class="mod-corpo">${abertos.has(m) ? corpoModulo(m) : ''}</div></details>`;
    }).join('');
    return cs ? `<section class="bloco-etapa"><h2 class="section-title">${e.n ? `${e.n}. ` : ''}${esc(e.titulo)}</h2>${cs}</section>` : '';
  }).join('');
  $('#listaTrilha').innerHTML = `${v1.length ? `<details class="card feitas"><summary>Concluídos na primeira versão do Atlas (${v1.length})</summary><p class="card-sub">Os módulos mudaram, então abra os novos e use “Já sei isso” no que você já domina.</p><ul class="lista">${v1.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}${achou ? html : '<div class="empty-state">Nenhum módulo com esses filtros. Limpe a busca ou troque o cargo na visão geral.</div>'}`;
  rotular();
}
function corpoModulo(m) {
  const M = A.MOD[m];
  const ts = A.TAREFAS[m];
  const proj = A.projetosDoCargo(cargo()).filter((x) => x.mod === m);
  const rs = M.rec.map((i) => REC[i]);
  const topicos = M.topicos.map((t) => {
    const l = ts.filter((x) => x.top === t.id);
    const n = l.filter((x) => A.feita(ler, x)).length;
    return `<details class="topico" data-top="${t.id}" ${abertos.has(t.id) ? 'open' : ''}><summary><span>${esc(t.n)}</span><span class="mod-meta">${n} de ${l.length}</span></summary>
      <dl class="niveis"><div><dt>Júnior</dt><dd>${esc(t.jr)}</dd></div><div><dt>Pleno</dt><dd>${esc(t.pl)}</dd></div><div><dt>Sênior</dt><dd>${esc(t.sr)}</dd></div><div><dt>Top 1%</dt><dd>${esc(t.top)}</dd></div></dl>
      <ul class="tarefas">${l.map((x) => (M.h ? linhaTarefa(x) : `<li class="tarefa"><div class="tarefa-corpo">${comLinks(x.html, m)}</div></li>`)).join('')}</ul>
      ${n < l.length && M.h ? `<button class="btn btn-secondary btn-sm" type="button" data-ja="${t.id}">Já sei isso</button>` : ''}</details>`;
  }).join('');
  const caixa = (titulo, lista, sub = '') => (lista.length ? `<div class="caixa"><h3>${titulo}</h3>${sub}<ul class="tarefas">${lista.map((x) => linhaTarefa(x)).join('')}</ul></div>` : '');
  const livres = rs.filter((r) => !r.cursoPago);
  const pagos = rs.filter((r) => r.cursoPago);
  return `<p class="porque">${esc(M.why)}</p>${topicos}
    ${M.h ? caixa('Entregas do módulo', ts.filter((x) => x.tipo === 'Entrega')) : ''}
    ${proj.map((x) => caixa(`Projeto: ${esc(x.title)}`, A.TAREFAS_PROJETO[x.id], `<p class="card-sub">${esc(x.description)}</p>`)).join('')}
    <div class="caixa"><h3>Material do módulo</h3><ul class="lista">${livres.map(chipRecurso).join('')}</ul>${pagos.length ? `<h3 class="sub">Cursos pagos, opcionais</h3><ul class="lista">${pagos.map(chipRecurso).join('')}</ul>` : ''}
      <button class="link-btn" type="button" data-bib="${m}">Ver tudo deste módulo na biblioteca</button></div>
    <label class="campo largo" for="n-${m}">Suas anotações<textarea class="notes-area" id="n-${m}" data-nota="${m}">${esc(ler('n:' + m) || '')}</textarea></label>`;
}

// ---------- Biblioteca ----------
function montarFiltros() {
  const tipos = [...new Set(RECURSOS.map((r) => r.tipo))].sort((a, b) => a.localeCompare(b));
  $('#bTipo').innerHTML = `<option value="">Todos os formatos</option>${tipos.map((t) => `<option>${esc(t)}</option>`).join('')}`;
  $('#bCusto').innerHTML = '<option value="">Qualquer preço</option><option value="Gratuito">Gratuitos</option><option value="cursos">Cursos pagos</option><option value="Pago">Tudo que é pago</option><option value="Misto">Parte gratuita</option>';
  $('#bMod').innerHTML = `<option value="">Todos os módulos</option>${ETAPAS.map((e) => `<optgroup label="${esc(e.titulo)}">${e.mods.map((m) => `<option value="${m}">${esc(A.MOD[m].nome)}</option>`).join('')}</optgroup>`).join('')}`;
}
const ORDEM = Object.fromEntries(ETAPAS.flatMap((e) => e.mods).map((m, i) => [m, i]));
function verBiblioteca() {
  const q = normal($('#bBusca').value).split(' ').filter(Boolean);
  const [custo, tipo, mod, idioma, est] = ['#bCusto', '#bTipo', '#bMod', '#bIdioma', '#bEstado'].map((s) => $(s).value);
  const mods = A.modulosDoCargo(cargo());
  const l = RECURSOS.filter((r) => {
    if (custo === 'cursos' ? !r.cursoPago : custo && r.custo !== custo) return false;
    if (tipo && r.tipo !== tipo) return false;
    if (mod ? !r.mods.includes(mod) : !q.length && !est && !r.mods.some((m) => mods.includes(m))) return false;
    if (idioma && !/^PT/i.test(r.idioma || '')) return false;
    if (est && !ler(`${est}:${r.id}`)) return false;
    if (!q.length) return true;
    const t = normal(`${r.nome} ${r.autor || ''} ${r.desc || ''} ${r.tipo}`);
    return q.every((x) => t.includes(x));
  }).sort((a, b) => (b.essencial || b.primeiro || 0) - (a.essencial || a.primeiro || 0) || Math.min(...a.mods.map((m) => ORDEM[m])) - Math.min(...b.mods.map((m) => ORDEM[m])));
  $('#contaBib').textContent = `${num(l.length)} de ${num(RECURSOS.length)} itens. Os essenciais vêm primeiro, na ordem do plano.`;
  const guia = custo === 'cursos' && !q.length && !mod ? guiaPagos() : '';
  $('#listaBib').innerHTML = guia + (l.length ? `<div class="library-grid">${l.slice(0, mostrarBib).map(cartao).join('')}</div>${l.length > mostrarBib ? `<div class="mais"><button class="btn btn-secondary" type="button" data-mais>Mostrar mais ${Math.min(48, l.length - mostrarBib)}</button></div>` : ''}` : '<div class="empty-state">Nada com esses filtros. Tente outro termo ou limpe um filtro.</div>');
}
function guiaPagos() {
  const mods = A.modulosDoCargo(cargo());
  const linhas = ETAPAS.map((e) => {
    const l = RECURSOS.filter((r) => r.primeiro && e.mods.includes(r.mods[0]) && mods.includes(r.mods[0]));
    return l.length ? `<tr><th scope="row">${e.n ? `${e.n}. ` : ''}${esc(e.titulo)}</th><td>${l.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.nome)}</a>`).join('<br />')}</td></tr>` : '';
  }).join('');
  return `<div class="card guia"><h2 class="card-title">Se for pagar, comece por estes</h2><p class="card-sub">Nenhum é obrigatório: o plano fecha com material gratuito e livros. Compre só o da etapa em que você está. Os preços mudam muito, então confira no site.</p><div class="table-wrap"><table class="data-table"><tbody>${linhas}</tbody></table></div></div>`;
}
function cartao(r) {
  const s = ler('s:' + r.id);
  const d = ler('d:' + r.id);
  return `<article class="res-card${d ? ' is-consumed' : ''}"><div><p class="meta">${esc([r.tipo, r.cobranca ? `pago, ${r.cobranca}` : r.custo.toLowerCase(), r.idioma].filter(Boolean).join(' · '))}</p>
    <h3 class="res-title"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.nome)}</a></h3>${r.autor ? `<p class="meta">${esc(r.autor)}</p>` : ''}${r.desc ? `<p class="res-why">${esc(r.desc)}</p>` : ''}</div>
    <div class="res-footer"><button class="btn btn-secondary btn-sm" type="button" data-marca="s:${r.id}" aria-pressed="${!!s}">${s ? 'Na fila ✓' : 'Pôr na fila'}</button><button class="btn btn-secondary btn-sm" type="button" data-marca="d:${r.id}" aria-pressed="${!!d}">${d ? 'Consumido ✓' : 'Já consumi'}</button></div></article>`;
}

// ---------- Vagas ----------
function verMercado() {
  const area = vagaArea || A.cargoDe(cargo()).area;
  const areas = Object.keys(FREQ.mundo);
  const temBR = !!FREQ.brasil[area];
  const lugar = vagaLugar === 'brasil' && !temBR ? 'mundo' : vagaLugar;
  const f = FREQ[lugar][area];
  const pm = Object.fromEntries(MODULOS.map((m) => [m.id, A.progresso(ler, A.TAREFAS[m.id]).pct]));
  const cobre = (k) => { const m = REQ[k] || []; return m.length ? m.reduce((a, x) => a + pm[x], 0) / m.length : 0; };
  const l = Object.entries(f.r).filter(([, v]) => v >= 5).sort((a, b) => b[1] - a[1]);
  const adere = l.reduce((a, [k, v]) => a + v * cobre(k), 0) / l.reduce((a, [, v]) => a + v, 0);
  const vs = VAGAS.filter((v) => area === 'Todas' || v.c === area);
  $('#view-mercado').innerHTML = `
    <div class="section-head"><div><h1 class="page-title">O que as vagas pedem</h1><p class="section-sub">683 vagas de dados e IA lidas em 29/12/2026. A barra mostra em quantas o requisito aparece.</p></div></div>
    <div class="filter-bar"><select class="select" id="vArea" aria-label="Área">${areas.map((a) => `<option ${a === area ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
      <div class="pill-group"><button class="pill" type="button" data-lugar="brasil" aria-pressed="${lugar === 'brasil'}" ${temBR ? '' : 'disabled'}>Brasil e América Latina</button><button class="pill" type="button" data-lugar="mundo" aria-pressed="${lugar === 'mundo'}">Empresas de fora</button></div></div>
    <div class="duas"><div class="card"><div class="grupo-topo"><div><h2 class="card-title">${esc(area)}: ${f.n} vagas</h2><p class="card-sub">${temBR ? '' : 'Há poucas vagas brasileiras desta área para mostrar, então os números são de empresas de fora. '}A última coluna mostra quanto do módulo correspondente você já fez.</p></div></div>
        <table class="grafico"><thead><tr><th scope="col">Requisito</th><th scope="col">Vagas que pedem</th><th scope="col">Você</th></tr></thead><tbody>${l.map(([k, v]) => `<tr title="${esc(k)}: ${v}% de ${f.n} vagas"><th scope="row"><a href="#trilha" data-abrir="${(REQ[k] || [''])[0]}">${esc(k)}</a></th><td><span class="trilho"><span class="barra" style="width:${v}%"></span></span><span class="mono valor">${v}%</span></td><td class="mono">${pct(cobre(k))}</td></tr>`).join('')}</tbody></table>
        <p class="helper-text">Contagem por palavras no texto do anúncio, então benefícios e descrição da empresa podem inflar um item. ${f.n < 60 ? 'Amostra pequena: leia como ordem de grandeza.' : ''}</p></div>
      <aside class="pilha"><div class="card"><h2 class="card-title">Sua aderência</h2><p class="stat-value mono">${pct(adere)}</p>${barra(adere, 'Aderência')}<p class="helper-text">Média do que você concluiu, com peso maior para o que as vagas mais pedem.</p></div>
        <div class="card"><h2 class="card-title">Salário em dados no Brasil</h2><table class="data-table compacta"><thead><tr><th scope="col">Nível</th><th scope="col">Faixa mensal</th><th scope="col">Quantos</th></tr></thead><tbody>${SALARIOS.map((s) => `<tr><th scope="row">${s.nivel}</th><td>${s.faixa}</td><td class="mono">${s.pct}</td></tr>`).join('')}</tbody></table><p class="helper-text">Fonte: <a href="${FONTES[1].u}" target="_blank" rel="noopener">State of Data Brazil 2025-2026</a>.</p></div></aside></div>
    <div class="card section-gap"><h2 class="card-title">Vagas no Brasil e na América Latina (${vs.length})</h2><p class="card-sub">Abertas em 29/12/2026. Leia três por semana e anote o que ainda falta.</p><ul class="vagas">${vs.slice(0, vagasTodas ? 999 : 12).map((v) => `<li><a href="${esc(v.u)}" target="_blank" rel="noopener">${esc(v.t)}</a><span class="meta">${esc(v.e)}${v.l ? ` · ${esc(v.l)}` : ''} · ${curta(v.d)}</span></li>`).join('')}</ul>${vs.length > 12 ? `<button class="btn btn-secondary btn-sm" type="button" data-vagas>${vagasTodas ? 'Mostrar menos' : 'Mostrar todas'}</button>` : ''}</div>
    <div class="card section-gap"><h2 class="card-title">Onde cada competência entra</h2><div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">Competência</th><th scope="col">Referência</th><th scope="col">Módulos</th><th scope="col">Nível</th></tr></thead><tbody>${COBERTURA.map((c) => `<tr><td>${esc(c.topico)}</td><td>${esc(c.origem)}</td><td>${c.mods.map((m) => `<a href="#trilha" data-abrir="${m}">${esc(A.MOD[m].nome)}</a>`).join(', ')}</td><td>${c.nivel}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card section-gap"><h2 class="card-title">Fontes</h2><ul class="lista">${FONTES.map((x) => `<li><a href="${x.u}" target="_blank" rel="noopener">${esc(x.t)}</a><span class="meta">${esc(x.n)}</span></li>`).join('')}</ul></div>`;
}

// ---------- Sincronizar ----------
let sync = { em: false, erro: '' };
function verSync() {
  const c = E.credenciais();
  const st = sync.em ? 'Sincronizando…' : sync.erro ? `Falhou: ${sync.erro}` : c.ultima ? `Sincronizado em ${new Date(c.ultima).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}` : '';
  $('#view-sync').innerHTML = `
    <div class="section-head"><div><h1 class="page-title">Continuar em outra máquina</h1><p class="section-sub">O progresso fica neste navegador. Sincronizar sempre junta os dois lados: nada do que você marcou se perde.</p></div></div>
    <div class="card"><div class="grupo-topo"><div><h2 class="card-title">Automático, pela sua conta do GitHub</h2><p class="card-sub">Conecte uma vez em cada máquina. Depois disso o Atlas sincroniza sozinho ao abrir e a cada mudança.</p></div><span class="badge ${c.token ? (sync.erro ? 'badge-danger' : 'badge-success') : 'badge-neutral'}">${c.token ? (sync.erro ? 'Com erro' : 'Conectado') : 'Não conectado'}</span></div>
      ${st ? `<p class="helper-text" role="status">${esc(st)}</p>` : ''}
      ${c.token ? `<div class="acoes"><button class="btn btn-primary" type="button" data-sync ${sync.em ? 'disabled' : ''}>Sincronizar agora</button><button class="btn btn-ghost" type="button" data-desconectar>Desconectar esta máquina</button></div>` : `<ol class="passos"><li><a href="https://github.com/settings/tokens/new?scopes=gist&description=Atlas%20Top%201%25" target="_blank" rel="noopener">Crie um token no GitHub</a> só com a permissão <code>gist</code>.</li><li>Cole aqui embaixo. Nas outras máquinas, use o mesmo token.</li></ol>
      <div class="linha-cfg"><label class="campo largo" for="token">Token do GitHub<input class="input" id="token" type="password" autocomplete="off" spellcheck="false" placeholder="ghp_…" /></label><button class="btn btn-primary" type="button" data-conectar>Conectar</button></div>`}
      <p class="helper-text">O token fica guardado só neste navegador e vai apenas para a API do GitHub. O Gist é secreto, mas quem tiver o endereço dele consegue ler: não escreva dados sensíveis nas anotações. Em computador emprestado, prefira o link abaixo.</p></div>
    <div class="grid-2 section-gap"><div class="card"><h2 class="card-title">Por link, sem conta</h2><p class="card-sub">Copie aqui e abra na outra máquina. O link leva o progresso e as anotações.</p><div class="acoes"><button class="btn btn-secondary" type="button" data-link>Copiar link</button></div></div>
      <div class="card"><h2 class="card-title">Por arquivo</h2><p class="card-sub">Guarde uma cópia de segurança de vez em quando.</p><div class="acoes"><button class="btn btn-secondary" type="button" data-baixar>Baixar cópia</button><label class="btn btn-secondary file-label">Abrir cópia<input id="arquivo" class="oculto" type="file" accept="application/json,.json" /></label></div></div></div>
    <div class="card section-gap"><h2 class="card-title">Zerar progresso</h2><p class="card-sub">Apaga tarefas, listas e anotações${c.token ? ', aqui e nas máquinas sincronizadas' : ' neste navegador'}. Baixe uma cópia antes.</p><div class="acoes" id="zerar"><button class="btn btn-danger" type="button" data-zerar>Zerar tudo</button></div></div>`;
}
let timerSync;
async function rodarSync(avisar) {
  if (!E.credenciais().token || sync.em) return;
  sync = { em: true, erro: '' };
  if (aba === 'sync') verSync();
  try {
    await E.sincronizar();
    sync = { em: false, erro: '' };
    if (avisar) toast('Progresso sincronizado.');
    if (!editando()) desenhar();
  } catch (e) {
    sync = { em: false, erro: navigator.onLine ? e.message : 'sem internet; tento de novo depois' };
    if (avisar) toast(`Não sincronizou: ${sync.erro}.`);
    if (aba === 'sync') verSync();
  }
}
const editando = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'checkbox';

// ---------- desenho e rotas ----------
const TELAS = { hoje: verHoje, visao: verVisao, trilha: verTrilha, biblioteca: verBiblioteca, mercado: verMercado, sync: verSync };
function desenhar() {
  const tema = ler('cfg:tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = tema;
  $('#tema').textContent = tema === 'dark' ? '☀' : '☾';
  const foco = document.activeElement?.id;
  TELAS[aba]();
  if (foco && document.activeElement?.id !== foco) document.getElementById(foco)?.focus({ preventScroll: true });
  const ts = A.tarefasDoCargo(cargo());
  $('#pctTopo').textContent = pct(A.progresso(ler, ts).pct);
  $('#rodape').textContent = `${A.cargoDe(cargo()).nome}: ${num(ts.reduce((a, t) => a + t.h, 0))} horas, ${num(ts.length)} tarefas`;
}
function ir(nova) {
  aba = ABAS.includes(nova) ? nova : 'hoje';
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('is-active', v.id === 'view-' + aba));
  document.querySelectorAll('.nav-btn').forEach((b) => (b.hash === '#' + aba ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  desenhar();
}
let alvo = null;
function rota() {
  const h = location.hash;
  if (/^#(r2|restore)=/.test(h)) return receberLink(h);
  if (h === '#conteudo') return;
  ir(h.slice(1));
  if (alvo) {
    document.getElementById('m-' + alvo)?.scrollIntoView({ block: 'start' });
    alvo = null;
  } else scrollTo(0, 0);
}
async function receberLink(h) {
  history.replaceState(null, '', '#hoje');
  ir('hoje');
  try {
    const x = await E.abrirLink(h);
    const n = Object.entries(x.reg).filter(([k, r]) => k.startsWith('t:') && r[0]).length;
    $('#aviso').innerHTML = `<div class="card destaque"><h2 class="card-title">Este link traz progresso de outra máquina</h2><p class="card-sub">${n} ${n === 1 ? 'tarefa feita' : 'tarefas feitas'}, mais as configurações e anotações. O que já está aqui continua.</p><div class="acoes"><button class="btn btn-primary" type="button" id="juntar">Juntar com o meu</button><button class="btn btn-ghost" type="button" id="ignorar">Ignorar</button></div></div>`;
    $('#juntar').onclick = () => { E.receber(x); $('#aviso').innerHTML = ''; desenhar(); toast('Progresso juntado.'); };
    $('#ignorar').onclick = () => ($('#aviso').innerHTML = '');
  } catch {
    toast('Esse link veio cortado ou não é do Atlas. Copie de novo na outra máquina.');
  }
}

document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-abrir],[data-amanha],[data-comecar],[data-extra],[data-semana],[data-cargo],[data-preset],[data-ja],[data-bib],[data-mais],[data-marca],[data-lugar],[data-vagas],[data-sync],[data-conectar],[data-desconectar],[data-link],[data-baixar],[data-zerar],[data-zerar-sim],[data-zerar-nao],#tema');
  if (!b) return;
  const d = b.dataset;
  if (b.id === 'tema') gravar('cfg:tema', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  else if ('abrir' in d) {
    if (!d.abrir) return ev.preventDefault();
    if (!A.modulosDoCargo(cargo()).includes(d.abrir)) { ev.preventDefault(); return toast(`“${A.MOD[d.abrir].nome}” fica fora do plano de ${A.cargoDe(cargo()).nome}. Escolha o plano completo na visão geral para ver.`); }
    abertos.add(d.abrir);
    alvo = d.abrir;
    $('#buscaTrilha').value = '';
    $('#estadoTrilha').value = '';
  } else if ('amanha' in d) {
    const t = A.TAREFA[d.amanha];
    const g = { ...(ler('g:' + t.k) || {}) };
    g[hoje()] = Math.min(24, (g[hoje()] || 0) + Number(d.h));
    gravar('g:' + t.k, g);
    toast('Anotado. O resto dessa tarefa entra no próximo dia.');
  } else if ('comecar' in d) gravar('cfg:inicio', hoje());
  else if ('extra' in d) { meta = { dia: hoje(), h: A.tarefasDoCargo(cargo()).reduce((a, t) => a + A.horasNoDia(ler, t, hoje()), 0) + 1 }; desenhar(); }
  else if ('semana' in d) { semanaVista = d.semana === '0' ? 0 : semanaVista + Number(d.semana); desenhar(); document.querySelector(`[data-semana="${d.semana}"]`)?.focus(); }
  else if ('cargo' in d) { vagaArea = null; gravar('cfg:cargo', d.cargo); document.querySelector(`[data-cargo="${d.cargo}"]`)?.focus(); }
  else if ('preset' in d) { const h = Math.floor((d.preset / 6) * 2) / 2; const s = Math.round((d.preset - h * 6) * 2) / 2; gravar('cfg:horas', [0, ...Array.from({ length: 6 }, (_, i) => h + (i < s * 2 ? 0.5 : 0))]); document.querySelector(`[data-preset="${d.preset}"]`)?.focus(); }
  else if ('ja' in d) { for (const t of A.TAREFAS[A.TOPICO[d.ja].mod]) if (t.top === d.ja && !A.feita(ler, t)) gravar('t:' + t.k, 'ja'); toast('Marcado como já sabido. Para desfazer, desmarque as tarefas.'); }
  else if ('bib' in d) { $('#bMod').value = d.bib; for (const s of ['#bBusca', '#bCusto', '#bTipo', '#bIdioma', '#bEstado']) $(s).value = ''; mostrarBib = 48; location.hash = '#biblioteca'; }
  else if ('mais' in d) { mostrarBib += 48; verBiblioteca(); }
  else if ('marca' in d) { gravar(d.marca, ler(d.marca) ? 0 : 1); document.querySelector(`[data-marca="${d.marca}"]`)?.focus({ preventScroll: true }); }
  else if ('lugar' in d) { vagaLugar = d.lugar; verMercado(); document.querySelector(`[data-lugar="${d.lugar}"]`)?.focus(); }
  else if ('vagas' in d) { vagasTodas = !vagasTodas; verMercado(); }
  else if ('sync' in d) rodarSync(true);
  else if ('conectar' in d) { const token = $('#token').value.trim(); if (!token) return toast('Cole o token do GitHub primeiro.'); E.salvarCredenciais({ token }); await rodarSync(true); if (sync.erro) { E.salvarCredenciais(null); verSync(); } }
  else if ('desconectar' in d) { E.salvarCredenciais(null); sync = { em: false, erro: '' }; verSync(); toast('Desconectado. O progresso continua neste navegador.'); }
  else if ('link' in d) { const l = await E.gerarLink(location.origin + location.pathname); try { await navigator.clipboard.writeText(l); toast(l.length > 8000 ? 'Link copiado. Ele é longo e alguns mensageiros cortam: prefira e-mail ou o arquivo.' : 'Link copiado. Abra na outra máquina.'); } catch { toast('O navegador bloqueou a cópia. Use a opção por arquivo.'); } }
  else if ('baixar' in d) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(E.estado())], { type: 'application/json' })); a.download = `atlas-${hoje()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  else if ('zerar' in d) { $('#zerar').innerHTML = '<button class="btn btn-danger" type="button" data-zerar-sim>Sim, apagar tudo</button><button class="btn btn-ghost" type="button" data-zerar-nao>Cancelar</button>'; $('[data-zerar-nao]').focus(); }
  else if ('zerarNao' in d) verSync();
  else if ('zerarSim' in d) { E.zerar(); toast('Progresso zerado.'); }
});
document.addEventListener('change', async (ev) => {
  const el = ev.target;
  const d = el.dataset;
  if ('t' in d) gravar('t:' + d.t, el.checked ? hoje() : 0);
  else if ('anki' in d) gravar('f:anki', el.checked ? hoje() : 0);
  else if ('r' in d) gravar('r:' + d.r, [Number(d.n) + 1, hoje()]);
  else if ('nota' in d) { clearTimeout(timerNota); nota = true; gravar('n:' + d.nota, el.value); nota = false; }
  else if ('hora' in d) { const h = [...horas()]; h[d.hora] = Math.min(16, Math.max(0, Number(el.value) || 0)); setTimeout(() => gravar('cfg:horas', h)); }
  else if (el.id === 'ini') { if (/^20\d\d-\d\d-\d\d$/.test(el.value)) setTimeout(() => gravar('cfg:inicio', el.value)); }
  else if (el.id === 'vArea') { vagaArea = el.value; vagasTodas = false; verMercado(); $('#vArea').focus(); }
  else if (el.id === 'arquivo' && el.files[0]) {
    try { E.receber(JSON.parse(await el.files[0].text())); desenhar(); toast('Cópia juntada ao seu progresso.'); } catch { toast('Esse arquivo não é uma cópia do Atlas.'); }
    el.value = '';
  }
});
let timerNota;
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.id === 'buscaTrilha' || el.id === 'estadoTrilha') verTrilha();
  else if (/^b(Busca|Custo|Tipo|Mod|Idioma|Estado)$/.test(el.id)) { mostrarBib = 48; verBiblioteca(); }
  else if (el.dataset.nota) { const k = 'n:' + el.dataset.nota; clearTimeout(timerNota); timerNota = setTimeout(() => { nota = true; gravar(k, el.value); nota = false; }, 400); }
});
let nota = false;
// Abre o conteúdo do módulo só quando precisa.
document.addEventListener('toggle', (ev) => {
  const el = ev.target;
  const id = el.dataset?.mod || el.dataset?.top;
  if (!id || !el.isConnected) return;
  if (!el.open) return abertos.delete(id);
  abertos.add(id);
  if (el.dataset.mod) {
    const c = el.querySelector('.mod-corpo');
    if (!c.innerHTML) { c.innerHTML = corpoModulo(id); rotular(); }
  }
}, true);

E.aoMudar((ok) => {
  if (!ok) toast('O navegador não deixou salvar. Baixe uma cópia em Sincronizar.');
  if (!nota) desenhar();
  clearTimeout(timerSync);
  timerSync = setTimeout(rodarSync, 4000);
});
E.aoMudarFora(() => !editando() && desenhar());
addEventListener('hashchange', rota);
addEventListener('online', () => rodarSync());
let diaAberto = hoje();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (diaAberto !== hoje()) { diaAberto = hoje(); desenhar(); }
  rodarSync();
});

E.carregar();
montarFiltros();
rota();
rodarSync();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
