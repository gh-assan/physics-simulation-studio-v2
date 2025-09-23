#!/usr/bin/env node
/*
 * coverage-guard.js
 * Enforces minimum coverage based on coverage-baseline.json.
 * Optionally ratchets baseline upward with --ratchet when all metrics strictly exceed current baseline.
 */
const fs = require('fs');
const path = require('path');

const root = process.cwd();
const baselinePath = path.join(root, 'coverage-baseline.json');
let summaryPath = path.join(root, 'coverage', 'coverage-summary.json');
const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));

if (!fs.existsSync(baselinePath)) {
  console.error('[coverage-guard] Missing coverage-baseline.json. Initialize by running tests with coverage and creating baseline.');
  process.exit(1);
}
if (!fs.existsSync(summaryPath)) {
  // Fallback to coverage-final.json (istanbul default) and synthesize totals
  const fallback = path.join(root, 'coverage', 'coverage-final.json');
  if (!fs.existsSync(fallback)) {
    // Auto-run coverage if neither file exists (makes guard self-sufficient in safety-check pipeline)
    console.log('[coverage-guard] No coverage output found. Running jest with --coverage to generate metrics...');
    const { spawnSync } = require('child_process');
    const res = spawnSync('npx', ['jest', '--coverage'], { stdio: 'inherit' });
    if (res.status !== 0) {
      console.error('[coverage-guard] Jest coverage run failed. Aborting.');
      process.exit(res.status || 1);
    }
    // After generation, attempt to locate summary again
    if (fs.existsSync(summaryPath)) {
      const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
      runComparison(summary);
      process.exit(0);
    }
    if (!fs.existsSync(fallback)) {
      console.error('[coverage-guard] Still missing coverage artifacts after running coverage.');
      process.exit(1);
    }
  }
  const raw = JSON.parse(fs.readFileSync(fallback, 'utf8'));
  // Aggregate totals
  const total = { lines: { pct:0, covered:0, total:0 }, statements:{ pct:0, covered:0, total:0 }, functions:{ pct:0, covered:0, total:0 }, branches:{ pct:0, covered:0, total:0 } };
  for (const file of Object.keys(raw)) {
    const f = raw[file];
    if (!f) continue;
    const { lines, statements, functions, branches } = f;
    if (lines) { total.lines.covered += lines.covered; total.lines.total += lines.total; }
    if (statements) { total.statements.covered += statements.covered; total.statements.total += statements.total; }
    if (functions) { total.functions.covered += functions.covered; total.functions.total += functions.total; }
    if (branches) { total.branches.covered += branches.covered; total.branches.total += branches.total; }
  }
  for (const key of Object.keys(total)) {
    total[key].pct = total[key].total === 0 ? 100 : (total[key].covered / total[key].total) * 100;
  }
  const summary = { total: { statements: { pct: total.statements.pct }, branches: { pct: total.branches.pct }, functions: { pct: total.functions.pct }, lines: { pct: total.lines.pct } } };
  runComparison(summary);
  process.exit(0);
}
const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
runComparison(summary);

function runComparison(summary) {
  const total = summary.total;
  const metrics = ['statements','branches','functions','lines'];
  let failing = [];
  for (const m of metrics) {
    const currentPct = total[m].pct;
    const required = baseline[m];
    if (currentPct < required) {
      failing.push({ metric: m, current: currentPct, required });
    }
  }
  if (failing.length) {
    console.error('\n[coverage-guard] Coverage regression detected:');
    failing.forEach(f => console.error(`  - ${f.metric}: ${f.current.toFixed(2)}% < baseline ${f.required}%`));
    console.error('\nRef: Add tests or ratchet intentionally.');
    process.exit(1);
  }
  if (process.argv.includes('--ratchet')) {
    let canRatchet = metrics.every(m => total[m].pct > baseline[m]);
    if (canRatchet) {
      const newBaseline = { ...baseline };
      metrics.forEach(m => { newBaseline[m] = Math.floor(total[m].pct * 10) / 10; });
      newBaseline._note = 'Updated via --ratchet on ' + new Date().toISOString();
      fs.writeFileSync(baselinePath, JSON.stringify(newBaseline, null, 2));
      console.log('[coverage-guard] Baseline ratcheted upward:', newBaseline);
    } else {
      console.log('[coverage-guard] --ratchet requested but not all metrics exceeded baseline; no change.');
    }
  }
  console.log('[coverage-guard] Coverage OK.');
}
