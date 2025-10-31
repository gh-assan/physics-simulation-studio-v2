#!/usr/bin/env node
/**
 * pattern-guard.js
 * Fast static scan for architectural smell regressions.
 */
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const ALLOW_CONSOLE_IN = new Set([
  path.join(SRC_DIR, 'core', 'Logger.ts'),
  path.join(SRC_DIR, 'core', 'SharedLogger.ts'),
]);

const FORBIDDEN_NODE_IMPORTS = ['fs', 'path', 'child_process', 'os'];
// Allow specific infrastructure file to use Node APIs (server/dev tooling only)
const NODE_IMPORT_ALLOW = new Set([]); // No infrastructure Node plugin loader after Task 14
const THREE_NEW_ALLOWED = new Set([
  path.join(SRC_DIR, 'core', 'GraphicsManager.ts'),
  path.join(SRC_DIR, 'core', 'VisualEffectsSystem.ts'),
  // Allow specialized renderer inside plugin domain
  path.join(SRC_DIR, 'plugins', 'rigid-body', 'VelocityVectorRenderer.ts'),
  // Phase 32 Task: Material Policy system (strategy pattern for material creation)
  path.join(SRC_DIR, 'rendering', 'MaterialPolicyManager.ts'),
  path.join(SRC_DIR, 'rendering', 'policies', 'DeterministicPalettePolicy.ts'),
  // Phase 32 Task: Geometry Pool system (pooling pattern for geometry lifecycle)
  path.join(SRC_DIR, 'rendering', 'GeometryPoolManager.ts'),
  // Phase 32 Task: Instancing service (InstancedMesh batching)
  path.join(SRC_DIR, 'rendering', 'InstancingService.ts'),
  // Phase 32 Task: Infrastructure service (lights, grid, fog, axes helpers)
  path.join(SRC_DIR, 'rendering', 'InfrastructureService.ts'),
  // Phase 32 Task: Camera controls service (OrbitControls wrapper)
  path.join(SRC_DIR, 'rendering', 'CameraControlsService.ts'),
]);

let violations = [];

function scanFile(filePath) {
  const rel = path.relative(ROOT, filePath);
  const text = fs.readFileSync(filePath, 'utf8');

  // Raw console usage
  const consoleRegex = /console\.(log|info|warn|error|debug)\s*\(/g;
  let m;
  if (!ALLOW_CONSOLE_IN.has(filePath)) {
    while ((m = consoleRegex.exec(text)) !== null) {
      violations.push({ file: rel, line: lineNumberAt(text, m.index), rule: 'raw-console', snippet: m[0] });
    }
  }

  // (as any)
  const anyRegex = /\(\s*as\s+any\s*\)/g; // intentionally narrow
  if (anyRegex.test(text)) {
    // Re-scan for line positions
    let idx = -1;
    while ((idx = text.indexOf('(as any)', idx + 1)) !== -1) {
      violations.push({ file: rel, line: lineNumberAt(text, idx), rule: 'as-any', snippet: '(as any)' });
    }
  }

  // Node core imports
  const importRegex = /import\s+[^;]*from\s+['"]([^'"]+)['"]/g;
  while ((m = importRegex.exec(text)) !== null) {
    const spec = m[1];
    if (FORBIDDEN_NODE_IMPORTS.includes(spec) && !NODE_IMPORT_ALLOW.has(filePath)) {
      violations.push({ file: rel, line: lineNumberAt(text, m.index), rule: 'node-import', snippet: spec });
    }
  }

  // new THREE.* outside allowlist
  if (!THREE_NEW_ALLOWED.has(filePath)) {
    const threeNewRegex = /new\s+THREE\.[A-Z][A-Za-z0-9_]*/g;
    while ((m = threeNewRegex.exec(text)) !== null) {
      violations.push({ file: rel, line: lineNumberAt(text, m.index), rule: 'three-construction-outside-graphics', snippet: m[0] });
    }
  }

  // Legacy heuristic pattern (export selection) should never reappear
  if (/Object\.values\(.*module/i.test(text) || /for\s*\(\s*const\s+key\s+in\s+module/i.test(text)) {
    violations.push({ file: rel, line: 0, rule: 'legacy-dynamic-export-heuristic', snippet: 'module export iteration' });
  }

  // Legacy event literal guard (Phase D): forbid direct usage of legacy event names
  // outside the centralized runtimeEvents.ts mapping module. Tests are excluded at walker level.
  // Legacy event literals: now enforce only if they appear in executable code (not comments or doc strings)
  const LEGACY_EVENTS = [
    'application-paused',
    'application-resumed',
    'time-scale-changed',
    'single-step',
    'simulation-start',
    'entity-selected',
    'scene-reset',
    'demo-scene-built',
    'collision',
    'performance-stats',
    'runtime-performance',
    'force-applied',
    'rigid-body-debug'
  ];
  // Strip comments before scanning to reduce false positives
  const uncommented = text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/([^:])\/\/.*$/gm, '$1');
  for (const evt of LEGACY_EVENTS) {
    const regex = new RegExp(`(['"])${evt}\\1`, 'g');
    let match;
    while ((match = regex.exec(uncommented)) !== null) {
      violations.push({ file: rel, line: lineNumberAt(text, match.index), rule: 'legacy-event-literal', snippet: evt });
    }
  }
}

function lineNumberAt(text, index) {
  return text.slice(0, index).split(/\n/).length;
}

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
      // exclude tests
      if (full.includes('__tests__') || full.includes(path.join('test', ''))) continue;
      scanFile(full);
    }
  }
}

walk(SRC_DIR);

if (violations.length) {
  console.error('\n[pattern-guard] Violations found:');
  for (const v of violations) {
    console.error(` - (${v.rule}) ${v.file}:${v.line} -> ${v.snippet}`);
  }
  console.error('\nFailing due to architectural regression.');
  process.exit(1);
}
console.log('[pattern-guard] All checks passed.');
