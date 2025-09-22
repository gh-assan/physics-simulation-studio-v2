import { ISimulationPlugin } from '../interfaces/ISimulationPlugin';
import { IStudio } from '../interfaces/IStudio';
import { World } from '@dimforge/rapier3d-compat';
import * as fs from 'fs';
import * as path from 'path';
import { IEntityCreationService } from '@interfaces/IEntityCreationService';

export class PluginRegistry {
  private plugins: ISimulationPlugin[] = [];
  private studio: IStudio;
  private physicsWorld: World;
  private creationServices: IEntityCreationService[] = [];

  constructor(studio: IStudio, physicsWorld: World) {
    this.studio = studio;
    this.physicsWorld = physicsWorld;
  }

  public registerPlugin(plugin: ISimulationPlugin): void {
    this.plugins.push(plugin);
    plugin.register(this.physicsWorld, this.studio); // Register the plugin with the world and studio
    if (typeof plugin.getEntityCreationService === 'function') {
      try {
        const svc = plugin.getEntityCreationService();
        if (svc) this.creationServices.push(svc);
      } catch {/* ignore faulty service */}
    }
  }

  public getPlugins(): ISimulationPlugin[] {
    return this.plugins;
  }

  /** Return all registered entity creation services */
  public getEntityCreationServices(): IEntityCreationService[] {
    return this.creationServices;
  }

  public async autoRegisterPlugins(): Promise<void> {
    try {
      const pluginsDir = path.resolve('src/plugins');

      // Check if plugins directory exists
      if (!fs.existsSync(pluginsDir)) {
        console.warn(`Plugins directory not found: ${pluginsDir}`);
        return;
      }

      const pluginFolders = fs.readdirSync(pluginsDir);

      for (const folderName of pluginFolders) {
        try {
          const pluginFolderPath = path.join(pluginsDir, folderName);
          const manifestPath = path.join(pluginFolderPath, 'plugin.json');

          if (fs.existsSync(manifestPath)) {
            const manifestContent = fs.readFileSync(manifestPath, 'utf8');

            let manifest;
            try {
              manifest = JSON.parse(manifestContent);
            } catch (parseError) {
              console.warn(`Failed to parse plugin.json for ${folderName}:`, parseError);
              continue; // Skip this plugin and continue with others
            }

            // Validate manifest has required fields
            if (!manifest.main) {
              console.warn(`Plugin ${folderName} missing 'main' field in plugin.json`);
              continue;
            }

            // Dynamically import the plugin's main file using path.resolve
            const pluginMainPath = path.resolve(pluginFolderPath, manifest.main);

            try {
              const pluginModule = await import(pluginMainPath);
              const PluginConstructor = pluginModule[Object.keys(pluginModule)[0]]; // Get the first export

              if (!PluginConstructor) {
                console.warn(`No plugin constructor found in ${pluginMainPath}`);
                continue;
              }

              const pluginInstance: ISimulationPlugin = new PluginConstructor();
              this.registerPlugin(pluginInstance);
              console.info(`Successfully loaded plugin: ${pluginInstance.getName()}`);
            } catch (importError) {
              console.warn(`Failed to import plugin ${folderName}:`, importError);
              continue; // Skip this plugin and continue with others
            }
          }
        } catch (pluginError) {
          console.warn(`Error processing plugin ${folderName}:`, pluginError);
          continue; // Skip this plugin and continue with others
        }
      }
    } catch (error) {
      console.error('Failed to auto-register plugins:', error);
      // Don't re-throw, just log the error to allow the application to continue
    }
  }
}
