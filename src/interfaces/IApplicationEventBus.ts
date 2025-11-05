// Runtime event interface (Phase D finalized) – only new runtime & physics-prefixed events retained.
export interface IApplicationEventBus<EvtMap extends Record<string, any>> {
  publish<K extends keyof EvtMap & string>(event: K, data: EvtMap[K]): void;
  subscribe<K extends keyof EvtMap & string>(event: K, callback: (data: EvtMap[K]) => void): void;
  unsubscribe<K extends keyof EvtMap & string>(event: K, callback: (data: EvtMap[K]) => void): void;
  getSubscriberCount?<K extends keyof EvtMap & string>(event: K): number;
  getDiagnosticsSnapshot?(): { event: string; subscribers: number }[];
}

// Central event map for Studio application; extend as new events are formalized.
export interface IStudioEventMap {
  "plugin-changed": { pluginName: string };
  "plugin-activated": { previousPlugin?: string; activePlugin: string; sceneBuilderAvailable: boolean };
  "settings-changed": { [k: string]: any };
  "physics-settings-changed": { gravity?: any; timestep?: any };
  "drag-started": { entityId: string };
  "drag-updated": { entityId: string; screenX: number; screenY: number };
  "drag-ended": { entityId: string };
  "runtime-paused": {};
  "runtime-resumed": {};
  "runtime-start": {};
  "runtime-timescale": { scale: number };
  "runtime-step": {};
  "runtime-entity-selected": { id: string | null };
  "runtime-scene-reset": {};
  "runtime-scene-built": { total: number };
  "runtime-collision": { a?: string; b?: string };
  "runtime-performance-stats": { fps: number; frameTime: number; totalFrames: number };
  "runtime-loop-performance": { loops: Array<{ id: string; last: number; max: number; avg: number }> };
  "runtime-input-command": { command: string };
  "physics-force-applied": {
    entityId: string;
    applied: { x: number; y: number; z: number };
    count: number;
  };
  "physics-debug": { overlays: number };
  "debug-overlay-toggle": { enabled: boolean };
  __health_check__: {};
}
