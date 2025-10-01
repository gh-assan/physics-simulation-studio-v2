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

  public update(deltaTime: number): void {
    const scene = this.graphicsManager.getScene();
    this.renderers.forEach((renderer) => {
      // Renderer no longer receives physics world (Task25 decoupling). Pass undefined to maintain call arity.
      renderer.update(undefined as unknown, scene, deltaTime);
    });
    this.graphicsManager.updateCollisionFlashes?.();
  }
}
