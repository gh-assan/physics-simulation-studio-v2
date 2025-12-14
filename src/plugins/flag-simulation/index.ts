import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import type { IParameterSchema } from "@interfaces/IParameterSchema";
import { BoxGeometry, Mesh, MeshBasicMaterial } from "@rendering/three";
import { createFlagControlPanelProvider } from "./FlagControlPanelProvider";
import { flagSimulationParameterSchema } from "./parameterSchema";
import { FlagClothRenderer } from "./renderers/FlagClothRenderer";
import { ClothConstraintGraph } from "./services/ClothConstraintGraph";
import { ClothInitializationService } from "./services/ClothInitializationService";
import { ColorAssignmentService } from "./services/ColorAssignmentService";
import { FlagConstraintAdaptationSystem } from "./systems/FlagConstraintAdaptationSystem";
import { FlagConstraintSolverSystem } from "./systems/FlagConstraintSolverSystem";
import { FlagForceApplicationSystem } from "./systems/FlagForceApplicationSystem";
import { FlagIntegrationSystem } from "./systems/FlagIntegrationSystem";
import { FlagMetricsSystem } from "./systems/FlagMetricsSystem";
import { FlagRendererUpdateSystem } from "./systems/FlagRendererUpdateSystem";
import { FlagWindSystem } from "./systems/FlagWindSystem";

export class FlagSimulationPlugin extends BaseSimulationPlugin {
  private controlPanelProvider: any;
  public __adaptationSystem: FlagConstraintAdaptationSystem | null = null;
  public __windSystem: FlagWindSystem | null = null;
  private debugCube: any = null;

  constructor(_physicsEngine?: any, _world?: any) {
    super();
    // Cloth simulation manages its own per-vertex physics; external physics engine not needed.
  }

  getName(): string {
    return "Flag Simulation Plugin";
  }

  protected createSystems(): System[] {
    // Systems are created before cloth metadata is available.
    // Metadata will be initialized in createRenderers() following standard plugin pattern.
    // Systems can safely check for metadata existence and skip early frames if needed.

    const adaptationSystem = new FlagConstraintAdaptationSystem(this.world, this);
    this.__adaptationSystem = adaptationSystem;

    const windSystem = new FlagWindSystem(this.world, this);
    this.__windSystem = windSystem;

    return [
      windSystem,
      new FlagForceApplicationSystem(this.world, this),
      new FlagConstraintSolverSystem(this.world, this),
      adaptationSystem,
      new FlagIntegrationSystem(this.world, this),
      new FlagMetricsSystem(this.world, this, this.eventBus),
      new FlagRendererUpdateSystem(this.world, this),
    ];
  }

  protected createRenderers(): any[] {
    // Initialize cloth metadata here (single point, no fallback).
    // This follows standard plugin pattern: heavy simulation bootstrap in createRenderers().
    if (!this.__internalClothMeta) {
      this.initializeClothMetadata();
      this.__initLocation = "renderers";
      this.logger?.info?.("FlagSimulationPlugin: Cloth metadata initialized during createRenderers()");
    }

    this.__renderer = new FlagClothRenderer(this.renderingContext, this.world, this);
    this.logger?.info?.("FlagSimulationPlugin: Renderer created");

    // Add debug red cube at top of flag pole for visibility
    this.addDebugCube();

    return [this.__renderer];
  }

  private addDebugCube(): void {
    try {
      // Create a red cube at the top of the flag (where it's pinned)
      // Use MeshBasicMaterial which doesn't require lighting
      const geometry = new BoxGeometry(0.5, 0.5, 0.5); // Larger size for visibility
      const material = new MeshBasicMaterial({
        color: 0xff0000, // Red
        wireframe: false,
      });
      this.debugCube = new Mesh(geometry, material);

      // Position at top of flag (center X, at y=0 where it's pinned, z=0)
      // Make it slightly offset so it's clearly visible
      this.debugCube.position.set(0, 0.25, 0.5); // Forward and up a bit

      this.renderingContext?.scene.add(this.debugCube);
      this.logger?.info?.("FlagSimulationPlugin: Red debug cube added at", {
        position: `${this.debugCube.position.x}, ${this.debugCube.position.y}, ${this.debugCube.position.z}`,
        color: "red (0xff0000)",
        material: "MeshBasicMaterial (no lighting needed)",
      });
    } catch (err) {
      this.logger?.warn?.("FlagSimulationPlugin: Failed to add debug cube", err);
    }
  }

