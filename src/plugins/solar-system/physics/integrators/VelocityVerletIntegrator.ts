/** VelocityVerletIntegrator
 * Standalone integrator operating on a subset of bodies influenced by a central mass (index 0).
 * Intentionally minimal for early phase; will evolve toward full pairwise N-body summation.
 */
import { BodyState } from "@plugins/solar-system/physics/types";

export class VelocityVerletIntegrator {
  constructor(private readonly G: number) {}

  private accel(M: number, rx: number, ry: number, rz: number) {
    const r2 = rx * rx + ry * ry + rz * rz;
    const invR = 1 / Math.sqrt(r2 || 1);
    const invR3 = invR * invR * invR;
    const scale = -this.G * M * invR3;
    return { ax: scale * rx, ay: scale * ry, az: scale * rz };
  }

  step(bodies: BodyState[], dt: number): void {
    if (dt <= 0 || bodies.length < 2) return;
    const sun = bodies[0];
    for (let i = 1; i < bodies.length; i++) {
      const b = bodies[i];
      const rx0 = b.x - sun.x;
      const ry0 = b.y - sun.y;
      const rz0 = b.z - sun.z;
      const { ax: ax0, ay: ay0, az: az0 } = this.accel(sun.mass, rx0, ry0, rz0);
      const halfDt2 = 0.5 * dt * dt;
      b.x += b.vx * dt + ax0 * halfDt2;
      b.y += b.vy * dt + ay0 * halfDt2;
      b.z += b.vz * dt + az0 * halfDt2;
      const rx1 = b.x - sun.x;
      const ry1 = b.y - sun.y;
      const rz1 = b.z - sun.z;
      const { ax: ax1, ay: ay1, az: az1 } = this.accel(sun.mass, rx1, ry1, rz1);
      const half = 0.5 * dt;
      b.vx += (ax0 + ax1) * half;
      b.vy += (ay0 + ay1) * half;
      b.vz += (az0 + az1) * half;
    }
  }
}

export default VelocityVerletIntegrator;
