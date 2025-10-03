export class Rotation {
  constructor(
    public x: number = 0,
    public y: number = 0,
    public z: number = 0,
    public w: number = 1 // quaternion w component defaults to 1 (identity)
  ) {}
}
