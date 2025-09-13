import { ILogger } from '../interfaces/ILogger';

export class Logger implements ILogger {
  public debug(message: string, ...args: any[]): void {
    console.debug(message, ...args);
  }

  public info(message: string, ...args: any[]): void {
    console.info(message, ...args);
  }

  public warn(message: string, ...args: any[]): void {
    console.warn(message, ...args);
  }

  public error(message: string, ...args: any[]): void {
    console.error(message, ...args);
  }
}
