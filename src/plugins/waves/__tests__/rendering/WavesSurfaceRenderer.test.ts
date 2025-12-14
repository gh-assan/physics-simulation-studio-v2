import { World } from "@core/World";
import { RenderingContext } from "@rendering/RenderingContext";
import { WaveField } from "../../components/WaveField";
import { WaveGrid } from "../../components/WaveGrid";
import { WavesSurfaceRenderer } from "../../rendering/WavesSurfaceRenderer";
import { applyImpulse } from "../../rules/WaveEquation2D";
import { ensureWavesEntity } from "../../services/ensureWavesEntity";

function hasNonZeroHeight(mesh: any): boolean {
  const attr = mesh?.geometry?.attributes?.position;
  const arr: ArrayLike<number> | undefined = attr?.array;
  if (!arr) return false;

  // z component is every 3rd number starting at index 2
  for (let i = 2; i < arr.length; i += 3) {
    if (Math.abs(Number(arr[i])) > 1e-9) return true;
  }
  return false;
}

function createSilentLogger() {
  return {
    setLevel() {},
    getLevel() {
      return "silent" as const;
    },
    debug() {},
    info() {},
    warn() {},
    error() {},
  };
}

describe("WavesSurfaceRenderer", () => {
  it("registers a Mesh for the waves entity and updates heights", () => {
    const ctx = new RenderingContext({ headless: true, logger: createSilentLogger() });
    const world = new World();

    const entity = ensureWavesEntity(world, { width: 8, height: 8 });
    const grid = entity.getComponent(WaveGrid as any) as WaveGrid;
    const field = entity.getComponent(WaveField as any) as WaveField;

    const seeded = applyImpulse({ width: grid.width, height: grid.height, uPrev: field.uPrev, u: field.u }, { x: 4, y: 4, strength: 1, radius: 0 });
    field.uPrev = seeded.uPrev;
    field.u = seeded.u;

    const renderer = new WavesSurfaceRenderer(ctx, world);
    renderer.update(ctx.scene, 0);

    const mesh = ctx.registry.get(entity.id);
    expect(mesh).toBeTruthy();
    expect((mesh as any).type).toBe("Mesh");
    expect((mesh as any).isMesh).toBe(true);
    expect(hasNonZeroHeight(mesh)).toBe(true);
  });
});
