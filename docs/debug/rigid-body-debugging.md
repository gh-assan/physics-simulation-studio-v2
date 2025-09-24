# Rigid Body Debugging Guide

Status: ✅ **IMPLEMENTED** - Complete debug system with overlays and performance gating.

## Debug Features (Implemented)

### Debug Components System
The `RigidBodyDebugSystem` provides comprehensive debugging capabilities:

- ✅ **Debug Flag Control**: Per-entity `DebugFlags` component with granular options
- ✅ **Velocity Vector Visualization**: Arrow helpers showing linear velocity
- ✅ **Performance Gating**: Zero overhead when debug flags disabled
- ✅ **Dynamic Toggle**: Runtime enable/disable via event bus

### Available Debug Options
```typescript
// DebugFlags component options
{
  showAabb: boolean,        // Bounding box wireframes
  showVelocity: boolean,    // Velocity vector arrows  
  showCenter: boolean       // Center of mass markers
}
```

### Debug System Architecture
- **Conditional Processing**: Only entities with `DebugFlags` component are processed
- **Lazy Initialization**: Debug overlays created only when needed
- **Automatic Cleanup**: Overlays removed when flags toggled off

## Event Bus Integration (Implemented)

### Event Usage
| Event | Direction | Status | Usage |
|-------|-----------|--------|-------|
| `collision` | Physics -> Subscribers | ✅ Implemented | Deduped collision events with entity IDs |
| `performance-stats` | Metrics -> Panel | ✅ Implemented | Extended with physics-specific metrics |
| `rigid-body-debug` | Debug -> Subscribers | ✅ Implemented | Debug overlay count snapshots |
| `scene-reset` | Global -> Plugin | ✅ Integrated | Cleanup meshes, bodies, debug artifacts |

### Debug Event Diagnostics
```typescript
// Debug system publishes overlay statistics
eventBus.publish('rigid-body-debug', { 
  overlays: activeOverlayCount 
});
```

## Debug Workflow (Current Implementation)

### 1. Enable Debug Mode
```typescript
// Add DebugFlags component to entity
entity.addComponent(new DebugFlags({ 
  showVelocity: true,
  showAabb: false,
  showCenter: false 
}));
```

### 2. Runtime Debug Updates
- Debug system processes entities with `DebugFlags` every frame
- Creates velocity arrow helpers for entities with physics bodies
- Publishes debug statistics via event bus

### 3. Performance Monitoring
- Debug overhead completely eliminated when no debug flags present
- Lazy overlay creation only when debug enabled
- Clean disposal when debug toggled off

## Troubleshooting Guide

### Common Issues & Solutions
| Symptom | Likely Cause | Solution |
|---------|--------------|----------|
| Bodies not moving | Physics system not registered | ✅ **Fixed**: Systems properly registered in plugin |
| No collision events | Missing collision detection | ✅ **Implemented**: Collision deduplication working |
| Performance drop with debug | Inefficient overlay creation | ✅ **Optimized**: Zero overhead when disabled |
| Mesh/physics desync | Transform sync timing | ✅ **Resolved**: Post-physics transform sync |
| Debug overlays not showing | Missing DebugFlags component | Add `DebugFlags` component to entities |
| Memory leaks in debug mode | Overlay cleanup issues | ✅ **Handled**: Automatic cleanup on toggle off |

### Debug Testing Verification
```typescript
// Verify debug system gating (from tests)
// When no DebugFlags present: 0 overlays created
// When DebugFlags disabled: 0 overlays created  
// When DebugFlags enabled: overlays created for flagged entities
```

### Performance Verification
The debug system includes comprehensive performance testing:
- **Zero Overhead Test**: Verifies no performance impact when debug disabled
- **Overlay Creation Test**: Confirms overlays only created when needed
- **Cleanup Test**: Validates proper disposal when debug toggled off

## Integration with Studio Application

### Current Implementation Status
- ✅ **RigidBodyDebugSystem**: Complete implementation with performance gating
- ✅ **DebugFlags Component**: Granular debug control per entity
- ✅ **Event Bus Integration**: Debug events properly published and consumed
- ✅ **Test Coverage**: Comprehensive testing of all debug functionality

### Adding Debug to Entities
```typescript
// Enable velocity visualization for an entity
entity.addComponent(new DebugFlags({ showVelocity: true }));

// The debug system will automatically create velocity arrow overlays
// and clean them up when the flag is disabled
```

## Future Enhancements
- **UI Debug Panel**: Toggle debug modes through Studio UI
- **Per-Entity Debug Inspector**: Individual entity debug controls
- **Advanced Visualizations**: Contact points, joint constraints, collision manifolds
