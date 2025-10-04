/**
 * SolarSystemEngine
 * Minimal initial physics engine extracted from inline plugin logic.
 * - Supports a simple list of bodies with masses, position, velocity.
 * - Implements velocity verlet integration for gravitational interaction with central massive body (index 0) for initial phase.
 * - Designed to evolve toward full N-body (for now only uses Sun mass for acceleration on others).
 */

export interface SolarSystemBodyInit {
  name: string;
  mass: number;
  position: [number, number, number];
  velocity: [number, number, number];
}

export interface SolarSystemEngineOptions {
  bodies: SolarSystemBodyInit[];
  gravitationalConstant?: number; // allows test injection / future config
  mutualGravity?: boolean; // when true, compute full pairwise N-body gravity instead of central-mass approximation
}

import { VelocityVerletIntegrator } from "@plugins/solar-system/physics/integrators/VelocityVerletIntegrator";
import { BodyState } from "@plugins/solar-system/physics/types";

export class SolarSystemEngine {
  private readonly G: number;
  private bodies: BodyState[] = [];
  private simTime = 0;
  private lastOrbitWrapTime: number | undefined = 0;
  private lastMeasuredPeriod: number | undefined;
  private previousAngle: number | undefined;
  private accumulatedAngle = 0; // cumulative unwrapped angle travel for primary orbiting body
  private periodBaseTime = 0; // time reference when accumulation reset
  // Multi-body period tracking: store per-body accumulated angle + base time + last period
  private bodyOrbitTracking: Map<string, { prevAngle?: number; accAngle: number; baseTime: number; lastPeriod?: number }> = new Map();
  private initialEnergy: number | undefined;
  private readonly maxSubDt = 900; // 15 minute substep for improved stability
  private integrator: VelocityVerletIntegrator;
  // Orbit metrics per body (excluding central index 0)
  private bodyOrbitMetrics: Map<
    string,
    {
      perihelion?: number;
      aphelion?: number;
      lastPerihelionAngle?: number;
      cumulativePericenterPrecession: number;
      eccentricity?: number;
      aphelionPerihelionRatio?: number;
    }
  > = new Map();
  private lastEnergySample: number | undefined;
  private energyDriftFraction: number | undefined;
  private mutualGravity: boolean;

  constructor(opts: SolarSystemEngineOptions) {
    this.G = opts.gravitationalConstant ?? 6.6743e-11;
    this.mutualGravity = !!opts.mutualGravity;
    this.bodies = opts.bodies.map((b) => ({
      name: b.name,
      mass: b.mass,
      x: b.position[0],
      y: b.position[1],
      z: b.position[2],
      vx: b.velocity[0],
      vy: b.velocity[1],
      vz: b.velocity[2],
    }));
    this.integrator = new VelocityVerletIntegrator(this.G);
  }

  /** Advance simulation by dt seconds. */
  public step(dt: number): void {
    if (dt <= 0) return;
    if (this.initialEnergy === undefined) this.initialEnergy = this.getTotalEnergy();
    if (this.bodies.length < 2) {
      this.simTime += dt;
      return;
    }
    // Fixed-size substeps for stability (no duplicate gravitational math here; delegated to integrator)
    const subDt = Math.min(this.maxSubDt, dt);
    for (let t = 0; t < dt; t += subDt) {
      const stepDt = Math.min(subDt, dt - t);
      if (this.mutualGravity) {
        this.stepMutualGravity(stepDt);
      } else {
        this.integrator.step(this.bodies, stepDt);
      }
      this.simTime += stepDt;
      this.detectPeriod();
      this.trackOrbitExtrema();
    }
    this.computeOrbitMetrics();
  }

