# Flag Cloth - Code Creation Flow

## 1. Where The Flag Is Actually Created

### Entry Point: `src/plugins/flag-simulation/index.ts`

**Line 57-65: Renderer Creation Trigger**
```typescript
protected createRenderers(): any[] {
  if (!this.__internalClothMeta) {
    this.initializeClothMetadata();  // ← CREATES THE CLOTH STATE
    this.__initLocation = "renderers";
  }
  
  this.__renderer = new FlagClothRenderer(...);  // ← CREATES THE MESH
  return [this.__renderer];
}
```

---

## 2. Cloth State Initialization

### `src/plugins/flag-simulation/index.ts` - Lines 80-180

**Function: `initializeClothMetadata()`**

#### Step 1: Read Parameters (Lines 82-120)
```typescript
const segmentsX = paramValues.segmentsX ?? 10;      // Width segments
const segmentsY = paramValues.segmentsY ?? 6;       // Height segments
const clothWidth = paramValues.width ?? 5;          // Width = 5 units
const clothHeight = paramValues.height ?? 3;        // Height = 3 units
const vertexMass = paramValues.mass ?? 0.1;         // Mass = 0.1 kg per vertex
const damping = paramValues.damping ?? 0.02;        // Damping coefficient
const gravityScale = paramValues.gravityScale ?? 1; // Gravity multiplier
// ... more parameters
```

**Result**: 11×7 = 77 vertices

#### Step 2: Generate Grid (Lines 122-132)
```typescript
for (let y = 0; y <= segmentsY; y++) {
  for (let x = 0; x <= segmentsX; x++) {
    const idx = y * (segmentsX + 1) + x;
    positions[idx * 3] = x * cellWidth - clothWidth / 2;  // X: centered
    positions[idx * 3 + 1] = -y * cellHeight;             // Y: downward
    positions[idx * 3 + 2] = 0;                           // Z: flat plane
    masses[idx] = vertexMass;
  }
}
```

#### Step 3: Pinned Vertices (Lines 134-138)
```typescript
const pinnedIndices: number[] = [];
for (let x = 0; x <= segmentsX; x++) {
  pinnedIndices.push(x);  // ← TOP ROW IS PINNED (Fixed to not move)
}
```

#### Step 4: Generate Constraints (Lines 140-141)
```typescript
const { structuralConstraints, shearConstraints, bendConstraints } 
  = ClothConstraintGraph.generate(segmentsX, segmentsY, clothWidth, clothHeight);
```

**Details** in `src/plugins/flag-simulation/services/ClothConstraintGraph.ts`:
- **Structural**: Grid connections (horizontal/vertical neighbors)
- **Shear**: Diagonal connections (prevents skewing)
- **Bend**: 2-edge-distance connections (prevents folding)

#### Step 5: Generate Colors (Line 143)
```typescript
const colors = ColorAssignmentService.generateByMode(segmentsX, segmentsY, stripeMode);
```

**Details** in `src/plugins/flag-simulation/services/ColorAssignmentService.ts`:
- Modes: "horizontal", "vertical", "checkerboard", "gradient"
- Returns RGB values (0-255) for each vertex

#### Step 6: Store in Plugin (Lines 145-175)
```typescript
this.__internalClothMeta = {
  segmentsX,
  segmentsY,
  vertexCount: 77,           // (segmentsX + 1) * (segmentsY + 1)
  positions,                 // Float32Array of 231 values (77 * 3)
  velocities,               // Float32Array of 231 values
  masses,                   // Float32Array of 77 values
  forces,                   // Float32Array of 231 values
  pinnedIndices,            // [0,1,2,...,10] top row
  structuralConstraints,    // Constraint definitions
  shearConstraints,
  bendConstraints,
  colors,                   // Float32Array RGB values
  // + physics parameters...
};
```

---

## 3. Mesh Creation

### `src/plugins/flag-simulation/renderers/FlagClothRenderer.ts` - Lines 28-127

**Constructor (Lines 21-27)**
```typescript
constructor(private ctx: RenderingContext, private world: World, plugin: any) {
  this.plugin = plugin;
  this.initializeGeometry();  // ← CREATES THE THREE.JS MESH
}
```

#### Step 1: Extract Metadata (Line 33)
```typescript
const meta = this.plugin.__internalClothMeta;
```

#### Step 2: Create Geometry (Line 42)
```typescript
this.geometry = new BufferGeometry();
```

#### Step 3: Add Position Attribute (Lines 45-48)
```typescript
const positionsArray = new Float32Array(meta.positions);
const posAttr = new BufferAttribute(positionsArray, 3);
posAttr.needsUpdate = true;
this.geometry.setAttribute("position", posAttr);
```
**Result**: Mesh with 77 vertices, each with (x, y, z) coordinate

#### Step 4: Add Color Attribute (Lines 51-58)
```typescript
const colorsArray = new Float32Array(meta.colors.length);
for (let i = 0; i < meta.colors.length; i++) {
  colorsArray[i] = meta.colors[i] / 255;  // Convert 0-255 to 0.0-1.0
}
const colorAttr = new BufferAttribute(colorsArray, 3);
this.geometry.setAttribute("color", colorAttr);
```
**Result**: Per-vertex RGB colors

