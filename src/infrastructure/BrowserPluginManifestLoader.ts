import { IPluginManifest } from '@interfaces/IPluginManifest';
import { IPluginManifestLoader } from '@interfaces/IPluginManifestLoader';

/**
 * BrowserPluginManifestLoader
 * Lightweight manifest loader intended for browser/Vite environments.
 * - Does NOT use fs/path/require.
 * - Accepts manifests (typically generated at build time or injected) and a module resolver function.
 * - The resolver can be implemented via import.meta.glob in a bundler environment; in tests we inject a map.
 */
export class BrowserPluginManifestLoader implements IPluginManifestLoader {
  private readonly manifests: IPluginManifest[];
  // moduleResolver takes a spec (manifest.main) and returns the module exports object
  private readonly moduleResolver: (spec: string) => Promise<any>;

  constructor(options: { manifests: IPluginManifest[]; moduleResolver: (spec: string) => Promise<any> }) {
    this.manifests = options.manifests;
    this.moduleResolver = options.moduleResolver;
  }

  async loadManifests(): Promise<IPluginManifest[]> {
    return this.manifests;
  }

  async resolveEntry(manifest: IPluginManifest): Promise<string> {
    // In browser context we assume manifest.main is already a spec consumable by bundler dynamic import.
    return manifest.main;
  }

  /** Convenience helper for tests: attempt to resolve & return module (not part of interface). */
  async loadModule(manifest: IPluginManifest): Promise<any> {
    const spec = await this.resolveEntry(manifest);
    return this.moduleResolver(spec);
  }
}

export function createBrowserPluginManifestLoader(
  manifests: IPluginManifest[],
  moduleMap: Record<string, any>,
): BrowserPluginManifestLoader {
  const resolver = async (spec: string) => {
    if (!(spec in moduleMap)) {
      throw new Error(`No module found for spec: ${spec}`);
    }
    return moduleMap[spec];
  };
  return new BrowserPluginManifestLoader({ manifests, moduleResolver: resolver });
}
