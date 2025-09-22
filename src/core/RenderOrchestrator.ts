import { IGraphicsManager } from '../interfaces/IGraphicsManager';
import { IRenderer } from '../interfaces/IRenderer';
import { World } from '@dimforge/rapier3d-compat';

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
    this.renderers = this.renderers.filter(r => r !== renderer);
  }

  public update(physicsWorld: World, deltaTime: number): void { // Added physicsWorld
    const scene = this.graphicsManager.getScene();
    // Clear scene (handled by GraphicsManager in real impl)
    // Render all registered renderers
    this.renderers.forEach(renderer => {
      renderer.update(physicsWorld, scene, deltaTime); // Pass physicsWorld and scene
    });
    // Update transient visual effects (collision flashes) through a guarded call
    // If method not present (mock in tests), simply skip.
    const gm: any = this.graphicsManager as any;
    if (typeof gm.updateCollisionFlashes === 'function') {
      gm.updateCollisionFlashes();
    }
    // Render the scene (handled by GraphicsManager in real impl)
  }
}
