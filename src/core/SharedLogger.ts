import { Logger } from './Logger';
import { ILogger } from '@interfaces/ILogger';

// Shared singleton logger instance for application-wide use.
const sharedLogger: ILogger = new Logger();

export function getLogger(): ILogger {
  return sharedLogger;
}

export { sharedLogger as LoggerInstance };