  /**
   * Hook called after all services are wired.
   * Systems and renderers are already created at this point.
   */
  protected onSetupComplete(bag: CoreServiceBag): void {
    this.logger?.info?.("FlagSimulationPlugin: Setup complete, cloth already initialized");
  }

  /**
   * Override setActive to handle plugin switching.
   * Flag is already hidden by renderer.clear() on deactivation.
   * Just need to show it again on activation.
   */
  setActive(active: boolean): void {
    if (active) {
      this.logger?.info?.("FlagSimulationPlugin: Plugin activated, showing flag", {
        hasRenderer: !!this.__renderer,
        hasRendererMesh: !!this.__renderer?.mesh,
        hasDebugCube: !!this.debugCube,
      });
      // Show the flag and debug cube
      if (this.__renderer && this.__renderer.mesh) {
        this.__renderer.mesh.visible = true;
        this.logger?.info?.("FlagSimulationPlugin: Set renderer mesh visible=true");
      }
      if (this.debugCube) {
        this.debugCube.visible = true;
        this.logger?.info?.("FlagSimulationPlugin: Set debug cube visible=true");
      }
    } else {
      this.logger?.info?.("FlagSimulationPlugin: Plugin deactivated");
      // Don't hide here - let renderer.clear() handle hiding
      // Just call parent to trigger cleanup
      super.setActive(active);
    }
  }

  /**
   * Initialize cloth metadata.
   * Called in createRenderers() to ensure metadata is available before rendering.
   * This is the single initialization point following standard plugin pattern.
   * Delegates to ClothInitializationService for clean separation of concerns.
   */
  private initializeClothMetadata(): void {
    const paramValues = (this as any).parameterValues || {};
    this.__internalClothMeta = ClothInitializationService.initializeClothMetadata(paramValues);
    this.logger?.info?.("FlagSimulationPlugin: Cloth metadata initialized");
  }

  /**
   * Provide rendering context to FlagRendererUpdateSystem.
   * Called when system needs to access the renderer.
   */
  public getRenderingContext(): any {
    return this.renderingContext;
  }

  getParameterSchema(): IParameterSchema | null {
    return flagSimulationParameterSchema;
  }

  /**
   * Expose control panel provider with parameter groups and Start Simulation button.
   */
  public getControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined {
    if (this.controlPanelProvider) return this.controlPanelProvider;

    this.controlPanelProvider = createFlagControlPanelProvider(
      (groupId: string, parameterId: string, value: unknown) => this.updateParameter(groupId, parameterId, value),
      () => this.createFlagSimulation(),
      (scenarioId: string) => this.applyScenario(scenarioId)
    );

    return this.controlPanelProvider;
  }

  /**
   * Create flag simulation instance.
   * Called by Start Simulation button in control panel.
   * Note: The flag is automatically created when plugin is initialized,
   * so this is primarily for logging/future expansion.
   */
  private createFlagSimulation(): void {
    if (!this.world) {
      this.logger?.warn?.("FlagSimulationPlugin: World not available");
      return;
    }

    try {
      // Flag simulation is already created during plugin initialization
      // Systems run automatically in the frame loop
      this.logger?.info?.("FlagSimulationPlugin: Flag simulation ready");
    } catch (err) {
      this.logger?.error?.(`FlagSimulationPlugin: Failed to create flag simulation: ${err}`);
    }
  }

  /**
   * Update parameter value from control panel.
   * Updates both parameterValues AND cloth metadata for dynamic changes.
   * Emits runtime-config-changed event for parameter updates.
   */
  private updateParameter(groupId: string, parameterId: string, value: unknown): void {
    if (!(this as any).parameterValues) (this as any).parameterValues = {};

    // Store parameter value for future initializations
    (this as any).parameterValues[parameterId] = value;

    // Update cloth metadata if it exists (dynamic updates without reinitialization)
    const meta = this.__internalClothMeta;
    if (meta) {
      // Map parameter ID to metadata field name (handle special cases where they differ)
      const parameterIdToMetadataFieldMap: Record<string, string> = {
        iterations: "constraintIterations", // Special case: schema uses "iterations", metadata uses "constraintIterations"
      };

      const fieldName = parameterIdToMetadataFieldMap[parameterId] || parameterId;
      if (fieldName in meta) {
        (meta as any)[fieldName] = value;
      }
    }

    // Emit runtime-config-changed event for parameter updates
    this.eventBus?.publish?.("runtime-config-changed", { groupId, parameterId, value });

    this.logger?.info?.(`FlagSimulationPlugin: Updated ${groupId}.${parameterId} = ${value}`);
  }

