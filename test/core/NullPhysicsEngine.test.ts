import { NullPhysicsEngine } from "@core/NullPhysicsEngine";
import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";

describe("NullPhysicsEngine", () => {
  let engine: IPhysicsEngine<any>;
  beforeEach(() => {
    engine = new NullPhysicsEngine();
  });

  test("initializes immediately and reports initialized", async () => {
    await engine.init();
    expect(engine.isInitialized()).toBe(true);
  });

  test("gravity mutators update stable copy without side effects elsewhere", () => {
    const g0 = engine.getGravity();
    expect(g0).toEqual({ x: 0, y: -9.81, z: 0 });
    engine.setGravity({ x: 1, y: 2, z: 3 });
    const g1 = engine.getGravity();
    expect(g1).toEqual({ x: 1, y: 2, z: 3 });
    // ensure returned object is a copy (mutation shouldn't feed back)
    g1.x = 999;
    expect(engine.getGravity()).toEqual({ x: 1, y: 2, z: 3 });
  });

  test("timestep accessor round trips positive values", () => {
    expect(engine.getTimestep()).toBeCloseTo(1 / 60);
    engine.setTimestep(1 / 120);
    expect(engine.getTimestep()).toBeCloseTo(1 / 120);
    // negative or zero should be ignored (protective behavior)
    engine.setTimestep(0);
    expect(engine.getTimestep()).toBeCloseTo(1 / 120);
    engine.setTimestep(-5);
    expect(engine.getTimestep()).toBeCloseTo(1 / 120);
  });

  test("step is a no-op that doesn't alter gravity or timestep", () => {
    const beforeG = engine.getGravity();
    const beforeDt = engine.getTimestep();
    engine.step();
    engine.step(10);
    expect(engine.getGravity()).toEqual(beforeG);
    expect(engine.getTimestep()).toBe(beforeDt);
  });

  test("world handle is stable and exposes gravity reference updated on setGravity", () => {
    const handle1: any = engine.getWorldHandle();
    expect(handle1).toBeDefined();
    const gRef1 = handle1.gravity;
    engine.setGravity({ x: 5, y: -2, z: 7 });
    // world handle object should be same reference
    expect(engine.getWorldHandle()).toBe(handle1);
    // gravity inside world stub should reflect updated vector
    expect(gRef1).toEqual({ x: 5, y: -2, z: 7 });
  });
});
