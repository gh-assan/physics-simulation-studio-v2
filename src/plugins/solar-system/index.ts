import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IRuntimeLoopV2 } from "@interfaces/IRuntimeLoopV2";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { SolarSystemEngine } from "@plugins/solar-system/physics/engine/SolarSystemEngine";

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
  // Physics engine extracted from inline logic
  private engine: SolarSystemEngine | undefined;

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
    const scaledDt = dt * this.timeScale;
    if (!this.engine) this.ensureEngine();
    this.engine?.step(scaledDt);
  }

  private ensureEngine() {
    if (this.engine) return;
    // Initialize canonical Sun-Earth test setup
    const AU = 1.495978707e11;
    const massSun = 1.989e30;
    const massEarth = 5.972e24;
    const orbitalSpeed = Math.sqrt((6.6743e-11 * massSun) / AU);
    this.engine = new SolarSystemEngine({
      bodies: [
        { name: "sun", mass: massSun, position: [0, 0, 0], velocity: [0, 0, 0] },
        { name: "earth", mass: massEarth, position: [AU, 0, 0], velocity: [0, orbitalSpeed, 0] },
      ],
    });
  }

  // Test helper pass-throughs
  public getTotalEnergy(): number {
    this.ensureEngine();
    return this.engine!.getTotalEnergy();
  }
  public getLastMeasuredPeriod(): number | undefined {
    this.ensureEngine();
    return this.engine!.getLastMeasuredPeriod();
  }
  public getLatestOrbitMetrics(): any {
    this.ensureEngine();
    return (this.engine as any).getLatestOrbitMetrics?.();
  }

  /** Test-only helper: approximate an eccentric orbit by adjusting position to perihelion and increasing velocity for target e. */
  public __configureEccentricTestOrbit(e: number) {
    this.ensureEngine();
    if (!this.engine) return;
    const bodies: any = (this.engine as any).getBodies?.();
    if (!bodies || bodies.length < 2) return;
    // We treat current orbit radius as semi-major axis a (since initialization used circular a≈r).
    const sun = bodies[0];
    const earth = bodies[1];
    const rx = earth.x - sun.x;
    const ry = earth.y - sun.y;
    const r0 = Math.sqrt(rx * rx + ry * ry) || 1;
    const a = r0; // assume initial circular radius ≈ semi-major axis
    const rp = a * (1 - e);
    const G = 6.6743e-11;
    const mu = G * sun.mass;
    // Place planet at perihelion along +X axis
    earth.x = rp;
    earth.y = 0;
    earth.z = 0;
    // Compute perihelion speed: v_p = sqrt( mu * (1+e)/(a*(1-e)) )
    const vp = Math.sqrt((mu * (1 + e)) / (a * (1 - e)));
    earth.vx = 0;
    earth.vy = vp;
    earth.vz = 0;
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
