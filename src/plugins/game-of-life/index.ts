import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";
import type { IControlPanelProvider } from "@interfaces/IControlPanelProvider";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import type { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { GameOfLifeGrid } from "./components/GameOfLifeGrid";
import { GameOfLifeRuntime } from "./components/GameOfLifeRuntime";
import { GameOfLifeRenderer } from "./rendering/GameOfLifeRenderer";
import { nextGeneration } from "./rules/GameOfLifeRules";
import { ensureGameOfLifeEntity } from "./services/ensureGameOfLifeEntity";
import { GameOfLifeCreationService } from "./services/GameOfLifeCreationService";
import { GameOfLifeTickSystem } from "./systems/GameOfLifeTickSystem";
import { mulberry32 } from "./utils/random";

export class GameOfLifePlugin extends BaseSimulationPlugin {
  private controlPanelProvider: IControlPanelProvider | undefined;
  private creationService: IEntityCreationService;
  private randomSeed = 1;
  private fillProbability = 0.35;

  constructor(_physicsEngine?: unknown, _world?: unknown) {
    super();
    this.creationService = new GameOfLifeCreationService();
  }

  getName(): string {
    return "Game of Life";
  }

  protected createSystems(): System[] {
    return [new GameOfLifeTickSystem(this.world)];
  }

  protected createRenderers(): any[] {
    return [new GameOfLifeRenderer(this.renderingContext, this.world)];
  }

  protected onSetupComplete(_bag: CoreServiceBag): void {
    // Ensure there is always a single simulation entity to drive ECS + rendering.
    ensureGameOfLifeEntity(this.world);

    // Register control panel provider if the host supports it.
    const provider = this.getControlPanelProvider?.();
    if (provider && _bag.controlPanelProviders) _bag.controlPanelProviders.push(provider);
  }

  getEntityCreationService(): IEntityCreationService | null {
    return this.creationService;
  }

  getControlPanelProvider(): IControlPanelProvider | undefined {
    if (this.controlPanelProvider) return this.controlPanelProvider;

    this.controlPanelProvider = {
      providerId: "game-of-life-provider",
      getParameterGroups: () => [
        {
          id: "runtime",
          title: "Runtime",
          schema: [
            { id: "paused", label: "Paused", type: "boolean", defaultValue: false },
            { id: "tickHz", label: "Tick Rate (Hz)", type: "number", defaultValue: 10, min: 0.1, max: 120, step: 0.1 },
          ],
          actions: [
            { id: "step", label: "Step", handler: () => this.stepOnce() },
            { id: "clear", label: "Clear", handler: () => this.clearGrid() },
          ],
        },
        {
          id: "randomize",
          title: "Randomize",
          schema: [
            { id: "seed", label: "Seed", type: "number", defaultValue: this.randomSeed, min: 1, max: 1_000_000_000, step: 1 },
            { id: "fill", label: "Fill Probability", type: "number", defaultValue: this.fillProbability, min: 0, max: 1, step: 0.01 },
          ],
          actions: [{ id: "randomize", label: "Randomize", handler: () => this.randomizeGrid() }],
        },
      ],
      getCurrentParameters: () => {
        const { runtime } = this.getSimState();
        return {
          runtime: {
            paused: runtime.paused,
            tickHz: runtime.tickHz,
          },
          randomize: {
            seed: this.randomSeed,
            fill: this.fillProbability,
          },
        };
      },
      updateParameter: (groupId: string, parameterId: string, value: unknown) => this.updateParameter(groupId, parameterId, value),
    };

    return this.controlPanelProvider;
  }

  private getSimState(): { grid: GameOfLifeGrid; runtime: GameOfLifeRuntime } {
    const entity = ensureGameOfLifeEntity(this.world);
    const grid = entity.getComponent(GameOfLifeGrid as any) as GameOfLifeGrid;
    const runtime = entity.getComponent(GameOfLifeRuntime as any) as GameOfLifeRuntime;
    return { grid, runtime };
  }

  private updateParameter(groupId: string, parameterId: string, value: unknown): void {
    if (groupId === "runtime") {
      const { runtime } = this.getSimState();
      if (parameterId === "paused") runtime.paused = Boolean(value);
      if (parameterId === "tickHz") {
        const v = Number(value);
        if (Number.isFinite(v) && v > 0) runtime.tickHz = v;
      }
      this.eventBus?.publish?.("runtime-config-changed", { groupId, parameterId, value });
      return;
    }

    if (groupId === "randomize") {
      if (parameterId === "seed") {
        const v = Math.floor(Number(value));
        if (Number.isFinite(v) && v > 0) this.randomSeed = v;
      }
      if (parameterId === "fill") {
        const v = Number(value);
        if (Number.isFinite(v) && v >= 0 && v <= 1) this.fillProbability = v;
      }
      this.eventBus?.publish?.("runtime-config-changed", { groupId, parameterId, value });
    }
  }

  private stepOnce(): void {
    const { grid } = this.getSimState();
    grid.cells = nextGeneration(grid.cells);
  }

  private clearGrid(): void {
    const { grid } = this.getSimState();
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        grid.cells[y][x] = false;
      }
    }
  }

  private randomizeGrid(): void {
    const { grid } = this.getSimState();
    const rnd = mulberry32(this.randomSeed);
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        grid.cells[y][x] = rnd() < this.fillProbability;
      }
    }
  }
}

export default GameOfLifePlugin;
