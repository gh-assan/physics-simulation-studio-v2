import { World } from "@core/World";
import { WaveField } from "../../components/WaveField";
import { WaveGrid } from "../../components/WaveGrid";
import { WaveRuntime } from "../../components/WaveRuntime";
import { ensureWavesEntity } from "../../services/ensureWavesEntity";

function getOnlyEntity(world: World) {
  const entities = world.getEntities();
  expect(entities.length).toBe(1);
  return entities[0];
}

describe("ensureWavesEntity", () => {
  it("creates a new wave entity when missing", () => {
    const world = new World();

    ensureWavesEntity(world, { width: 4, height: 3 });

    const e = getOnlyEntity(world);
    expect(e.getComponent(WaveGrid as any)).toBeInstanceOf(WaveGrid);
    expect(e.getComponent(WaveField as any)).toBeInstanceOf(WaveField);
    expect(e.getComponent(WaveRuntime as any)).toBeInstanceOf(WaveRuntime);

    const grid = e.getComponent(WaveGrid as any) as WaveGrid;
    expect(grid.width).toBe(4);
    expect(grid.height).toBe(3);

    const field = e.getComponent(WaveField as any) as WaveField;
    expect(field.u.length).toBe(4 * 3);
    expect(field.uPrev.length).toBe(4 * 3);
  });

  it("does not create a duplicate entity if one already exists", () => {
    const world = new World();

    ensureWavesEntity(world, { width: 4, height: 3 });
    ensureWavesEntity(world, { width: 10, height: 10 });

    expect(world.getEntities().length).toBe(1);
  });
});
