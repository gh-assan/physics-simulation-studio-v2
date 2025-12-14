import { World } from "@core/World";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { RenderingContext } from "@rendering/RenderingContext";
import { WaveField } from "../../components/WaveField";
import { WaveRuntime } from "../../components/WaveRuntime";
import { WavesPlugin } from "../../index";
import { ensureWavesEntity } from "../../services/ensureWavesEntity";

function createHeadlessRenderingContext() {
  const logger = {
    setLevel: () => {},
    getLevel: () => "silent" as const,
    debug: () => {},
    info: () => {},
    warn: () => {},
    error: () => {},
  };

  return new RenderingContext({ headless: true, logger });
}

function findAction(provider: any, groupId: string, actionId: string): () => void {
  const group = provider.getParameterGroups().find((g: any) => g.id === groupId);
  const action = group?.actions?.find((a: any) => a.id === actionId);
  if (!action?.handler) throw new Error(`Missing action ${groupId}.${actionId}`);
  return action.handler;
}

describe("WavesPlugin control panel", () => {
  it("registers a control panel provider and mutates runtime + field via actions", () => {
    const world = new World();
    const renderingContext = createHeadlessRenderingContext();

    const controlPanelProviders: any[] = [];
    const eventBus = { publish: jest.fn() };

    const bag: CoreServiceBag = {
      world,
      renderingContext: renderingContext as any,
      eventBus,
      logger: {},
      studio: {},
      controlPanelProviders,
    };

    const plugin = new WavesPlugin(undefined, undefined);
    plugin.registerWithServices(bag);

    expect(controlPanelProviders.length).toBe(1);

    const provider = controlPanelProviders[0];

    const entity = ensureWavesEntity(world, { width: 8, height: 8 });
    const runtime = entity.getComponent(WaveRuntime as any) as WaveRuntime;
    const field = entity.getComponent(WaveField as any) as WaveField;

    provider.updateParameter("runtime", "paused", true);
    expect(runtime.paused).toBe(true);

    // Pulse should add energy to the field.
    const beforePulse = Array.from(field.u);
    findAction(provider, "impulse", "pulse")();
    expect(Array.from(field.u)).not.toEqual(beforePulse);

    // Reset should clear the field.
    findAction(provider, "runtime", "reset")();
    expect(Array.from(field.u)).toEqual(beforePulse);

    // Should emit runtime-config-changed events for parameter updates.
    provider.updateParameter("wave", "waveSpeed", 2);
    expect(eventBus.publish).toHaveBeenCalled();
  });
});
