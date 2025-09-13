import { Pane } from 'tweakpane';
import { IUIManager } from '../interfaces/IUIManager';

export class UIManager implements IUIManager {
  private pane: Pane;
  private pluginFolder: any;
  private settingsFolder: any;

  constructor() {
    this.pane = new Pane();
    this.setupInitialUI();
  }

  private setupInitialUI(): void {
    // Create main UI sections
    this.pluginFolder = this.pane.addFolder({ title: 'Plugin Selection' });
    this.settingsFolder = this.pane.addFolder({ title: 'Application Settings' });
  }

  public getPane(): Pane {
    return this.pane;
  }

  public setupPluginSelection(plugins: Array<{getName(): string}>, onPluginChange: (pluginName: string) => void): void {
    if (plugins.length === 0) return;

    // Create dropdown options from plugin names
    const pluginOptions: {[key: string]: string} = {};
    plugins.forEach(plugin => {
      const name = plugin.getName();
      pluginOptions[name] = name;
    });

    // Create the dropdown
    const pluginSelection = { activePlugin: plugins[0].getName() };
    this.pluginFolder.addBinding(pluginSelection, 'activePlugin', {
      label: 'Active Plugin',
      options: pluginOptions,
    }).on('change', (ev: any) => {
      onPluginChange(ev.value);
    });
  }

  public setupApplicationSettings(settings: {theme: string, backgroundColor: string}, onSettingsChange: (settings: any) => void): void {
    // Theme selection
    this.settingsFolder.addBinding(settings, 'theme', {
      label: 'Theme',
      options: {
        Light: 'light',
        Dark: 'dark',
      },
    }).on('change', (ev: any) => {
      onSettingsChange({ ...settings, theme: ev.value });
    });

    // Background color
    this.settingsFolder.addBinding(settings, 'backgroundColor', {
      label: 'Background Color',
    }).on('change', (ev: any) => {
      onSettingsChange({ ...settings, backgroundColor: ev.value });
    });
  }
}
