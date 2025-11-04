/**
 * Resource Tracking Utilities
 *
 * Memory and resource leak detection for testing.
 * Tracks entity counts, component counts, and validates cleanup.
 */
import type { World } from "@core/World";

export interface ResourceSnapshot {
  entityCount: number;
  componentCount: number;
  listenerCount: number;
  timestamp: number;
}

export interface LeakReport {
  hasLeaks: boolean;
  entityLeak: number;
  componentLeak: number;
  listenerLeak: number;
  message: string;
}

/**
 * Capture current resource usage
 */
export function captureResources(world: World, eventBus?: any): ResourceSnapshot {
  const entities = world.getEntities();
  const componentCount = entities.reduce((sum, entity) => {
    return sum + entity.snapshotComponents().length;
  }, 0);

  return {
    entityCount: entities.length,
    componentCount,
    listenerCount: eventBus?.__getListenerCount?.() || 0,
    timestamp: Date.now(),
  };
}

/**
 * Compare two resource snapshots and detect leaks
 */
export function detectLeaks(before: ResourceSnapshot, after: ResourceSnapshot, tolerance = 0): LeakReport {
  const entityLeak = after.entityCount - before.entityCount;
  const componentLeak = after.componentCount - before.componentCount;
  const listenerLeak = after.listenerCount - before.listenerCount;

  const hasLeaks = entityLeak > tolerance || componentLeak > tolerance || listenerLeak > tolerance;

  const messages: string[] = [];

  if (entityLeak > tolerance) {
    messages.push(`${entityLeak} entities leaked`);
  }

  if (componentLeak > tolerance) {
    messages.push(`${componentLeak} components leaked`);
  }

  if (listenerLeak > tolerance) {
    messages.push(`${listenerLeak} listeners leaked`);
  }

  return {
    hasLeaks,
    entityLeak,
    componentLeak,
    listenerLeak,
    message: hasLeaks ? messages.join(", ") : "No leaks detected",
  };
}

/**
 * Assert no memory leaks occurred (throws if leaks detected)
 */
export function expectNoLeaks(before: ResourceSnapshot, after: ResourceSnapshot, tolerance = 0, customMessage?: string): void {
  const report = detectLeaks(before, after, tolerance);

  if (report.hasLeaks) {
    throw new Error(`${customMessage || "Memory leaks detected"}: ${report.message}`);
  }
}

/**
 * Track resources over multiple operations
 */
export class ResourceTracker {
  private snapshots: Array<{ label: string; snapshot: ResourceSnapshot }> = [];

  constructor(
    private world: World,
    private eventBus?: any
  ) {}

  /**
   * Take a snapshot with a label
   */
  snapshot(label: string): void {
    const snapshot = captureResources(this.world, this.eventBus);
    this.snapshots.push({ label, snapshot });
  }

  /**
   * Get the most recent snapshot
   */
  getLatest(): ResourceSnapshot | undefined {
    return this.snapshots[this.snapshots.length - 1]?.snapshot;
  }

  /**
   * Get a snapshot by label
   */
  get(label: string): ResourceSnapshot | undefined {
    return this.snapshots.find((s) => s.label === label)?.snapshot;
  }

  /**
   * Compare two labeled snapshots
   */
  compare(label1: string, label2: string, tolerance = 0): LeakReport {
    const snapshot1 = this.get(label1);
    const snapshot2 = this.get(label2);

    if (!snapshot1 || !snapshot2) {
      throw new Error(`Snapshot not found: ${!snapshot1 ? label1 : label2}`);
    }

    return detectLeaks(snapshot1, snapshot2, tolerance);
  }

  /**
   * Get all snapshots
   */
  getAll(): Array<{ label: string; snapshot: ResourceSnapshot }> {
    return [...this.snapshots];
  }

  /**
   * Clear all snapshots
   */
  clear(): void {
    this.snapshots = [];
  }

  /**
   * Generate a report of resource changes over time
   */
  generateReport(): string {
    if (this.snapshots.length < 2) {
      return "Not enough snapshots for report (need at least 2)";
    }

    const lines: string[] = ["Resource Tracking Report:", ""];

    for (let i = 1; i < this.snapshots.length; i++) {
      const prev = this.snapshots[i - 1];
      const curr = this.snapshots[i];

      const entityDiff = curr.snapshot.entityCount - prev.snapshot.entityCount;
      const componentDiff = curr.snapshot.componentCount - prev.snapshot.componentCount;
      const listenerDiff = curr.snapshot.listenerCount - prev.snapshot.listenerCount;

      lines.push(`${prev.label} → ${curr.label}:`);
      lines.push(`  Entities: ${prev.snapshot.entityCount} → ${curr.snapshot.entityCount} (${entityDiff >= 0 ? "+" : ""}${entityDiff})`);
      lines.push(`  Components: ${prev.snapshot.componentCount} → ${curr.snapshot.componentCount} (${componentDiff >= 0 ? "+" : ""}${componentDiff})`);
      lines.push(`  Listeners: ${prev.snapshot.listenerCount} → ${curr.snapshot.listenerCount} (${listenerDiff >= 0 ? "+" : ""}${listenerDiff})`);
      lines.push("");
    }

    return lines.join("\n");
  }
}

/**
 * Helper function to track resources across an async operation
 */
export async function trackOperation<T>(world: World, label: string, operation: () => Promise<T> | T, eventBus?: any): Promise<{ result: T; leak: LeakReport }> {
  const before = captureResources(world, eventBus);
  const result = await operation();
  const after = captureResources(world, eventBus);

  const leak = detectLeaks(before, after);

  return { result, leak };
}
