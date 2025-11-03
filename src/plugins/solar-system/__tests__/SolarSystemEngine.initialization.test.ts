import { SolarSystemEngine } from "../physics/engine/SolarSystemEngine";

describe("SolarSystemEngine initialization", () => {
  const bodies = [
    { name: "sun", mass: 1.989e30, position: [0, 0, 0] as [number, number, number], velocity: [0, 0, 0] as [number, number, number] },
    { name: "earth", mass: 5.972e24, position: [1.495978707e11, 0, 0] as [number, number, number], velocity: [0, 29_780, 0] as [number, number, number] },
  ];
  it("steps once and yields finite total energy", () => {
    const engine = new SolarSystemEngine({ bodies });
    engine.step(3600);
    const total = engine.getTotalEnergy();
    expect(typeof total).toBe("number");
    expect(isFinite(total)).toBe(true);
  });
});
