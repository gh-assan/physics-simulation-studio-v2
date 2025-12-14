import type { IControlPanelProvider } from "@interfaces/IControlPanelProvider";
import type { WaveField } from "../components/WaveField";
import type { WaveGrid } from "../components/WaveGrid";
import type { WaveRuntime } from "../components/WaveRuntime";

type WavesSimState = {
  grid: WaveGrid;
  field: WaveField;
  runtime: WaveRuntime;
};

type WavesControlPanelDeps = {
  getSimState: () => WavesSimState;
  resetField: () => void;
  resizeGrid: (width: number, height: number) => void;
  pulseCenter: (strength: number, radius: number) => void;
  publishConfigChange: (groupId: string, parameterId: string, value: unknown) => void;
};

export class WavesControlPanelProvider implements IControlPanelProvider {
  public readonly providerId = "waves-provider";

  private impulseStrength = 1;
  private impulseRadius = 1;

  constructor(private readonly deps: WavesControlPanelDeps) {}

  getParameterGroups(): IControlPanelProvider["getParameterGroups"] extends (...args: any[]) => infer R ? R : never {
    return [
      {
        id: "runtime",
        title: "Runtime",
        schema: [
          { id: "paused", label: "Paused", type: "boolean", defaultValue: false },
          { id: "tickHz", label: "Tick Rate (Hz)", type: "number", defaultValue: 30, min: 1, max: 120, step: 1 },
        ],
        actions: [{ id: "reset", label: "Reset", handler: () => this.deps.resetField() }],
      },
      {
        id: "wave",
        title: "Wave",
        schema: [
          { id: "waveSpeed", label: "Wave Speed", type: "number", defaultValue: 1, min: 0, max: 5, step: 0.1 },
          { id: "damping", label: "Damping", type: "number", defaultValue: 0.02, min: 0, max: 0.2, step: 0.01 },
        ],
        actions: [],
      },
      {
        id: "grid",
        title: "Grid",
        schema: [
          { id: "gridWidth", label: "Width", type: "number", defaultValue: 64, min: 16, max: 128, step: 1 },
          { id: "gridHeight", label: "Height", type: "number", defaultValue: 64, min: 16, max: 128, step: 1 },
        ],
        actions: [],
      },
      {
        id: "impulse",
        title: "Impulse",
        schema: [
          { id: "impulseStrength", label: "Strength", type: "number", defaultValue: this.impulseStrength, min: 0, max: 10, step: 0.1 },
          { id: "impulseRadius", label: "Radius", type: "number", defaultValue: this.impulseRadius, min: 0, max: 10, step: 1 },
        ],
        actions: [{ id: "pulse", label: "Pulse", handler: () => this.deps.pulseCenter(this.impulseStrength, this.impulseRadius) }],
      },
    ];
  }

  getCurrentParameters(): Record<string, Record<string, unknown>> {
    const { grid, runtime } = this.deps.getSimState();
    return {
      runtime: { paused: runtime.paused, tickHz: runtime.tickHz },
      wave: { waveSpeed: runtime.waveSpeed, damping: runtime.damping },
      grid: { gridWidth: grid.width, gridHeight: grid.height },
      impulse: { impulseStrength: this.impulseStrength, impulseRadius: this.impulseRadius },
    };
  }

  updateParameter(groupId: string, parameterId: string, value: unknown): void {
    switch (groupId) {
      case "runtime": {
        const { runtime } = this.deps.getSimState();
        if (parameterId === "paused") runtime.paused = Boolean(value);
        if (parameterId === "tickHz") {
          const v = Number(value);
          if (Number.isFinite(v) && v >= 1 && v <= 120) runtime.tickHz = v;
        }
        this.deps.publishConfigChange(groupId, parameterId, value);
        return;
      }
      case "wave": {
        const { runtime } = this.deps.getSimState();
        if (parameterId === "waveSpeed") {
          const v = Number(value);
          if (Number.isFinite(v) && v >= 0 && v <= 5) runtime.waveSpeed = v;
        }
        if (parameterId === "damping") {
          const v = Number(value);
          if (Number.isFinite(v) && v >= 0 && v <= 0.2) runtime.damping = v;
        }
        this.deps.publishConfigChange(groupId, parameterId, value);
        return;
      }
      case "grid": {
        if (parameterId === "gridWidth" || parameterId === "gridHeight") {
          const { grid } = this.deps.getSimState();
          const nextWidth = parameterId === "gridWidth" ? Math.floor(Number(value)) : grid.width;
          const nextHeight = parameterId === "gridHeight" ? Math.floor(Number(value)) : grid.height;
          if (Number.isFinite(nextWidth) && Number.isFinite(nextHeight)) {
            this.deps.resizeGrid(nextWidth, nextHeight);
          }
        }
        this.deps.publishConfigChange(groupId, parameterId, value);
        return;
      }
      case "impulse": {
        if (parameterId === "impulseStrength") {
          const v = Number(value);
          if (Number.isFinite(v) && v >= 0 && v <= 10) this.impulseStrength = v;
        }

        if (parameterId === "impulseRadius") {
          const v = Math.floor(Number(value));
          if (Number.isFinite(v) && v >= 0 && v <= 10) this.impulseRadius = v;
        }

        this.deps.publishConfigChange(groupId, parameterId, value);
      }
    }
  }
}
