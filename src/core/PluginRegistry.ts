import { ISimulationPlugin } from '../interfaces/ISimulationPlugin';
import { IStudio } from '../interfaces/IStudio';
import { World } from '@dimforge/rapier3d-compat';
import { IEntityCreationService } from '@interfaces/IEntityCreationService';
import { IPluginManifestLoader } from '@interfaces/IPluginManifestLoader';
import { IPluginManifest } from '@interfaces/IPluginManifest';

export class PluginRegistry {
  private plugins: ISimulationPlugin[] = [];
  private studio: IStudio;
  private physicsWorld: World;
  private creationServices: IEntityCreationService[] = [];

  constructor(studio: IStudio, physicsWorld: World, private manifestLoader?: IPluginManifestLoader, private dynamicImporter: (spec: string) => Promise<any> = (spec) => import(spec)) {
    this.studio = studio;
    this.physicsWorld = physicsWorld;
  }

  public registerPlugin(plugin: ISimulationPlugin): void {
    this.plugins.push(plugin);
    plugin.register(this.physicsWorld, this.studio); // Register the plugin with the world and studio
    if (typeof plugin.getEntityCreationService === 'function') {
      const svc = plugin.getEntityCreationService();
      if (svc) this.creationServices.push(svc);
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
    if (!this.manifestLoader) return; // No loader injected (e.g., tests mocking)
    const manifests = await this.manifestLoader.loadManifests();
    for (const manifest of manifests) {
      await this.loadFromManifest(manifest);
    }
  }

  private async loadFromManifest(manifest: IPluginManifest): Promise<void> {
    if (!manifest.main) {
      throw new Error(`Plugin manifest '${manifest.id}' missing required 'main' field`);
    }
    if (!this.manifestLoader) {
      throw new Error('No manifest loader available to resolve entry');
    }
    const entry = await this.manifestLoader.resolveEntry(manifest);
    if (!manifest.exportName) {
      throw new Error(`Plugin manifest '${manifest.id}' exportName required (heuristic fallback removed)`);
    }
  const moduleExports = await this.dynamicImporter(entry);
    const exportName = manifest.exportName;
    const PluginCtor = moduleExports[exportName];
    if (!PluginCtor) {
      throw new Error(`Export '${exportName}' not found for plugin '${manifest.id}' at ${entry}`);
    }
    const instance: ISimulationPlugin = new PluginCtor();
    this.registerPlugin(instance);
  }
}
