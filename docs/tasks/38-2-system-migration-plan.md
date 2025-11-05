# System Migration Plan: BaseSystem Adoption

**Date**: 2025-11-05  
**Status**: Ready for Implementation  
**Total Systems**: 8 identified (1 already migrated)

---

## 📊 Migration Overview

### Current State
- ✅ **ForceApplicationSystem**: Already migrated to BaseSystem
- ⬜ **7 systems remaining**: Mix of filtering, event-driven, and complex patterns

### Migration Categories

#### Category A: High-Value Candidates (4 systems)
Systems with clear filtering patterns that will benefit most from BaseSystem.

#### Category B: Partial Benefit (2 systems)
Complex systems that can use BaseSystem but require additional state management.

#### Category C: Poor Fit (2 systems)
Event-driven or non-filtering systems that should NOT use BaseSystem.

---

## 🎯 Category A: High-Value Migrations (Priority 1)

### 1. MetricsSamplerSystem ⭐⭐⭐
**Plugin**: rigid-body  
**Current Lines**: ~60  
**Expected After**: ~40  
**Savings**: ~20 lines  
**Complexity**: Low  

**Current Pattern**:
```typescript
execute = (_entities: any[], _delta: number): void => {
  this.frameCounter++;
  if (this.frameCounter >= this.sampleEvery) {
    this.frameCounter = 0;
    this.prepareEnrichment();
  }
};

private prepareEnrichment(): void {
  // ...
  const entities = this.world.getEntities?.() || [];
  for (const e of entities) {
    if (e.getComponent?.(PhysicsBody as any)) bodyCount++;
  }
  // ...
}
```

**Migration Strategy**:
- Use `onBeforeProcess` for frame counter logic
- Implement `shouldProcessEntity` to filter PhysicsBody entities
- Move enrichment logic to `processEntities`
- Keep event subscription in constructor

**Benefits**:
- ✅ Eliminates manual `getEntities()` call
- ✅ Separates frame counting from entity processing
- ✅ Clearer intent with filtering

---

### 2. RigidBodyDebugSystem ⭐⭐⭐
**Plugin**: rigid-body  
**Current Lines**: ~63  
**Expected After**: ~45  
**Savings**: ~18 lines  
**Complexity**: Low

**Current Pattern**:
```typescript
execute = (_entities: any[], _delta: number): void => {
  const entities = this.world.getEntities();
  if (!entities || entities.length === 0) {
    this.handleDeactivation();
    return;
  }
  let overlayCount = 0;
  for (const e of entities) {
    const flags = e.getComponent(DebugFlags as any);
    if (!flags) continue;
    if (flags.showVelocity) {
      const pb = e.getComponent(PhysicsBody as any);
      const pos = e.getComponent(Position as any);
      if (pb && pos) overlayCount += 1;
    }
  }
  // ...
}
```

**Migration Strategy**:
- `shouldProcessEntity`: Check for DebugFlags with showVelocity + PhysicsBody + Position
- `processEntities`: Count overlays and build payload
- `onAfterProcess`: Emit event or handle deactivation

**Benefits**:
- ✅ Eliminates null checks and manual filtering
- ✅ Separates filtering from counting logic
- ✅ Better testability

---

### 3. CelestialDebugSystem ⭐⭐⭐
**Plugin**: solar-system  
**Current Lines**: ~132  
**Expected After**: ~100  
**Savings**: ~32 lines  
**Complexity**: Medium

**Current Pattern**:
```typescript
execute = (_entities: any[], _delta: number): void => {
  const entities = this.world.getEntities();
  if (!entities || entities.length === 0) {
    this.handleDeactivation();
    return;
  }
  let overlayCount = 0;
  for (const entity of entities) {
    if (this.hasCelestialComponents(entity)) {
      overlayCount++;
    }
  }
  // ...
}
```

**Migration Strategy**:
- `shouldProcessEntity`: Use existing `hasCelestialComponents` logic
- `processEntities`: Count overlays and emit debug info
- `onAfterProcess`: Handle activation/deactivation

