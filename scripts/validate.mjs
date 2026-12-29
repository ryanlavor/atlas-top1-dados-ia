import assert from 'node:assert/strict';
import { ACTS, PHASES } from '../data/curriculum.js';
import { RESOURCES } from '../data/resources.js';
import { MARKET_ROLES, COVERAGE_MATRIX, EVIDENCE_SOURCES } from '../data/coverage.js';

const resourceMap = new Map();
for (const r of RESOURCES) {
  assert.ok(r.id && !resourceMap.has(r.id), `Duplicate or missing resource id: ${r.id}`);
  assert.ok(r.url.startsWith('https://'), `Invalid URL for ${r.id}: ${r.url}`);
  new URL(r.url);
  resourceMap.set(r.id, r);
}

// Verify all required resource formats exist
const formats = new Set(RESOURCES.map((r) => r.type));
for (const req of ['Livro', 'Curso / Aula', 'Vídeo / Palestra', 'Seminário', 'Podcast', 'Paper / Doc']) {
  assert.ok(formats.has(req), `Missing resource format: ${req}`);
}

// Verify Acts & Phases hour math and referential integrity
const actHours = new Map();
let totalModules = 0;
let totalHours = 0;
for (const phase of PHASES) {
  const sumModHours = phase.modules.reduce((acc, m) => acc + m.hours, 0);
  assert.equal(sumModHours, phase.hours, `Phase ${phase.id} hours (${phase.hours}) != sum of modules (${sumModHours})`);
  actHours.set(phase.actId, (actHours.get(phase.actId) || 0) + phase.hours);
  totalHours += phase.hours;

  for (const mod of phase.modules) {
    totalModules += 1;
    assert.ok(mod.resourceIds.length > 0, `Module ${mod.id} has no resources`);
    for (const rid of mod.resourceIds) {
      assert.ok(resourceMap.has(rid), `Broken resource ref ${rid} in module ${mod.id}`);
    }
  }
}

for (const act of ACTS) {
  assert.equal(actHours.get(act.id), act.hours, `Act ${act.id} hours (${act.hours}) != sum of phases (${actHours.get(act.id)})`);
}

for (const src of EVIDENCE_SOURCES) {
  assert.ok(src.url.startsWith('https://'), `Invalid evidence URL: ${src.url}`);
  new URL(src.url);
}

assert.ok(MARKET_ROLES.length >= 4, 'Expected at least 4 market roles');
assert.ok(COVERAGE_MATRIX.length >= 15, 'Expected comprehensive coverage matrix');

console.log(
  `PASS: ${ACTS.length} acts, ${PHASES.length} phases, ${totalModules} modules, ${totalHours}h total, ${RESOURCES.length} verified resources across ${formats.size} formats.`
);
