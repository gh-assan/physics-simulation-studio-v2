export interface IPluginManifest {
  /** Unique folder or identifier */
  id: string;
  /** Path (or module specifier) to main entry file */
  main: string;
  /** Optional explicit exported class name (default first export if omitted) */
  exportName?: string;
  /** Human-readable plugin name override */
  displayName?: string;
}
