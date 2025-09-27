import { ILogger } from "@interfaces/ILogger";
import { Logger } from "./Logger";

// Shared singleton logger instance for application-wide use.
const sharedLogger: ILogger = new Logger();

export function getLogger(): ILogger {
  return sharedLogger;
}

// Removed obsolete re-export `LoggerInstance` flagged by knip as unused.
