# Flag Simulation - Creation and Properties Guide

## Overview
The flag is a cloth simulation that is **automatically created when the FlagSimulationPlugin is initialized**. It does not require manual creation through a button or special action.

---

## Where the Flag is Created

### 1. **Plugin Initialization Flow**
```
FlagSimulationPlugin.registerWithServices()
  ├─ createSystems() - Creates physics systems
  ├─ createRenderers() - Creates and renders the cloth
  │   └─ initializeClothMetadata() - Initializes cloth physics state
  │   └─ FlagClothRenderer() - Creates the THREE.js mesh
  └─ onSetupComplete() - Final setup
```

### 2. **Metadata Initialization** (`initializeClothMetadata()`)
**File**: `src/plugins/flag-simulation/index.ts:80-180`

The cloth metadata is initialized with:
- Grid geometry (vertices and constraints)
- Physics properties (mass, damping, gravity)
- Constraint stiffness values
- Colors for visualization
- Wind parameters

### 3. **Renderer Creation** (`FlagClothRenderer`)
**File**: `src/plugins/flag-simulation/renderers/FlagClothRenderer.ts`

Creates the THREE.js visualization:
- Converts metadata positions to THREE.js BufferGeometry
- Assigns per-vertex colors
- Creates triangles connecting vertices
- Adds computed normals for lighting
- Uses MeshPhongMaterial with vertex colors

---

## Default Physical Properties

### Geometry
| Property | Default | Min | Max | Unit |
|----------|---------|-----|-----|------|
| **Width** | 5 | 0.5 | 20 | units |
| **Height** | 3 | 0.5 | 20 | units |
| **Width Segments** | 10 | 4 | 100 | vertices |
| **Height Segments** | 6 | 4 | 100 | vertices |

**Result**: A 5×3 unit flag with 11×7 = 77 vertices

### Material/Physics
| Property | Default | Min | Max |
|----------|---------|-----|-----|
| **Vertex Mass** | 0.1 | 0.01 | 5 |
| **Damping** | 0.02 | 0 | 5 |
| **Gravity Scale** | 1.0 | 0 | 10 |

### Constraints
| Property | Default | Min | Max | Effect |
|----------|---------|-----|-----|--------|
| **Structural Stiffness** | 800 | 10 | 5000 | Main grid constraints (stronger = stiffer) |
| **Shear Stiffness** | 600 | 10 | 5000 | Diagonal constraints (prevent skewing) |
| **Bend Stiffness** | 300 | 10 | 5000 | 2-edge-distance constraints (prevent folding) |
| **Constraint Iterations** | 8 | 1 | 50 | Solver iterations per frame (higher = more stable) |

### Wind
| Property | Default | Min | Max |
|----------|---------|-----|-----|
| **Wind Speed** | 5 | 0 | 20 |
| **Wind Variation** | 0.3 | 0 | 1 |

### Color
| Property | Default |
|----------|---------|
| **Stripe Mode** | "horizontal" |
| Options | "horizontal", "vertical", "checkerboard", "gradient" |

---

## Visual Properties

### Mesh Details
- **Material**: MeshPhongMaterial with per-vertex colors
- **Rendering**: Double-sided (visible from both sides)
- **Wireframe**: Off (solid rendering)
- **Lighting**: Computed vertex normals for shading

### Positioning
- **X-axis**: Centered (±width/2)
- **Y-axis**: Starts at 0, drops downward
- **Z-axis**: All vertices at z=0 (2D cloth plane)
- **Pinned Vertices**: Top row (y=0) is pinned to not move

---

## How to Find the Flag

### In the UI
1. **Control Panel** shows "Flag Simulation Plugin" parameters
2. Parameters are organized by group:
   - **Geometry**: Width, Height, Segments
   - **Resolution**: Width/Height Segments
   - **Material**: Mass, Damping
   - **Constraints**: Stiffness values, Iterations
   - **Wind**: Speed, Variation

### In the Scene
1. The flag should be **visible in the center of the viewport** after the plugin loads
2. If not visible, check:
   - Console logs for errors (see below)
   - Camera position (may be too far/close)
   - Lighting (scene may be too dark)

---

## Physics Systems Running

Once created, these systems execute automatically each frame:

| System | Purpose | File |
|--------|---------|------|
| **FlagWindSystem** | Applies wind forces to vertices | `systems/FlagWindSystem.ts` |
| **FlagForceApplicationSystem** | Applies gravity and external forces | `systems/FlagForceApplicationSystem.ts` |
| **FlagConstraintSolverSystem** | Solves position constraints (PBD) | `systems/FlagConstraintSolverSystem.ts` |
| **FlagConstraintAdaptationSystem** | Adapts constraints based on deformation | `systems/FlagConstraintAdaptationSystem.ts` |
| **FlagIntegrationSystem** | Updates velocities and positions | `systems/FlagIntegrationSystem.ts` |
| **FlagMetricsSystem** | Tracks performance metrics | `systems/FlagMetricsSystem.ts` |
| **FlagRendererUpdateSystem** | Updates geometry vertices each frame | `systems/FlagRendererUpdateSystem.ts` |

---

## Debugging: Enable Logs

To see detailed creation logs, check browser console or terminal:

```typescript
// Logger will output:
"FlagSimulationPlugin: Cloth metadata initialized during createRenderers()"
"FlagClothRenderer: initializing geometry"
"FlagClothRenderer: vertex normals computed"
"FlagClothRenderer: material created (vertex colors, DoubleSide)"
"FlagClothRenderer: mesh created"
"FlagClothRenderer: mesh added to scene"
```

### Common Issues

**Flag not visible?**
1. Check if logger shows "mesh added to scene" ✓
2. Verify scene children count is > 1
3. Check camera is looking at (0, -1.5, 0) (center of cloth)
4. Verify lighting is present (MeshPhongMaterial needs lights)

**Performance issues?**
1. Reduce `segmentsX` or `segmentsY` (fewer vertices = faster)
2. Reduce `constraintIterations` (fewer solver iterations = faster, but less stable)
3. Increase `damping` (reduces oscillation)

**Flag not responding to physics?**
1. Verify `mass > 0` (default 0.1)
2. Check `gravityScale > 0` (default 1.0)
3. Ensure `damping` not too high (default 0.02)
4. Check wind parameters (speed, variation)

---

## Key Code Locations

| Item | File | Lines |
|------|------|-------|
| Schema/Defaults | `parameterSchema.ts` | 1-157 |
| Metadata Init | `index.ts` | 80-180 |
| Renderer | `renderers/FlagClothRenderer.ts` | 1-145 |
| Physics Systems | `systems/*.ts` | - |
| Constraint Generation | `services/ClothConstraintGraph.ts` | - |
| Color Assignment | `services/ColorAssignmentService.ts` | - |

---

## Next Steps

- **Modify parameters**: Change width, height, segments in the control panel
- **Change appearance**: Select different stripe modes for colors
- **Adjust physics**: Modify stiffness or damping to change behavior
- **Add wind**: Increase wind speed to see cloth movement

The flag is **fully functional** - it's being created automatically, constrained at the top, and responds to wind and gravity forces!
