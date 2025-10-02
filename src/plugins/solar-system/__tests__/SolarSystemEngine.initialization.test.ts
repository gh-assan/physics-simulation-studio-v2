import { loadEngineCtor } from "./testUtils";

describe("SolarSystemEngine initialization", () => {
  const bodies = [
    { name: "sun", mass: 1.989e30, position: [0, 0, 0], velocity: [0, 0, 0] },
    { name: "earth", mass: 5.972e24, position: [1.495978707e11, 0, 0], velocity: [0, 29_780, 0] },
  ];
  it("steps once and yields finite total energy", () => {
    const Engine = loadEngineCtor();
    const engine = new Engine({ bodies });
    engine.step(3600);
    const total = engine.getTotalEnergy();
    expect(typeof total).toBe("number");
    expect(isFinite(total)).toBe(true);
  });
});
