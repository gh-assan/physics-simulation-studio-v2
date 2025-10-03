import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IRuntimeLoopV2 } from "@interfaces/IRuntimeLoopV2";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { SolarSystemEngine } from "@plugins/solar-system/physics/engine/SolarSystemEngine";
import { __setSolarSystemSceneBuilderContext, SolarSystemSceneBuilder } from "./SolarSystemSceneBuilder";

// Shared physical constants (eliminate repeated literals creating duplication fragments)
const G = 6.6743e-11; // gravitational constant
const MASS_SUN = 1.989e30;
const MASS_EARTH = 5.972e24;
const MASS_MARS = 6.4171e23;
const AU = 1.495978707e11; // Astronomical Unit (m)

function circularOrbitSpeed(semiMajorAxis: number): number {
  return Math.sqrt((G * MASS_SUN) / semiMajorAxis);
}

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
  // Activation state (Task29): runtime loop work & visual updates only when active
  private active = false;
  // Simple visual objects representing bodies (Task29 minimal visualization)
  private visuals: Array<{ __bodyName: string; visible: boolean; position: { set: (x: number, y: number, z: number) => void } }> = [];
  private sceneRef: any | null = null;
  // Scene builder for plugin integration (Task29)
  private sceneBuilder: SolarSystemSceneBuilder | undefined;

  // Rendering scale constants (Task29)
  private static readonly AU_METERS = 1.495978707e11;
  private static readonly AU_SCENE_UNITS = 5; // 1 AU -> 5 scene units (tunable)
  private static readonly AU_RENDER_SCALE = SolarSystemPlugin.AU_SCENE_UNITS / SolarSystemPlugin.AU_METERS;
  private static readonly BASE_BODY_MESH_SCALE = 0.2; // currently unused placeholder for future size scaling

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

    // Capture scene reference for visuals (Task29) if rendering host available
    try {
      const scene = bag.renderingHost?.getScene?.();
      if (scene) this.setSceneRef(scene);
    } catch {
      /* ignore */
    }

    // Initialize scene builder context for integration with PluginRegistry
    try {
      this.getSceneBuilder(); // This will set up the context
    } catch {
      /* ignore scene builder setup errors */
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
    // Gate on activation (Task29): do nothing if plugin not active
    if (!this.active) return;
    const scaledDt = dt * this.timeScale;
    this.ensureEngine();
    this.engine!.step(scaledDt);
    this.updateVisuals();
  }

  private ensureEngine() {
    if (this.engine) return;
    this.engine = new SolarSystemEngine({ bodies: this.createBodies(false) });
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
  public getLastMeasuredPeriodFor(name: string): number | undefined {
    this.ensureEngine();
    return (this.engine as any).getLastMeasuredPeriodFor?.(name);
  }
  public getLatestOrbitMetrics(): any {
    this.ensureEngine();
    return (this.engine as any).getLatestOrbitMetrics?.();
  }

  /** Test-only helper: approximate an eccentric orbit by adjusting position to perihelion and increasing velocity for target e. */
  public __configureEccentricTestOrbit(e: number) {
    this.__configureEccentricForBodyInternal(1, e);
  }

  /** Test-only helper: configure eccentricity for a named orbiting body (must already exist). */
  public __configureEccentricForBody(name: string, e: number) {
    this.ensureEngine();
    if (!this.engine) return;
    const bodies: any = (this.engine as any).getBodies?.();
    if (!bodies) return;
    const index = bodies.findIndex((b: any) => b.name === name);
    if (index <= 0) return; // ignore sun or not found
    this.__configureEccentricForBodyInternal(index, e);
  }

  /** Shared internal eccentric configuration by body index (excluding sun). */
  private __configureEccentricForBodyInternal(bodyIndex: number, e: number) {
    this.ensureEngine();
    if (!this.engine) return;
    const bodies: any = (this.engine as any).getBodies?.();
    if (!bodies || bodyIndex <= 0 || bodyIndex >= bodies.length) return;
    const sun = bodies[0];
    const target = bodies[bodyIndex];
    const rx = target.x - sun.x;
    const ry = target.y - sun.y;
    const r0 = Math.sqrt(rx * rx + ry * ry) || 1;
    const a = r0;
    const rp = a * (1 - e);
    const G = 6.6743e-11;
    const mu = G * sun.mass;
    target.x = rp;
    target.y = 0;
    target.z = 0;
    const vp = Math.sqrt((mu * (1 + e)) / (a * (1 - e)));
    target.vx = 0;
    target.vy = vp;
    target.vz = 0;
  }

  /** Test-only helper: initialize a simple multi-body system (Sun, Earth, Mars) with circular approximations. */
  public __initMultiBodySystem() {
    this.engine = new SolarSystemEngine({ bodies: this.createBodies(true) });
  }

  public getLatestOrbitMetricsFor(name: string) {
    this.ensureEngine();
    return (this.engine as any).getLatestOrbitMetricsFor?.(name);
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

  /** Build canonical body arrays (with or without Mars) to eliminate repeated inline object literals. */
  private createBodies(includeMars: boolean) {
    const earthSpeed = circularOrbitSpeed(AU);
    const marsSemiMajor = 1.523679 * AU;
    const marsSpeed = circularOrbitSpeed(marsSemiMajor);
    const bodies: any[] = [
      { name: "sun", mass: MASS_SUN, position: [0, 0, 0], velocity: [0, 0, 0] },
      { name: "earth", mass: MASS_EARTH, position: [AU, 0, 0], velocity: [0, earthSpeed, 0] },
    ];
    if (includeMars) {
      bodies.push({ name: "mars", mass: MASS_MARS, position: [marsSemiMajor, 0, 0], velocity: [0, marsSpeed, 0] });
    }
    return bodies;
  }

  /** Activate / deactivate plugin (Task29). Visuals created lazily on first activation. */
  public setActive(active: boolean): void {
    if (this.active === active) return;
    this.active = active;
    if (active) {
      this.ensureEngine();
      this.ensureVisuals();
      // Make all visuals visible again
      this.visuals.forEach((v) => (v.visible = true));
      this.updateVisuals();
    } else {
      // Hide but do not remove (allows fast re-activation without allocations)
      this.visuals.forEach((v) => (v.visible = false));
    }
  }

  /** Create minimal visual representations of bodies (spheres/cubes abstracted as plain objects for test environment). */
  private ensureVisuals(): void {
    if (!this.engine) return;
    if (this.visuals.length) return; // already initialized
    // Scene acquisition (may be undefined in headless test env)
    if (!this.sceneRef) {
      try {
        // Attempt to discover rendering host via previously supplied service bag (loopRef holds none; rely on global heuristic)
        // This is intentionally defensive; tests inject renderingHost in registerWithServices -> we capture provider there.
        // If not present, visuals still created locally (not added to any scene) so tests can assert length & visibility changes.
        // Nothing to do here if absent.
      } catch {
        /* ignore */
      }
    }
    const bodies = (this.engine as any).getBodies?.() || [];
    // Determine if attached scene is a real THREE.Scene (strict) vs test/mock scene.
    let isRealThreeScene = false;
    if (this.sceneRef) {
      try {
        const THREE_GLOBAL: any = (globalThis as any).THREE;
        if (THREE_GLOBAL?.Scene && this.sceneRef instanceof THREE_GLOBAL.Scene) {
          isRealThreeScene = true;
        }
      } catch {
        /* ignore */
      }
    }

    for (const b of bodies) {
      const obj = this.createVisualObject((b as any).name || "body");
      this.visuals.push(obj);
      if (!this.sceneRef || typeof this.sceneRef.add !== "function") continue;
      // In real THREE scene: only add true Object3D (duck-typed by presence of add/remove on the object itself)
      // In mock/test scene: allow adding plain objects so tests can observe visuals.
      const looksLikeObject3D = obj && typeof obj.add === "function" && typeof obj.remove === "function";
      if (!isRealThreeScene || looksLikeObject3D) {
        try {
          this.sceneRef.add(obj);
        } catch {
          // Swallow to keep headless/test environments resilient.
        }
      }
    }
  }

  private createVisualObject(name: string) {
    // Create a THREE.Group if available, otherwise a lightweight mock object.
    let obj: any = null;
    try {
      const THREE_GLOBAL: any = (globalThis as any).THREE;
      if (THREE_GLOBAL?.Group) {
        obj = new THREE_GLOBAL.Group();
        obj.name = `ss-${name}`;
      }
    } catch {
      /* ignore */
    }
    if (!obj) {
      obj = { name: `ss-${name}`, visible: true };
    }
    obj.__bodyName = name;
    // Standardize position.set contract for updateVisuals without duplicating logic.
    if (!obj.position || typeof obj.position.set !== "function") {
      obj.position = {
        set: (x: number, y: number, z: number) => {
          obj.x = x;
          obj.y = y;
          obj.z = z;
        },
      };
    }
    return obj;
  }

  /** Update visual positions based on engine body states & scaling constant. */
  private updateVisuals(): void {
    if (!this.engine || !this.visuals.length) return;
    const bodies: any[] = (this.engine as any).getBodies?.() || [];
    if (!bodies.length) return;
    for (let i = 0; i < Math.min(bodies.length, this.visuals.length); i++) {
      const b = bodies[i];
      const v = this.visuals[i];
      if (!v.visible) continue; // skip hidden
      const sx = b.x * SolarSystemPlugin.AU_RENDER_SCALE;
      const sy = b.y * SolarSystemPlugin.AU_RENDER_SCALE;
      const sz = b.z * SolarSystemPlugin.AU_RENDER_SCALE;
      v.position.set(sx, sy, sz);
    }
  }

  /** Capture scene reference when service bag is available (called from registerWithServices). */
  private setSceneRef(scene: any) {
    this.sceneRef = scene;
  }

  /** Get scene builder for solar system scenes (Task29 scene integration). */
  getSceneBuilder(): SolarSystemSceneBuilder | undefined {
    if (!this.sceneBuilder) {
      this.sceneBuilder = new SolarSystemSceneBuilder();
      // Set up the scene builder context
      __setSolarSystemSceneBuilderContext({
        plugin: {
          setActive: (active: boolean) => this.setActive(active),
          ensureEngine: () => this.ensureEngine(),
          ensureVisuals: () => this.ensureVisuals(),
          updateVisuals: () => this.updateVisuals(),
        },
        renderingHost: {
          getScene: () => this.sceneRef,
        },
      });
    }
    return this.sceneBuilder;
  }
}

export default SolarSystemPlugin;
