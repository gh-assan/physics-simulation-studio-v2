import { ILogger, LogLevel } from "../interfaces/ILogger";

const LEVEL_ORDER: Record<Exclude<LogLevel, "silent">, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export class Logger implements ILogger {
  private level: LogLevel = "debug";

  setLevel(level: LogLevel): void {
    this.level = level;
  }
  getLevel(): LogLevel {
    return this.level;
  }

  private shouldLog(target: Exclude<LogLevel, "silent">): boolean {
    if (this.level === "silent") return false;
    if (this.level === target) return true;
    // Compare order
    const current = LEVEL_ORDER[this.level as Exclude<LogLevel, "silent">];
    const candidate = LEVEL_ORDER[target];
    return candidate >= current;
  }

  public debug(message: string, ...args: any[]): void {
    if (this.shouldLog("debug")) console.debug(message, ...args);
  }

  public info(message: string, ...args: any[]): void {
    if (this.shouldLog("info")) console.info(message, ...args);
  }

  public warn(message: string, ...args: any[]): void {
    if (this.shouldLog("warn")) console.warn(message, ...args);
  }

  public error(message: string, ...args: any[]): void {
    if (this.shouldLog("error")) console.error(message, ...args);
  }
}
// Testing mandatory AI review enforcement
// Testing mandatory AI review enforcement
