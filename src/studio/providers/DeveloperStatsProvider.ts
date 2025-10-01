import { EVT_RUNTIME_LOOP_PERF } from "@core/runtimeEvents";
import { IControlPanelProvider, IParameterGroupDescriptor } from "@interfaces/IControlPanelProvider";
import { Studio } from "../Studio";
import { createStatsPanel } from "../utils/panelUtils";

/**
 * Simple developer stats control panel with 3 basic toggles:
 * - Show FPS Panel (existing PerformanceTracker.enablePanel)
 * - Show Runtime Stats (new simple overlay)
 * - Show Debug Overlays (global DebugFlags management)
 */
export class DeveloperStatsProvider implements IControlPanelProvider {
  readonly providerId = "developer-stats";

  private currentParameters = {
    "dev-stats": {
      showFPS: false,
      showRuntimeStats: false,
      showDebugOverlays: false,
    },
  };

  private fpsPanelDisposer?: { dispose: () => void };
  private runtimeStatsDisposer?: { dispose: () => void };

  constructor(private studio: Studio) {}

  getParameterGroups(): IParameterGroupDescriptor[] {
    return [
      {
        id: "dev-stats",
        title: "Developer Stats",
        collapsed: true,
        schema: [
          {
            id: "showFPS",
            type: "boolean",
            label: "Show FPS Panel",
            defaultValue: false,
            description: "Display FPS counter in bottom-right corner",
          },
          {
            id: "showRuntimeStats",
            type: "boolean",
            label: "Show Runtime Stats",
            defaultValue: false,
            description: "Display runtime performance metrics in bottom-left corner",
          },
          {
            id: "showDebugOverlays",
            type: "boolean",
            label: "Show Debug Overlays",
            defaultValue: false,
            description: "Show debug visualizations on all physics entities",
          },
        ],
        actions: [],
      },
    ];
  }

  getCurrentParameters(): Record<string, Record<string, unknown>> {
    return this.currentParameters;
  }

  updateParameter(groupId: string, parameterId: string, value: unknown): void {
    if (groupId !== "dev-stats") return;

    // Type-safe parameter update
    const params = this.currentParameters[groupId];
    if (parameterId in params) {
      (params as any)[parameterId] = value;
    }

    switch (parameterId) {
      case "showFPS":
        this.toggleFPSPanel(value as boolean);
        break;
      case "showRuntimeStats":
        this.toggleRuntimeStats(value as boolean);
        break;
      case "showDebugOverlays":
        this.toggleDebugOverlays(value as boolean);
        break;
    }
  }

  private toggleFPSPanel(enabled: boolean): void {
    if (enabled) {
      if (!this.fpsPanelDisposer) {
        this.fpsPanelDisposer = this.studio.enablePerformanceStatsPanel();
      }
    } else {
      if (this.fpsPanelDisposer) {
        this.fpsPanelDisposer.dispose();
        this.fpsPanelDisposer = undefined;
      }
    }
  }

  private toggleRuntimeStats(enabled: boolean): void {
    if (enabled) {
      if (!this.runtimeStatsDisposer) {
        this.runtimeStatsDisposer = this.enableRuntimeStatsPanel();
      }
    } else {
      if (this.runtimeStatsDisposer) {
        this.runtimeStatsDisposer.dispose();
        this.runtimeStatsDisposer = undefined;
      }
    }
  }

  private enableRuntimeStatsPanel(): { dispose: () => void } {
    const el = createStatsPanel({
      position: "bottom-left",
      initialText: "runtime: loading...",
      dataAttribute: "runtimeStatsPanel",
    });

    if (!el) {
      return { dispose: () => {} };
    }

    const updateRuntimeStats = (data: { loops: Array<{ id: string; last: number; max: number; avg: number }> }) => {
      const lines = data.loops.map((loop) => `${loop.id}: ${loop.last.toFixed(1)}ms`);
      el.textContent = lines.join("\n") || "runtime: no data";
    };

    this.studio.eventBus.subscribe(EVT_RUNTIME_LOOP_PERF, updateRuntimeStats);

    return {
      dispose: () => {
        this.studio.eventBus.unsubscribe(EVT_RUNTIME_LOOP_PERF, updateRuntimeStats);
        el.remove();
      },
    };
  }

  private toggleDebugOverlays(enabled: boolean): void {
    const world = this.studio.world;
    if (!world) return;

    // Use event bus to broadcast debug state change
    // Debug systems can listen to this event and manage their own flags
    this.studio.eventBus.publish("debug-overlay-toggle", { enabled });

    // For immediate effect, try to find and toggle any existing debug components
    const entities = world.getEntities();
    for (const entity of entities) {
      // Look for any component that has debug-like properties
      for (const component of entity.componentsIter()) {
        // Duck typing: if it has debug flag properties, toggle them
        if (this.isDebugComponent(component)) {
          if (enabled) {
            (component as any).showVelocity = true;
            (component as any).showAabb = true;
            (component as any).showCenter = true;
          } else {
            (component as any).showVelocity = false;
            (component as any).showAabb = false;
            (component as any).showCenter = false;
          }
        }
      }
    }
  }

  private isDebugComponent(component: any): boolean {
    // Duck typing check for debug flag-like components
    return component && typeof component === "object" && ("showVelocity" in component || "showAabb" in component || "showCenter" in component);
  }
}
