# Flag Visibility Debugging - Deep Analysis Task

## Problem Statement
- Flag mesh is created successfully and passes all unit tests
- Mesh is confirmed to be in the scene in test environment (mocked Three.js)
- **But**: Flag is NOT visible in browser (real Three.js)

## Root Cause Investigation

### What We Know ✓
1. Cloth metadata is initialized: ✓ (verified in tests)
   - Default dimensions: 5 units wide × 3 units tall
   - Positioned at origin, centered in X
   - Y range: 0 to -1.5

2. Mesh is created: ✓ (verified in tests)
   - Geometry: BufferGeometry with positions, colors, indices
   - Material: MeshPhongMaterial with vertexColors enabled
   - Mesh added to ctx.scene

3. Camera position: [0, 5, 10] looking at origin
   - Should have perfect view of flag at (0, 0, 0)

### What Might Be Wrong ✗

#### Possibility 1: Material System
- FlagClothRenderer creates material directly with `new MeshPhongMaterial()`
- Other plugins use `ctx.materials.create()` → MaterialPolicyManager
- Plugins using MaterialPolicyManager:
  - SolarSystemRenderer: uses `ctx.materials.create({ kind: 'lambert' })`
  - RigidBodyRenderer: uses `ctx.materials.create({ kind: 'lambert' })`
- **Issue**: Maybe directmaterial creation bypasses necessary setup (shader initialization, disposal tracking, etc.)
- **Fix**: Use ctx.materials.create() with proper options

#### Possibility 2: Geometry Not Renderable  
- BufferGeometry created with `new BufferGeometry()`
- Should have positions, colors, indices
- All attributes marked with `needsUpdate = true`
- **Issue**: Maybe attributes need special setup?
- **Fix**: Verify all attributes are properly formatted

#### Possibility 3: Mesh Not Actually in Scene
- Test environment mocks Three.js, so scene.children might be mocked
- Real Three.js might behave differently
- **Issue**: Maybe ctx.scene is different instance than renderer.scene
- **Fix**: Verify scene references are same

#### Possibility 4: Rendering Pipeline
- Frame loop might not be calling renderer.update()
- RenderOrchestrator might not be registering renderer properly
- **Issue**: Renderers might need specific interface implementation
- **Fix**: Implement full IRenderer interface with proper update()

#### Possibility 5: Z-Buffer/Clipping
- Cloth is at Z=0, might be clipped by near plane
- Or occluded by something else
- **Issue**: Z-ordering or clipping plane issue
- **Fix**: Move cloth slightly forward or adjust camera

### Next Steps

1. **Verify material system**
   - Check if ctx.materials is available during createRenderers()
   - Try using ctx.materials.create() for the phong material
   - See if disposal coordination is needed

2. **Verify scene connectivity**
   - Add logging to see if mesh.parent === ctx.scene
   - Check if ctx.scene === renderer.scene

3. **Check RenderOrchestrator registration**
   - Verify renderer's update() method is being called
   - Check if renderer needs to implement IRenderer fully

4. **Test in browser**
   - Check browser console for any JavaScript errors
   - Look at Three.js debug info
   - Try opening Developer Tools and inspecting scene tree

## Console Log Locations
- Plugin createRenderers(): `[FlagSimulationPlugin] createRenderers called`
- Renderer initialization: `[FlagClothRenderer] Initializing geometry...`
- Mesh creation: `[FlagClothRenderer] Mesh created`
- Scene addition: `[FlagClothRenderer] Scene children before/after`
- Mesh bounds: `[FlagClothRenderer] Mesh bounds: {min*, max*}`

## Files to Check/Modify
- `/src/plugins/flag-simulation/renderers/FlagClothRenderer.ts` - Material & geometry creation
- `/src/plugins/flag-simulation/index.ts` - Renderer creation & registration
- `/src/rendering/RenderingContext.ts` - Service availability
- `/src/core/BaseSimulationPlugin.ts` - Renderer registration in autoRegisterRenderers()
