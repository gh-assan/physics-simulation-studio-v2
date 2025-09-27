import { ApplicationEventBus } from "@core/ApplicationEventBus";

interface DemoEvents {
  a: { v: number };
  b: { k: string };
}

describe("ApplicationEventBus diagnostics", () => {
  it("reports subscriber counts and snapshot updates after unsubscribe", () => {
    const bus = new ApplicationEventBus<DemoEvents>();
    const ca1 = jest.fn();
    const ca2 = jest.fn();
    const cb1 = jest.fn();

    bus.subscribe("a", ca1);
    bus.subscribe("a", ca2);
    bus.subscribe("b", cb1);

    expect(bus.getSubscriberCount?.("a")).toBe(2);
    expect(bus.getSubscriberCount?.("b")).toBe(1);

    let snap = bus.getDiagnosticsSnapshot?.() || [];
    const entryA = snap.find((s) => s.event === "a");
    const entryB = snap.find((s) => s.event === "b");
    expect(entryA?.subscribers).toBe(2);
    expect(entryB?.subscribers).toBe(1);

    bus.unsubscribe("a", ca1);
    expect(bus.getSubscriberCount?.("a")).toBe(1);

    snap = bus.getDiagnosticsSnapshot?.() || [];
    const updatedA = snap.find((s) => s.event === "a");
    expect(updatedA?.subscribers).toBe(1);
  });
});
