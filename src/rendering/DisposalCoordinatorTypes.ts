/**
 * @file DisposalCoordinatorTypes.ts
 * @description Type definitions for automatic resource disposal coordination
 */

/**
 * Interface for disposable resources
 * Any resource that can be cleaned up must implement this interface
 */
export interface DisposableResource {
  /**
   * Dispose of the resource and free any allocated memory
   */
  dispose(): void;
}

/**
 * Disposal coordinator interface
 * Manages registration and coordinated disposal of resources
 */
export interface IDisposalCoordinator extends DisposableResource {
  /**
   * Register a resource for coordinated disposal
   * @param name - Unique identifier for the resource
   * @param resource - Disposable resource to manage
   * @param group - Optional group name for batch disposal
   * @throws {Error} If service disposed or name is empty
   */
  register(name: string, resource: DisposableResource, group?: string): void;

  /**
   * Unregister a resource without disposing it
   * @param name - Resource identifier to unregister
   * @throws {Error} If service disposed or resource not found
   */
  unregister(name: string): void;

  /**
   * Check if a resource is registered
   * @param name - Resource identifier to check
   */
  isRegistered(name: string): boolean;

  /**
   * Get all registered resource names
   * @returns Copy of registered resource names array
   */
  getRegistered(): string[];

  /**
   * Get all group names
   * @returns Copy of group names array
   */
  getGroups(): string[];

  /**
   * Get resource names in a specific group
   * @param groupName - Group to query
   * @returns Copy of resource names in group (empty array if group not found)
   */
  getGroupResources(groupName: string): string[];

  /**
   * Dispose a single resource by name
   * @param name - Resource identifier to dispose
   * @throws {Error} If service disposed or resource not found
   */
  disposeName(name: string): void;

  /**
   * Dispose all resources in a group
   * Disposes in LIFO order (reverse registration)
   * Continues on errors, logs failures
   * @param groupName - Group to dispose
   * @throws {Error} If service disposed or group not found
   */
  disposeGroup(groupName: string): void;

  /**
   * Dispose all registered resources
   * Disposes in LIFO order (reverse registration)
   * Continues on errors, logs failures
   * Clears all groups and resources
   * Idempotent - safe to call multiple times
   * @throws {Error} If service disposed
   */
  disposeAll(): void;

  /**
   * Dispose coordinator and all managed resources
   * Calls disposeAll() then marks coordinator as disposed
   * Idempotent - safe to call multiple times
   */
  dispose(): void;
}
