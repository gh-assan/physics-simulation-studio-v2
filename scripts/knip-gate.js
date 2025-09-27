#!/usr/bin/env node
/**
 * knip-gate
 * Fails the commit if NEW unused files/exports appear compared to baseline.
 * Baseline: knip-baseline.json (captured earlier and committed).
 * Current: on-the-fly run `npx knip --reporter json` (stdout parsed).
 */

const { execSync } = require('child_process');

function runKnip() {
  try {
    const output = execSync('npx knip --reporter json', { stdio: ['ignore', 'pipe', 'pipe'] });
    return output.toString();
  } catch (err) {
    // knip exits non-zero when issues found; still capture stdout
    if (err.stdout) return err.stdout.toString();
    throw err;
  }
}

function loadBaseline() {
  try {
    return require('../knip-baseline.json');
  } catch (e) {
    console.error('⚠️  No knip-baseline.json found; treating all findings as baseline (no gate).');
    return null;
  }
}

function parse(jsonStr) {
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error('Failed to parse knip JSON output');
    process.exit(1);
  }
}

function main() {
  const baseline = loadBaseline();
  const currentRaw = runKnip();
  const current = parse(currentRaw);

  const baselineFiles = new Set((baseline?.files) || []);
  const currentFiles = new Set(current.files || []);

  // New files that appear now but not in baseline
  const newFiles = [...currentFiles].filter(f => !baselineFiles.has(f));

  if (newFiles.length === 0) {
    console.log('✅ knip gate passed: no new unused files.');
    process.exit(0);
  }

  console.error('❌ knip gate failed: new unused files detected compared to baseline:');
  newFiles.forEach(f => console.error('  - ' + f));
  console.error('Update baseline intentionally (if expected) by auditing and then modifying knip-baseline.json.');
  process.exit(1);
}

main();
