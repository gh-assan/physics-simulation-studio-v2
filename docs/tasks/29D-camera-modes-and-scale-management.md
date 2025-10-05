# Task 29D – Camera Modes and Scale Management (Plugin-Only)

Objective
- Provide follow, overview, and free camera modes with smooth transitions and visible/log/realistic scaling toggles.

Scope
- Use `getCamera()` and `getCameraControls()`; adjust mesh scales via `getMesh()`.

Constraints
- Pattern guard; headless-safe. No core modifications.

Plan (no implementation here)
- Follow mode: ease camera position/target to a trailing offset of the target mesh.
- Overview mode: compute bounding sphere of visible meshes; position camera accordingly.
- Scale modes: apply per-body scale via mesh.scale; document example values and ratios.

Checklists
- Analysis: easing curve/duration; framing algorithm; UI bindings.
- Tests: mode switch timings and idempotence; scale ratios per mode; controls interplay.

Acceptance criteria
- Transitions < 2s and reproducible; meshes scale deterministically by mode.
- Free mode retains user control; follow mode feels stable.

Risks & mitigations
- Disorienting transitions → easing and clamping; provide quick mode reset.

Metrics
- Transition duration distribution; user interaction conflict reports.

Links
- See master analysis: `29-rendering-system-gap-analysis.md` Phase D & Operational contracts.