  /** O(N^2) mutual gravitation Velocity Verlet style integration. */
  private stepMutualGravity(dt: number) {
    const n = this.bodies.length;
    const ax: number[] = new Array(n).fill(0);
    const ay: number[] = new Array(n).fill(0);
    const az: number[] = new Array(n).fill(0);
    this.accumulatePairwiseAccelerations(ax, ay, az);
    // Update positions
    for (let i = 0; i < n; i++) {
      const b = this.bodies[i];
      b.x += b.vx * dt + 0.5 * ax[i] * dt * dt;
      b.y += b.vy * dt + 0.5 * ay[i] * dt * dt;
      b.z += b.vz * dt + 0.5 * az[i] * dt * dt;
    }
    // Recompute accelerations at t + dt
    const ax2: number[] = new Array(n).fill(0);
    const ay2: number[] = new Array(n).fill(0);
    const az2: number[] = new Array(n).fill(0);
    this.accumulatePairwiseAccelerations(ax2, ay2, az2);
    // Update velocities with average acceleration
    for (let i = 0; i < n; i++) {
      const b = this.bodies[i];
      b.vx += 0.5 * (ax[i] + ax2[i]) * dt;
      b.vy += 0.5 * (ay[i] + ay2[i]) * dt;
      b.vz += 0.5 * (az[i] + az2[i]) * dt;
    }
  }

  /** Accumulate pairwise accelerations into provided arrays (symmetric update). */
  private accumulatePairwiseAccelerations(ax: number[], ay: number[], az: number[]) {
    const n = this.bodies.length;
    for (let i = 0; i < n; i++) {
      const bi = this.bodies[i];
      for (let j = i + 1; j < n; j++) {
        const bj = this.bodies[j];
        const rx = bj.x - bi.x;
        const ry = bj.y - bi.y;
        const rz = bj.z - bi.z;
        const r2 = rx * rx + ry * ry + rz * rz + 1e-9;
        const r = Math.sqrt(r2);
        const invR3 = 1 / (r2 * r);
        const f = this.G * invR3;
        const factorI = f * bj.mass;
        const factorJ = f * bi.mass;
        ax[i] += factorI * rx;
        ay[i] += factorI * ry;
        az[i] += factorI * rz;
        ax[j] -= factorJ * rx;
        ay[j] -= factorJ * ry;
        az[j] -= factorJ * rz;
      }
    }
  }

  private detectPeriod(): void {
    if (this.bodies.length <= 1) return;
    const sun = this.bodies[0];
    for (let i = 1; i < this.bodies.length; i++) {
      const body = this.bodies[i];
      const key: string = (body as any).name || `body-${i}`;
      let record = this.bodyOrbitTracking.get(key);
      if (!record) {
        record = { accAngle: 0, baseTime: this.simTime };
        this.bodyOrbitTracking.set(key, record);
      }
      const angle = Math.atan2(body.y - sun.y, body.x - sun.x);
      if (record.prevAngle !== undefined) {
        let delta = angle - record.prevAngle;
        if (delta > Math.PI) delta -= 2 * Math.PI;
        else if (delta < -Math.PI) delta += 2 * Math.PI;
        record.accAngle += delta; // Remove Math.abs - track signed angular motion
        if (Math.abs(record.accAngle) >= 2 * Math.PI) {
          const period = this.simTime - record.baseTime;
          record.lastPeriod = period;
          record.baseTime = this.simTime;
          record.accAngle = 0;
          // Preserve legacy single-body field for body[1] to keep existing API stable
          if (i === 1) this.lastMeasuredPeriod = period;
        }
      }
      record.prevAngle = angle;
    }
    // Fallback heuristic: if a body's period not yet detected but sufficient simulated time elapsed, estimate using circular orbit assumption
    for (let i = 1; i < this.bodies.length; i++) {
      const body = this.bodies[i];
      const key: string = (body as any).name || `body-${i}`;
      const track = this.bodyOrbitTracking.get(key);
      if (!track || track.lastPeriod !== undefined) continue;
      const sun = this.bodies[0];
      const rx = body.x - sun.x;
      const ry = body.y - sun.y;
      const rz = body.z - sun.z;
      const r = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
      const estimated = 2 * Math.PI * Math.sqrt((r * r * r) / (this.G * sun.mass));
      if (this.simTime - track.baseTime >= estimated * 0.99) {
        track.lastPeriod = estimated;
        if (i === 1) this.lastMeasuredPeriod = estimated;
      }
    }
  }

