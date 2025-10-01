import { RuntimeScheduler } from "@core/RuntimeScheduler";

describe("RuntimeScheduler", () => {
  it("ticks registered loops in priority order", async () => {
    const scheduler = new RuntimeScheduler();
    const sequence: string[] = [];
    scheduler.register({ id: "b", priority: 20, tick: () => sequence.push("b") });
    scheduler.register({ id: "a", priority: 10, tick: () => sequence.push("a") });
    scheduler.register({ id: "c", tick: () => sequence.push("c") }); // default priority 100

    scheduler.tick(0.016);
    expect(sequence).toEqual(["a", "b", "c"]);
  });

  it("skips inactive loops", () => {
    const scheduler = new RuntimeScheduler();
    const calls: string[] = [];
    scheduler.register({ id: "active", tick: () => calls.push("active") });
    scheduler.register({ id: "inactive", active: false, tick: () => calls.push("inactive") });
    scheduler.tick(0.01);
    expect(calls).toEqual(["active"]);
  });
});