#### Step 5: Add Indices (Triangle Faces) (Lines 61-75)
```typescript
const indices: number[] = [];
for (let y = 0; y < meta.segmentsY; y++) {
  for (let x = 0; x < meta.segmentsX; x++) {
    const a = y * width + x;
    const b = y * width + (x + 1);
    const c = (y + 1) * width + x;
    const d = (y + 1) * width + (x + 1);
    
    indices.push(a, c, b);    // Triangle 1
    indices.push(b, c, d);    // Triangle 2
  }
}
this.geometry.setIndex(new BufferAttribute(new Uint32Array(indices), 1));
```
**Result**: 10×6×2 = 120 triangles

#### Step 6: Compute Normals (Lines 78-82)
```typescript
this.geometry.computeVertexNormals();  // ← For proper lighting
```

#### Step 7: Create Material (Line 89)
```typescript
this.material = new MeshPhongMaterial({ 
  vertexColors: true,   // Use per-vertex colors
  side: 2 as any,      // DoubleSide (visible from both sides)
  wireframe: false 
});
```

#### Step 8: Create Mesh (Line 90)
```typescript
this.mesh = new Mesh(this.geometry, this.material);
```

#### Step 9: Add to Scene (Line 120)
```typescript
this.ctx.scene.add(this.mesh);  // ← FLAG IS NOW VISIBLE
```

---

## 4. Physics Systems (Frame-by-Frame Updates)

### Created in `createSystems()` (Lines 32-54)

```typescript
protected createSystems(): System[] {
  return [
    new FlagWindSystem(this.world, this),                    // Applies wind
    new FlagForceApplicationSystem(this.world, this),        // Applies gravity
    new FlagConstraintSolverSystem(this.world, this),        // Solves constraints
    new FlagConstraintAdaptationSystem(this.world, this),    // Adapts stiffness
    new FlagIntegrationSystem(this.world, this),             // Updates positions
    new FlagMetricsSystem(this.world, this, this.eventBus),  // Tracks stats
    new FlagRendererUpdateSystem(this.world, this),          // Updates mesh
  ];
}
```

Each system runs every frame and accesses `this.plugin.__internalClothMeta` to:
- Read current positions, velocities, forces
- Update forces and velocities
- Update geometry in renderer

### Update Loop

Each frame (60 FPS):
```
FlagWindSystem
  ├─ meta.forces += wind force
  
FlagForceApplicationSystem
  ├─ meta.forces[y] += gravity * mass
  
FlagConstraintSolverSystem
  ├─ Solve position constraints (PBD)
  ├─ meta.positions updated
  
FlagIntegrationSystem
  ├─ meta.velocities = (pos_new - pos_old) / dt
  ├─ Damping applied
  
FlagRendererUpdateSystem
  ├─ Update geometry.position attribute with meta.positions
  ├─ Mesh re-rendered
```

---

## 5. Parameter Schema

### `src/plugins/flag-simulation/parameterSchema.ts`

Defines all configurable parameters with:
- Default values
- Min/max ranges
- Labels for UI
- Groups (geometry, resolution, material, constraints, wind)

**Example:**
```typescript
width: {
  type: "number",
  label: "Flag Width",
  min: 0.5,
  max: 20,
  step: 0.5,
  default: 5,
  group: "geometry",
}
```

---

## 6. Complete Call Stack

```
Studio.start()
  └─ bootstrapCore()
    └─ PluginRegistry.registerGenerated()
      └─ PluginRegistry.registerPlugin(FlagSimulationPlugin)
        └─ FlagSimulationPlugin.registerWithServices()
          ├─ createSystems()  ← Creates 7 systems
          ├─ createRenderers() ← Creates the flag
          │   ├─ initializeClothMetadata()
          │   │   ├─ Parse parameters
          │   │   ├─ Generate 77 vertices in grid
          │   │   ├─ Generate constraints
          │   │   └─ Generate colors
          │   └─ new FlagClothRenderer()
          │       ├─ Create BufferGeometry
          │       ├─ Add positions attribute
          │       ├─ Add colors attribute
          │       ├─ Add triangle indices
          │       ├─ Compute normals
          │       ├─ Create material
          │       ├─ Create mesh
          │       └─ Add to scene ✅ FLAG IS VISIBLE
          └─ onSetupComplete()

Studio.frameLoop()
  ├─ Each frame: Systems.execute() updates cloth
  └─ Each frame: FlagRendererUpdateSystem updates mesh vertices
```

---

## Quick Stats

| Item | Value |
|------|-------|
| **Default Vertices** | 11×7 = 77 |
| **Default Triangles** | 10×6×2 = 120 |
| **Pinned Vertices** | 11 (top row) |
| **Free Vertices** | 66 |
| **Structural Constraints** | ~110 |
| **Shear Constraints** | ~90 |
| **Bend Constraints** | ~70 |
| **Total Constraints** | ~270 |

---

## Files Modified / Referenced

```
src/plugins/flag-simulation/
├─ index.ts (main plugin)
├─ parameterSchema.ts (defaults)
├─ FlagControlPanelProvider.ts (UI)
├─ renderers/
│  └─ FlagClothRenderer.ts (mesh creation)
├─ physics/
│  └─ FlagClothPhysicsAdapter.ts (physics state)
├─ services/
│  ├─ ClothConstraintGraph.ts (constraint generation)
│  └─ ColorAssignmentService.ts (colors)
└─ systems/
   ├─ FlagWindSystem.ts
   ├─ FlagForceApplicationSystem.ts
   ├─ FlagConstraintSolverSystem.ts
   ├─ FlagConstraintAdaptationSystem.ts
   ├─ FlagIntegrationSystem.ts
   ├─ FlagMetricsSystem.ts
   └─ FlagRendererUpdateSystem.ts
```
