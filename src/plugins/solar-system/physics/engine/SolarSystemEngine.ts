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
  private initialEnergy: number | undefined;
  private readonly maxSubDt = 900; // 15 minute substep for improved stability
  private integrator: VelocityVerletIntegrator;

  constructor(opts: SolarSystemEngineOptions) {
    this.G = opts.gravitationalConstant ?? 6.6743e-11;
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
      this.integrator.step(this.bodies, stepDt);
      this.simTime += stepDt;
      this.detectPeriod();
    }
  }

  private detectPeriod(): void {
    if (this.bodies.length <= 1) return;
    const sun = this.bodies[0];
    const b = this.bodies[1];
    const angle = Math.atan2(b.y - sun.y, b.x - sun.x);
    if (this.previousAngle !== undefined) {
      let delta = angle - this.previousAngle;
      if (delta > Math.PI) delta -= 2 * Math.PI;
      else if (delta < -Math.PI) delta += 2 * Math.PI;
      this.accumulatedAngle += Math.abs(delta);
      if (this.accumulatedAngle >= 2 * Math.PI) {
        const period = this.simTime - this.periodBaseTime;
        this.lastMeasuredPeriod = period;
        this.periodBaseTime = this.simTime;
        this.accumulatedAngle = 0;
      }
    }
    this.previousAngle = angle;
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
  public getSimulationTime(): number {
    return this.simTime;
  }
  public getBodies(): ReadonlyArray<BodyState> {
    return this.bodies;
  }
}

export default SolarSystemEngine;
