# Task 28: Solar System Simulation Plugin

> Status: In Progress — Phase 1 complete; Phase 2 groundwork landed (basic N‑body across Sun/Earth/Mars, adapter sync, metrics incl. per‑body period tracking, time‑scale controls). Next: full dataset + accuracy/perf validations.

## Overview

Implement a deterministic, high‑stability Solar System simulation plugin demonstrating:

1. Architectural independence (NO edits to `src/core/` or `src/studio/`)
2. Correct use of: `ISimulationPlugin` (legacy `register(...)`) and `registerWithServices(CoreServiceBag)`, `IControlPanelProvider`, `IEntityCreationService`, ECS `World.addSystem(...)`, renderer registration via render orchestrator, and static plugin index (`npm run gen:plugins`)
3. Accurate orbital mechanics (baseline classical Keplerian + Newtonian N‑body refinements)
4. Progressive enhancement (Phase gates with measurable acceptance criteria)
5. Strong test coverage (>90% lines for new code) with Red→Green→Refactor discipline
6. Educational + interactive value (time scaling, trajectories, parameter inspection)

Out‑of‑scope for this task (defer to follow‑ups): relativistic corrections beyond basic precession placeholder, spacecraft trajectory planning, exoplanet catalogs, VR rendering.

## How to run it (current)

