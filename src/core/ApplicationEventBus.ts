import {
  IApplicationEventBus,
  IStudioEventMap,
} from "../interfaces/IApplicationEventBus";

export class ApplicationEventBus<
  EvtMap extends Record<string, any> = IStudioEventMap,
> implements IApplicationEventBus<EvtMap>
{
  private subscribers: { [K in keyof EvtMap]?: ((data: EvtMap[K]) => void)[] } =
    {};

  public publish<K extends keyof EvtMap & string>(
    event: K,
    data: EvtMap[K],
  ): void {
    const list = this.subscribers[event];
    if (list) {
      list.forEach((cb) => {
        try {
          cb(data);
        } catch {
          /* ignore individual listener errors */
        }
      });
    }
  }

  public subscribe<K extends keyof EvtMap & string>(
    event: K,
    callback: (data: EvtMap[K]) => void,
  ): void {
    (this.subscribers[event] ||= []).push(callback);
  }

  public unsubscribe<K extends keyof EvtMap & string>(
    event: K,
    callback: (data: EvtMap[K]) => void,
  ): void {
    const list = this.subscribers[event];
    if (!list) return;
    this.subscribers[event] = list.filter((cb) => cb !== callback);
  }

  public getSubscriberCount<K extends keyof EvtMap & string>(event: K): number {
    return this.subscribers[event]?.length || 0;
  }

  public getDiagnosticsSnapshot(): { event: string; subscribers: number }[] {
    // Cast keys for typed indexing while avoiding 'as any'
    return (Object.keys(this.subscribers) as Array<keyof EvtMap & string>)
      .map((event) => ({
        event,
        subscribers: this.subscribers[event]?.length || 0,
      }))
      .sort((a, b) => a.event.localeCompare(b.event));
  }
}
