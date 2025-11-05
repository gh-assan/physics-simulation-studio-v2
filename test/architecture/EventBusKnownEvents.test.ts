import { readdirSync, readFileSync } from "fs";
import path from "path";

// Dynamically extract allowed event names from IStudioEventMap to avoid duplication
function extractAllowedEvents(): string[] {
  const ifacePath = path.join(process.cwd(), "src", "interfaces", "IApplicationEventBus.ts");
  const content = readFileSync(ifacePath, "utf-8");
  const startMarker = "export interface IStudioEventMap";
  const startIdx = content.indexOf(startMarker);
  if (startIdx === -1) throw new Error("IStudioEventMap interface not found");
  const braceStart = content.indexOf("{", startIdx);
  if (braceStart === -1) throw new Error("IStudioEventMap opening brace not found");
  let depth = 0;
  let endIdx = -1;
  for (let i = braceStart; i < content.length; i++) {
    const ch = content[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        endIdx = i;
        break;
      }
    }
  }
  if (endIdx === -1) throw new Error("IStudioEventMap closing brace not found");
  const body = content.slice(braceStart + 1, endIdx);
  // Match event keys at the top level (quoted or unquoted, followed by : { or : any)
  // Split by lines and extract only top-level keys (those not nested in braces)
  const lines = body.split("\n");
  const keys: string[] = [];
  let nestedDepth = 0;
  for (const line of lines) {
    // Track nesting depth
    for (const char of line) {
      if (char === "{") nestedDepth++;
      if (char === "}") nestedDepth--;
    }
    // Only process lines at depth 0 (top-level)
    if (nestedDepth === 0) {
      const match = line.match(/^\s*(?:['"]([a-zA-Z0-9_-]+)['"]|([a-zA-Z0-9_-]+))\s*:/);
      if (match) {
        keys.push(match[1] || match[2]);
      }
    }
  }
  if (keys.length === 0) throw new Error("No events extracted from IStudioEventMap");
  return keys;
}
const allowedEvents = extractAllowedEvents();

// Simple scanner: looks for eventBus.publish('...') string literals and validates they exist in allowedEvents
function scanFileForUnknownEvents(filePath: string): string[] {
  const content = readFileSync(filePath, "utf-8");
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
    } else if (e.isFile() && full.endsWith(".ts")) {
      files.push(full);
    }
  }
  return files;
}

describe("Architecture: Event bus only uses declared events", () => {
  it("should not publish unknown events", () => {
    const srcRoot = path.join(process.cwd(), "src");
    const files = collectTsFiles(srcRoot);
    const allUnknown: string[] = [];
    for (const f of files) {
      // Skip interface definition file (contains map keys intentionally)
      if (f.endsWith("IApplicationEventBus.ts")) continue;
      allUnknown.push(...scanFileForUnknownEvents(f));
    }
    if (allUnknown.length > 0) {
      throw new Error(`Unknown events published: \n${allUnknown.join("\n")}`);
    }
  });
  it("should keep whitelist in sync with IStudioEventMap", () => {
    // Sanity: at least one known event
    expect(allowedEvents.length).toBeGreaterThan(0);
    // If interface changes, this test automatically reflects it. We just ensure no duplicate keys.
    const dupes = allowedEvents.filter((k, i, a) => a.indexOf(k) !== i);
    expect(dupes).toHaveLength(0);
  });
});
