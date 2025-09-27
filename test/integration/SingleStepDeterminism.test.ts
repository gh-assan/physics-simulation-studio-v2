import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";

/**
 * Task 15 – Single-step determinism integration test (RED phase)
 * Validates that exactly one physics step occurs and produces a predictable displacement.
 */
describe("Runtime Single-Step Determinism (Task 15)", () => {
  let studio: Studio;
  let tick: (dt: number) => void;

  beforeEach(async () => {
    // Deterministic frame timing: stub performance.now sequence like SimulationControls test
    const nowSpy = jest.spyOn(performance, "now");
    nowSpy.mockReset();
    nowSpy
      .mockReturnValueOnce(1000) // start
      .mockReturnValueOnce(1016) // first frame 16ms
      .mockReturnValue(1032); // subsequent calls

    studio = new Studio();
    await studio.start();
    tick = (studio as any).graphics.renderCallbacks[0];
  });

  afterEach(() => studio.pause());

  it("advances exactly one physics step and produces expected small downward displacement", () => {
    (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 1,
      spacing: 1,
    });
    const entity = studio.world.getEntities()[0];
    const pos = entity.getComponent(Position)!;
    const startY = pos.y;

    studio.pause(); // ensure paused
    studio.stepOnce();
    tick(1000 / 60); // simulate single frame

    // Expected displacement under constant acceleration after one fixed step: ~0.5*g*dt^2
    const dt = 1 / 60; // default timestep
    const expectedDisplacement = 0.5 * -9.81 * dt * dt; // negative value
    const actualDisp = pos.y - startY;

    // When implementation complete, actualDisp should be close to expectedDisplacement (allow generous tolerance)
    expect(actualDisp).toBeCloseTo(expectedDisplacement, 2); // current code => 0 displacement -> RED

    // Additional ticks without another stepOnce (still paused) must not move further
    tick(1000 / 60);
    expect(pos.y).toBeCloseTo(startY + actualDisp, 6);
  });
});
