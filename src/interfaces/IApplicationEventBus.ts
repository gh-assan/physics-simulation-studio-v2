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
  "settings-changed": { [k: string]: any };
  "physics-settings-changed": { gravity?: any; timestep?: any };
  "application-paused": {};
  "application-resumed": {};
  // Emitted when user explicitly starts the simulation from UI (before that it may be paused)
  "simulation-start": {};
  "time-scale-changed": { scale: number };
  "single-step": {};
  "entity-selected": { id: string | null };
  "scene-reset": {};
  "demo-scene-built": { total: number };
  collision: { a?: string; b?: string };
  "drag-started": { entityId: string };
  "drag-updated": { entityId: string; screenX: number; screenY: number };
  "drag-ended": { entityId: string };
  "performance-stats": { fps: number; frameTime: number; totalFrames: number };
  // Runtime scheduler performance snapshot (Task 25 profiling)
  "runtime-performance": { loops: Array<{ id: string; last: number; max: number; avg: number }> };
  // Rigid-body plugin: published when queued forces are applied to a body
  "force-applied": {
    entityId: string;
    applied: { x: number; y: number; z: number };
    count: number;
  };
  // Rigid-body plugin: lightweight debug snapshot summarizing overlay counts
  "rigid-body-debug": { overlays: number };
  // Input system: generic command issued from UI (keyboard/gamepad/UI button)
  "input-command": { command: string };

  // ---------------- New Generic Runtime Event Names (Phase D) ----------------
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
  // Physics domain namespaced events
  "physics-force-applied": {
    entityId: string;
    applied: { x: number; y: number; z: number };
    count: number;
  };
  "physics-debug": { overlays: number };
}
