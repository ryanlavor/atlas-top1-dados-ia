import { ACTS, PHASES } from './data/curriculum.js';
import { RESOURCES } from './data/resources.js';
import { MARKET_ROLES, COVERAGE_MATRIX, EVIDENCE_SOURCES } from './data/coverage.js';

const STORAGE_KEY = 'atlas_top1_dados_ia_v1';
const GIST_CREDS_KEY = 'atlas_top1_gist_creds_v1';
const TOTAL_HOURS = PHASES.reduce((acc, p) => acc + p.hours, 0);
const RESOURCE_MAP = new Map(RESOURCES.map((r) => [r.id, r]));

const DEFAULT_STATE = {
  theme: 'light',
  paceHours: 20,
  selectedRole: 'Todos',
  completedModules: {},
  completedCapstones: {},
  completedCheckpoints: {},
  savedResources: {},
  consumedResources: {},
  notes: {},
  openPhases: { f01: true },
  updatedAt: null,
};

let state = loadState();
let currentTab = 'visao';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(DEFAULT_STATE), ...parsed };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  state.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast('Não foi possível salvar no armazenamento local.');
  }
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatDatePt(date) {
  return date.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
}

function getProgressStats() {
  let totalModules = 0;
  let doneModules = 0;
  let doneHours = 0;
  let doneCapstones = 0;

  for (const phase of PHASES) {
    if (state.completedCapstones[phase.id]) doneCapstones += 1;
    for (const mod of phase.modules) {
      totalModules += 1;
      if (state.completedModules[mod.id]) {
        doneModules += 1;
        doneHours += mod.hours;
      }
    }
  }

  const consumedCount = Object.values(state.consumedResources).filter(Boolean).length;
  const pct = TOTAL_HOURS > 0 ? Math.round((doneHours / TOTAL_HOURS) * 100) : 0;

  return {
    totalModules,
    doneModules,
    doneHours,
    remainingHours: Math.max(0, TOTAL_HOURS - doneHours),
    doneCapstones,
    consumedCount,
    pct,
  };
}

