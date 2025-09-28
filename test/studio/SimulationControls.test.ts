import { Studio } from "@studio/Studio";
import { createTestStudio } from "../helpers/studioTestHarness";

/**
 * Simulation Controls spec: expects Studio to expose time scaling and single-step
 * behavior. We'll simulate internal render callback manually.
 */
describe("Simulation Controls", () => {
  let studio: Studio;
  let renderCb: ((dt: number) => void) | undefined;
  let _graphicsMock: any; // renamed with underscore to satisfy linter (unused directly)
  let orchestratorMock: any;

  beforeEach(async () => {
    // Spy on existing performance.now
    const nowSpy = jest.spyOn(performance, "now");
    nowSpy.mockReset();
    // Sequence of frame times (ms): start, frame1, frame2, frame3...
    nowSpy
      .mockReturnValueOnce(1000) // start sets lastFrameTime
      .mockReturnValueOnce(1016) // first frame: 16ms
      .mockReturnValueOnce(1032) // second frame: another 16ms
      .mockReturnValue(1048); // subsequent frames default

    // Prepare graphics mock capturing addRenderCallback side-effect
    let localRenderCb: any;
    const harness = await createTestStudio({
      addRenderCallback: jest.fn((cb: any) => {
        localRenderCb = cb;
      }),
      start: jest.fn(),
      stop: jest.fn(),
      attachVisualEffects: jest.fn(),
      getCamera: jest.fn(() => ({})),
      getScene: jest.fn(() => ({ children: [] })),
      highlightSelection: jest.fn(),
      flashCollision: jest.fn(),
    });
    studio = harness.studio;
    _graphicsMock = harness.graphics;
    orchestratorMock = harness.renderOrchestrator;
    renderCb = localRenderCb;
  });

  it("applies time scale to delta", () => {
    expect(renderCb).toBeDefined();
    studio.setTimeScale?.(2); // double speed
    renderCb!(0); // dt ignored; Studio computes its own
    expect(orchestratorMock.update).toHaveBeenCalled();
    const passedDt = orchestratorMock.update.mock.calls[0][1];
    // 16ms -> 0.016s * 2 = 0.032
    expect(passedDt).toBeCloseTo(0.032, 3);
  });

  it("does not update when paused until stepOnce is invoked", () => {
    studio.pause();
    renderCb!(0);
    expect(orchestratorMock.update).not.toHaveBeenCalled();

    studio.stepOnce?.();
    renderCb!(0);
    expect(orchestratorMock.update).toHaveBeenCalledTimes(1);

    // Further frames while still paused do nothing
    renderCb!(0);
    expect(orchestratorMock.update).toHaveBeenCalledTimes(1);
  });
});
