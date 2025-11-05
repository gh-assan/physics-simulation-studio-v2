import { IRenderer } from "../interfaces/IRenderer";
import type { RenderingContext } from "../rendering/RenderingContext";

export class RenderOrchestrator {
  private rendering: RenderingContext;
  private renderers: IRenderer[] = [];

  constructor(rendering: RenderingContext) {
    this.rendering = rendering;
  }

  public registerRenderer(renderer: IRenderer): void {
    this.renderers.push(renderer);
  }

  public unregisterRenderer(renderer: IRenderer): void {
    this.renderers = this.renderers.filter((r) => r !== renderer);
  }

  public update(deltaTime: number): void {
    const scene = this.rendering.scene;
    this.renderers.forEach((renderer) => {
      renderer.update(scene, deltaTime);
    });
    this.rendering.effects.update(deltaTime);

    // Render the scene
    this.rendering.renderer.render(this.rendering.scene, this.rendering.camera);
  }
}
