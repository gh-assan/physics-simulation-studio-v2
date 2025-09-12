import { IApplicationEventBus } from "../interfaces/IApplicationEventBus";

export class ApplicationEventBus implements IApplicationEventBus {
  private subscribers: { [event: string]: ((data?: any) => void)[] } = {};

  public publish(event: string, data?: any): void {
    if (this.subscribers[event]) {
      this.subscribers[event].forEach(callback => {
        callback(data);
      });
    }
  }

  public subscribe(event: string, callback: (data?: any) => void): void {
    if (!this.subscribers[event]) {
      this.subscribers[event] = [];
    }
    this.subscribers[event].push(callback);
  }

  public unsubscribe(event: string, callback: (data?: any) => void): void {
    if (this.subscribers[event]) {
      this.subscribers[event] = this.subscribers[event].filter(
        cb => cb !== callback
      );
    }
  }
}
