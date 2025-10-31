import type { IGraphicsManager } from "@interfaces/IGraphicsManager";
import type { ILogger } from "@interfaces/ILogger";
import { createRenderingContext } from "@rendering/createRenderingContext";
import { GraphicsManager } from "./GraphicsManager";

/**
 * Creates a GraphicsManager in legacy mode (no service layer).
 * Manages Three.js infrastructure internally.
 *
 * @returns IGraphicsManager instance
 */
export function createDefaultGraphicsManager(): IGraphicsManager {
  return new GraphicsManager();
}

/**
 * Creates a GraphicsManager with full service layer integration.
 * Uses RenderingContext for geometry, materials, infrastructure, etc.
 *
 * @param logger - Logger instance for service layer
 * @param canvas - Optional canvas element (defaults to renderer's domElement)
 * @returns IGraphicsManager instance with service delegation
 */
export function createGraphicsManagerWithServices(logger: ILogger, canvas?: HTMLCanvasElement): IGraphicsManager {
  const renderingContext = createRenderingContext({ logger, canvas });
  return new GraphicsManager({ renderingContext });
}
