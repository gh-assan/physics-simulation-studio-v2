import { IPluginManifest } from './IPluginManifest';

/** Abstraction for providing plugin manifests in different environments (Node dev, Vite build, etc.) */
export interface IPluginManifestLoader {
  loadManifests(): Promise<IPluginManifest[]>;
  /** Optional: resolve full path / specifier for dynamic import */
  resolveEntry(manifest: IPluginManifest): Promise<string>;
}
