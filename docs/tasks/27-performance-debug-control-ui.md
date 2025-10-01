# Task 27 – Simple Developer Stats & Debug Toggles

Date: 2025-10-02  
Depends On: Task 25 (Studio Boundary Hardening)  
Status: **Planning**

## Objective
Add simple UI toggles to show/hide existing performance stats and debug visualizations on screen for developers. No new data collection, no dashboards - just expose what we already have.

## Current State Analysis

### What We Have ✅
- **`PerformanceTracker`**: FPS/frame time tracking + basic DOM panel
- **`RuntimeScheduler.getDiagnostics()`**: Per-runtime timing (last/max/avg ms)
- **`RigidBodyDebugSystem`**: Debug overlays (velocity vectors, bounding boxes)
- **`DebugFlags` component**: Per-entity debug flags (showVelocity, showAabb, showCenter)
- **`IControlPanelProvider`**: UI panel system for plugin controls

### What's Missing (Simple Gap)
- **No UI toggle** for existing performance panel (`studio.enablePerformanceStatsPanel()`)
- **No UI toggle** for debug visualizations (currently requires code: `entity.addComponent(new DebugFlags(...))`)
- **No runtime metrics display** (RuntimeScheduler has the data, just not shown)

## Simple Solution

Add one simple control panel with basic toggles for existing developer stats:

## Implementation: Single "Developer Stats" Control Panel

```typescript
interface DeveloperStatsProvider extends IControlPanelProvider {
  providerId: "developer-stats";
  
  getParameterGroups(): [{
    id: "dev-stats";
    title: "Developer Stats";
    schema: [
      { id: "showFPS", type: "boolean", label: "Show FPS Panel", defaultValue: false },
      { id: "showRuntimeStats", type: "boolean", label: "Show Runtime Stats", defaultValue: false },
      { id: "showDebugOverlays", type: "boolean", label: "Show Debug Overlays", defaultValue: false }
    ];
    actions: [];
  }];
}
```

### What Each Toggle Does

#### 1. **"Show FPS Panel"** → Existing `PerformanceTracker.enablePanel()`
- Toggles the existing green FPS counter in bottom-right corner
- Shows: `fps:60.0 frame:16.67ms total:1234`
- **No new code needed** - just UI toggle for existing feature

#### 2. **"Show Runtime Stats"** → New simple text overlay
```typescript
// New minimal overlay showing RuntimeScheduler.getDiagnostics()
// Bottom-left corner, small text:
// physics-core: 2.1ms
// other-runtime: 0.3ms  
```

#### 3. **"Show Debug Overlays"** → Global debug flags
- When enabled: Adds `DebugFlags({ showVelocity: true })` to all physics entities
- When disabled: Removes debug flags from all entities  
- **Reuses existing `RigidBodyDebugSystem`** - just manages flags globally

## Simple Implementation Plan

### Phase 1: Control Panel (30 minutes)
1. Create `DeveloperStatsProvider` with 3 boolean toggles
2. Register it in `bootstrapCore()` alongside other providers
3. Wire up toggle handlers to existing systems

### Phase 2: Runtime Stats Display (30 minutes)  
1. Create simple DOM element for runtime stats (like existing FPS panel)
2. Subscribe to existing `runtime-loop-performance` events
3. Update text display with runtime timing data

### Phase 3: Global Debug Toggle (30 minutes)
1. Add global debug flag management to world
2. When toggle enabled: iterate entities, add `DebugFlags` where missing
3. When toggle disabled: remove `DebugFlags` from all entities

## Technical Details

### Control Panel Integration
```typescript
// In bootstrap.ts - add to existing provider aggregation
const devStatsProvider = new DeveloperStatsProvider(studio);
providers.push(devStatsProvider);
```

### Runtime Stats Display
```typescript
// Similar to PerformanceTracker.enablePanel() but for runtime metrics
private enableRuntimeStatsPanel(): { dispose: () => void } {
  const el = document.createElement("div");
  el.style.position = "fixed";
  el.style.left = "8px";
  el.style.bottom = "8px";
  // ... styling like FPS panel
  
  // Subscribe to existing event
  this.eventBus.subscribe("runtime-loop-performance", (data) => {
    el.textContent = data.loops.map(l => `${l.id}: ${l.last.toFixed(1)}ms`).join('\n');
  });
}
```

### Global Debug Toggle
```typescript
// Simple global debug management
private setGlobalDebugMode(enabled: boolean) {
  const entities = this.world.getEntities();
  entities.forEach(entity => {
    if (enabled) {
      if (!entity.getComponent(DebugFlags)) {
        entity.addComponent(new DebugFlags({ showVelocity: true }));
      }
    } else {
      entity.removeComponent(DebugFlags);
    }
  });
}
```

## Result: Minimal Developer Experience

**Before:**
- FPS: Call `studio.enablePerformanceStatsPanel()` in code
- Runtime stats: Check browser console or add console.log  
- Debug overlays: Add `DebugFlags` components manually per entity

**After:**  
- **FPS**: Toggle checkbox in UI panel → FPS counter appears/disappears
- **Runtime stats**: Toggle checkbox → Runtime timing overlay appears  
- **Debug overlays**: Toggle checkbox → All physics entities show velocity vectors

**Total implementation: ~90 minutes, zero new data collection, reuses everything existing.**

---
Generated by AI Assistant – Focused task for performance and debug UI enhancement