function getPhaseProgress(phase) {
  const total = phase.modules.length;
  const done = phase.modules.filter((m) => state.completedModules[m.id]).length;
  const doneHours = phase.modules.reduce((acc, m) => acc + (state.completedModules[m.id] ? m.hours : 0), 0);
  return {
    done,
    total,
    doneHours,
    pct: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}

function getNextPendingModule() {
  for (const phase of PHASES) {
    for (const mod of phase.modules) {
      if (!state.completedModules[mod.id]) {
        return { phase, mod };
      }
    }
  }
  return null;
}

// === THEME ===
function applyTheme() {
  document.documentElement.dataset.theme = state.theme === 'dark' ? 'dark' : 'light';
  const icon = document.getElementById('themeIcon');
  if (icon) icon.textContent = state.theme === 'dark' ? '☀' : '☾';
}

// === NAVIGATION ===
function switchTab(tab, updateHash = true) {
  const validTabs = ['visao', 'trilha', 'biblioteca', 'mercado', 'sync'];
  if (!validTabs.includes(tab)) tab = 'visao';
  currentTab = tab;

  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('is-active', v.id === `view-${tab}`);
  });
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tab === tab);
  });

  if (updateHash && !location.hash.startsWith('#restore=')) {
    history.replaceState(null, '', `#${tab}`);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// === RENDER: OVERVIEW ===
function renderOverview() {
  const stats = getProgressStats();

  document.getElementById('headerProgressText').textContent = `${stats.pct}%`;
  document.getElementById('kpiPercent').textContent = `${stats.pct}%`;
  document.getElementById('kpiBar').style.width = `${stats.pct}%`;
  document.getElementById('kpiHours').textContent = `${stats.doneHours} / ${TOTAL_HOURS.toLocaleString('pt-BR')}h`;
  document.getElementById('kpiModules').textContent = `${stats.doneModules} / ${stats.totalModules}`;
  document.getElementById('kpiCapstones').textContent = `${stats.doneCapstones} / ${PHASES.length}`;
  document.getElementById('kpiResources').textContent = `${stats.consumedCount} / ${RESOURCES.length}`;

  // Role insight
  document.querySelectorAll('#roleFilterGroup .pill').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.role === state.selectedRole);
  });

  const roleBox = document.getElementById('roleInsightBox');
  if (state.selectedRole === 'Todos') {
    roleBox.innerHTML =
      '<strong>Modo Completo Top 1%:</strong> cobre integralmente <strong>Data Engineer, ML Engineer, AI Engineer e Full-Stack AI</strong>, passando por Java, .NET e aprofundamento máximo em Python.';
  } else {
    const roleObj = MARKET_ROLES.find((r) => r.id === state.selectedRole);
    const matchingMods = PHASES.flatMap((p) => p.modules).filter((m) => m.roles.includes(state.selectedRole));
    const doneMatching = matchingMods.filter((m) => state.completedModules[m.id]).length;
    const rolePct = matchingMods.length ? Math.round((doneMatching / matchingMods.length) * 100) : 0;
    roleBox.innerHTML = `
      <strong>${escapeHtml(roleObj.title)}</strong> · <span class="mono">${doneMatching}/${matchingMods.length} módulos-chave (${rolePct}%)</span><br/>
      Fases prioritárias: <strong>${roleObj.keyPhases.join(', ')}</strong>. ${escapeHtml(roleObj.differentiator)}
    `;
  }

  // Pace simulator
  const pace = Number(state.paceHours) || 20;
  document.getElementById('paceSlider').value = pace;
  document.getElementById('paceBadge').textContent = `${pace}h / sem`;
  document.querySelectorAll('[data-pace]').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.pace) === pace);
  });

  const remainingWeeks = Math.ceil(stats.remainingHours / pace);
  const remainingMonths = (remainingWeeks / 4.33).toFixed(1).replace('.', ',');
  const finishDate = new Date();
  finishDate.setDate(finishDate.getDate() + remainingWeeks * 7);

  document.getElementById('paceSummary').innerHTML = `
    <div>
      <span class="pace-metric-label">Semanas restantes</span>
      <span class="pace-metric-val">${remainingWeeks} sem</span>
    </div>
    <div>
      <span class="pace-metric-label">Duração estimada</span>
      <span class="pace-metric-val">${remainingMonths} meses</span>
    </div>
    <div>
      <span class="pace-metric-label">Previsão de término</span>
      <span class="pace-metric-val">${formatDatePt(finishDate)}</span>
    </div>
  `;

  // Next up
  const nextUp = getNextPendingModule();
  const nextEl = document.getElementById('nextUpCard');
  if (nextUp) {
    nextEl.innerHTML = `
      <div>
        <div class="next-up-meta">PRÓXIMO PASSO RECOMENDADO · ${escapeHtml(nextUp.phase.code)} · ${nextUp.mod.hours}h</div>
        <h3 class="next-up-title">${escapeHtml(nextUp.mod.title)}</h3>
        <p class="next-up-sub">${escapeHtml(nextUp.phase.title)} — ${nextUp.mod.skills.slice(0, 3).join(' · ')}</p>
      </div>
      <button class="btn btn-primary" id="btnGoNextPhase" type="button">Estudar esta fase</button>
    `;
    document.getElementById('btnGoNextPhase').addEventListener('click', () => {
      openAndFocusPhase(nextUp.phase.id);
    });
  } else {
    nextEl.innerHTML = `
      <div>
        <div class="next-up-meta">TRILHA CONCLUÍDA</div>
        <h3 class="next-up-title">Você concluiu todos os 40 módulos do Atlas Top 1%!</h3>
        <p class="next-up-sub">Revise seus projetos Capstone e mantenha-se atualizado pelos seminários e podcasts da Biblioteca.</p>
      </div>
    `;
  }

  // Acts grid
  const actsHtml = ACTS.map((act) => {
    const actPhases = PHASES.filter((p) => p.actId === act.id);
    const actWeeks = Math.ceil(act.hours / pace);
    const actDoneHours = actPhases.reduce(
      (acc, p) => acc + p.modules.reduce((mAcc, m) => mAcc + (state.completedModules[m.id] ? m.hours : 0), 0),
      0
    );
    const actPct = Math.round((actDoneHours / act.hours) * 100);
    const badgeClass =
      act.color === 'amber'
        ? 'badge-warning'
        : act.color === 'emerald'
          ? 'badge-success'
          : act.color === 'violet'
            ? 'badge-violet'
            : 'badge-primary';

    const rows = actPhases
      .map((p) => {
        const pr = getPhaseProgress(p);
        const pWeeks = Math.max(1, Math.ceil(p.hours / pace));
        const highlighted = state.selectedRole === 'Todos' || p.roles.includes(state.selectedRole);
        return `
          <button class="act-phase-row" data-open-phase="${p.id}" type="button" style="opacity: ${highlighted ? 1 : 0.55}">
            <span class="act-phase-left">
              <span class="badge badge-neutral mono">${escapeHtml(p.code)}</span>
              <span class="act-phase-name">${escapeHtml(p.title)}</span>
            </span>
            <span class="mono" style="font-size:12px;color:var(--text-muted);flex-shrink:0;">
              ${pr.pct}% · ${pWeeks}sem
            </span>
          </button>
        `;
      })
      .join('');

    return `
      <article class="act-card">
        <div class="act-top">
          <span class="badge ${badgeClass} mono">${escapeHtml(act.code)}</span>
          <span class="mono" style="font-size:12px;color:var(--text-muted);">${act.hours}h · ~${actWeeks} semanas · ${actPct}%</span>
        </div>
        <div>
          <h3 class="act-title">${escapeHtml(act.title)}</h3>
          <p class="act-sub">${escapeHtml(act.subtitle)}</p>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width: ${actPct}%"></div></div>
        <div class="act-phase-list">${rows}</div>
      </article>
    `;
  }).join('');

  const actsContainer = document.getElementById('actsOverviewGrid');
  actsContainer.innerHTML = actsHtml;
  actsContainer.querySelectorAll('[data-open-phase]').forEach((btn) => {
    btn.addEventListener('click', () => openAndFocusPhase(btn.dataset.openPhase));
  });
}

