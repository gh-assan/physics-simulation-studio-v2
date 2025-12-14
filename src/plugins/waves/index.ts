import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";
import type { IControlPanelProvider } from "@interfaces/IControlPanelProvider";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { WaveField } from "./components/WaveField";
import { WaveGrid } from "./components/WaveGrid";
import { WaveRuntime } from "./components/WaveRuntime";
import { WavesSurfaceRenderer } from "./rendering/WavesSurfaceRenderer";
import { applyImpulse } from "./rules/WaveEquation2D";
import { ensureWavesEntity } from "./services/ensureWavesEntity";
import { WaveTickSystem } from "./systems/WaveTickSystem";
import { WavesControlPanelProvider } from "./ui/WavesControlPanelProvider";

export class WavesPlugin extends BaseSimulationPlugin {
  private controlPanelProvider: WavesControlPanelProvider | undefined;

  constructor(_physicsEngine?: unknown, _world?: unknown) {
    super();
  }

  getName(): string {
    return "Wave Equation (2D Surface)";
  }

  protected createSystems(): System[] {
    return [new WaveTickSystem()];
  }

  protected createRenderers(): any[] {
    return [new WavesSurfaceRenderer(this.renderingContext, this.world)];
  }

  protected onSetupComplete(_bag: CoreServiceBag): void {
    ensureWavesEntity(this.world);

    const provider = this.getControlPanelProvider();
    if (provider) _bag.controlPanelProviders?.push(provider);
  }

  getControlPanelProvider(): IControlPanelProvider | undefined {
    if (!this.controlPanelProvider) {
      this.controlPanelProvider = new WavesControlPanelProvider({
        getSimState: () => this.getSimState(),
        resetField: () => this.resetField(),
        resizeGrid: (width, height) => this.resizeGrid(width, height),
        pulseCenter: (strength, radius) => this.pulseCenter(strength, radius),
        publishConfigChange: (groupId, parameterId, value) => this.publishConfigChange(groupId, parameterId, value),
      });
    }

    return this.controlPanelProvider;
  }

  private getSimState(): { grid: WaveGrid; field: WaveField; runtime: WaveRuntime } {
    const entity = ensureWavesEntity(this.world);
    const grid = entity.getComponent(WaveGrid as any) as WaveGrid;
    const field = entity.getComponent(WaveField as any) as WaveField;
    const runtime = entity.getComponent(WaveRuntime as any) as WaveRuntime;
    return { grid, field, runtime };
  }

  private publishConfigChange(groupId: string, parameterId: string, value: unknown): void {
    this.eventBus?.publish?.("runtime-config-changed", { groupId, parameterId, value });
  }

  private resetField(): void {
    const { field } = this.getSimState();
    field.uPrev = new Float32Array(field.uPrev.length);
    field.u = new Float32Array(field.u.length);
  }

  private pulseCenter(strength: number, radius: number): void {
    const { grid, field } = this.getSimState();
    const x = Math.floor(grid.width / 2);
    const y = Math.floor(grid.height / 2);

    const next = applyImpulse({ width: grid.width, height: grid.height, uPrev: field.uPrev, u: field.u }, { x, y, strength, radius });

    field.uPrev = next.uPrev;
    field.u = next.u;
  }

  private resizeGrid(width: number, height: number): void {
    const w = Math.max(16, Math.min(128, Math.floor(Number(width))));
    const h = Math.max(16, Math.min(128, Math.floor(Number(height))));

    for (const entity of this.world.getEntities()) {
      const isSimEntity = entity.hasComponent(WaveGrid as any) && entity.hasComponent(WaveField as any) && entity.hasComponent(WaveRuntime as any);
      if (isSimEntity) this.world.removeEntity(entity.id);
    }
    ensureWavesEntity(this.world, { width: w, height: h });
  }
}

export default WavesPlugin;
