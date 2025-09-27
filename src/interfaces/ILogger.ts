export type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

export interface ILogger {
  setLevel(level: LogLevel): void;
  getLevel(): LogLevel;
  debug(message: string, ...args: any[]): void;
  info(message: string, ...args: any[]): void;
  warn(message: string, ...args: any[]): void;
  error(message: string, ...args: any[]): void;
}