function openAndFocusPhase(phaseId) {
  state.openPhases[phaseId] = true;
  saveState();
  switchTab('trilha');
  renderRoadmap();
  requestAnimationFrame(() => {
    const el = document.getElementById(`phase-${phaseId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

// === RENDER: ROADMAP ===
function renderRoadmap() {
  const query = (document.getElementById('roadmapSearch')?.value || '').trim().toLowerCase();
  const actFilter = document.getElementById('filterAct')?.value || 'all';
  const langFilter = document.getElementById('filterLang')?.value || 'all';
  const statusFilter = document.getElementById('filterStatus')?.value || 'all';
  const pace = Number(state.paceHours) || 20;

  const filteredPhases = PHASES.filter((phase) => {
    if (actFilter !== 'all' && phase.actId !== actFilter) return false;
    if (langFilter !== 'all' && !phase.languages.includes(langFilter)) return false;

    const prog = getPhaseProgress(phase);
    if (statusFilter === 'done' && prog.pct < 100) return false;
    if (statusFilter === 'pending' && prog.pct === 100) return false;

    if (query) {
      const blob = [
        phase.code,
        phase.title,
        phase.summary,
        phase.whyJobs,
        phase.capstone.title,
        ...phase.languages,
        ...phase.modules.flatMap((m) => [m.title, ...m.skills]),
      ]
        .join(' ')
        .toLowerCase();
      if (!blob.includes(query)) return false;
    }
    return true;
  });

  const container = document.getElementById('roadmapList');
  if (filteredPhases.length === 0) {
    container.innerHTML = `<div class="empty-state">Nenhuma fase encontrada com os filtros atuais. Limpe a busca ou troque o filtro.</div>`;
    return;
  }

  container.innerHTML = filteredPhases
    .map((phase) => {
      const prog = getPhaseProgress(phase);
      const isOpen = Boolean(state.openPhases[phase.id]);
      const pWeeks = Math.max(1, Math.ceil(phase.hours / pace));
      const roleMatch = state.selectedRole !== 'Todos' && phase.roles.includes(state.selectedRole);
      const langBadges = phase.languages
        .map((l) => `<span class="badge ${l === 'Python' ? 'badge-success' : l === 'Java / JVM' || l === '.NET / C#' ? 'badge-warning' : 'badge-neutral'}">${escapeHtml(l)}</span>`)
        .join('');

      const modulesHtml = phase.modules
        .map((mod) => {
          const isDone = Boolean(state.completedModules[mod.id]);
          const resChips = mod.resourceIds
            .map((rid) => RESOURCE_MAP.get(rid))
            .filter(Boolean)
            .map(
              (r) =>
                `<a class="res-link-chip" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.type)} · ${escapeHtml(r.title)} ↗</a>`
            )
            .join('');

          return `
            <div class="module-item ${isDone ? 'is-done' : ''}">
              <input class="module-check" type="checkbox" data-mod-check="${mod.id}" ${isDone ? 'checked' : ''} aria-label="Concluir ${escapeHtml(mod.title)}" />
              <div class="module-content">
                <div class="module-top">
                  <h3 class="module-title">${escapeHtml(mod.title)}</h3>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <span class="badge ${mod.depth === 'Dominar' ? 'badge-primary' : 'badge-neutral'}">${escapeHtml(mod.depth)}</span>
                    <span class="badge badge-neutral mono">${mod.hours}h</span>
                  </div>
                </div>
                <div class="module-skills">
                  ${mod.skills.map((s) => `<span class="skill-tag">${escapeHtml(s)}</span>`).join('')}
                </div>
                <div class="module-resources">${resChips}</div>
              </div>
            </div>
          `;
        })
        .join('');

      const capDone = Boolean(state.completedCapstones[phase.id]);
      const chkDone = Boolean(state.completedCheckpoints[phase.id]);
      const noteVal = state.notes[phase.id] || '';

      return `
        <article id="phase-${phase.id}" class="phase-card ${isOpen ? 'is-open' : ''} ${roleMatch ? 'is-role-match' : ''}">
          <button class="phase-header" data-toggle-phase="${phase.id}" type="button" aria-expanded="${isOpen}">
            <div class="phase-header-left">
              <div class="phase-badges">
                <span class="badge badge-primary mono">${escapeHtml(phase.code)}</span>
                <span class="badge badge-neutral mono">${phase.hours}h · ~${pWeeks} sem</span>
                ${langBadges}
                ${prog.pct === 100 ? '<span class="badge badge-success">Concluída</span>' : ''}
              </div>
              <h2 class="phase-title">${escapeHtml(phase.title)}</h2>
            </div>
            <div class="phase-header-right">
              <span class="phase-pct">${prog.done}/${prog.total} (${prog.pct}%)</span>
              <span class="chevron" aria-hidden="true">▼</span>
            </div>
          </button>

          <div class="phase-body">
            <p class="card-sub" style="margin-top:16px;">${escapeHtml(phase.summary)}</p>

            <div class="phase-why">
              <strong>Por que isso importa nas vagas de Dados &amp; IA:</strong> ${escapeHtml(phase.whyJobs)}
            </div>

            <div class="modules-list">${modulesHtml}</div>

            <div class="capstone-grid">
              <div class="capstone-box">
                <span class="badge badge-primary mono">PROJETO CAPSTONE</span>
                <h4>${escapeHtml(phase.capstone.title)}</h4>
                <p>${escapeHtml(phase.capstone.description)}</p>
                <ul class="criteria-list">
                  ${phase.capstone.criteria.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
                </ul>
                <label class="check-row">
                  <input type="checkbox" data-capstone-check="${phase.id}" ${capDone ? 'checked' : ''} />
                  <span>Projeto entregue e publicado no GitHub</span>
                </label>
              </div>

              <div class="checkpoint-box">
                <span class="badge badge-warning mono">CHECKPOINT · MODO FORJA (SEM IA)</span>
                <h4>Prova de Retenção Real</h4>
                <p>${escapeHtml(phase.capstone.checkpoint)}</p>
                <label class="check-row">
                  <input type="checkbox" data-checkpoint-check="${phase.id}" ${chkDone ? 'checked' : ''} />
                  <span>Passei no checkpoint sem consulta / sem autocompletar</span>
                </label>
              </div>
            </div>

            <div class="notes-block">
              <div class="notes-header">
                <span>Caderno de Engenharia da ${escapeHtml(phase.code)}</span>
                <span class="mono" style="font-size:12px;color:var(--text-muted);" id="note-status-${phase.id}">Salvo localmente</span>
              </div>
              <textarea class="notes-area" data-note-phase="${phase.id}" placeholder="Registre aprendizados, links do seu repositório, dúvidas ou decisões técnicas desta fase...">${escapeHtml(noteVal)}</textarea>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  // Bind phase events
  container.querySelectorAll('[data-toggle-phase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.togglePhase;
      state.openPhases[pid] = !state.openPhases[pid];
      saveState();
      renderRoadmap();
    });
  });

  container.querySelectorAll('[data-mod-check]').forEach((input) => {
    input.addEventListener('change', () => {
      const mid = input.dataset.modCheck;
      state.completedModules[mid] = input.checked;
      saveState();
      renderOverview();
      renderRoadmap();
    });
  });

  container.querySelectorAll('[data-capstone-check]').forEach((input) => {
    input.addEventListener('change', () => {
      state.completedCapstones[input.dataset.capstoneCheck] = input.checked;
      saveState();
      renderOverview();
    });
  });

  container.querySelectorAll('[data-checkpoint-check]').forEach((input) => {
    input.addEventListener('change', () => {
      state.completedCheckpoints[input.dataset.checkpointCheck] = input.checked;
      saveState();
    });
  });

  container.querySelectorAll('[data-note-phase]').forEach((area) => {
    area.addEventListener('input', () => {
      const pid = area.dataset.notePhase;
      state.notes[pid] = area.value;
      saveState();
      const status = document.getElementById(`note-status-${pid}`);
      if (status) status.textContent = 'Salvo agora';
    });
  });
}

