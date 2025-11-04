/**
 * Testing Utilities for Plugin Development
 * =========================================
 *
 * This module provides comprehensive testing infrastructure for plugins,
 * reducing test boilerplate by 80%+ through:
 *
 * - **EntityBuilder**: Fluent API for creating test entities
 * - **PluginTestHarness**: Complete test environment with auto-mocking
 * - **Mock Services**: Automatic CoreServiceBag mocking
 * - **Custom Matchers**: Expressive Jest matchers for plugin assertions
 * - **Integration Helpers**: E2E testing with real Studio (coming soon)
 *
 * @example
 * ```typescript
 * import {
 *   EntityBuilder,
 *   PluginTestHarness,
 *   pluginMatchers
 * } from '@core/plugin-helpers/testing';
 *
 * // Setup custom matchers (in test setup file)
 * expect.extend(pluginMatchers);
 *
 * // Use in tests
 * test('plugin works', async () => {
 *   const harness = PluginTestHarness.for(MyPlugin);
 *
 *   harness.withEntities(builder => [
 *     builder.with(Position, { x: 0, y: 0, z: 0 })
 *            .with(Velocity, { x: 1, y: 0, z: 0 })
 *   ]);
 *
 *   await harness.tick();
 *
 *   expect(harness).toHaveEntityCount(1);
 *   expect(harness.getComponent(Position)).toEqual({ x: 0.016, y: 0, z: 0 });
 * });
 * ```
 *
 * @module @core/plugin-helpers/testing
 * @see {@link EntityBuilder} for entity creation
 * @see {@link PluginTestHarness} for test harness
 * @see {@link pluginMatchers} for custom matchers
 */

// Core testing utilities
export { EntityBuilder } from "./EntityBuilder";
// Integration testing (placeholder)
export { createTestStudio, withPluginIntegration } from "./integration";
// Custom matchers
export { pluginMatchers } from "./matchers";
export type { MockServicesOptions } from "./mockServices";
// Mock services
export { createMockServices } from "./mockServices";
export type { PluginTestHarnessOptions } from "./PluginTestHarness";
export { PluginTestHarness } from "./PluginTestHarness";
