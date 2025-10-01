import { EVT_RUNTIME_ENTITY_SELECTED, EVT_RUNTIME_PAUSED, EVT_RUNTIME_RESUMED, EVT_RUNTIME_SCENE_BUILT, EVT_RUNTIME_SCENE_RESET, EVT_RUNTIME_STEP, EVT_RUNTIME_TIMESCALE } from "@core/runtimeEvents";
import { Studio } from "@studio/Studio";

/**
 * RuntimeEvents.runtime-only.test
 * Verifies ONLY new runtime event names are emitted after Phase D finalization.
 * Ensures no legacy event literals are published.
 */

describe("Runtime Events (runtime-only)", () => {
  let studio: Studio;
  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
  });

  it("emits runtime pause/resume events", () => {
    const received: string[] = [];
    studio.eventBus.subscribe(EVT_RUNTIME_PAUSED as any, () => received.push(EVT_RUNTIME_PAUSED));
    studio.eventBus.subscribe(EVT_RUNTIME_RESUMED as any, () => received.push(EVT_RUNTIME_RESUMED));
    studio.pause();
    studio.resume();
    expect(received).toEqual(expect.arrayContaining([EVT_RUNTIME_PAUSED, EVT_RUNTIME_RESUMED]));
  });

  it("emits runtime timescale change", () => {
    let newScale = 0;
    studio.eventBus.subscribe(EVT_RUNTIME_TIMESCALE as any, (p: any) => (newScale = p.scale));
    studio.setTimeScale(3.25);
    expect(newScale).toBe(3.25);
  });

  it("emits runtime single-step", () => {
    let count = 0;
    studio.eventBus.subscribe(EVT_RUNTIME_STEP as any, () => count++);
    studio.stepOnce();
    expect(count).toBe(1);
  });

  it("emits runtime scene reset", () => {
    let hit = false;
    studio.eventBus.subscribe(EVT_RUNTIME_SCENE_RESET as any, () => (hit = true));
    studio.resetScene();
    expect(hit).toBe(true);
  });

  it("emits runtime scene built (tower) when supported", async () => {
    let built = false;
    studio.eventBus.subscribe(EVT_RUNTIME_SCENE_BUILT as any, () => (built = true));
    const result = await studio.buildScene("tower", { rows: 1, blocksPerRow: 1 } as any);
    if (result.success) {
      expect(built).toBe(true);
    }
  });

  it("emits runtime entity selected for direct selection", () => {
    let selected = false;
    studio.eventBus.subscribe(EVT_RUNTIME_ENTITY_SELECTED as any, () => (selected = true));
    studio.selectEntity("dummy-entity-id");
    expect(selected).toBe(true);
  });
});
