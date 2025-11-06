import { Logger } from "../core/Logger";
import { StartupErrorHandler } from "./StartupErrorHandler";
import { StartupHealthCheck } from "./StartupHealthCheck";
import { Studio } from "./Studio";

const logger = new Logger();
const errorHandler = new StartupErrorHandler();

// Timeout protection - 30 seconds
const STARTUP_TIMEOUT_MS = 30000;

async function main() {
  let timeoutId: number | undefined;

  try {
    logger.info("🚀 Starting Simulation Studio...");

    // Set timeout to catch hung initialization
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = window.setTimeout(() => {
        reject(new Error(`Startup timeout after ${STARTUP_TIMEOUT_MS}ms`));
      }, STARTUP_TIMEOUT_MS);
    });

    // Create studio instance - plugins provide their own physics if needed
    const studio = new Studio();

    // Update loading status
    errorHandler.updateLoadingMessage("Initializing physics engine...");

    // Race between startup and timeout
    await Promise.race([studio.start(), timeoutPromise]);

    // Clear timeout after successful startup
    clearTimeout(timeoutId);

    // Run health checks before declaring success
    errorHandler.updateLoadingMessage("Running health checks...");
    const healthCheck = new StartupHealthCheck(studio);
    const results = await healthCheck.runAll();

    logger.info(healthCheck.getSummary());

    // Log all results
    for (const result of results) {
      if (result.success) {
        logger.info(`✅ ${result.name}: ${result.details || "OK"}`);
      } else {
        logger.error(`❌ ${result.name}: ${result.error?.message}`);
      }
    }

    // Check for critical failures
    if (healthCheck.hasCriticalFailures()) {
      const failures = healthCheck.getFailures().filter((r) => r.critical);
      const error = new Error(`Critical health checks failed: ${failures.map((f) => f.name).join(", ")}`);

      errorHandler.showError(error, {
        phase: "Health Check",
        details: failures.map((f) => `${f.name}: ${f.error?.message || "Unknown error"}`),
      });

      return;
    }

    // Success!
    logger.info("✅ Studio started successfully!");

    // Mount the rendering canvas to the DOM
    const appElement = document.getElementById("app");
    if (!appElement) {
      throw new Error("Cannot mount rendering canvas: #app element not found");
    }

    errorHandler.updateLoadingMessage("Mounting rendering canvas...");
    studio.rendering.mount(appElement);
    logger.info("🎨 Rendering canvas mounted to DOM");

    // Set up basic scene infrastructure (lights and grid)
    logger.info("Setting up scene infrastructure...");
    studio.rendering.infrastructure.setMode("studio-default");

    // Add a test cube so there's something visible
    logger.info("Adding test object to scene...");

    // Debug: Log canvas info
    const canvas = studio.rendering.renderer.domElement;
    logger.info(`Canvas mounted: ${canvas.width}x${canvas.height}, parent: ${canvas.parentElement?.tagName}`);
    logger.info(`Scene has ${studio.rendering.scene.children.length} objects`);
    logger.info(`Studio paused state: ${studio.isPaused()}`);

    // Remove loading screen
    errorHandler.showSuccess();

    // Make studio available globally for debugging
    if (typeof window !== "undefined") {
      (window as any).__studio = studio;
    }
  } catch (error) {
    // Clear timeout if set
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }

    logger.error("❌ Failed to start studio:", error);

    // Determine error context
    const errorObj = error as Error;
    const isTimeout = errorObj.message.includes("timeout");

    if (isTimeout) {
      errorHandler.showTimeout(STARTUP_TIMEOUT_MS);
    } else {
      errorHandler.showError(errorObj, {
        phase: "Application Startup",
        details: extractErrorDetails(errorObj),
        canRetry: true,
      });
    }
  }
}

/**
 * Extract useful debugging details from error
 */
function extractErrorDetails(error: Error): string[] {
  const details: string[] = [];

  // Check for common error patterns
  if (error.message.includes("RenderingContext")) {
    details.push("Graphics initialization failed");
    details.push("Check if WebGL is supported in your browser");
  }

  if (error.message.toLowerCase().includes("physics")) {
    details.push("Physics engine initialization failed");
    details.push("This might be a WASM loading issue");
  }

  if (error.message.toLowerCase().includes("plugin")) {
    details.push("Plugin registration failed");
    details.push("One or more simulation plugins failed to load");
  }

  // Add error name if different from "Error"
  if (error.name && error.name !== "Error") {
    details.push(`Error type: ${error.name}`);
  }

  return details;
}

void main();
