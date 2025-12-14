import { Component } from "@core/Component";

export class WaveGrid extends Component {
  public width: number;
  public height: number;
  public spacing: number;

  constructor(options: { width: number; height: number; spacing?: number }) {
    super();
    this.width = Math.max(1, Math.floor(Number(options.width)));
    this.height = Math.max(1, Math.floor(Number(options.height)));
    this.spacing = Number.isFinite(Number(options.spacing)) && Number(options.spacing) > 0 ? Number(options.spacing) : 1;
  }
}
