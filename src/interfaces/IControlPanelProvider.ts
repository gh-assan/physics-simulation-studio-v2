/**
 * Parameter group descriptor for plugin-provided UI controls
 * Replaces hard-coded parameter panels in core
 */
export interface IParameterGroupDescriptor {
  /** Unique identifier for this parameter group */
  id: string;

  /** Display title for the parameter group */
  title: string;

  /** Array of parameter schema definitions */
  schema: IParameterDefinition[];

  /** Action handlers for this parameter group */
  actions: IParameterAction[];

  /** Whether the group should be collapsed by default */
  collapsed?: boolean;
}

/**
 * Individual parameter definition within a group
 */
export interface IParameterDefinition {
  /** Parameter identifier */
  id: string;

  /** Display label */
  label: string;

  /** Parameter type */
  type: "number" | "boolean" | "string" | "select";

  /** Default value */
  defaultValue: unknown;

  /** Minimum value (for number type) */
  min?: number;

  /** Maximum value (for number type) */
  max?: number;

  /** Step size (for number type) */
  step?: number;

  /** Options (for select type) */
  options?: Array<{ label: string; value: unknown }>;

  /** Help text */
  description?: string;
}

/**
 * Action handler for parameter groups
 */
export interface IParameterAction {
  /** Action identifier */
  id: string;

  /** Display label for action button/control */
  label: string;

  /** Handler function called when action is triggered */
  handler: (parameters: Record<string, unknown>) => void;

  /** Whether this action is enabled */
  enabled?: boolean;

  /** Action description/tooltip */
  description?: string;
}

/**
 * Plugin interface for providing parameter control panels
 * Allows plugins to contribute UI controls without hardcoding in core
 */
export interface IControlPanelProvider {
  /**
   * Get parameter group descriptors for this provider
   * @returns Array of parameter group descriptors
   */
  getParameterGroups(): IParameterGroupDescriptor[];

  /**
   * Get current parameter values
   * @returns Current parameter values keyed by group.parameter ID
   */
  getCurrentParameters(): Record<string, Record<string, unknown>>;

  /**
   * Update parameter value
   * @param groupId Parameter group identifier
   * @param parameterId Parameter identifier within group
   * @param value New parameter value
   */
  updateParameter(groupId: string, parameterId: string, value: unknown): void;

  /**
   * Provider identifier for debugging
   */
  readonly providerId: string;
}
