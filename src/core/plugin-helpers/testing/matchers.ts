import { Component } from "@core/Component";
import { Entity } from "@core/Entity";
import type { PluginTestHarness } from "./PluginTestHarness";

/**
 * Custom Jest matchers for plugin testing
 *
 * These matchers provide more expressive assertions for common
 * plugin testing scenarios.
 *
 * @example
 * ```typescript
 * // In your test setup file (e.g., test/setup.ts):
 * import { pluginMatchers } from '@core/plugin-helpers/testing';
 * expect.extend(pluginMatchers);
 *
 * // In your tests:
 * expect(entity).toHaveComponent(Position);
 * expect(entity).toHaveComponentValue(Position, { x: 1, y: 2, z: 3 });
 * expect(harness).toHaveEmittedEvent('collision:detected');
 * ```
 */
export const pluginMatchers = {
  /**
   * Check if an entity has a specific component
   *
   * @example
   * ```typescript
   * expect(entity).toHaveComponent(Position);
   * expect(entity).not.toHaveComponent(Velocity);
   * ```
   */
  toHaveComponent(entity: Entity, ComponentClass: new (...args: any[]) => Component) {
    const pass = entity.hasComponent(ComponentClass as new () => Component);

    return {
      pass,
      message: () => (pass ? `Expected entity to not have component ${ComponentClass.name}` : `Expected entity to have component ${ComponentClass.name}`),
    };
  },

  /**
   * Check if an entity has a component with specific values
   *
   * @example
   * ```typescript
   * expect(entity).toHaveComponentValue(Position, { x: 1, y: 2 });
   * // Partial match - only checks specified properties
   * ```
   */
  toHaveComponentValue(entity: Entity, ComponentClass: new (...args: any[]) => Component, expected: Record<string, any>) {
    const component = entity.getComponent(ComponentClass as new () => Component);

    if (!component) {
      return {
        pass: false,
        message: () => `Expected entity to have component ${ComponentClass.name}, but it was not found`,
      };
    }

    // Check if all expected properties match
    const mismatches: string[] = [];
    for (const [key, expectedValue] of Object.entries(expected)) {
      const actualValue = (component as any)[key];

      if (actualValue !== expectedValue) {
        // Handle floating point comparisons
        if (typeof expectedValue === "number" && typeof actualValue === "number") {
          const diff = Math.abs(actualValue - expectedValue);
          if (diff > 0.0001) {
            // Default Jest precision
            mismatches.push(`${key}: expected ${expectedValue}, got ${actualValue}`);
          }
        } else {
          mismatches.push(`${key}: expected ${JSON.stringify(expectedValue)}, got ${JSON.stringify(actualValue)}`);
        }
      }
    }

    const pass = mismatches.length === 0;

    return {
      pass,
      message: () =>
        pass
          ? `Expected entity component ${ComponentClass.name} to not have values ${JSON.stringify(expected)}`
          : `Entity component ${ComponentClass.name} has mismatched values:\n${mismatches.join("\n")}`,
    };
  },

  /**
   * Check if a test harness captured a specific event
   *
   * @example
   * ```typescript
   * harness.captureEvents('collision:detected');
   * await harness.tick();
   * expect(harness).toHaveEmittedEvent('collision:detected');
   * ```
   */
  toHaveEmittedEvent(harness: PluginTestHarness, eventName: string) {
    const events = harness.getEvents(eventName);
    const pass = events.length > 0;

    return {
      pass,
      message: () =>
        pass
          ? `Expected harness to not have emitted event '${eventName}', but it was emitted ${events.length} time(s)`
          : `Expected harness to have emitted event '${eventName}', but no events were captured`,
    };
  },

  /**
   * Check if an event was emitted with specific payload
   *
   * @example
   * ```typescript
   * expect(harness).toHaveEmittedEventWith('entity:created', { id: 'ball-1' });
   * ```
   */
  toHaveEmittedEventWith(harness: PluginTestHarness, eventName: string, expectedPayload: Record<string, any>) {
    const events = harness.getEvents(eventName);

    if (events.length === 0) {
      return {
        pass: false,
        message: () => `Expected event '${eventName}' to be emitted, but no events were captured`,
      };
    }

    // Check if any event matches the expected payload
    const matches = events.some((event) => {
      return Object.entries(expectedPayload).every(([key, expectedValue]) => {
        return event[key] === expectedValue;
      });
    });

    return {
      pass: matches,
      message: () =>
        matches
          ? `Expected event '${eventName}' to not be emitted with payload ${JSON.stringify(expectedPayload)}`
          : `Expected event '${eventName}' to be emitted with payload ${JSON.stringify(expectedPayload)}, but no matching events found. Captured events: ${JSON.stringify(events)}`,
    };
  },

  /**
   * Check if a system was registered with the plugin
   *
   * @example
   * ```typescript
   * expect(harness).toHaveRegisteredSystem('PhysicsSystem');
   * ```
   */
  toHaveRegisteredSystem(harness: PluginTestHarness, systemName: string) {
    const systems = harness.plugin.getSystems();
    const pass = systems.some((s) => s.constructor.name === systemName);

    return {
      pass,
      message: () =>
        pass
          ? `Expected plugin to not have registered system '${systemName}'`
          : `Expected plugin to have registered system '${systemName}'. Registered systems: [${systems.map((s) => s.constructor.name).join(", ")}]`,
    };
  },

  /**
   * Check if world has specific number of entities
   *
   * @example
   * ```typescript
   * expect(harness).toHaveEntityCount(5);
   * ```
   */
  toHaveEntityCount(harness: PluginTestHarness, expectedCount: number) {
    const actualCount = harness.getEntityCount();
    const pass = actualCount === expectedCount;

    return {
      pass,
      message: () => (pass ? `Expected world to not have ${expectedCount} entities` : `Expected world to have ${expectedCount} entities, but found ${actualCount}`),
    };
  },
};

/**
 * TypeScript declaration merging for custom matchers
 * Add this to your test setup or a .d.ts file
 */
declare global {
  namespace jest {
    interface Matchers<R> {
      toHaveComponent(ComponentClass: new (...args: any[]) => Component): R;
      toHaveComponentValue(ComponentClass: new (...args: any[]) => Component, expected: Record<string, any>): R;
      toHaveEmittedEvent(eventName: string): R;
      toHaveEmittedEventWith(eventName: string, expectedPayload: Record<string, any>): R;
      toHaveRegisteredSystem(systemName: string): R;
      toHaveEntityCount(expectedCount: number): R;
    }
  }
}
