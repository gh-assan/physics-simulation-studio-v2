# Wave Equation (2D Surface) Simulation Plugin

Interactive ripples on a 2D grid using a simple damped wave update. Designed to integrate with the Studio ECS + renderer patterns.

## Quick Run

```bash
npm install
npm run dev
# Open http://localhost:5173
```

Or static preview:

```bash
npm run build
npm start
# Open http://127.0.0.1:8080
```

## How to Use (Manual)

1. Start the Studio (`npm run dev`).
2. Select the **Wave Equation (2D Surface)** plugin.
3. Use the control panel:
   - **Runtime**: toggle `Paused`, change `Tick Rate (Hz)`, press `Reset`
   - **Wave**: adjust `Wave Speed` and `Damping`
   - **Impulse**: adjust `Strength` / `Radius`, then press `Pulse`
   - **Grid**: change `Width` / `Height` (recreates the wave entity)

## Parameters (Defaults)

- `tickHz`: 30
- `waveSpeed`: 1.0
- `damping`: 0.02
- `gridWidth`: 64
- `gridHeight`: 64
- `impulseStrength`: 1.0
- `impulseRadius`: 1

## Testing

Run only this plugin’s tests:

```bash
npm test -- --testPathPatterns=src/plugins/waves --verbose
```

## Internal File Map

| Path | Purpose |
|------|---------|
| `index.ts` | plugin entry + control panel provider |
| `rules/WaveEquation2D.ts` | pure stepping + impulse helpers |
| `components/` | `WaveGrid`, `WaveField`, `WaveRuntime` |
| `systems/WaveTickSystem.ts` | fixed-rate stepping |
| `rendering/WavesSurfaceRenderer.ts` | plane mesh height update |
| `__tests__/` | rule + ECS + rendering + plugin tests |
