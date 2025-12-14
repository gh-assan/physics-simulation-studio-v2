import { World } from "@core/World";
import { applyImpulse } from "../../rules/WaveEquation2D";
import { WaveTickSystem } from "../../systems/WaveTickSystem";
import { addWavesEntity } from "../helpers/wavesTestHelpers";

describe("WaveTickSystem", () => {
  it("advances only when enough time accumulates", () => {
    const world = new World();
    const { field } = addWavesEntity(world, { width: 7, height: 7, paused: false, tickHz: 2 });

    // Seed a non-zero state so we can observe change.
    const seeded = applyImpulse({ width: 7, height: 7, uPrev: field.uPrev, u: field.u }, { x: 3, y: 3, strength: 1, radius: 0 });
    field.uPrev = seeded.uPrev;
    field.u = seeded.u;

    const system = new WaveTickSystem();

    const before = Array.from(field.u);

    system.execute(world.getEntities(), 250);
    expect(Array.from(field.u)).toEqual(before);

    system.execute(world.getEntities(), 250);
    expect(Array.from(field.u)).not.toEqual(before);
  });

  it("does not advance when paused", () => {
    const world = new World();
    const { field } = addWavesEntity(world, { width: 7, height: 7, paused: true, tickHz: 60 });

    const system = new WaveTickSystem();
    const before = Array.from(field.u);

    system.execute(world.getEntities(), 10_000);
    expect(Array.from(field.u)).toEqual(before);
  });
});
