import { Component } from "@core/Component";

export class WaveField extends Component {
  public uPrev: Float32Array;
  public u: Float32Array;

  constructor(options: { width: number; height: number }) {
    super();
    const width = Math.max(1, Math.floor(Number(options.width)));
    const height = Math.max(1, Math.floor(Number(options.height)));
    const n = width * height;

    this.uPrev = new Float32Array(n);
    this.u = new Float32Array(n);
  }
}
