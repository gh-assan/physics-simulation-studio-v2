import fs from "fs";
import path from "path";

/**
 * Task 24 – Core Boundary Hardening (Incremental TDD)
 * Phase 1 scope: ensure physics interface does NOT leak concrete engine types.
 * Future phases (shape & parameter token bans, import bans) will be activated
 * by unskipping the corresponding tests as refactors land.
 */

const INTERFACES_DIR = path.join(__dirname, "../../src/interfaces");
const PHYSICS_PKG_PATTERN = "@dimforge/rapier3d-compat";

function read(file: string): string {
  return fs.readFileSync(file, "utf8");
}

describe("Task24 Core Boundary Hardening – Phase 1", () => {
  it("IPhysicsEngine interface MUST be generic (no Rapier imports, no concrete World return type)", () => {
    const ifaceFile = path.join(INTERFACES_DIR, "IPhysicsEngine.ts");
    if (!fs.existsSync(ifaceFile)) {
      throw new Error("IPhysicsEngine.ts not found – test cannot proceed");
    }
    const content = read(ifaceFile);
    const issues: string[] = [];
    if (content.includes(PHYSICS_PKG_PATTERN)) issues.push("imports external physics engine");
    if (/getWorld\s*\(\)\s*:\s*World\b/.test(content)) issues.push("exposes concrete World type");
    expect(issues).toEqual([]);
  });

  it.todo("core MUST NOT import external physics engine packages directly (Phase 2)");
  it.todo("core MUST NOT contain shape taxonomy tokens (Phase 3)");
  it.todo("core MUST NOT contain physics parameter tokens (Phase 3)");
});
