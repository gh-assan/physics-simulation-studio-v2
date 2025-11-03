# Color Determinism Contract

## Purpose
Guarantee stable color assignment for entity / object IDs across sessions, creation order permutations, and migrations from `GraphicsManager` to `RenderingContext` services.

## Algorithm
```
let hash = 0;
for (let i = 0; i < id.length; i++) {
  hash = (hash * 31 + id.charCodeAt(i)) >>> 0; // unsigned 32-bit
}
const index = hash % PALETTE.length;
return PALETTE[index];
```

- Time complexity: O(n) over id length; typical IDs are short (< 40 chars)
- Collision handling: palette intentionally small (8 base hues); collisions acceptable because identical IDs map identically; different IDs may map to same hue but are still stable.

## Palette
Current palette (8 base hues):
```
[#ff5733, #33c1ff, #ff33a8, #33ff57, #ffc133, #8e33ff, #33fff2, #ff8333]
```

Guidelines for expansion without breaking determinism:
1. Do NOT change the hash algorithm.
2. To extend distinct visible variations, introduce shade matrix (e.g. lighten/darken steps) driven by secondary deterministic function: `shadeIndex = (hash >>> 3) % SHADES.length`.
3. Keep base array order stable; append new colors only.
4. Add tests for: same ID -> same base color, palette coverage, shade stability.

## Migration Safeguards
- A test named `GraphicsManager.color-determinism.test.ts` MUST remain until Phase 6G removal.
- New policy file `DeterministicPalettePolicy` ensures parity with old behavior.
- All services using colors must go through the policy.

## Edge Cases
- Empty ID: returns palette[0]; test ensures stability.
- Undefined / null ID: treat as empty string.
- Very long ID: hashing remains performant (<0.1ms typical).
- Non-ASCII: charCodeAt still deterministic; consider UTF-8 normalization if internationalization added later.

## Future Considerations
- If >8 unique categories needed visually, prefer outline/halo variation to avoid altering base hues.
- Document any future palette append in CHANGELOG with reasoning.

## Test Requirements
| Test | Purpose |
|------|---------|
| same-id-same-color | Guard against accidental randomness |
| creation-order-independence | Ensure insertion order doesn't affect mapping |
| palette-coverage | Validate color diversity across representative IDs |
| hash-stability | Ensure algorithm unchanged |
| shade-matrix-stability (future) | Guard extended palette logic |

## Rollback Plan
If a regression is detected:
1. Revert palette file or policy change.
2. Re-run determinism test suite.
3. Tag rollback commit `phase-6-color-determinism-rollback`.
