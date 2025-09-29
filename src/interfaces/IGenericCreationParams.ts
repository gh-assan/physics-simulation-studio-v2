/**
 * Generic entity creation parameters
 * Replaces physics-specific PhysicsCreationParamsBase
 * Uses 'kind' instead of 'shape' for plugin extensibility
 */
export interface IGenericCreationParams {
  /**
   * Generic entity kind identifier (replaces 'shape')
   * Plugins interpret this value according to their taxonomy
   */
  kind: string;

  /**
   * Position in 3D space
   */
  position: {
    x: number;
    y: number;
    z: number;
  };

  /**
   * Rotation in 3D space (Euler angles in radians)
   */
  rotation: {
    x: number;
    y: number;
    z: number;
  };

  /**
   * Plugin-specific parameters
   * Physics plugins might include: mass, friction, restitution
   * Other simulation types can use different parameter sets
   */
  pluginParameters: Record<string, unknown>;

  /**
   * Optional display name for the entity
   */
  name?: string;

  /**
   * Optional metadata for the entity
   */
  metadata?: Record<string, unknown>;
}
