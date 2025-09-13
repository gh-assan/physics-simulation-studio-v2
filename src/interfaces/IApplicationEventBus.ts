export interface IApplicationEventBus {
  publish(event: string, data?: any): void;
  subscribe(event: string, callback: (data?: any) => void): void;
  unsubscribe(event: string, callback: (data?: any) => void): void;
}
