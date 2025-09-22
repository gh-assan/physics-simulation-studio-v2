import * as fs from 'fs';
import * as path from 'path';
import { IPluginManifestLoader } from '@interfaces/IPluginManifestLoader';
import { IPluginManifest } from '@interfaces/IPluginManifest';

/** Node-only implementation: kept outside core for architecture test compliance */
export class NodePluginManifestLoader implements IPluginManifestLoader {
  constructor(private pluginsRoot = 'src/plugins') {}

  async loadManifests(): Promise<IPluginManifest[]> {
    const root = path.resolve(this.pluginsRoot);
    if (!fs.existsSync(root)) return [];
    const folders = fs.readdirSync(root);
    const manifests: IPluginManifest[] = [];
    for (const folder of folders) {
      const manifestPath = path.join(root, folder, 'plugin.json');
      if (!fs.existsSync(manifestPath)) continue;
      try {
        const raw = fs.readFileSync(manifestPath, 'utf8');
        const parsed = JSON.parse(raw);
        if (!parsed.main) {
          throw new Error(`plugin.json in ${folder} missing 'main' field`);
        }
        manifests.push({ id: folder, main: parsed.main, exportName: parsed.exportName, displayName: parsed.name });
      } catch (err:any) {
        throw new Error(`Failed parsing manifest for plugin '${folder}': ${err.message}`);
      }
    }
    return manifests;
  }

  async resolveEntry(manifest: IPluginManifest): Promise<string> {
    return path.resolve(this.pluginsRoot, manifest.id, manifest.main);
  }
}
