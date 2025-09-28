#!/usr/bin/env node
/**
 * duplication-gate
 * Fails when NEW duplication fragments appear compared to the baseline.
 * Baseline file: duplication-baseline.json (captured from jscpd-report.json)
 * Strategy: we only gate on NEW fingerprints so legacy duplication does not block incremental improvement.
 */

const fs = require('fs');
const { execSync } = require('child_process');

function runJscpd() {
  try {
    execSync('npx jscpd src --ignore "**/dist/**" --ignore "**/coverage/**" --reporters json --output reports/duplication --mode strict --silent', { stdio: 'inherit' });
  } catch (e) {
    // jscpd exits non-zero when threshold exceeded; we still want the report
  }
}

function loadJson(path) {
  try {
    return JSON.parse(fs.readFileSync(path, 'utf8'));
  } catch (e) {
    return null;
  }
}

function loadBaseline() {
  const baseline = loadJson('duplication-baseline.json');
  if (!baseline) {
    console.warn('⚠️  No duplication-baseline.json found; treating all current duplications as baseline (pass).');
  }
  return baseline;
}

function extractFingerprints(report) {
  if (!report || !report.duplicates) return new Set();
  // Each duplicate has a firstFile & secondFile; we create a stable fingerprint based on their locations + lines
  return new Set(report.duplicates.map(d => {
    const a = d.firstFile?.name + ':' + d.firstFile?.start?.line + '-' + d.firstFile?.end?.line;
    const b = d.secondFile?.name + ':' + d.secondFile?.start?.line + '-' + d.secondFile?.end?.line;
    // Order-independent pair key
    return [a, b].sort().join(' | ');
  }));
}

function main() {
  runJscpd();
  const current = loadJson('reports/duplication/jscpd-report.json');
  if (!current) {
    console.error('❌ duplication gate: current jscpd report missing.');
    process.exit(1);
  }
  const baseline = loadBaseline();
  if (!baseline) {
    console.log('✅ duplication gate passed (no baseline)');
    process.exit(0);
  }

  const currentSet = extractFingerprints(current);
  const baselineSet = extractFingerprints(baseline);

  const newOnes = [...currentSet].filter(fp => !baselineSet.has(fp));
  if (newOnes.length === 0) {
    console.log('✅ duplication gate passed: no new duplicated blocks.');
    process.exit(0);
  }

  console.error('❌ duplication gate failed: new duplicated code fragments detected compared to baseline:');
  newOnes.forEach(fp => console.error('  - ' + fp));
  console.error('Refactor or intentionally update duplication-baseline.json after auditing.');
  process.exit(1);
}

main();