// === RENDER: LIBRARY ===
function renderLibrary() {
  const query = (document.getElementById('libSearch')?.value || '').trim().toLowerCase();
  const typeFilter = document.getElementById('libType')?.value || 'all';
  const areaFilter = document.getElementById('libArea')?.value || 'all';
  const costFilter = document.getElementById('libCost')?.value || 'all';
  const stateFilter = document.getElementById('libState')?.value || 'all';

  const items = RESOURCES.filter((r) => {
    if (typeFilter !== 'all' && r.type !== typeFilter) return false;
    if (areaFilter !== 'all' && r.area !== areaFilter) return false;
    if (costFilter !== 'all' && r.cost !== costFilter) return false;
    if (stateFilter === 'saved' && !state.savedResources[r.id]) return false;
    if (stateFilter === 'done' && !state.consumedResources[r.id]) return false;
    if (query) {
      const blob = `${r.title} ${r.author} ${r.area} ${r.language} ${r.type} ${r.whyTop1}`.toLowerCase();
      if (!blob.includes(query)) return false;
    }
    return true;
  });

  document.getElementById('bibCounter').textContent = `${items.length} de ${RESOURCES.length} recursos`;

  const grid = document.getElementById('libraryGrid');
  if (items.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">Nenhum recurso encontrado para os filtros aplicados.</div>`;
    return;
  }

  grid.innerHTML = items
    .map((r) => {
      const isSaved = Boolean(state.savedResources[r.id]);
      const isDone = Boolean(state.consumedResources[r.id]);
      const typeClass =
        r.type === 'Livro'
          ? 'badge-primary'
          : r.type === 'Curso / Aula'
            ? 'badge-success'
            : r.type === 'Podcast' || r.type === 'Seminário'
              ? 'badge-violet'
              : 'badge-warning';

      return `
        <article class="res-card ${isDone ? 'is-consumed' : ''}">
          <div>
            <div class="res-top-row">
              <span class="badge ${typeClass}">${escapeHtml(r.type)}</span>
              <span class="badge ${r.cost === 'Gratuito' ? 'badge-success' : 'badge-neutral'}">${escapeHtml(r.cost)}</span>
            </div>
            <h3 class="res-title">${escapeHtml(r.title)}</h3>
            <div class="res-author">${escapeHtml(r.author)} · ${escapeHtml(r.area)}</div>
            <p class="res-why">${escapeHtml(r.whyTop1)}</p>
          </div>

          <div class="res-footer">
            <a class="btn btn-secondary btn-sm" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">Abrir recurso ↗</a>
            <div class="res-actions">
              <button class="btn btn-sm ${isSaved ? 'btn-primary' : 'btn-ghost'}" data-save-res="${r.id}" type="button">
                ${isSaved ? '★ Na fila' : '☆ Salvar'}
              </button>
              <button class="btn btn-sm ${isDone ? 'btn-primary' : 'btn-ghost'}" data-done-res="${r.id}" type="button">
                ${isDone ? '✓ Lido' : 'Marcar lido'}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-save-res]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.saveRes;
      state.savedResources[id] = !state.savedResources[id];
      saveState();
      renderLibrary();
    });
  });

  grid.querySelectorAll('[data-done-res]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.doneRes;
      state.consumedResources[id] = !state.consumedResources[id];
      saveState();
      renderOverview();
      renderLibrary();
    });
  });
}

// === RENDER: MARKET & COVERAGE ===
function renderMarket() {
  document.getElementById('marketRolesGrid').innerHTML = MARKET_ROLES.map(
    (role) => `
    <article class="role-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <h3>${escapeHtml(role.title)}</h3>
        <span class="badge badge-primary mono">${role.keyPhases.join(' · ')}</span>
      </div>
      <div class="badge badge-neutral" style="align-self:flex-start;">${escapeHtml(role.demand)}</div>
      <div class="module-skills">
        ${role.coreStack.map((s) => `<span class="skill-tag">${escapeHtml(s)}</span>`).join('')}
      </div>
      <p class="role-note"><strong>Diferencial Top 1%:</strong> ${escapeHtml(role.differentiator)}</p>
      <p class="role-note"><strong>O que reprova:</strong> ${escapeHtml(role.antiPattern)}</p>
    </article>
  `
  ).join('');

  document.getElementById('coverageTableBody').innerHTML = COVERAGE_MATRIX.map(
    (row) => `
    <tr>
      <td><strong>${escapeHtml(row.topic)}</strong></td>
      <td>${escapeHtml(row.source)}</td>
      <td><span class="badge ${row.phase === 'Fora do Core' ? 'badge-neutral' : 'badge-primary'} mono">${escapeHtml(row.phase)}</span></td>
      <td>${escapeHtml(row.depth)}</td>
      <td>${escapeHtml(row.note)}</td>
    </tr>
  `
  ).join('');

  document.getElementById('evidenceList').innerHTML = EVIDENCE_SOURCES.map(
    (src) => `
    <div class="evidence-row">
      <div>
        <span class="badge badge-neutral mono">${escapeHtml(src.id)}</span>
        <strong style="margin-left:8px;">${escapeHtml(src.title)}</strong>
        <span style="margin-left:8px;font-size:12px;color:var(--text-muted);">${escapeHtml(src.kind)}</span>
      </div>
      <a class="btn btn-secondary btn-sm" href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">Conferir fonte ↗</a>
    </div>
  `
  ).join('');
}

// === SYNC & TRANSFER ===
function encodeStateToBase64(obj) {
  const compact = {
    p: obj.paceHours,
    r: obj.selectedRole,
    t: obj.theme,
    m: Object.keys(obj.completedModules).filter((k) => obj.completedModules[k]),
    c: Object.keys(obj.completedCapstones).filter((k) => obj.completedCapstones[k]),
    k: Object.keys(obj.completedCheckpoints).filter((k) => obj.completedCheckpoints[k]),
    s: Object.keys(obj.savedResources).filter((k) => obj.savedResources[k]),
    d: Object.keys(obj.consumedResources).filter((k) => obj.consumedResources[k]),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function decodeStateFromBase64(encoded) {
  const padded = encoded.replaceAll('-', '+').replaceAll('_', '/') + '==='.slice((encoded.length + 3) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  const compact = JSON.parse(new TextDecoder().decode(bytes));

  const toMap = (arr = []) => Object.fromEntries(arr.map((k) => [k, true]));
  return {
    ...structuredClone(DEFAULT_STATE),
    paceHours: compact.p || 20,
    selectedRole: compact.r || 'Todos',
    theme: compact.t || 'light',
    completedModules: toMap(compact.m),
    completedCapstones: toMap(compact.c),
    completedCheckpoints: toMap(compact.k),
    savedResources: toMap(compact.s),
    consumedResources: toMap(compact.d),
  };
}

function checkMagicLinkRestore() {
  if (!location.hash.startsWith('#restore=')) return;
  try {
    const payload = location.hash.slice('#restore='.length);
    const restored = decodeStateFromBase64(payload);
    state = { ...state, ...restored };
    saveState();
    history.replaceState(null, '', '#visao');
    showToast('Progresso restaurado com sucesso pelo Link Mágico!');
  } catch {
    showToast('Link de restauração inválido ou incompleto.');
  }
}

function loadGistCreds() {
  try {
    return JSON.parse(localStorage.getItem(GIST_CREDS_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveGistCreds(token, gistId) {
  localStorage.setItem(GIST_CREDS_KEY, JSON.stringify({ token, gistId }));
  updateGistStatusUI();
}

function updateGistStatusUI() {
  const creds = loadGistCreds();
  const tokenEl = document.getElementById('gistToken');
  const idEl = document.getElementById('gistId');
  const badge = document.getElementById('gistStatusBadge');
  if (tokenEl && creds.token) tokenEl.value = creds.token;
  if (idEl && creds.gistId) idEl.value = creds.gistId;
  if (badge) {
    if (creds.token && creds.gistId) {
      badge.textContent = `Conectado · ${creds.gistId.slice(0, 8)}…`;
      badge.className = 'badge badge-success mono';
    } else if (creds.token) {
      badge.textContent = 'Token salvo (pronto para criar Gist)';
      badge.className = 'badge badge-warning';
    } else {
      badge.textContent = 'Não conectado';
      badge.className = 'badge badge-neutral';
    }
  }
}

async function pushToGist() {
  const token = document.getElementById('gistToken').value.trim();
  const gistId = document.getElementById('gistId').value.trim();
  if (!token) {
    showToast('Informe seu GitHub Personal Access Token (escopo gist).');
    return;
  }

  const body = {
    description: 'Atlas Top 1% — Progresso de Estudos em Engenharia, Dados & IA',
    public: false,
    files: {
      'atlas-top1-progress.json': {
        content: JSON.stringify(state, null, 2),
      },
    },
  };

  try {
    const url = gistId ? `https://api.github.com/gists/${encodeURIComponent(gistId)}` : 'https://api.github.com/gists';
    const method = gistId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    saveGistCreds(token, data.id);
    showToast('Progresso salvo na nuvem (GitHub Gist privado)!');
  } catch (err) {
    showToast(`Falha ao sincronizar com GitHub Gist (${err.message}).`);
  }
}

async function pullFromGist() {
  const token = document.getElementById('gistToken').value.trim();
  const gistId = document.getElementById('gistId').value.trim();
  if (!token || !gistId) {
    showToast('Informe o Token e o ID do Gist para baixar seu progresso.');
    return;
  }
  try {
    const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const content = data.files?.['atlas-top1-progress.json']?.content;
    if (!content) throw new Error('Arquivo de progresso não encontrado no Gist');
    const parsed = JSON.parse(content);
    state = { ...structuredClone(DEFAULT_STATE), ...parsed };
    saveState();
    saveGistCreds(token, gistId);
    applyTheme();
    renderAll();
    showToast('Progresso baixado da nuvem com sucesso!');
  } catch (err) {
    showToast(`Erro ao baixar do Gist (${err.message}).`);
  }
}

function renderAll() {
  renderOverview();
  renderRoadmap();
  renderLibrary();
  renderMarket();
  updateGistStatusUI();
}

// === INIT ===
function init() {
  checkMagicLinkRestore();
  applyTheme();
  renderAll();

  // Initial route from hash
  const hashTab = location.hash.replace('#', '');
  if (['visao', 'trilha', 'biblioteca', 'mercado', 'sync'].includes(hashTab)) {
    switchTab(hashTab, false);
  }

  // Navigation buttons
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.jump));
  });
  document.querySelector('.brand').addEventListener('click', (e) => {
    e.preventDefault();
    switchTab('visao');
  });

  // Continue button
  document.getElementById('btnContinueStudy').addEventListener('click', () => {
    const next = getNextPendingModule();
    if (next) openAndFocusPhase(next.phase.id);
    else switchTab('trilha');
  });

  // Theme toggle
  document.getElementById('themeToggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyTheme();
  });

  // Role filter
  document.querySelectorAll('#roleFilterGroup .pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedRole = btn.dataset.role;
      saveState();
      renderOverview();
      renderRoadmap();
    });
  });

  // Pace controls
  document.getElementById('paceSlider').addEventListener('input', (e) => {
    state.paceHours = Number(e.target.value);
    saveState();
    renderOverview();
    renderRoadmap();
  });
  document.querySelectorAll('[data-pace]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.paceHours = Number(btn.dataset.pace);
      saveState();
      renderOverview();
      renderRoadmap();
    });
  });

  // Roadmap filters & expand/collapse
  ['roadmapSearch', 'filterAct', 'filterLang', 'filterStatus'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderRoadmap);
    document.getElementById(id).addEventListener('change', renderRoadmap);
  });
  document.getElementById('btnExpandAll').addEventListener('click', () => {
    PHASES.forEach((p) => (state.openPhases[p.id] = true));
    saveState();
    renderRoadmap();
  });
  document.getElementById('btnCollapseAll').addEventListener('click', () => {
    PHASES.forEach((p) => (state.openPhases[p.id] = false));
    saveState();
    renderRoadmap();
  });

  // Library filters
  ['libSearch', 'libType', 'libArea', 'libCost', 'libState'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderLibrary);
    document.getElementById(id).addEventListener('change', renderLibrary);
  });

  // Sync actions
  document.getElementById('btnCopyMagicLink').addEventListener('click', async () => {
    const encoded = encodeStateToBase64(state);
    const link = `${location.origin}${location.pathname}#restore=${encoded}`;
    try {
      await navigator.clipboard.writeText(link);
      showToast('Link Mágico copiado! Abra em qualquer outra máquina.');
    } catch {
      prompt('Copie este Link Mágico:', link);
    }
  });

  document.getElementById('btnExportJson').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `atlas-top1-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Backup JSON baixado!');
  });

  document.getElementById('inputImportJson').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      state = { ...structuredClone(DEFAULT_STATE), ...parsed };
      saveState();
      applyTheme();
      renderAll();
      showToast('Backup importado com sucesso!');
    } catch {
      showToast('Arquivo JSON inválido.');
    } finally {
      e.target.value = '';
    }
  });

  document.getElementById('btnGistPush').addEventListener('click', pushToGist);
  document.getElementById('btnGistPull').addEventListener('click', pullFromGist);
  document.getElementById('btnGistClear').addEventListener('click', () => {
    localStorage.removeItem(GIST_CREDS_KEY);
    document.getElementById('gistToken').value = '';
    document.getElementById('gistId').value = '';
    updateGistStatusUI();
    showToast('Credenciais removidas deste navegador.');
  });

  document.getElementById('btnResetProgress').addEventListener('click', () => {
    if (!confirm('Tem certeza que deseja zerar todo o seu progresso e anotações neste navegador?')) return;
    state = structuredClone(DEFAULT_STATE);
    saveState();
    applyTheme();
    renderAll();
    showToast('Progresso local resetado.');
  });
}

init();
