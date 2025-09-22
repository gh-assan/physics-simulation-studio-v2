import { readFileSync, readdirSync } from 'fs';
import path from 'path';

// Whitelist of allowed event names derived from IStudioEventMap
const allowedEvents = [
  'plugin-changed',
  'settings-changed',
  'physics-settings-changed',
  'application-paused',
  'application-resumed',
  'time-scale-changed',
  'single-step',
  'entity-selected',
  'scene-reset',
  'demo-scene-built',
  'collision',
  'drag-started',
  'drag-updated',
  'drag-ended',
];

// Simple scanner: looks for eventBus.publish('...') string literals and validates they exist in allowedEvents
function scanFileForUnknownEvents(filePath: string): string[] {
  const content = readFileSync(filePath, 'utf-8');
  const regex = /eventBus\.publish\(\s*['"]([a-zA-Z0-9_-]+)['"]/g;
  const unknown: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    const evt = match[1];
    if (!allowedEvents.includes(evt)) {
      unknown.push(`${evt} in ${path.relative(process.cwd(), filePath)}`);
    }
  }
  return unknown;
}

function collectTsFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      files.push(...collectTsFiles(full));
    } else if (e.isFile() && full.endsWith('.ts')) {
      files.push(full);
    }
  }
  return files;
}

describe('Architecture: Event bus only uses declared events', () => {
  it('should not publish unknown events', () => {
    const srcRoot = path.join(process.cwd(), 'src');
    const files = collectTsFiles(srcRoot);
    const allUnknown: string[] = [];
    for (const f of files) {
      // Skip interface definition file (contains map keys intentionally)
      if (f.endsWith('IApplicationEventBus.ts')) continue;
      allUnknown.push(...scanFileForUnknownEvents(f));
    }
    if (allUnknown.length > 0) {
      fail(`Unknown events published: \n${allUnknown.join('\n')}`);
    }
  });
});