**Benefits**:
- ✅ Eliminates manual null checks
- ✅ Cleaner structure
- ✅ Better separation of concerns

---

### 4. SolarSystemMetricsSystem ⭐⭐
**Plugin**: solar-system  
**Current Lines**: ~184  
**Expected After**: ~160  
**Savings**: ~24 lines  
**Complexity**: Medium

**Current Pattern**:
```typescript
execute = (_entities: any[], _delta: number): void => {
  this.frameCounter++;
  if (this.frameCounter >= this.sampleEvery) {
    this.frameCounter = 0;
    this.prepareEnrichment();
  }
};

private sampleMetrics() {
  const entities = this.world.getEntities();
  const celestialBodies = entities.filter((e) => 
    e.hasComponent?.(CelestialBody as any)
  );
  // ...
}
```

**Migration Strategy**:
- Use `onBeforeProcess` for frame counting
- `shouldProcessEntity`: Filter by CelestialBody component
- `processEntities`: Collect metrics
- Move sampling logic into lifecycle hooks

**Benefits**:
- ✅ Eliminates manual filtering
- ✅ Cleaner frame counting logic
- ✅ Better structure

---

## 🔄 Category B: Partial Benefit (Priority 2)

### 5. SolarSystemPhysicsSystem ⭐
**Plugin**: solar-system  
**Current Lines**: ~154  
**Expected After**: ~140  
**Savings**: ~14 lines  
**Complexity**: High

**Current Pattern**:
- Complex initialization logic with adapter
- Multi-phase processing (initialize, step, sync)
- Custom entity counting and re-initialization

**Migration Strategy**:
- Can use BaseSystem for entity filtering
- Keep initialization logic in `onBeforeProcess`
- Use `shouldProcessEntity` for component checks
- Keep adapter management as-is

**Challenges**:
- ⚠️ Complex initialization pattern
- ⚠️ Adapter state management
- ⚠️ May not save many lines

**Recommendation**: **Migrate** - Structure benefits outweigh modest line savings

---

### 6. PhysicsSystem ⭐
**Plugin**: rigid-body  
**Current Lines**: ~265  
**Expected After**: ~250  
**Savings**: ~15 lines  
**Complexity**: Very High

**Current Pattern**:
- Highly complex with synthetic velocity, ground maintenance
- Multiple tracking maps (clampCount, lastY, stagnation, syntheticVelY)
- Multi-phase processing with snapshots

**Migration Strategy**:
- Could use BaseSystem for basic filtering
- Would need to keep most custom logic
- Minimal structural benefit

**Challenges**:
- ⚠️ Extremely complex state management
- ⚠️ Custom per-frame logic
- ⚠️ Minimal benefit from abstraction

**Recommendation**: **SKIP** - Complexity doesn't justify migration effort

---

## ❌ Category C: Poor Fit (Do Not Migrate)

### 7. InputSystem ❌
**Plugin**: rigid-body  
**Current Lines**: ~43  
**Complexity**: N/A - Event-driven

**Pattern**: Event-driven system with no-op execute()
```typescript
execute = (_entities: any[], _delta: number): void => {
  // Intentionally no-op: input is event-driven
};

handleInput(input: string): void {
  // Event handler logic
}
```

**Recommendation**: **DO NOT MIGRATE**  
**Reason**: Event-driven, not frame-based. BaseSystem provides no value.

---

### 8. Velocity/Movement Systems
**Note**: No standalone velocity system exists yet. If created in future:
- **Good fit** for BaseSystem
- Clear filtering (Position + Velocity components)
- Simple processing loop

---

## 📋 Migration Order & Timeline

### Phase 1: High-Value Quick Wins (2-3 hours)
1. **RigidBodyDebugSystem** (30 min) - Simplest, clear benefit
2. **CelestialDebugSystem** (45 min) - Similar pattern
3. **MetricsSamplerSystem** (30 min) - Simple frame counting

**Expected Savings**: ~70 lines  
**Risk**: Low

