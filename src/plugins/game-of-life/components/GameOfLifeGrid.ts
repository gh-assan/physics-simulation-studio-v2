import { Component } from "@core/Component";

export class GameOfLifeGrid extends Component {
  public cells: boolean[][];

  constructor(cells: boolean[][]) {
    super();
    this.cells = cells;
  }

  get height(): number {
    return this.cells.length;
  }

  get width(): number {
    return this.cells[0]?.length ?? 0;
  }
}