  /**
   * Apply a preset scenario by updating all related parameters.
   * Called by "Apply Scenario" button in control panel.
   */
  private applyScenario(scenarioId: string): void {
    try {
      const { createFlagScenarioProvider } = require("./FlagScenarioProvider");
      const provider = createFlagScenarioProvider();
      const params = provider.getScenarioParameters(scenarioId);

      if (!params) {
        this.logger?.warn?.(`FlagSimulationPlugin: Unknown scenario: ${scenarioId}`);
        return;
      }

      // Apply all scenario parameters
      Object.entries(params).forEach(([parameterId, value]) => {
        // Determine group based on parameter name
        let groupId = "physics"; // default
        if (["damping", "mass"].includes(parameterId)) groupId = "material";
        else if (["stiffnessStructural", "stiffnessShear", "stiffnessBend", "iterations"].includes(parameterId)) groupId = "constraints";
        else if (["windSpeed", "windVariation"].includes(parameterId)) groupId = "wind";
        else if (["stripeMode", "normalRecompute"].includes(parameterId)) groupId = "visualization";

        this.updateParameter(groupId, parameterId, value);
      });

      this.logger?.info?.(`FlagSimulationPlugin: Applied scenario: ${scenarioId}`);
    } catch (err) {
      this.logger?.error?.(`FlagSimulationPlugin: Failed to apply scenario: ${err}`);
    }
  }

  // Debug helpers expected by tests
  public __getVertexColor(x: number, y: number): [number, number, number] {
    return ColorAssignmentService.getColor(x, y);
  }

  public __internalClothMeta: any; // populated by initializeClothMetadata()
  public __renderer: any; // populated by createRenderers()
  public __initLocation: string | undefined; // records where initialization occurred

  /**
   * Debug diagnostics: location, size, bounds, sample colors, light count.
   */
  public getFlagDiagnostics(): any {
    const meta = this.__internalClothMeta;
    const renderer = this.__renderer;
    if (!meta || !renderer || !renderer.geometry) return undefined;

    // Compute bounds (use cached boundingBox if present else compute)
    try {
      renderer.geometry.computeBoundingBox();
    } catch {
      /* ignore */
    }
    const bbox = renderer.geometry.boundingBox;
    const bounds = bbox
      ? {
          minX: bbox.min.x,
          maxX: bbox.max.x,
          minY: bbox.min.y,
          maxY: bbox.max.y,
          minZ: bbox.min.z,
          maxZ: bbox.max.z,
        }
      : undefined;

    // Sample first few vertex colors (convert back to 0-255 ints)
    const colorAttr = renderer.geometry.getAttribute?.("color");
    const sampleColors: number[][] = [];
    if (colorAttr) {
      const arr = colorAttr.array as Float32Array;
      const sampleCount = Math.min(5, arr.length / 3);
      for (let i = 0; i < sampleCount; i++) {
        const r = Math.round(arr[i * 3] * 255);
        const g = Math.round(arr[i * 3 + 1] * 255);
        const b = Math.round(arr[i * 3 + 2] * 255);
        sampleColors.push([r, g, b]);
      }
    }

    // Light count in scene
    let lightCount = 0;
    try {
      lightCount = this.renderingContext?.scene?.children?.filter?.((c: any) => c.isLight)?.length || 0;
    } catch {
      /* ignore */
    }

    return {
      vertexCount: meta.vertexCount,
      segmentsX: meta.segmentsX,
      segmentsY: meta.segmentsY,
      width: meta.width,
      height: meta.height,
      position: renderer.mesh?.position || { x: 0, y: 0, z: 0 },
      bounds,
      sampleColors,
      lightCount,
    };
  }
}

export default FlagSimulationPlugin;
