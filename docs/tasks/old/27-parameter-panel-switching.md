# Task: Parameter Panel Switching for Plugin Activation

## Problem Statement

When users switch between simulation plugins (e.g., from Rigid Body to Solar System), the parameter panels in the UI do not update to reflect the active plugin's controls. Currently, all plugin parameter panels are shown simultaneously, making the interface cluttered and confusing.

### Current Behavior
- All plugin parameter panels are displayed at once after bootstrap
- Switching plugins activates/deactivates the simulation logic but doesn't update UI panels
- Users see parameters for both active and inactive plugins

### Expected Behavior
- Only the active plugin's parameter panels should be visible
- Switching plugins should immediately update the UI to show relevant controls
- Parameter values should persist when switching back to a previously active plugin

## Technical Analysis

### Root Cause
The issue lies in the `bootstrapCore` function in `src/studio/bootstrap.ts` (lines 90-110):

```typescript
// Current: Sets up ALL plugin providers once during bootstrap
if (providers.length) {
  studio.ui.setupControlPanelsAggregated(providers as any);
  // This never gets called again when plugins switch
}
```

### Architecture Overview
1. **Plugin Discovery**: All plugins are loaded during studio startup
2. **Provider Aggregation**: All control panel providers are collected once
3. **UI Setup**: `setupControlPanelsAggregated` creates panels for all providers
4. **Plugin Activation**: `plugin-changed` events activate/deactivate plugin logic
5. **Missing Link**: No UI update occurs during plugin activation

### Event Flow Analysis
```
Plugin Switch Request
  ↓
plugin-changed event (eventWiring.ts)
  ↓  
PluginActivationBridge
  ├─ currentActive.setActive(false)
  ├─ target.setActive(true) 
  ├─ studio.ui.updateActivePluginPanels(target)  ← NEW
  ├─ registry.setActiveSceneBuilder(sceneBuilder)
  └─ publish("plugin-activated", {...})
```

## Proposed Solution

### Design Principles
1. **Minimal Disruption**: Only affect provider panels, preserve core UI
2. **Clean State Management**: Proper tracking of panel ownership
3. **Event-Driven**: React to existing plugin activation events
4. **Performance**: Avoid unnecessary UI recreation
5. **Backwards Compatible**: Don't break existing functionality

### Implementation Strategy

#### Phase 1: UI Manager Enhancement
Add panel tracking and management capabilities:

```typescript
// New fields in UIManager
private providerFolders: any[] = [];  // Track provider-created folders
private activeProviderId: string | null = null;  // Track current active provider

// New methods
clearProviderPanels(): void
updateActivePluginPanels(activePlugin: ISimulationPlugin): void
```

#### Phase 2: Plugin Activation Integration  
Add UI panel switching directly in the PluginActivationBridge:

```typescript
// In eventWiring.ts - PluginActivationBridge
// After plugin activation, before scene builder update:
try {
  target.setActive(true);
  logger.info?.(`PluginActivationBridge: activated '${pluginName}'`);
} catch (e) {
  logger.warn?.("PluginActivationBridge: failed to activate target plugin", e);
}

// Update UI panels for active plugin
try {
  studio.ui.updateActivePluginPanels(target);
  logger.info?.(`PluginActivationBridge: updated control panels for '${pluginName}'`);
} catch (e) {
  logger.warn?.("PluginActivationBridge: failed to update control panels", e);
}
```

#### Phase 3: Provider State Management
Ensure parameter values persist when switching:

```typescript
// Store parameter state per provider
private providerStates: Map<string, Record<string, any>> = new Map();
```

### Alternative Approaches Considered

#### Option A: Complete UI Recreation
- **Pros**: Simple implementation
- **Cons**: Destroys all UI state, poor UX, performance issues

#### Option B: Hide/Show Existing Panels
- **Pros**: Preserves created panels
- **Cons**: Memory overhead, complex visibility management

#### Option C: Selective Panel Rebuild (Recommended)
- **Pros**: Clean state, good performance, maintains UX
- **Cons**: Slightly more complex implementation

## Implementation Plan

### Step 1: Add Panel Tracking
- Add `providerFolders` array to track created folders
- Modify `addControlPanelGroup` to register folders
- Add `clearProviderPanels` method

### Step 2: Add Active Plugin Management
- Add `updateActivePluginPanels` method
- Implement parameter state persistence
- Add proper cleanup logic

### Step 3: Plugin Activation Integration
- Add UI panel update call directly in PluginActivationBridge
- Place between plugin activation and scene builder update
- Leverage existing error handling and logging patterns

### Step 4: Testing
- Extend existing integration test
- Add unit tests for new UIManager methods
- Test parameter persistence across switches

### Step 5: Documentation
- Update architectural docs
- Add comments for new methods
- Document event flow changes

## Risk Assessment

### Low Risk
- UI state corruption (well-isolated changes)
- Performance regression (targeted updates only)

### Medium Risk  
- Parameter value loss (mitigated by state persistence)
- Event timing issues (use existing proven event system)

### Mitigation Strategies
- Comprehensive testing before integration
- Feature flag for gradual rollout
- Fallback to current behavior if errors occur

## Success Criteria

### Functional Requirements
- [ ] Only active plugin parameters visible
- [ ] Smooth switching between plugins
- [ ] Parameter values preserved across switches
- [ ] No regression in existing functionality

### Non-Functional Requirements
- [ ] Switching occurs within 100ms
- [ ] No memory leaks from panel recreation
- [ ] Clean separation between core and provider UI

## Files to Modify

### Core Changes
1. `src/core/UIManager.ts` - Add panel management methods
2. `src/studio/eventWiring.ts` - Add plugin activation listener

### Test Changes  
1. `test/integration/ParameterPanelSwitching.integration.test.ts` - Enhance tests
2. New unit tests for UIManager methods

### Documentation
1. Update architecture docs with new event flow
2. Add JSDoc comments for new methods

## Review Questions

1. **Architecture**: Does this approach align with the existing plugin system design?
2. **Performance**: Are there concerns about recreating panels on each switch?
3. **UX**: Should there be visual feedback during panel switching?
4. **State Management**: Is the parameter persistence approach sufficient?
5. **Testing**: Are there additional test scenarios we should cover?
6. **Backwards Compatibility**: Could this break any existing plugin implementations?

## Next Steps

1. **Review Meeting**: Discuss approach and gather feedback
2. **Prototype**: Create minimal implementation to validate approach  
3. **Testing Strategy**: Define comprehensive test plan
4. **Implementation**: Execute planned changes with proper testing
5. **Documentation**: Update relevant documentation
6. **Deployment**: Gradual rollout with monitoring

---

*This task document should be reviewed before implementation begins.*