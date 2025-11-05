import { System } from "@core/System";
import { World } from "@core/World";
import type { IControlPanelProvider } from "@interfaces/IControlPanelProvider";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import type { IEntityCreationService } from "@interfaces/IEntityCreationService";
import type { IParameterSchema } from "@interfaces/IParameterSchema";
import type { IRuntimeScheduler } from "@interfaces/IRuntimeScheduler";
import type { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import type { IStudio } from "@interfaces/IStudio";
import type { RenderingContext } from "@rendering/RenderingContext";

/**
 * BaseSimulationPlugin - Abstract base class for simulation plugins
 *
 * Eliminates 200+ lines of boilerplate per plugin by handling:
 * - Automatic service wiring from CoreServiceBag
 * - Automatic system registration with World
 * - Automatic renderer registration with RenderOrchestrator
 * - Consistent lifecycle management
 * - Type-safe service access
 *
 * Subclasses implement 3 abstract methods:
 * - getName(): string
 * - createSystems(): System[]
 * - createRenderers(): IRenderer[]
 *
 * Optional hooks:
 * - getParameterSchema(): IParameterSchema | null
 * - onSetupComplete(bag: CoreServiceBag): void
 * - onCleanup(): void
 *
 * @example
 * ```typescript
 * export class MyPlugin extends BaseSimulationPlugin {
 *   protected getName() { return "My Plugin"; }
 *
 *   protected createSystems(): System[] {
 *     return [new MySystem(this.world, this.eventBus)];
 *   }
 *
 *   protected createRenderers(): any[] {
 *     return [new MyRenderer(this.renderingContext, this.world)];
 *   }
 * }
 * ```
 */
export abstract class BaseSimulationPlugin implements ISimulationPlugin {
  // Protected services (auto-wired, type-safe)
  protected world!: World;
  protected renderingContext!: RenderingContext;
  protected eventBus!: any; // TODO: Replace with typed event bus interface
  protected logger!: { info?: (...args: any[]) => void; warn?: (...args: any[]) => void; error?: (...args: any[]) => void };

  // Optional services
  protected scheduler?: IRuntimeScheduler;
  protected studio?: any;

  // Internal state
  private systems: System[] = [];
  private renderers: any[] = [];
  private renderOrchestrator?: any;

  // === Abstract methods (must implement) ===

  /**
   * Get plugin display name.
   * Used in UI and logging.
   */
  abstract getName(): string;

  /**
   * Create systems for this plugin.
   * Systems are automatically registered with World.
   * Called once during registration.
   */
  protected abstract createSystems(): System[];

  /**
   * Create renderers for this plugin.
   * Renderers are automatically registered with RenderOrchestrator.
   * Called once during registration.
   */
  protected abstract createRenderers(): any[];

  // === Optional hooks (override if needed) ===

  /**
   * Provide parameter schema for UI controls.
   * Return null if plugin has no parameters.
   */
  getParameterSchema(): IParameterSchema | null {
    return null;
  }

  /**
   * Called after all services are wired and systems/renderers registered.
   * Use for additional setup like runtime loops, control panels, etc.
   */
  protected onSetupComplete(_bag: CoreServiceBag): void {
    // Override in subclass if needed
  }

  /**
   * Called when plugin is deactivated via setActive(false).
   * Use for custom cleanup beyond clearing renderers.
   */
  protected onCleanup(): void {
    // Override in subclass if needed
  }

  // === Service bag registration (preferred path) ===

  /**
   * Register plugin with CoreServiceBag.
   * Handles all wiring automatically:
   * 1. Validates required services
   * 2. Wires services to protected fields
   * 3. Creates and registers systems
   * 4. Creates and registers renderers
   * 5. Calls onSetupComplete hook
   */
  registerWithServices(bag: CoreServiceBag): void {
    // 1. Validate required services
    if (!bag.renderingContext) {
      throw new Error(`${this.getName()} requires RenderingContext`);
    }

    // 2. Wire services (type-safe)
    this.world = bag.world;
    this.renderingContext = bag.renderingContext;
    this.eventBus = bag.eventBus;
    this.logger = bag.logger;
    this.scheduler = bag.scheduler;
    this.studio = bag.studio;
    this.renderOrchestrator = (bag.studio as any)?.renderOrchestrator;

    // 3. Create and register systems
    this.systems = this.createSystems();
    for (const system of this.systems) {
      this.world.addSystem(system);
    }
    this.logger.info?.(`${this.getName()}: Registered ${this.systems.length} systems`);

    // 4. Create and register renderers
    this.renderers = this.createRenderers();
    this.autoRegisterRenderers();

    // 5. Call setup hook
    try {
      this.onSetupComplete(bag);
    } catch (error) {
      this.logger.error?.(`${this.getName()}: Error in onSetupComplete`, error);
      throw error;
    }
  }

  /**
   * Legacy registration path (backwards compatible).
   * Extracts services from IStudio and delegates to registerWithServices.
   */
  register(_world: any, context: IStudio): void {
    const graphics = (context as any).graphics;
    const renderingContext = graphics?.getRenderingContext?.() || graphics;

    const bag: CoreServiceBag = {
      world: context.world as any,
      eventBus: (context as any).eventBus,
      logger: context.logger,
      studio: context,
      renderingContext,
      scheduler: (context as any).getRuntimeScheduler?.(),
    };

    this.registerWithServices(bag);
  }

  /**
   * Register renderers with RenderOrchestrator.
   * Handles headless environments gracefully.
   */
  private autoRegisterRenderers(): void {
    if (!this.renderOrchestrator) {
      this.logger.warn?.(`${this.getName()}: No renderOrchestrator available (headless mode)`);
      return;
    }

    let successCount = 0;
    for (let i = 0; i < this.renderers.length; i++) {
      const renderer = this.renderers[i];
      try {
        this.renderOrchestrator.registerRenderer(renderer);
        successCount++;
      } catch (error) {
        this.logger.warn?.(`${this.getName()}: Failed to register renderer ${i}`, error);
      }
    }

    this.logger.info?.(`${this.getName()}: Registered ${successCount}/${this.renderers.length} renderers`);
  }

  /**
   * Lifecycle management: cleanup on deactivation.
   */
  setActive(active: boolean): void {
    if (!active) {
      // 1. Clear all renderers
      for (const renderer of this.renderers) {
        try {
          renderer.clear?.();
        } catch (error) {
          this.logger.warn?.(`${this.getName()}: Error clearing renderer`, error);
        }
      }

      // 2. Call subclass cleanup hook
      try {
        this.onCleanup();
      } catch (error) {
        this.logger.warn?.(`${this.getName()}: Error in onCleanup`, error);
      }

      this.logger.info?.(`${this.getName()}: Deactivated and cleaned up`);
    }
  }

  // === Standard interface implementation ===

  getSystems(): System[] {
    return this.systems;
  }

  getEntityCreationService?(): IEntityCreationService | null {
    return null; // Override in subclass if needed
  }

  getControlPanelProvider?(): IControlPanelProvider | undefined {
    return undefined; // Override in subclass if needed
  }
}
