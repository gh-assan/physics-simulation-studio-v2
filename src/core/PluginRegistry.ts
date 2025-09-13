import { ISimulationPlugin } from '../interfaces/ISimulationPlugin';
import { IStudio } from '../interfaces/IStudio';
import { World } from '@dimforge/rapier3d-compat';
import * as fs from 'fs';
import * as path from 'path';

export class PluginRegistry {
  private plugins: ISimulationPlugin[] = [];
  private studio: IStudio;
  private physicsWorld: World;

  constructor(studio: IStudio, physicsWorld: World) {
    this.studio = studio;
    this.physicsWorld = physicsWorld;
  }

  public registerPlugin(plugin: ISimulationPlugin): void {
    this.plugins.push(plugin);
    plugin.register(this.physicsWorld, this.studio); // Register the plugin with the world and studio
  }

  public getPlugins(): ISimulationPlugin[] {
    return this.plugins;
  }

  public async autoRegisterPlugins(): Promise<void> {
    const pluginsDir = path.resolve('src/plugins');
    const pluginFolders = fs.readdirSync(pluginsDir);

    for (const folderName of pluginFolders) {
      const pluginFolderPath = path.join(pluginsDir, folderName);
      const manifestPath = path.join(pluginFolderPath, 'plugin.json');

      if (fs.existsSync(manifestPath)) {
        const manifestContent = fs.readFileSync(manifestPath, 'utf8');
        const manifest = JSON.parse(manifestContent);

        // Dynamically import the plugin's main file using path.resolve
        const pluginMainPath = path.resolve(pluginFolderPath, manifest.main);
        const pluginModule = await import(pluginMainPath); // Use resolved path

        const PluginConstructor = pluginModule[Object.keys(pluginModule)[0]]; // Get the first export

        const pluginInstance: ISimulationPlugin = new PluginConstructor();
        this.registerPlugin(pluginInstance);
      }
    }
  }
}
