import { Component } from "@core/Component";

export class GameOfLifeRuntime extends Component {
  public paused: boolean;
  public tickHz: number;
  public accumulatorMs: number;

  constructor(options?: { paused?: boolean; tickHz?: number }) {
    super();
    this.paused = options?.paused ?? false;
    this.tickHz = options?.tickHz ?? 10;
    this.accumulatorMs = 0;
  }
}
