/**
 * RenderingContext Factory
 *
 * Purpose: Factory function for creating RenderingContext with deferred mounting
 *
 * @module rendering/createRenderingContext
 */

import { RenderingContext } from "./RenderingContext";
import type { RenderingContextOptions } from "./RenderingContextOptions";

/**
 * Create a new RenderingContext
 *
 * This is the preferred way to create a RenderingContext, as it provides
 * a clear API for deferred mounting (headless -> mounted transition).
 *
 * @param options Configuration options
 * @returns New RenderingContext instance
 *
 * @example
 * ```typescript
 * // Headless context (for testing)
 * const ctx = createRenderingContext({ headless: true });
 *
 * // Context with deferred mounting
 * const ctx = createRenderingContext();
 * ctx.mount(document.getElementById('app')!);
 *
 * // Context with custom canvas
 * const canvas = document.createElement('canvas');
 * const ctx = createRenderingContext({ canvas });
 * ```
 */
export function createRenderingContext(options?: RenderingContextOptions): RenderingContext {
  return new RenderingContext(options);
}
