import { Pane } from 'tweakpane';

export interface IUIManager {
  getPane(): Pane;
  setupPluginSelection(plugins: Array<{getName(): string}>, onPluginChange: (pluginName: string) => void): void;
  setupApplicationSettings(settings: {theme: string, backgroundColor: string}, onSettingsChange: (settings: any) => void): void;
  setupSimulationControls(api: {
    getTimeScale(): number;
    setTimeScale(scale: number): void;
    isPaused(): boolean;
    pause(): void;
    resume(): void;
    stepOnce(): void;
  }): void;
}