---

### Phase 2: Metrics Systems (1-2 hours)
4. **SolarSystemMetricsSystem** (1 hour) - More complex but clear benefit

**Expected Savings**: ~24 lines  
**Risk**: Low-Medium

---

### Phase 3: Complex Physics (Optional, 2-3 hours)
5. **SolarSystemPhysicsSystem** (2-3 hours) - Structural improvement

**Expected Savings**: ~14 lines  
**Risk**: Medium (complex adapter logic)

---

### Phase 4: Skip
6. **PhysicsSystem** - Too complex, minimal benefit
7. **InputSystem** - Event-driven, wrong pattern

---

## 🎯 Success Metrics

### Quantitative
- **Target Line Savings**: ~108 lines (4 systems × ~27 lines avg)
- **Test Coverage**: Maintain 100% coverage for all migrated systems
- **All Tests Pass**: 1301+ tests passing after each migration

### Qualitative
- **Code Quality**: Clearer separation of filtering vs processing
- **Testability**: Easier to test filtering logic independently
- **Consistency**: More systems following same pattern
- **Maintainability**: Easier to modify filtering or processing logic

---

## 🔧 Migration Template

For each system, follow this pattern:

```typescript
// BEFORE
export class MySystem extends System {
  constructor(
    private world: World,
    private eventBus: ApplicationEventBus
  ) {
    super();
  }
  
  execute = (_entities: any[], _delta: number): void => {
    const entities = this.world.getEntities();
    if (!entities || entities.length === 0) return;
    
    for (const e of entities) {
      const comp = e.getComponent(MyComponent);
      if (!comp) continue;
      // Process...
    }
  };
}

// AFTER
export class MySystem extends BaseSystem {
  constructor(
    world: World,
    private eventBus: ApplicationEventBus
  ) {
    super(world);
  }
  
  protected shouldProcessEntity(entity: Entity): boolean {
    return entity.hasComponent(MyComponent);
  }
  
  protected processEntities(entities: Entity[], dtSeconds: number): void {
    for (const entity of entities) {
      const comp = entity.getComponent(MyComponent)!;
      // Process...
    }
  }
}
```

---

## ✅ Pre-Migration Checklist

Before migrating each system:
- [ ] Read full system implementation
- [ ] Identify all dependencies (eventBus, adapters, etc.)
- [ ] Locate and review existing tests
- [ ] Document current behavior
- [ ] Plan filtering logic (`shouldProcessEntity`)
- [ ] Plan processing logic (`processEntities`)
- [ ] Identify lifecycle hooks needed (`onBefore/AfterProcess`)

## ✅ Post-Migration Checklist

After migrating each system:
- [ ] All tests passing (npm test)
- [ ] No new linting errors
- [ ] Code coverage maintained/improved
- [ ] Manual testing if applicable
- [ ] Update migration count in task doc
- [ ] Commit with clear message

---

## 🚀 Execution Plan

### Recommended Approach: Incremental & Safe

1. **One system at a time** - Migrate, test, commit
2. **Start with simplest** - RigidBodyDebugSystem first
3. **Validate after each** - Run full test suite
4. **Document learnings** - Note any challenges or patterns

### Time Estimate
- **Phase 1**: 2-3 hours (3 systems)
- **Phase 2**: 1-2 hours (1 system)
- **Phase 3**: 2-3 hours (1 system, optional)
- **Total**: 5-8 hours for all high-value migrations

### Expected Final Results
- **Systems migrated**: 5 out of 8
- **Lines saved**: ~108 lines
- **Systems skipped**: 3 (2 poor fit, 1 too complex)
- **Quality improvement**: ⭐⭐⭐ High (better structure and testability)

---

## 📝 Notes

- **ForceApplicationSystem** already migrated serves as reference
- All migration patterns validated in Phase B completion
- BaseSystem has 100% test coverage
- No breaking changes expected
- Can abort any migration if complexity exceeds benefit

**Status**: Ready to begin Phase 1 migrations