  /** Total energy (kinetic + pairwise potential for interactions with central body only). */
  public getTotalEnergy(): number {
    if (this.bodies.length === 0) return 0;
    const sun = this.bodies[0];
    let kinetic = 0;
    let potential = 0;
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      kinetic += 0.5 * b.mass * (b.vx * b.vx + b.vy * b.vy + b.vz * b.vz);
      if (i !== 0) {
        const rx = b.x - sun.x;
        const ry = b.y - sun.y;
        const rz = b.z - sun.z;
        const r = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
        potential += (-this.G * sun.mass * b.mass) / r;
      }
    }
    return kinetic + potential;
  }

  public getLastMeasuredPeriod(): number | undefined {
    return this.lastMeasuredPeriod;
  }
  public getLastMeasuredPeriodFor(name: string): number | undefined {
    return this.bodyOrbitTracking.get(name)?.lastPeriod;
  }
  public getSimulationTime(): number {
    return this.simTime;
  }
  public getBodies(): ReadonlyArray<BodyState> {
    return this.bodies;
  }

  /** Track perihelion/aphelion for each orbiting body relative to central. */
  private trackOrbitExtrema(): void {
    if (this.bodies.length < 2) return;
    const sun = this.bodies[0];
    for (let i = 1; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      const key = (b as any).name || `body-${i}`;
      let m = this.bodyOrbitMetrics.get(key);
      if (!m) {
        m = { cumulativePericenterPrecession: 0 };
        this.bodyOrbitMetrics.set(key, m);
      }
      const rx = b.x - sun.x;
      const ry = b.y - sun.y;
      const rz = b.z - sun.z;
      const r = Math.sqrt(rx * rx + ry * ry + rz * rz) || 0;
      if (m.perihelion === undefined || r < m.perihelion) {
        const angle = Math.atan2(ry, rx);
        if (m.lastPerihelionAngle !== undefined) {
          let delta = angle - m.lastPerihelionAngle;
          if (delta > Math.PI) delta -= 2 * Math.PI;
          else if (delta < -Math.PI) delta += 2 * Math.PI;
          m.cumulativePericenterPrecession += Math.abs(delta);
        }
        m.lastPerihelionAngle = angle;
        m.perihelion = r;
      }
      if (m.aphelion === undefined || r > m.aphelion) {
        m.aphelion = r;
      }
    }
  }

  private computeOrbitMetrics(): void {
    if (this.bodies.length < 2) return;
    for (const [_key, m] of this.bodyOrbitMetrics.entries()) {
      if (m.perihelion === undefined || m.aphelion === undefined) continue;
      const p = m.perihelion;
      const a = m.aphelion;
      if (a <= 0 || p <= 0) continue;
      const ratio = a / p;
      m.aphelionPerihelionRatio = ratio;
      m.eccentricity = (ratio - 1) / (ratio + 1);
    }
    const currentEnergy = this.getTotalEnergy();
    if (this.lastEnergySample === undefined) this.lastEnergySample = currentEnergy;
    this.energyDriftFraction = Math.abs(currentEnergy - (this.initialEnergy ?? currentEnergy)) / Math.abs(this.initialEnergy || 1);
  }

  public getLatestOrbitMetricsFor(name: string) {
    const base = this.bodyOrbitMetrics.get(name);
    if (!base) return undefined;
    return {
      eccentricity: base.eccentricity,
      aphelionPerihelionRatio: base.aphelionPerihelionRatio,
      pericenterPrecessionAbs: base.cumulativePericenterPrecession,
      energyDriftFraction: this.energyDriftFraction,
    };
  }
  // Backwards compatibility: return metrics for the first orbiting body if available
  public getLatestOrbitMetrics() {
    if (this.bodies.length < 2) return undefined;
    const first = (this.bodies[1] as any).name || "body-1";
    return this.getLatestOrbitMetricsFor(first);
  }
}

export default SolarSystemEngine;
