import { IApplicationEventBus, IStudioEventMap } from '../interfaces/IApplicationEventBus';

export class ApplicationEventBus<EvtMap extends Record<string, any> = IStudioEventMap> implements IApplicationEventBus<EvtMap> {
  private subscribers: { [K in keyof EvtMap]?: ((data: EvtMap[K]) => void)[] } = {};

  public publish<K extends keyof EvtMap & string>(event: K, data: EvtMap[K]): void {
    const list = this.subscribers[event];
    if (list) {
      list.forEach(cb => {
        try { cb(data); } catch {/* ignore individual listener errors */}
      });
    }
  }

  public subscribe<K extends keyof EvtMap & string>(event: K, callback: (data: EvtMap[K]) => void): void {
    (this.subscribers[event] ||= []).push(callback);
  }

  public unsubscribe<K extends keyof EvtMap & string>(event: K, callback: (data: EvtMap[K]) => void): void {
    const list = this.subscribers[event];
    if (!list) return;
    this.subscribers[event] = list.filter(cb => cb !== callback);
  }
}
