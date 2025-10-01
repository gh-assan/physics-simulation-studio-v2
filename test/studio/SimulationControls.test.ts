import { Studio } from "@studio/Studio";
import { createTestStudio } from "../helpers/studioTestHarness";

/**
 * Simulation Controls spec: expects Studio to expose time scaling and single-step
 * behavior. We'll simulate internal render callback manually.
 */
describe("Simulation Controls", () => {
  let studio: Studio;
  let renderCb: ((dt: number) => void) | undefined;
  let orchestratorMock: any;

  beforeEach(async () => {
    const nowSpy = jest.spyOn(performance, "now");
    nowSpy.mockReset();
    nowSpy.mockReturnValueOnce(1000).mockReturnValueOnce(1016).mockReturnValueOnce(1032).mockReturnValue(1048);

    const harness = await createTestStudio();
    studio = harness.studio;
    orchestratorMock = harness.renderOrchestrator;

    // Intercept addRenderCallback from graphics mock
    const graphics: any = harness.graphics;
    const addCb = graphics.addRenderCallback.mock.calls[0]?.[0];
    renderCb = addCb;
  });

  it("applies time scale to delta", () => {
    expect(renderCb).toBeDefined();
    studio.setTimeScale?.(2);
    renderCb!(0);
    expect(orchestratorMock.update).toHaveBeenCalled();
    const passedDt = orchestratorMock.update.mock.calls[0][0];
    expect(passedDt).toBeCloseTo(0.032, 3);
  });

  it("does not update when paused until stepOnce is invoked", () => {
    studio.pause();
    renderCb!(0);
    expect(orchestratorMock.update).not.toHaveBeenCalled();

    studio.stepOnce?.();
    renderCb!(0);
    expect(orchestratorMock.update).toHaveBeenCalledTimes(1);

    renderCb!(0);
    expect(orchestratorMock.update).toHaveBeenCalledTimes(1);
  });
});
