import { ILogger } from '@interfaces/ILogger';
import { Logger } from './Logger';

// Shared singleton logger instance for application-wide use.
const sharedLogger: ILogger = new Logger();

export function getLogger(): ILogger {
  return sharedLogger;
}

export { sharedLogger as LoggerInstance };
