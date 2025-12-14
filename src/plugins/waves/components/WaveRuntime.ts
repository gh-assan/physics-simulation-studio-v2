import { Component } from "@core/Component";

export class WaveRuntime extends Component {
  public paused: boolean;
  public tickHz: number;
  public accumulatorMs: number;

  public waveSpeed: number;
  public damping: number;

  constructor(options?: { paused?: boolean; tickHz?: number; waveSpeed?: number; damping?: number }) {
    super();
    this.paused = options?.paused ?? false;
    this.tickHz = options?.tickHz ?? 30;
    this.accumulatorMs = 0;

    this.waveSpeed = options?.waveSpeed ?? 1;
    this.damping = options?.damping ?? 0.02;
  }
}
