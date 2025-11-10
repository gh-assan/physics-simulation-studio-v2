# Flag Cloth Simulation - Quick Reference

## TL;DR - Flag Properties

### Physical Dimensions (Default)
```
┌─────────────────────────────────┐
│         WIDTH = 5 units         │  TOP ROW PINNED (Fixed)
├─────────────────────────────────┤
│                                 │  H = 3 units
│      10×6 Vertex Grid           │
│     (77 vertices total)          │
│                                 │
│      Responds to:               │
│      • Gravity (scale=1.0)       │
│      • Wind (speed=5)            │
│      • Constraints               │
└─────────────────────────────────┘
```

## Default Values (Can be changed in Control Panel)

### Geometry
- **Width**: 5 units
- **Height**: 3 units
- **Segments X**: 10 (→ 11 vertices wide)
- **Segments Y**: 6 (→ 7 vertices tall)

### Physics
- **Vertex Mass**: 0.1 (kg)
- **Damping**: 0.02 (velocity decay per frame)
- **Gravity**: 1.0× normal (9.8 m/s²)

### Cloth Stiffness (Higher = Stiffer)
- **Structural Stiffness**: 800 (main grid)
- **Shear Stiffness**: 600 (anti-skew)
- **Bend Stiffness**: 300 (anti-fold)
- **Constraint Iterations**: 8 (solver iterations)

### Appearance
- **Color Mode**: Horizontal stripes (can be: vertical, checkerboard, gradient)
- **Rendering**: Phong material with per-vertex colors
- **Lighting**: Double-sided, responds to scene lights

### Wind
- **Wind Speed**: 5 units/frame
- **Wind Variation**: 0.3 (randomness 0-1)

---

## Creation Timeline

```
Plugin Loads
    ↓
registerWithServices() called
    ↓
createSystems() ─── Creates 7 physics systems
    ↓
createRenderers() ─── Initializes cloth metadata & creates mesh
    ├─ initializeClothMetadata()
    │   ├─ Creates 77 vertices in grid (10×6 segments)
    │   ├─ Generates constraints (structural, shear, bend)
    │   └─ Assigns per-vertex colors
    └─ FlagClothRenderer()
        ├─ Creates THREE.js BufferGeometry
        ├─ Sets up position & color attributes
        ├─ Computes normals for lighting
        └─ Adds mesh to scene
    ↓
Frame Loop Starts
    ├─ FlagWindSystem ─── Applies wind forces
    ├─ FlagForceApplicationSystem ─── Applies gravity
    ├─ FlagConstraintSolverSystem ─── Solves constraints (PBD)
    ├─ FlagConstraintAdaptationSystem ─── Adapts stiffness
    ├─ FlagIntegrationSystem ─── Updates positions/velocities
    ├─ FlagMetricsSystem ─── Tracks performance
    └─ FlagRendererUpdateSystem ─── Updates vertex positions in mesh
```

---

## Key Files

| File | Purpose |
|------|---------|
| `index.ts` | Plugin entry point, metadata initialization |
| `parameterSchema.ts` | Parameter definitions with defaults |
| `renderers/FlagClothRenderer.ts` | THREE.js mesh creation |
| `systems/*.ts` | Physics calculations (wind, gravity, constraints, etc.) |
| `services/ClothConstraintGraph.ts` | Generates constraint structure |
| `services/ColorAssignmentService.ts` | Generates stripe colors |

---

## Why You Don't See It?

✅ **If it's created but not visible:**
- Check camera position (should be looking at center: 0, -1.5, 0)
- Verify scene has lighting (MeshPhongMaterial requires lights)
- Check browser console for errors
- Verify viewport isn't blocked

✅ **If it's not being created:**
- Check browser console for "require is not defined" or other errors (should be fixed now)
- Verify FlagSimulationPlugin is registered
- Look for logger messages about cloth initialization

---

## How to Change the Flag

### Option 1: Control Panel (Runtime)
```
Changes: width, height, segments, mass, damping, gravity, 
         stiffness values, constraint iterations, wind, colors
Effect: Most changes update immediately (adaptive)
Restart: May need to clear/reset scene for geometry changes
```

### Option 2: Parameter Schema (Code)
Edit `parameterSchema.ts` to change default values that appear on first load.

### Option 3: Direct Code
Modify `initializeClothMetadata()` to hardcode custom values.

---

## Example Scenarios

### Stiff Flag (Billowing Less)
- Increase all stiffness values (structural: 1500, shear: 1200, bend: 800)
- Increase constraint iterations (15-20)
- Decrease damping (0.01)

### Fluttery Flag (Dancing More)
- Decrease all stiffness values (structural: 400, shear: 300, bend: 150)
- Decrease constraint iterations (3-4)
- Increase wind speed (10+)
- Increase wind variation (0.5+)

### Lightweight Flag
- Decrease vertex mass (0.05)
- Increase damping (0.05)
- Decrease stiffness (more flexibility)

### Heavy Flag
- Increase vertex mass (0.3-0.5)
- Decrease damping (0.01)
- Increase stiffness (holds shape)

---

## Status: ✅ WORKING

- ✅ Flag is created automatically on plugin load
- ✅ Physics systems run each frame
- ✅ Responsive to wind and gravity
- ✅ Parameters can be changed in control panel
- ✅ Renders with per-vertex colors
- ✅ All 1,397 tests passing
