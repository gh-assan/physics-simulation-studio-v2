/**
 * Generic runtime event constants (Phase D Task25) centralizing naming.
 * Migration Strategy:
 * 1. Introduce new generic names.
 * 2. Update publishers/subscribers to use these constants.
 * 3. Remove legacy names from `IStudioEventMap` in a follow-up (transitional period allows parallel definitions).
 */

// Runtime lifecycle
export const EVT_RUNTIME_PAUSED = "runtime-paused" as const;
export const EVT_RUNTIME_RESUMED = "runtime-resumed" as const;
export const EVT_RUNTIME_START = "runtime-start" as const; // replaces simulation-start
export const EVT_RUNTIME_STEP = "runtime-step" as const; // replaces single-step

// Timing & performance
export const EVT_RUNTIME_TIMESCALE = "runtime-timescale" as const; // replaces time-scale-changed
export const EVT_RUNTIME_PERF_STATS = "runtime-performance-stats" as const; // replaces performance-stats
export const EVT_RUNTIME_LOOP_PERF = "runtime-loop-performance" as const; // replaces runtime-performance (scheduler)

// Scene & entity
export const EVT_RUNTIME_ENTITY_SELECTED = "runtime-entity-selected" as const; // replaces entity-selected
export const EVT_RUNTIME_SCENE_RESET = "runtime-scene-reset" as const; // replaces scene-reset
export const EVT_RUNTIME_SCENE_BUILT = "runtime-scene-built" as const; // replaces demo-scene-built
export const EVT_RUNTIME_COLLISION = "runtime-collision" as const; // replaces collision

// Input
export const EVT_RUNTIME_INPUT_COMMAND = "runtime-input-command" as const; // replaces input-command

// Physics plugin prefixed domain events (namespaced to avoid collisions)
export const EVT_PHYSICS_FORCE_APPLIED = "physics-force-applied" as const; // replaces force-applied
export const EVT_PHYSICS_DEBUG = "physics-debug" as const; // replaces rigid-body-debug

// DOM bridge (unchanged; not part of internal bus but external trigger)
export const EVT_DOM_START_SIMULATION = "studio-start-simulation" as const;

export type RuntimeEvent =
  | typeof EVT_RUNTIME_PAUSED
  | typeof EVT_RUNTIME_RESUMED
  | typeof EVT_RUNTIME_START
  | typeof EVT_RUNTIME_STEP
  | typeof EVT_RUNTIME_TIMESCALE
  | typeof EVT_RUNTIME_PERF_STATS
  | typeof EVT_RUNTIME_LOOP_PERF
  | typeof EVT_RUNTIME_ENTITY_SELECTED
  | typeof EVT_RUNTIME_SCENE_RESET
  | typeof EVT_RUNTIME_SCENE_BUILT
  | typeof EVT_RUNTIME_COLLISION
  | typeof EVT_RUNTIME_INPUT_COMMAND
  | typeof EVT_PHYSICS_FORCE_APPLIED
  | typeof EVT_PHYSICS_DEBUG;

/** Mapping from legacy event names -> new runtime event names (for incremental migration helpers/tests). */
export const LEGACY_EVENT_MAPPINGS: Record<string, RuntimeEvent> = {
  "application-paused": EVT_RUNTIME_PAUSED,
  "application-resumed": EVT_RUNTIME_RESUMED,
  "simulation-start": EVT_RUNTIME_START,
  "single-step": EVT_RUNTIME_STEP,
  "time-scale-changed": EVT_RUNTIME_TIMESCALE,
  "performance-stats": EVT_RUNTIME_PERF_STATS,
  "runtime-performance": EVT_RUNTIME_LOOP_PERF,
  "entity-selected": EVT_RUNTIME_ENTITY_SELECTED,
  "scene-reset": EVT_RUNTIME_SCENE_RESET,
  "demo-scene-built": EVT_RUNTIME_SCENE_BUILT,
  collision: EVT_RUNTIME_COLLISION,
  "input-command": EVT_RUNTIME_INPUT_COMMAND,
  "force-applied": EVT_PHYSICS_FORCE_APPLIED,
  "rigid-body-debug": EVT_PHYSICS_DEBUG,
};

/** Utility to translate a legacy event name to its new runtime equivalent (returns original if unknown). */
export function mapLegacyEvent(evt: string): string {
  return LEGACY_EVENT_MAPPINGS[evt] || evt;
}
