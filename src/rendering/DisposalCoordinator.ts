/**
 * @file DisposalCoordinator.ts
 * @description Automatic resource disposal coordination service
 */

import type { ILogger } from "@interfaces/ILogger";
import type { DisposableResource, IDisposalCoordinator } from "./DisposalCoordinatorTypes";

/**
 * Disposal coordinator implementation
 * Manages registration and coordinated disposal of resources with LIFO ordering
 */
export class DisposalCoordinator implements IDisposalCoordinator {
  private _resources = new Map<string, DisposableResource>();
  private _groups = new Map<string, Set<string>>();
  private _registrationOrder: string[] = [];
  private _disposed = false;

  constructor(private readonly _logger: ILogger) {}

  register(name: string, resource: DisposableResource, group?: string): void {
    this._checkDisposed();

    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      throw new Error("Resource name cannot be empty");
    }

    // Replace existing resource if present
    if (this._resources.has(trimmedName)) {
      this._logger.warn(`Resource '${trimmedName}' already registered, replacing`);
      const existing = this._resources.get(trimmedName);
      existing?.dispose();

      // Remove from registration order
      const index = this._registrationOrder.indexOf(trimmedName);
      if (index !== -1) {
        this._registrationOrder.splice(index, 1);
      }
    }

    this._resources.set(trimmedName, resource);
    this._registrationOrder.push(trimmedName);

    // Add to group if specified
    if (group) {
      if (!this._groups.has(group)) {
        this._groups.set(group, new Set());
      }
      this._groups.get(group)!.add(trimmedName);
    }
  }

  unregister(name: string): void {
    this._checkDisposed();

    if (!this._resources.has(name)) {
      throw new Error(`Resource '${name}' not registered`);
    }

    // Remove from resources
    this._resources.delete(name);

    // Remove from registration order
    const index = this._registrationOrder.indexOf(name);
    if (index !== -1) {
      this._registrationOrder.splice(index, 1);
    }

    // Remove from all groups
    for (const [, resources] of this._groups) {
      resources.delete(name);
    }

    // Clean up empty groups
    for (const [groupName, resources] of this._groups) {
      if (resources.size === 0) {
        this._groups.delete(groupName);
      }
    }
  }

  isRegistered(name: string): boolean {
    return this._resources.has(name);
  }

  getRegistered(): string[] {
    return [...this._registrationOrder];
  }

  getGroups(): string[] {
    return Array.from(this._groups.keys());
  }

  getGroupResources(groupName: string): string[] {
    const group = this._groups.get(groupName);
    return group ? Array.from(group) : [];
  }

  disposeName(name: string): void {
    this._checkDisposed();

    if (!this._resources.has(name)) {
      throw new Error(`Resource '${name}' not registered`);
    }

    const resource = this._resources.get(name)!;

    try {
      resource.dispose();
      this._logger.debug(`Disposed resource: ${name}`);
    } catch (error) {
      this._logger.error(`Error disposing resource:`, error);
      throw error;
    }

    // Remove from all tracking
    this._resources.delete(name);
    const index = this._registrationOrder.indexOf(name);
    if (index !== -1) {
      this._registrationOrder.splice(index, 1);
    }

    for (const [, resources] of this._groups) {
      resources.delete(name);
    }
  }

  disposeGroup(groupName: string): void {
    this._checkDisposed();

    const group = this._groups.get(groupName);
    if (!group || group.size === 0) {
      throw new Error(`Group '${groupName}' not found`);
    }

    // Get group resources in LIFO order (reverse registration)
    const resourceNames = Array.from(group);
    const orderedNames = this._registrationOrder.filter((name) => resourceNames.includes(name)).reverse();

    // Dispose each resource in LIFO order
    for (const name of orderedNames) {
      const resource = this._resources.get(name);
      if (!resource) continue;

      try {
        resource.dispose();
        this._logger.debug(`Disposed resource: ${name}`);
      } catch (error) {
        this._logger.error(`Error disposing ${name}:`, error);
        // Continue with remaining disposals
      }

      // Remove from tracking
      this._resources.delete(name);
      const index = this._registrationOrder.indexOf(name);
      if (index !== -1) {
        this._registrationOrder.splice(index, 1);
      }
    }

    // Remove group
    this._groups.delete(groupName);
  }

  disposeAll(): void {
    this._checkDisposed();

    // Dispose in LIFO order (reverse registration)
    const names = [...this._registrationOrder].reverse();

    for (const name of names) {
      const resource = this._resources.get(name);
      if (!resource) continue;

      try {
        resource.dispose();
        this._logger.debug(`Disposed resource: ${name}`);
      } catch (error) {
        this._logger.error(`Error disposing ${name}:`, error);
        // Continue with remaining disposals
      }
    }

    // Clear all tracking
    this._resources.clear();
    this._groups.clear();
    this._registrationOrder = [];
  }

  dispose(): void {
    if (this._disposed) {
      return;
    }

    this.disposeAll();
    this._disposed = true;
    this._logger.debug("DisposalCoordinator disposed");
  }

  private _checkDisposed(): void {
    if (this._disposed) {
      throw new Error("DisposalCoordinator has been disposed");
    }
  }
}
