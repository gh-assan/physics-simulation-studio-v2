import { IGraphicsManager } from "../interfaces/IGraphicsManager";
import { IRenderer } from "../interfaces/IRenderer";

export class RenderOrchestrator {
  private graphicsManager: IGraphicsManager;
  private renderers: IRenderer[] = [];

  constructor(graphicsManager: IGraphicsManager) {
    this.graphicsManager = graphicsManager;
  }

  public registerRenderer(renderer: IRenderer): void {
    this.renderers.push(renderer);
  }

  public unregisterRenderer(renderer: IRenderer): void {
    this.renderers = this.renderers.filter((r) => r !== renderer);
  }

  public update(physicsWorld: unknown, deltaTime: number): void {
    const scene = this.graphicsManager.getScene();
    this.renderers.forEach((renderer) => {
      // Allow renderer to accept unknown world without casting; interface update ensures compatibility.
      renderer.update(physicsWorld as unknown, scene, deltaTime);
    });
    this.graphicsManager.updateCollisionFlashes?.();
  }
}
