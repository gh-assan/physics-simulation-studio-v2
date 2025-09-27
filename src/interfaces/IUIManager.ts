import { Pane } from "tweakpane";

export interface IUIManager {
  getPane(): Pane;
  setupPluginSelection(
    plugins: Array<{ getName(): string }>,
    onPluginChange: (pluginName: string) => void,
  ): void;
  setupApplicationSettings(
    settings: { theme: string; backgroundColor: string },
    onSettingsChange: (settings: any) => void,
  ): void;
  setupSimulationControls(api: {
    getTimeScale(): number;
    setTimeScale(scale: number): void;
    isPaused(): boolean;
    pause(): void;
    resume(): void;
    stepOnce(): void;
  }): void;
  setupPhysicsSettings(api: {
    getGravity(): { x: number; y: number; z: number };
    setGravity(g: { x: number; y: number; z: number }): void;
    getTimestep(): number;
    setTimestep(dt: number): void;
  }): void;
  setupDemoScenes(api: {
    buildScene(
      scene: string,
      params: {
        rows: number;
        blocksPerRow: number;
        spacing: number;
        jitter?: number;
      },
    ): void;
  }): void;
}
