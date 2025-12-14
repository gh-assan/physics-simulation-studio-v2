# Wind Force Application Implementation Guide

**For Task 7 (If Continuing): Applying Wind Forces to Cloth**

---

## Overview

Task 6 completed the wind **pattern generation**. Task 7 would be wind **force application**.

Currently:
- ✅ `FlagWindSystem` generates sophisticated wind patterns
- ✅ Wind state stored in `metadata.__windPattern`
- ⚠️ Wind vectors not yet applied to cloth vertices

---

## Implementation Requirements for Force Application

### 1. Location
**File**: `src/plugins/flag-simulation/systems/FlagForceApplicationSystem.ts`

**Current Responsibility**: Apply user-defined forces (gravity, dampening) to cloth vertices

**What needs to change**: Add wind force calculation

### 2. Integration Point

In `FlagForceApplicationSystem.execute()`, after applying other forces:

```typescript
execute = (entities: Entity[], delta: number): void => {
  // ... existing force application ...
  
  // NEW: Apply wind forces
  this.applyWindForces(entities, delta);
};

private applyWindForces(entities: Entity[], delta: number): void {
  // 1. Get wind system from plugin
  const windSystem = this.plugin.getSystem('FlagWindSystem');
  
  // 2. For each cloth vertex:
  //    - Query wind vector from windSystem.getWindVector(vertexIndex, delta)
  //    - Apply force: vertex.force += windVector * vertexMass * windInfluence
  //    - Skip pinned vertices (check constraint metadata)
  //
  // 3. Consider exposure (optional):
  //    - Calculate normal of surrounding triangles
  //    - Weight wind force by dot(normal, windDirection)
  //    - This creates directional cloth behavior
}
```

### 3. Code Pattern to Follow

**Reference**: How gravity is currently applied:

```typescript
// In FlagForceApplicationSystem (existing)
const gravityForce = [0, -metadata.gravityScale, 0];
// Applied to each vertex...
vertex.forces.push(gravityForce);
```

**Wind would follow same pattern**:

```typescript
// In FlagForceApplicationSystem (to add)
const windVector = windSystem.getWindVector(vertexIndex, delta);
// Apply to each vertex...
vertex.forces.push(windVector);
```

### 4. Key API Points

**From FlagWindSystem** (already implemented):

```typescript
/**
 * Get wind vector for a specific vertex
 * @param vertexIndex - Index of vertex (0-based)
 * @param dt - Delta time (unused but available)
 * @returns [x, y, z] force vector in world space
 */
getWindVector(vertexIndex: number, dt: number): [number, number, number]

/**
 * Get current wind pattern for diagnostics
 */
getWindPattern(): WindPattern
```

### 5. Optional Enhancements

#### A. Per-Vertex Exposure (Realism)
```typescript
// Calculate how much wind "sees" this vertex
const trianglesForVertex = /* find adjacent triangles */;
const normals = trianglesForVertex.map(t => calculateNormal(t));
const avgNormal = normalize(normals.reduce((a,b) => add(a,b)));

const windDir = normalize(windVector);
const exposure = Math.max(0, dot(avgNormal, windDir));

// Apply wind with exposure weighting
appliedForce = scale(windVector, exposure);
```

#### B. Pinned Vertex Handling
```typescript
const clothMeta = this.plugin.__internalClothMeta;
const pinnedIndices = clothMeta.pinnedVertexIndices || [];

for (let i = 0; i < vertices.length; i++) {
  if (pinnedIndices.includes(i)) {
    continue; // Skip pinned vertices - they can't move
  }
  // Apply wind force to vertex i
}
```

#### C. Mass-Based Scaling
```typescript
// Heavier vertices resist wind more
const vertexMass = clothMeta.vertexMass || 1.0;
const windForce = scale(windVector, 1.0 / vertexMass);
```

### 6. Testing Strategy (TDD)

**Failing tests to write first**:

1. **Test**: Wind force applied to free vertex
   ```typescript
   it("should apply wind force to free vertices", () => {
     // Create cloth, apply wind
     // Verify vertex accumulates wind force
   });
   ```

2. **Test**: Wind force NOT applied to pinned vertices
   ```typescript
   it("should not apply wind to pinned vertices", () => {
     // Create cloth with pinned corner
     // Apply wind
     // Verify pinned vertex unaffected
   });
   ```

3. **Test**: Wind force magnitude scales with gust
   ```typescript
   it("should increase wind force during gust", () => {
     // Create cloth, trigger gust
     // Measure force before/during gust
     // Verify force increased by gust factor
   });
   ```

4. **Test**: Wind causes cloth deformation
   ```typescript
   it("should deform cloth over multiple frames under wind", () => {
     // Create hanging cloth
     // Apply constant wind
     // Simulate N frames
     // Verify cloth shape changed from initial position
   });
   ```

5. **Test**: Direction changes affect cloth
   ```typescript
   it("should respond to wind direction changes", () => {
     // Create cloth
     // Apply wind from +X, measure deflection
     // Change wind to -X, measure deflection
     // Verify opposite direction causes opposite deflection
   });
   ```

### 7. Implementation Checklist

- [ ] Get `FlagWindSystem` reference from plugin
- [ ] Iterate vertices in cloth mesh
- [ ] Skip pinned vertices
- [ ] Call `windSystem.getWindVector(index, delta)`
- [ ] Add wind force to vertex forces array
- [ ] Test with constant wind (easy to debug)
- [ ] Test with gusts (verify gust factor applied)
- [ ] Verify cloth deformation visually
- [ ] Add exposure weighting (optional)
- [ ] Performance check (no bottlenecks)
- [ ] Update coverage metrics

### 8. Expected Behavior After Implementation

**What should happen**:

1. Flag hangs under gravity at rest
2. Wind starts (smooth direction)
3. Flag deflects in wind direction
4. Gusts occur (flag ripples/billows)
5. Wind direction changes (flag follows)
6. Strong wind = larger deformation
7. Pinned corners stay fixed

**What NOT to expect**:

- Flag shouldn't rotate through itself
- Constraints prevent mesh self-intersection
- Wind is additive force, not override position

---

## Integration with Control Panel

After force application works, add UI controls:

**File**: `src/plugins/flag-simulation/FlagControlPanelProvider.ts`

**Current parameters**: gravity, damping, iterations

**Add**:
- `windSpeed` slider (0-20 m/s default 5)
- `gustChance` slider (0-0.1 default 0.02)
- `gustStrength` slider (1-3 default 2)

---

## Performance Considerations

**Current wind calculation**: O(n) per frame where n = vertices
- Small overhead if cloth has ~1000 vertices
- Should be <1ms per frame
- No optimization needed unless cloth scale dramatically increases

---

## Files to Modify for Full Task 7

1. `src/plugins/flag-simulation/systems/FlagForceApplicationSystem.ts`
   - Add `applyWindForces()` method
   - Call from `execute()`

2. `src/plugins/flag-simulation/__tests__/systems/FlagForceApplication.test.ts`
   - Add 5-8 wind-specific tests
   - Verify force application and deformation

3. `src/plugins/flag-simulation/FlagControlPanelProvider.ts`
   - Add wind parameter sliders

---

## Summary

Wind force application is straightforward once patterns exist:

1. Query wind system for vector
2. Apply to vertices (skip pinned)
3. Test with TDD (write failing tests first)
4. Verify cloth deforms realistically
5. Add UI controls

**Estimated effort**: 2-4 hours total (including tests)  
**Difficulty**: Moderate - requires understanding cloth vertex structure  
**Impact**: HIGH - transforms wind from abstract pattern to visible effect
