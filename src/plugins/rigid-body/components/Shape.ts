export type ShapeKind = "cube" | "sphere" | "cylinder";

interface CubeParams {
  size?: { x: number; y: number; z: number };
}
interface SphereParams {
  radius: number;
}
interface CylinderParams {
  radius: number;
  height: number;
}

// Union helper type for constructor param
export type ShapeParams =
  | CubeParams
  | SphereParams
  | CylinderParams
  | undefined;

export class Shape {
  public size?: { x: number; y: number; z: number };
  public radius?: number;
  public height?: number;

  constructor(
    public kind: ShapeKind,
    params?: ShapeParams,
  ) {
    switch (kind) {
      case "cube": {
        const size = (params as CubeParams)?.size || { x: 1, y: 1, z: 1 };
        this.size = { x: size.x, y: size.y, z: size.z };
        break;
      }
      case "sphere": {
        const radius = (params as SphereParams)?.radius;
        if (radius === null || radius === undefined)
          throw new Error("Shape: sphere requires radius");
        this.radius = radius;
        break;
      }
      case "cylinder": {
        const { radius, height } =
          (params as CylinderParams) || ({} as CylinderParams);
        if (
          radius === null ||
          radius === undefined ||
          height === null ||
          height === undefined
        )
          throw new Error("Shape: cylinder requires radius & height");
        this.radius = radius;
        this.height = height;
        break;
      }
      default:
        // Exhaustive guard
        throw new Error(`Shape: unsupported kind ${kind as string}`);
    }
  }
}