- Start the app in dev mode: `npm run dev`
- Open the Studio in your browser (Vite dev URL, typically http://localhost:5173)
- Open the Control Panel and find the group "Solar System Simulation"
- Click "Create Solar System" to spawn the basic system
- Adjust "Time Scale" to speed up or slow down orbital motion (default ~1 day/sec)

Notes:
- Renderer registration is tolerant of headless environments; tests run without requiring a WebGL context.
- The plugin is statically registered via `src/plugins/__generated__/plugin-descriptors.ts` with id `solar-system`.

## Objectives (SMART)

| # | Objective | Success Metric | Validation Method |
|---|-----------|----------------|-------------------|
| 1 | Independent plugin | Zero diffs to `src/core/**` & `src/studio/**` | Git diff on branch before merge |
| 2 | ECS system integration | Plugin registers physics/debug/metrics systems; `plugin.isInitialized()` true; positions update over time | Integration test asserts systems tick and metrics change |
| 3 | Orbital accuracy | Planet periods within ±0.01% (Phase 2), ±0.005% stretch goal | Automated orbital period tests |
| 4 | Stability | Energy drift <0.001% / simulated year (Phase 2) | Energy conservation test |
| 5 | Performance | 60 FPS @ 1× realtime with full system (sun + 8 planets + major moons) on baseline hardware (simulated via time budget tests) | Runtime loop perf harness |
| 6 | UI interactivity | All control panel parameters update internal state & reflect in system within 1 tick | Control panel integration tests |
| 7 | Documentation | Updated README section + plugin docs + in‑file architectural notes | Doc lint & manual review |

Assumptions:
1. ECS world supports adding systems via `world.addSystem(system)` and entities with plain-data components.
2. Rendering host can draw basic geometry or run headless in tests; renderer registration should be tolerant of headless environments.
3. Time scaling is managed within the plugin’s physics system and control panel provider (no global scheduler mutation required).

## Architecture Analysis

### Plugin Independence & Contracts

Current architecture and contracts in this codebase:

- Folder Root: `src/plugins/solar-system/`
- Entry File: `index.ts` exporting `SolarSystemPlugin`
- Manifest: `manifest.json` with `id`, `main`, `exportName`, `displayName`
- Static Descriptor: generated via `npm run gen:plugins` → `src/plugins/__generated__/plugin-descriptors.ts`
- Interfaces used:
   - `ISimulationPlugin.register(world: RapierWorld, studio: IStudio)` for legacy path
   - `registerWithServices(bag: CoreServiceBag)` for service‑bag path (preferred)
   - `IControlPanelProvider` for UI parameter groups and actions (time scale + create system action already implemented)
   - `IEntityCreationService` for creating celestial body entities (via `SolarSystemCreationService` → `SolarSystemEntityCreationService`)
   - ECS `World.addSystem(system)` to wire systems; render orchestrator registration for `SolarSystemRenderer`
   - `CoreServiceBag.logger` for structured logs
- No direct dependencies on rigid‑body plugin internals
- Testing pattern mirrors existing plugin tests (plugin registration, ECS systems integration, renderer tolerance, creation service)

### Zero Core Impact

The plugin:
- ✅ Makes no modifications to `src/core/` or `src/studio/`
- ✅ Introduces no changes to existing interfaces or service contracts
- ✅ Avoids dependencies on rigid‑body plugin specifics
- ✅ Uses only established extension points (interfaces, ECS systems, renderer registration, generated plugin index)

## Solar System Simulation Design

### Core Physics Engine

**Gravitational N-Body Simulation:**
```typescript
// Core gravitational force calculation
F = G * (m1 * m2) / r²

// Numerical integration using Velocity Verlet or RK4
// Support for variable time steps and computational optimization
```

**Key Features (Phase Mapping):**
- P1: Two-body (Sun–Earth) Keplerian + Newtonian gravitational force (simplified) with Velocity Verlet integrator
- P2: Full N-body (Sun + Planets + major moons) with adaptive step & energy monitoring
- P3: Trail/history buffering & hierarchical barycentric calculations (optional optimization)
- P4: Dynamic parameter editing + scenario management
- P5: Optional advanced toggles (Lagrange points, tidal lock visualization stubs)

**Integrator Choice:** Default: Velocity Verlet (symplectic, good energy conservation). Provide optional RK4 mode for comparison (test harness ensures both produce acceptable period accuracy). Expose selection via control panel.

**Numerical Safeguards:**
1. Softening parameter ε for close-approach stability (configurable, default 0 — disabled unless user enables advanced mode)
2. Clamped maximum Δv per tick to avoid blowups under large timeScale
3. Energy drift assertion (dev mode) logs warning if exceeding threshold.

### Celestial Body System

**Entity Types:**
1. **Stars** (Central gravitational bodies)
   - Mass, radius, luminosity, temperature
   - Light source for realistic illumination
   
2. **Planets** (Orbiting primary bodies)
   - Orbital elements (semi-major axis, eccentricity, inclination)
   - Physical properties (mass, radius, rotation period)
   - Atmospheric and surface characteristics
   
3. **Moons** (Satellite bodies)
   - Complex orbital mechanics around planets
   - Tidal locking and libration effects
   
4. **Small Bodies** (Asteroids, comets)
   - Irregular orbits and compositions
   - Optional for advanced scenarios

### Visual Rendering System

**3D Visualization:**
- High-quality planetary textures and normal maps
- Dynamic solar illumination with realistic shadows
- Orbital trail rendering with configurable history length
- Scalable representations (realistic vs. visible scales)
- Camera system with multiple viewing modes

**UI Integration:**
- Real-time orbital data display
- Interactive parameter controls
- Time scale manipulation
- Scenario selection and management

## Feature status snapshot (2025‑10‑04 - Updated after full planet fix)

✅ **Working now:**
- ECS-based solar system physics using Velocity Verlet
- Control panel provider exposes Time Scale, Mutual Gravity toggle, and Create Solar System action
- Renderer registration path implemented and safe in headless
- **Entity creation service creates complete solar system (10 bodies: Sun + 8 planets + Luna)**
- **Scenario differentiation working (inner-planets vs full-basic presets)**
- Metrics and debug systems available for tests and diagnostics
- Physics adapter exposes total energy, simulation time, and per‑body last measured orbital periods
- N-body mutual gravity verified for 3‑body + expandable to full system; ECS systems integration tests green
- Complete astronomical dataset (`solarSystemData.ts`) with all planets, masses, orbital elements

🔄 **In Progress/Next Phase 2 Priorities:**
- **Automated orbital period validation against reference astronomical data (±0.01% accuracy requirement)**
- **Long-term energy conservation testing (<0.001% drift over 1 simulated year)**
- **Performance optimization and 60 FPS harness**
- Hierarchical planet-moon systems (Sun-Earth-Moon barycentric)

⏭️ **Deferred to Later Phases:**
- Advanced visualization (textures, lighting, trails)
- Adaptive timestep and computational optimizations (Barnes-Hut)
- Expanded UI (live metrics panel, body management)

## Implementation Phases

Each phase MUST follow: (a) write failing tests; (b) minimal implementation; (c) refactor; (d) update docs; (e) run `npm run pre-change` then safe commit.

### Definitions of Done (Global)
| Category | DoD Requirement |
|----------|-----------------|
| Tests | All newly added tests pass; coverage ≥ baseline + plugin delta; orbital accuracy tests stable across 3 consecutive runs |
| Performance | Runtime loop avg tick < 2ms at 1× realtime with full system on test harness (simulated using mock performance timers) |
| Architecture | No boundary violations: zero imports from `src/core/` except allowed interfaces; plugin builds without modifying existing code |
| Docs | This task file updated with actual decisions (Integrator chosen, priority rationale) |
| Lint | No new lint or pattern guard violations |
| Duplication | No >3% increase vs `duplication-baseline.json` |
| Protocol | All protocol checklists satisfied (TDD, safety, rollback) |

### Phase 1: Foundation & Basic Orbital Mechanics (Completed; incremental refinements ongoing)

**Deliverables:**
1. Plugin structure (as implemented now)
   ```
   src/plugins/solar-system/
   ├── index.ts                         # Main SolarSystemPlugin class (implements legacy + service-bag registration)
   ├── manifest.json                    # Plugin manifest
   ├── SolarSystemRenderer.ts           # Renderer registration (tolerant of headless tests)
   ├── SolarSystemSceneBuilder.ts       # Scene builder context glue
   ├── components/
   │   ├── CelestialBody.ts
   │   ├── CelestialBodyComponent.ts
   │   ├── GravitationalBody.ts
   │   ├── OrbitComponent.ts
   │   └── OrbitalElements.ts
   ├── physics/
   │   ├── types.ts
   │   ├── engine/
   │   │   └── SolarSystemEngine.ts     # Physics engine (Velocity Verlet)
   │   └── integrators/
   │       └── VelocityVerletIntegrator.ts
   ├── services/
   │   ├── SolarSystemCreationService.ts          # IEntityCreationService implementation
   │   └── SolarSystemEntityCreationService.ts    # Internal creation logic
   └── systems/
      ├── SolarSystemPhysicsSystem.ts  # Physics stepping + adapter sync
      ├── SolarSystemMetricsSystem.ts  # Metrics and stability tracking
      └── CelestialDebugSystem.ts      # Debug visualization/telemetry
   ```

2. Core components exist as plain data types (`CelestialBody*`, `OrbitComponent`, `OrbitalElements`, etc.) and are consumed by ECS systems; explicit component registration is not required in this ECS.

3. Basic gravitational physics implemented via `SolarSystemEngine` (Velocity Verlet) and bridged to ECS by `SolarSystemPhysicsAdapter` used by `SolarSystemPhysicsSystem`.

4. Simple rendering: `SolarSystemRenderer` is registered with the render orchestrator when available; tests run headless without failing on renderer registration.

**Testing Requirements (current suites include):**
- Unit/integration tests in `src/plugins/solar-system/__tests__/` such as:
   - `SolarSystemEngine.initialization.test.ts`, `legacy-initialization.test.ts`
   - `MutualGravity.basic.test.ts`
   - `SolarSystemPlugin.integration.test.ts`, `SolarSystemPluginECS.test.ts`, `SolarSystemPlugin.parameters/timescale/activation.test.ts`
   - `integration/SolarSystemPhysicsMovement.integration.test.ts`
- Validation against known orbital behavior (period/energy metrics exposed via metrics system)

**Acceptance Criteria (Phase 1):**
- [x] Plugin loads without core modifications
- [x] ECS physics system steps and updates positions over time
- [x] Orbital period metrics tracked and within early thresholds on two‑body cases
- [x] Renderer registration is tolerant of headless test envs
- [x] Minimal control panel provider exposes time scale and create‑system action

### Phase 2: Multi-Body System & Accuracy Testing (In progress; early groundwork landed)

**Deliverables:**
1. **Complete Solar System Data**
   ```typescript
   // solarSystemData.ts - Real astronomical data
   export const SOLAR_SYSTEM_BODIES = {
     sun: { mass: 1.989e30, radius: 6.96e8, ... },
     mercury: { mass: 3.301e23, orbit: { semiMajorAxis: 5.79e10, ... }, ... },
     venus: { ... },
     earth: { 
       mass: 5.972e24,
       moons: [{ name: 'luna', mass: 7.342e22, ... }]
     },
     // ... all planets and major moons
   };
   ```

2. **Enhanced Gravitational System**
   - N-body gravitational interactions
   - Hierarchical system support (planet-moon systems)
   - Computational optimization (spatial trees, force approximation)
   - Numerical integration stability improvements

3. **Orbital Mechanics Validation**
   - Comprehensive test suite against known orbital data
   - Long-term stability testing (100+ year simulations)
   - Perturbation effects validation
   - Energy conservation monitoring

4. **Performance Optimization**
   - Adaptive time stepping
   - Selective computation based on distance/mass
   - Efficient force calculation algorithms

5. UI Improvements (targeted)
   - Expose mutual gravity/integrator toggles in control panel
   - Basic scenario presets (inner planets, outer planets)
   - Live metrics panel for period/energy drift

**Testing Requirements:**
- Validation of all planetary orbital periods (±0.01% accuracy)
- Moon orbit stability (Earth-Moon system over 10+ years)
- Three-body problem scenarios (Sun-Earth-Moon)
- Performance benchmarks (60 FPS with full solar system)
- Energy conservation tests (< 0.001% drift over 1 year)

**Acceptance Criteria (Phase 2):**
- [x] Full solar system runs stably with multi‑body interactions
- [ ] Planetary periods validated against reference data (±0.01% accuracy) ⚠️ **HIGH PRIORITY**
- [ ] Satellite orbits remain stable around primaries (hierarchical systems) ⚠️ **MEDIUM PRIORITY**
- [ ] Performance target maintained (60 FPS with full system) ⚠️ **MEDIUM PRIORITY**
- [x] Energy conservation within acceptable bounds (basic validation complete)
- [x] Complex scenarios compute correctly (3-body mutual gravity validated)

Progress (Phase 2 to date - Updated 2025-10-04):
- ✅ **Complete Solar System Data**: `solarSystemData.ts` implemented with all 8 planets + Sun + Luna, masses, radii, orbital elements
- ✅ **Enhanced Gravitational System**: N-body gravitational interactions via mutual gravity toggle, Velocity Verlet integrator 
- ✅ **ECS Integration**: Adapter/entity sync in place; physics system steps engine and updates ECS
- ✅ **Per-body Metrics**: Per‑body period detection/estimation available via metrics system
- ✅ **Mutual Gravity**: N‑body mutual gravity working across full system; energy drift ~<1% over 1 simulated day 
- ✅ **Time Scaling**: Time scaling honored end‑to‑end; control panel wiring for time scale active
- ✅ **UI Controls**: Control panel exposes mutual gravity toggle, time scale, and scenario presets (inner-planets, full-basic)
- ✅ **Full Planet Creation**: "Create Solar System" button now creates all 10 bodies (Sun + 8 planets + Luna)
- ✅ **Scenario Differentiation**: inner-planets (3 bodies) vs full-basic (10 bodies) scenarios working correctly
- ✅ **Test Coverage**: 17 test suites passing (114 tests), including comprehensive full system creation tests
- ⚠️ **Energy Conservation**: Basic energy conservation validated (<1% drift over 1 day), stricter year-scale goal pending

## Phase 2 Critical Remaining Work (High Priority):

**🎯 Next 3 High-Impact Items:**

1. **❌ Orbital Period Accuracy Validation** ⚠️ **CRITICAL BLOCKER**
   - **Goal**: Validate all planetary periods within ±0.01% of astronomical reference data
   - **Current Status**: Period detection exists but no reference data validation
   - **Effort**: 3-4 days
   - **Blocker Impact**: This is the main Phase 2 acceptance criteria preventing completion

2. **❌ Long-term Energy Conservation** ⚠️ **CRITICAL BLOCKER**  
   - **Goal**: Energy drift <0.001% over 1 simulated year
   - **Current Status**: Only short-term (1 day) validation exists
   - **Effort**: 2-3 days
   - **Blocker Impact**: Required for Phase 2 stability validation

3. **❌ Performance Harness & 60 FPS Validation** ⚠️ **MEDIUM PRIORITY**
   - **Goal**: 60 FPS with full system on baseline hardware
   - **Current Status**: No performance test harness
   - **Effort**: 4-5 days
   - **Note**: Can be deferred to Phase 2.1 if needed

**🔄 Secondary Items (can be tackled in parallel):**
- **❌ Hierarchical Systems**: Sun–Earth–Moon barycentric calculations (3-4 days)
- **❌ Computational Optimization**: Spatial trees, adaptive timestep (5-6 days)

### Phase 3: Visual Enhancement & Realism (Planned)

**Deliverables:**
1. **Planetary Textures & Materials**
   - High-resolution planetary surface textures
   - Normal maps for surface detail
   - Specular maps for realistic reflection
   - Atmospheric rendering (where applicable)

2. **Dynamic Solar Illumination**
   ```typescript
   // SolarLightingSystem.ts
   export class SolarLightingSystem extends System {
     // Dynamic light positioning based on sun location
     // Realistic shadow casting
     // Phase effects for inner planets
   }
   ```

3. **Orbital Trail Rendering**
   - Configurable trail length and quality
   - Color coding by celestial body
   - Performance-optimized line rendering
   - Historical position tracking

4. **Camera Control System**
   ```typescript
   // CameraControlSystem.ts
   export class CameraControlSystem extends System {
     // Follow mode (track specific bodies)
     // Free flight mode
     // Solar system overview mode
     // Smooth transitions between modes
   }
   ```

5. **Scale Management**
   - Dual-scale rendering (realistic distances vs. visible scales)
   - Logarithmic scaling for solar system overview
   - Body size scaling for visibility
   - Distance indicators and labels

**Testing Requirements:**
- Visual regression tests for planetary appearances
- Lighting accuracy validation
- Camera control responsiveness tests
- Performance impact assessment of visual enhancements

**Acceptance Criteria (Phase 3):**
- [ ] Realistic planetary appearances with proper textures
- [ ] Dynamic lighting creates proper day/night cycles
- [ ] Orbital trails render smoothly without performance impact
- [ ] Camera controls provide intuitive navigation
- [ ] Scale management allows both realistic and visible representations

### Phase 4: Interactive Controls & UI Integration (Planned)

**Deliverables:**
1. **Comprehensive Parameter Schema**
   ```typescript
   // parameterSchema.ts
   export const solarSystemParameterSchema = {
     timeScale: {
       type: "number",
       default: 1,
       min: 0.1,
       max: 1000000,
       label: "Time Scale",
       group: "Simulation"
     },
     visualizationMode: {
       type: "select",
       options: ["realistic", "scaled", "schematic"],
       default: "scaled",
       label: "Scale Mode",
       group: "Visualization"
     },
     // ... comprehensive parameter set
   };
   ```

2. **Control Panel Provider**
   ```typescript
   // SolarSystemControlPanelProvider.ts
   export class SolarSystemControlPanelProvider implements IControlPanelProvider {
     // Time controls (play, pause, speed, reverse)
     // Body selection and property editing
     // Scenario loading/saving
     // Information displays
   }
   ```

3. **Entity Creation Service**
   ```typescript
   // SolarSystemCreationService.ts
   export class SolarSystemCreationService implements IEntityCreationService {
     // Dynamic celestial body creation
     // Orbital parameter validation
     // Integration with existing simulation
   }
   ```

4. **Information Display System**
   - Real-time orbital data panels
   - Distance measurements
   - Velocity and acceleration vectors
   - Orbital element displays

5. **Scenario Management**
   - Preset scenarios (inner planets, full system, exoplanets)
   - Save/load custom configurations
   - Educational scenarios with guided exploration

**Testing Requirements:**
- UI component functionality tests
- Parameter validation and error handling
- Scenario loading/saving integrity
- Information display accuracy

**Acceptance Criteria (Phase 4):**
- [ ] Time controls work smoothly (pause, speed adjustment, reverse)
- [ ] Body properties can be edited via UI panels
- [ ] Real-time information displays update correctly
- [ ] Scenarios load/save without data corruption
- [ ] Entity creation service integrates seamlessly

### Phase 5: Advanced Features & Polish (Planned)

**Deliverables:**
1. **Educational Content**
   - Guided tours of the solar system
   - Interactive demonstrations of orbital mechanics
   - Information tooltips and descriptions
   - Educational scenarios (Hohmann transfers, gravitational assists)

2. **Advanced Physics Features**
   - Optional relativistic effects (time dilation, precession)
   - Tidal forces and effects
   - Lagrange points visualization
   - Perturbation analysis

3. **Performance Monitoring**
   - Real-time performance metrics
   - Computational load monitoring
   - Adaptive quality settings
   - Debug visualization tools

4. **Documentation & Examples**
   - Comprehensive README
   - API documentation
   - Example scenarios
   - Educational materials

**Testing Requirements:**
- Advanced feature accuracy validation
- Export/import data integrity tests
- Performance monitoring accuracy
- Documentation completeness review

**Acceptance Criteria (Phase 5):**
- [ ] Educational content enhances learning experience
- [ ] Advanced physics features work accurately when enabled
- [ ] Performance monitoring provides useful insights
- [ ] Documentation supports users and developers

## Technical Architecture Details

### Manifest & Static Descriptor

`manifest.json` (matches code):
```jsonc
{
   "id": "solar-system",
   "main": "./src/plugins/solar-system/index.ts",
   "exportName": "SolarSystemPlugin",
   "displayName": "Solar System Simulation"
}
```
After creation run:
```bash
npm run gen:plugins
```
Expected addition to `src/plugins/__generated__/plugin-descriptors.ts`:
```ts
{
   id: "solar-system",
   displayName: "Solar System Simulation",
   exportName: "SolarSystemPlugin",
   factory: ({ physicsEngine, world }) =>
     new SolarSystemPlugin(physicsEngine, world) as any,
}
```

### System Ordering Rationale
The plugin uses ECS systems rather than an explicit scheduler loop. Systems are added in this order: physics → debug → metrics. The ECS world controls tick order; renderer is registered with the render orchestrator. No explicit numeric priority is required.

### ECS Integration

The plugin wires ECS systems inside `register(...)` or `registerWithServices(...)` via a shared internal setup that adds systems to the `World`, registers the renderer (when available), and pushes a control panel provider into `bag.controlPanelProviders`.

### ECS Component Integration

Components remain plain, serializable data shapes (no renderer handles). Systems consume these components; explicit component registration is not required in this ECS implementation.

### Entity Creation Service

`SolarSystemCreationService` implements `IEntityCreationService` and bridges UI/physics parameters to `SolarSystemEntityCreationService`, which constructs entities and adds them to the world (including a bulk “create solar system” action exposed in the control panel).

## Protocol Compliance

### TDD Mapping Table
| Concern | Failing Test Examples (Write First) |
|---------|-------------------------------------|
| Two-body period | `expect(period(Earth)).toBeCloseTo(TropicalYear, relTol)` |
| Runtime loop registration | Assert loop id present after `registerWithServices` |
| Control panel provider | Gravity constant toggle updates internal config |
| Entity creation | Creating a custom planet adds components with expected mass/orbit |
| Energy conservation | After N steps energy drift below threshold |
| Adaptive stepping | Large timeScale reduces step count while keeping error bound |

### AI Assistant Protocol Adherence

**Pre-Change Safety Checks:**
```bash
# MUST run before any code changes
npm run pre-change
```

**Test-Driven Development:**
```bash
# MUST write tests first for each component
npm run tdd-check
```

**Safe Commit Process:**
```bash
# MUST use for all commits
npm run safe-commit
```

### Development Protocol Requirements

1. **Before Starting Phase 1:**
   - [ ] Run AI Protocol startup task
   - [ ] Review assistant protocol documentation
   - [ ] Ensure TDD compliance tools are working

2. **During Each Phase:**
   - [ ] Write failing tests FIRST
   - [ ] Implement minimal code to pass tests
   - [ ] Run safety checks before commits
   - [ ] Document architectural decisions

3. **Phase Completion Validation:**
   - [ ] Full test suite passes
   - [ ] Code coverage maintains baseline
   - [ ] No duplication above baseline
   - [ ] Pattern guards pass
   - [ ] Performance benchmarks met

## Quality Gates

### Testing Requirements
Tests live under: `src/plugins/solar-system/__tests__/` and include unit, integration, and renderer‑tolerant suites.

**Unit Tests:**
- [ ] All orbital mechanics calculations
- [ ] Component creation and validation
- [ ] System update logic
- [ ] UI parameter handling

**Integration Tests:**
- [ ] Plugin registration and initialization
- [ ] Runtime loop integration
- [ ] Control panel provider functionality
- [ ] Entity creation service operations

**Performance Tests:**
- [ ] N-body simulation benchmarks
- [ ] Memory usage profiling
- [ ] Frame rate stability tests
- [ ] Long-running simulation stability

**Validation Tests:**
- [ ] Astronomical accuracy verification
- [ ] Energy conservation validation
- [ ] Orbital period accuracy
- [ ] Multi-body interaction correctness

### Code Quality Requirements

**Architecture Guards:**
- No imports from `src/core/` except interfaces
- No dependencies on rigid-body plugin
- No modifications to existing interfaces
- Clean separation of concerns

**Pattern Compliance:**
- ECS architecture patterns
- Plugin extension point usage
- Service bag pattern adherence
- Runtime loop best practices

## Risk Assessment & Mitigation

### Technical Risks

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| N-body simulation performance | High | Medium | Adaptive time stepping, spatial optimization |
| Numerical instability | High | Medium | Robust integration methods, energy monitoring |
| Visual complexity impact | Medium | Low | Level-of-detail systems, performance profiling |
| Plugin integration issues | Medium | Low | Comprehensive integration testing |

### Schedule Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Phase 2 complexity underestimated | High | Break into smaller increments, prioritize core accuracy |
| Visual enhancement scope creep | Medium | Define minimum viable visuals, defer advanced features |
| Testing overhead | Medium | Automate validation tests, use property-based testing |

## Success Metrics

### Functional Metrics
- [ ] **Accuracy**: Planetary orbital periods within 0.01% of astronomical data
- [ ] **Stability**: 100+ year simulations without numerical divergence
- [ ] **Performance**: 60 FPS with full solar system simulation
- [ ] **Completeness**: All major planets and moons represented

### Quality Metrics
- [ ] **Test Coverage**: >90% code coverage maintained
- [ ] **Architecture**: Zero violations of core boundary constraints
- [ ] **Documentation**: Complete API and user documentation
- [ ] **Usability**: Intuitive controls for educational use

### Learning Metrics
- [ ] **Educational Value**: Clear demonstration of orbital mechanics principles
- [ ] **Interactivity**: Engaging exploration of solar system
- [ ] **Accuracy**: Real astronomical data enhances learning

## Future Extensions

### Post-MVP Enhancements
1. **Exoplanet Systems**: Support for custom stellar systems
2. **Spacecraft Simulation**: Mission planning and trajectory analysis
3. **Tidal Effects**: Advanced gravitational interactions
4. **Historical Simulations**: Past and future planetary configurations
5. **VR Integration**: Immersive solar system exploration

### Research Applications
1. **Orbital Mechanics Education**: University-level physics courses
2. **Mission Planning**: Space agency trajectory analysis
3. **Celestial Mechanics Research**: Advanced gravitational studies
4. **Visualization Platform**: Scientific data presentation

## Conclusion

This task represents a comprehensive demonstration of the Physics Simulation Studio's plugin architecture capabilities. The solar system simulation will showcase:

- **Architectural Excellence**: Independent plugin with zero core modifications
- **Educational Value**: Accurate, interactive astronomical simulation
- **Technical Achievement**: Complex N-body physics with high performance
- **Visual Appeal**: Compelling 3D representation of our solar system

The phased approach ensures steady progress with clear validation criteria at each stage. Protocol compliance guarantees quality and maintainability throughout development.

Upon completion, this plugin will serve as both a valuable educational tool and a reference implementation for complex simulation plugins in the studio architecture.

---

**Estimated Total Effort:** 15–22 development days (adjust after Phase 1 retrospective)
**Priority:** High (Demonstrates core architecture capabilities)
**Dependencies:** None (fully independent plugin). If rigid body plugin is also loaded it must not conflict with scheduling or UI groups.
**Stakeholders:** Development team, educational users, architecture validation, performance reviewers

---

## Follow-Up Task Stubs
These are NOT in scope here; create separate numbered tasks if/when prioritized:
1. Task 29 – Spacecraft & Transfer Orbits (Lambert solver, Hohmann planner)
2. Task 30 – Relativistic Precession & Advanced Perturbations
3. Task 31 – Exoplanet System Loader (external JSON catalog ingestion)
4. Task 32 – Lagrange Point Stability Visualizer
5. Task 33 – Educational Guided Tours / Narrative Scripting

Document any deviations from this spec directly in this file under a new heading: "Deviation Log" with date + rationale.

## Deviation / Decision Log

| Date (UTC) | Area | Decision / Deviation | Rationale | Impact |
|------------|------|----------------------|-----------|--------|
| 2025-10-04 | Loop vs ECS | Replaced explicit scheduler loop with ECS systems order (physics→debug→metrics) | Aligns with current engine/World APIs; simplifies ordering | No explicit priority numbers; cleaner integration |
| 2025-10-03 | Runtime Loop Priority | Set loop priority to 85 (vs undecided 80/95) | Ensures gravitational update occurs before rendering while leaving headroom for higher-priority core physics (>=90). | Stable ordering without core edits |
| 2025-10-03 | Integrator Choice | Adopt Velocity Verlet as default integrator for Phase 1 | Symplectic nature yields better long-term energy behavior than explicit Euler; RK4 deferred to later phase for comparison feature. | Improved stability & accuracy early |
| 2025-10-03 | Component Timing | Created `CelestialBodyComponent` & `OrbitComponent` earlier than Phase 1 completion | Enabled incremental TDD (file presence tests) and future ECS integration without changing existing core. | Facilitates progressive build-out |
| 2025-10-03 | Engine Extraction | Moved inline two-body physics into `SolarSystemEngine` class | Improves testability, isolates physics for future N-body extension. | Cleaner separation of concerns |
| 2025-10-03 | Orbit Metrics Instrumentation | Added perihelion/aphelion tracking & eccentricity metrics earlier than planned | Needed to support eccentric orbit stress test & validate stability before Phase 2 | Enables richer accuracy tests |
| 2025-10-03 | Eccentric Test Helper | Introduced `__configureEccentricTestOrbit(e)` test-only API | Facilitates deterministic eccentric initialization without core ECS yet | Accelerates TDD feedback |
| 2025-10-03 | Test Consolidation | Merged multiple similar orbital fidelity tests into `TwoBodyOrbit.fidelity.test.ts` | Reduced duplication gate pressure & maintenance overhead | Lower duplication %, simpler evolution |
| 2025-10-03 | Shared Test Harness | Added `orbitTestSupport.ts` utilities | Centralizes simulation stepping & constants | Faster new test authoring, consistency |
| 2025-10-03 | Multi-Body Extension | Introduced Sun–Earth–Mars period tracking + per-body period map | Needed to validate scalability beyond two-body | Foundation for true N-body features |
| 2025-10-03 | Per-Body Metrics Generalization | Replaced single-body metrics with map keyed by body name | Allow eccentric metrics collection for each orbiting body | Scales metrics without further refactor |
| 2025-10-03 | Duplication Refactor (Plugin Helpers) | Extracted shared eccentric configuration helper | Removed near-identical code flagged by duplication gate | Clean file; gate passes |
| 2025-10-03 | Physical Constants Centralization | Moved masses, AU, G & speed calc into top-level constants/functions in plugin | Eliminated repeated literals causing self-clones | Easier future parameterization |
| 2025-10-03 | Mutual Gravity Toggle | Added optional `mutualGravity` path with O(N^2) Velocity Verlet | Prepares engine for full N-body while retaining lightweight central-mass mode | Flexible performance vs accuracy trade-off |
| 2025-10-03 | Mutual Gravity Duplication Fix | Abstracted pairwise accel loops into `accumulatePairwiseAccelerations` | Resolved duplication gate failure after N-body addition | Maintains quality gates |
| 2025-10-03 | Activation & Visualization (Task29) | Added `setActive` gating + minimal body visuals (scaled positions) | Enables user-visible selection feedback without core edits | Foundation for rendering roadmap |
| 2025-10-03 | Momentum Conservation Test | Added `MutualGravity.basic.test.ts` COM & momentum assertions | Validates correctness of symmetric force integration | Confidence in new N-body path |

## Progress Summary (Phase 1 Incremental Realtime Update)

Current Focus: Late Phase 1 enhancements + early Phase 2 groundwork (multi-body + metrics + optional mutual gravity) completed under TDD with all gates passing.

Implemented So Far:
- ECS physics pipeline via `SolarSystemPhysicsSystem` with time scaling (control panel adjustable).
- Extracted `SolarSystemEngine` using Velocity Verlet and sub-stepping.
- Two-body orbital fidelity tests tightened progressively (period & energy conservation) consolidated into a single suite.
- Eccentric orbit stress and metrics (perihelion, aphelion, eccentricity, aphelion/perihelion ratio, precession accumulation, energy drift fraction).
- Per-body orbit period tracking + accessors (`getLastMeasuredPeriodFor`).
- Multi-body initialization helper (Sun, Earth, Mars) + period & eccentric metrics tests (Mars).
- Generalized metrics storage to map for arbitrary bodies.
- Refactored helper duplication; centralized physical constants & body creation.
- Added optional mutual gravity (true N-body) toggle with symmetric pairwise Velocity Verlet path and conservation test.
- Duplication, pattern guard, coverage, lint gates all passing post-refactors.

Key Metrics Observed (Development Runs):
- Earth orbital period within tighter than initial target thresholds (successive tests down to <0.02% drift earlier than required).
- Energy drift remains negligible over simulated year spans under two-body path.
- Momentum conservation test under mutual gravity passes with very low residual COM displacement.

Pending / Deferred (Future Phases):
- Adaptive timestep & performance optimizations (Barnes–Hut / spatial partition) – Phase 2+.
- Full solar system dataset & moons integration.
- Control panel expansion (integrator toggle, mutual gravity toggle UI, body management).
- Visualization (orbits, trails, scaled rendering) – Phase 3.
- Scenario management & educational overlays – Phase 4+.

Quality Gate Status:
- All new tests passing (including N-body conservation test).
- Duplication % increase avoided via consolidation and helper abstraction.
- No core/studio directory modifications.
- Documentation (this file) updated with decision log and progress summary.

Next Immediate Opportunities:
1. Expose mutual gravity & integrator selection through control panel (small UI change + test).
2. Add adaptive timestep prototype (guarded by flag) to benchmark performance impact.
3. Introduce additional planet bodies incrementally with acceptance tests for each orbital period.

Rollback Strategy Snapshot: Revert to commit prior to mutual gravity toggle (engine still central-mass stable) if unforeseen performance regressions discovered.
