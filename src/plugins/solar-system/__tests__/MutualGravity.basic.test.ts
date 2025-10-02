import { SolarSystemEngine } from "@plugins/solar-system/physics/engine/SolarSystemEngine";

// Basic mutual gravity test: two equal masses starting at rest relative to COM should accelerate toward each other symmetrically.
// We also check conservation of momentum (COM remains at origin) within a tight tolerance.

describe("SolarSystemEngine mutual gravity (two-body equal masses)", () => {
  test("equal and opposite momentum; COM near origin", () => {
    const mass = 1e10; // arbitrary but modest mass
    const distance = 1e6; // separation along x
    const engine = new SolarSystemEngine({
      mutualGravity: true,
      bodies: [
        { name: "A", mass, position: [-distance / 2, 0, 0], velocity: [0, 0, 0] },
        { name: "B", mass, position: [distance / 2, 0, 0], velocity: [0, 0, 0] },
      ],
    });
    const dt = 10; // seconds per step
    const steps = 2000; // simulate some time
    for (let i = 0; i < steps; i++) engine.step(dt);
    const bodies: any = (engine as any).getBodies();
    const A = bodies[0];
    const B = bodies[1];
    // Momentum
    const px = A.mass * A.vx + B.mass * B.vx;
    const py = A.mass * A.vy + B.mass * B.vy;
    const pz = A.mass * A.vz + B.mass * B.vz;
    // Center of mass
    const comX = (A.mass * A.x + B.mass * B.x) / (A.mass + B.mass);
    const comY = (A.mass * A.y + B.mass * B.y) / (A.mass + B.mass);
    const comZ = (A.mass * A.z + B.mass * B.z) / (A.mass + B.mass);
    const tolMomentum = 1e-6; // absolute
    const tolCom = 1e-3; // meters (should stay close to origin)
    expect(Math.abs(px)).toBeLessThan(tolMomentum);
    expect(Math.abs(py)).toBeLessThan(tolMomentum);
    expect(Math.abs(pz)).toBeLessThan(tolMomentum);
    expect(Math.abs(comX)).toBeLessThan(tolCom);
    expect(Math.abs(comY)).toBeLessThan(tolCom);
    expect(Math.abs(comZ)).toBeLessThan(tolCom);
    // Bodies should have moved toward each other (|x| decreased)
    expect(Math.abs(A.x)).toBeLessThan(distance / 2);
    expect(Math.abs(B.x)).toBeLessThan(distance / 2);
  });
});
