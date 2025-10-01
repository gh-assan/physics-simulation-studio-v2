import { RuntimeScheduler } from "@core/RuntimeScheduler";

describe("RuntimeScheduler profiling", () => {
  it("captures per-loop timing metrics and publishes event", () => {
    const scheduler = new RuntimeScheduler();
    const events: any[] = [];
    scheduler.setEventBus({ publish: (evt, payload) => events.push({ evt, payload }) });
    (scheduler as any).publishIntervalMs = 0; // speed up publish cadence
    let _spins = 0;
    scheduler.register({ id: "fast", tick: () => {} });
    scheduler.register({
      id: "slow",
      tick: () => {
        for (let i = 0; i < 5000; i++) _spins += i;
      },
    });
    for (let i = 0; i < 5; i++) scheduler.tick(1 / 60);
    const diag = scheduler.getDiagnostics();
    const slow = diag.loops.find((l) => l.id === "slow");
    const fast = diag.loops.find((l) => l.id === "fast");
    expect(slow && slow.avg && slow.avg > 0).toBeTruthy();
    expect(fast && fast.avg && fast.avg >= 0).toBeTruthy();
    expect(events.some((e) => e.evt === "runtime-loop-performance")).toBeTruthy();
  });
});
