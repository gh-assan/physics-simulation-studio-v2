import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IRuntimeLoopV2 } from "@interfaces/IRuntimeLoopV2";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";

/**
 * SolarSystemPlugin (Phase 1 skeleton)
 * ------------------------------------
 * Minimal implementation to pass initial TDD test:
 * - Registers runtime loop with id `solar-system-physics` priority 85.
 * - Exposes a simple control panel provider with a single time scale parameter.
 * - No core/world modifications beyond allowed service bag usage.
 */
export class SolarSystemPlugin implements ISimulationPlugin {
  private timeScale = 1; // adjustable via control panel provider
  private loopRegistered = false;
  private loopRef: IRuntimeLoopV2 | undefined;

  // Accept optional unused parameters to stay compatible with generated factory signature
  constructor(..._args: any[]) {
    // no-op: future phases may consume world reference if needed
  }

  getName(): string {
    return "Solar System Plugin";
  }

  /** Service-bag based registration (preferred path). */
  registerWithServices(bag: CoreServiceBag): void {
    // Register runtime loop once
    if (bag.scheduler && !this.loopRegistered) {
      this.loopRef = {
        id: "solar-system-physics",
        priority: 85, // Chosen: run after physics-core (90) would be higher; we pick 85 to run before rendering yet allow other high-priority loops.
        active: true,
        tick: (dt: number) => this.tick(dt),
      };
      try {
        bag.scheduler.register(this.loopRef);
        this.loopRegistered = true;
        bag.logger.info?.("SolarSystemPlugin: runtime loop registered (skeleton)");
      } catch (e) {
        bag.logger.warn?.("SolarSystemPlugin: failed to register loop", e);
      }
    }

    // Register control panel provider
    try {
      const provider = this.buildControlPanelProvider();
      bag.controlPanelProviders?.push(provider);
    } catch {
      /* ignore provider registration errors */
    }
  }

  /** Optional legacy register() not implemented for skeleton – using new path only. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  register(_world: any, _context: any): void {
    /* Intentionally left blank (service bag path preferred) */
  }

  getSystems(): any[] {
    return [];
  }
  getParameterSchema(): any {
    return null;
  }

  /** Expose internal time scale for tests. */
  public getTimeScale(): number {
    return this.timeScale;
  }

  private tick(dt: number): void {
    // For skeleton we simply "advance" by scaling dt; real implementation will update celestial bodies.
    const _scaledDt = dt * this.timeScale;
    // no-op physics step placeholder
  }

  private buildControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider {
    return {
      providerId: "solar-system-provider",
      getParameterGroups: () => [
        {
          id: "time",
          title: "Time Controls",
          schema: [
            {
              id: "timeScale",
              label: "Time Scale",
              type: "number",
              defaultValue: this.timeScale,
              min: 0.001,
              max: 1_000_000,
              step: 1,
            },
          ],
          actions: [],
        },
      ],
      getCurrentParameters: () => ({ time: { timeScale: this.timeScale } }),
      updateParameter: (groupId: string, parameterId: string, value: unknown) => {
        if (groupId === "time" && parameterId === "timeScale") {
          const v = Number(value);
          if (!Number.isNaN(v) && v > 0) this.timeScale = v;
        }
      },
    } as any;
  }
}

export default SolarSystemPlugin;
