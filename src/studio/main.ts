import { Logger } from "../core/Logger";
import { Studio } from "./Studio";

const logger = new Logger();
logger.info("🚀 Starting Physics Simulation Studio...");

const studio = new Studio();

async function main() {
  try {
    logger.info("📱 Initializing studio...");
    await studio.start();
    logger.info("✅ Studio started successfully!");
  } catch (error) {
    logger.error("❌ Failed to start studio:", error);
  }
}

void main();
