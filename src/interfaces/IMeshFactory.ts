/**
 * Plugin-provided mesh factory responsible for constructing visual objects.
 * Core supplies only a rendering host; mesh creation is delegated here.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface IMeshFactory {
  /**
   * Create a visual representation for an entity or simulation object.
   * @param kind generic taxonomy identifier defined by the plugin (e.g., "rigid-body:cube")
   * @param id stable entity or instance id
   * @param params arbitrary creation params (plugin-owned)
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create(kind: string, id: string, params: Record<string, any>): any; // intentionally loosely typed (THREE.Object3D)
}
