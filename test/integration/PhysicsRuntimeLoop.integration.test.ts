import { Studio } from "@studio/Studio";

// Integration test ensuring physics runtime loop (physics-core) is registered by rigid-body plugin
// and that its metrics update after several frames.

describe("Physics Runtime Loop (Task25)", () => {
  it("registers physics-core loop and collects metrics", async () => {
    const studio = new Studio();
    await studio.start();

    // Allow a few frames to run (graphics loop schedules callbacks). We'll simulate by manually invoking scheduler.
    const scheduler = studio.getRuntimeScheduler();
    // Tick manually a few times with nominal dt (1/60s)
    for (let i = 0; i < 5; i++) {
      scheduler.tick(1 / 60);
    }

    const diag = scheduler.getDiagnostics();
    const physicsLoop = diag.loops.find((l) => l.id === "physics-core");
    expect(physicsLoop).toBeTruthy();
    // After ticks metrics should have last/max/avg populated (non-negative numbers)
    expect(typeof physicsLoop?.last).toBe("number");
    expect(physicsLoop?.last ?? -1).toBeGreaterThanOrEqual(0);
  });
});
