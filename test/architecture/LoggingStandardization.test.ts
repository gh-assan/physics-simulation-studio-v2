import * as fs from "fs";
import * as path from "path";

/**
 * Architecture Test: Enforce logging standardization.
 * Requirements:
 * 1. ILogger must declare debug/info/warn/error methods.
 * 2. Logger implementation must implement these methods.
 * 3. No raw console.* usage in src/ except inside Logger implementation (and temporarily studio/main.ts during bootstrap until refactored).
 */

// __dirname => <projectRoot>/test/architecture. We only need to go up two levels to reach project root.
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const SRC_DIR = path.join(PROJECT_ROOT, "src");
const LOGGER_FILE = path.join(SRC_DIR, "core", "Logger.ts");
const ERROR_PROPAGATION_TEST = path.join(
  SRC_DIR,
  "plugins",
  "rigid-body",
  "__tests__",
  "validation",
  "ErrorPropagation.test.ts",
);
const TEMP_ALLOWED = [LOGGER_FILE, ERROR_PROPAGATION_TEST];

function readFileSafe(p: string) {
  return fs.readFileSync(p, "utf8");
}

describe("Architecture: Logging Standardization", () => {
  test("ILogger declares all standard methods", () => {
    const ifacePath = path.join(SRC_DIR, "interfaces", "ILogger.ts");
    const content = readFileSafe(ifacePath);
    ["setLevel", "getLevel", "debug", "info", "warn", "error"].forEach(
      (method) => {
        expect(content).toMatch(new RegExp(`\\b${method}\\s*\\(`));
      },
    );
  });

  test("Logger implements all standard methods", () => {
    const content = readFileSafe(LOGGER_FILE);
    ["setLevel", "getLevel", "debug", "info", "warn", "error"].forEach(
      (method) => {
        expect(content).toMatch(new RegExp(`${method}\\s*\\(`));
      },
    );
  });

  test("No raw console usage outside approved files", () => {
    const violations: string[] = [];

    function walk(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
          walk(full);
        } else if (e.isFile() && full.endsWith(".ts")) {
          const text = readFileSafe(full);
          if (
            /console\.(log|info|warn|error|debug)\s*\(/.test(text) &&
            !TEMP_ALLOWED.includes(full)
          ) {
            violations.push(full.replace(SRC_DIR + path.sep, "src/"));
          }
        }
      }
    }

    walk(SRC_DIR);

    if (violations.length) {
      throw new Error(
        "Raw console usage found in files (must use ILogger):\n" +
          violations.join("\n"),
      );
    }
  });
});
