import { World } from "@core/World";
import SolarSystemPlugin from "@plugins/solar-system";

function makeBag() {
  const world = new World();
  const registerRenderer = jest.fn();
  const unregisterRenderer = jest.fn();
  const bag: any = {
    world,
    eventBus: { publish: jest.fn() },
    logger: {},
    studio: { renderOrchestrator: { registerRenderer, unregisterRenderer } },
    renderingContext: { registry: {}, geometry: {}, infrastructure: {} } as any,
    controlPanelProviders: [],
  };
  return { bag, registerRenderer, unregisterRenderer };
}

describe("SolarSystem dynamic lighting toggle (control panel)", () => {
  test.skip("toggling dynamicLighting unregisters and re-registers renderer - NOT IMPLEMENTED YET", () => {
    const { bag, registerRenderer, unregisterRenderer } = makeBag();
    const plugin = new SolarSystemPlugin();
    plugin.registerWithServices(bag);

    // Initially, dynamic lighting should register once during setup
    expect(registerRenderer).toHaveBeenCalled();

    const provider = plugin.getControlPanelProvider();
    expect(provider).toBeTruthy();

    // Disable dynamic lighting via control panel
    provider!.updateParameter("rendering", "dynamicLighting", false);

    expect(unregisterRenderer).toHaveBeenCalled();

    // Re-enable dynamic lighting via control panel
    provider!.updateParameter("rendering", "dynamicLighting", true);

    // Should register again after re-enable
    expect(registerRenderer.mock.calls.length).toBeGreaterThan(1);
  });
});
