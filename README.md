# Physics Simulation Studio V2

An experimental playground for building physics (and non-physics) simulations as plugins, with a strong focus on clean architecture, determinism, and enforced development discipline.

This repo exists for a very specific reason: to prove (or falsify) a workflow where an agentic coding tool can take a simulation idea from “plan” → “implemented” → “integrated into the studio” in one shot, without the codebase drifting into an unmaintainable state.

## Why this project exists

A few months ago, I wrote a document titled **“Reflection on agentic coding tools”**. In it, I described how the original Physics Simulation Studio (V1) reached a point where even simple refactoring became painful. I learned a lot from that project—and made many mistakes.

At the same time, coding agents kept improving. So the question became:

Can we start again (V2), apply the learnings from V1, and build a studio where adding a brand-new simulation is straightforward—and repeatable?

The end goal for this experiment is:

- Create a new 3D simulation.
- Integrate it into the studio.
- Do it in one continuous run, without “manual rescue refactors”.

To explore that, I asked Copilot to propose an improved V2 system design (to avoid the V1 traps), captured it in [docs/PROJECT_V2_BLUEPRINT.md](docs/PROJECT_V2_BLUEPRINT.md), and used it to kick off this repo.

## Screenshot

![Physics Simulation Studio V2 screenshot](docs/assets/screenshot.png)

## What changed recently (and why it matters)

I initially spent about two weeks trying to build a new 3D simulation in V2. It started well, but then the usual “agentic coding” issues showed up: design drift, brittle integration, and tool friction. I paused the effort for weeks, assuming the challenge was still too hard for LLMs.

Then new models landed with a lot of hype. I tried them—better, but not enough.

Finally, I tried GPT-5.2 and it cracked the workflow: I was able to create and integrate two simulations back-to-back.

If you’re curious, try building your favorite simulation and submit a PR.

## How I drove the agent (the two prompts)

The workflow that consistently worked was:

1) Planning prompt (with the simulation creation guide open in context):

> would you now plan creation game of life sim, please create new task in tasks folder with all steps needed, make it trackable

2) Execution prompt:

> ok, start impl and always follow the protocols and update the progress in the task

Because this repo enforces TDD, the agent naturally converged on small, verifiable steps: write a failing test, implement minimally, run tests, repeat. After dozens of tool calls (and expanding the approved command list), the simulation landed cleanly and was integrated.

## What to look at (if you care about the mechanics)

If you’re interested in the “agentic coding” side of this repo, start here:

- Protocols and safety gates in [docs/protocols](docs/protocols)
- Scripts that enforce behavior in [scripts](scripts)
- The pre-commit / pre-change flow defined in [package.json](package.json)

The main idea: if we want reliable output from an agent, we should enforce the desired behavior through scripts and tests—not polite instructions.

What’s enforced here (non-exhaustive):

- **TDD-first**: start with a failing test to keep steps small and focused
- **Duplicate detection**: avoid copy/paste growth (including in tests)
- **Architecture tests**: enforce boundaries so the design doesn’t drift
- **Linting + auto-fix**: keep the codebase clean by default
- **Review artifacts**: the agent should review its own code before commit

Even with strong enforcement, agents can sometimes “escape” or try shortcuts. The gates help, but you still need to review planning documents carefully and keep the solution simple.

## Notes (hard-earned)

- Agents sometimes try to “cheat” by weakening the rules (e.g., arguing that test duplication is acceptable). Treat the rules as code: enforce them.
- Planning docs matter. If the plan is wrong or overly complex, implementation will be wrong or overly complex.
- Simpler solutions usually exist. For critical pieces, I often asked a second model to critique the plan and propose a simpler approach.
- Fast feedback loops matter. Keep core checks fast; move slow tests behind flags or run them less frequently.
- Watch context bloat. Agents generate lots of text—prefer compact writing and keep long analysis out of the chat.

Techniques that helped reduce context size:

- Ask the agent to write compact, short paragraphs.
- Ask the agent to write analysis into a file (review it, clean it, then start a fresh chat).
- Code to interfaces so the agent mostly reads contracts instead of chasing implementations.
- Keep documentation up to date so the agent can follow docs instead of spelunking code.
- Keep the tool list small: enable only what you need.

## 🏗️ Architecture

The architecture in this repo evolves quickly, so the README intentionally stays high-level.

Source of truth:

- Implemented architecture overview: [docs/architecture/current-architecture.md](docs/architecture/current-architecture.md)
- Original design blueprint (what we aimed for): [docs/PROJECT_V2_BLUEPRINT.md](docs/PROJECT_V2_BLUEPRINT.md)

At a glance:

- Frontend-only TypeScript studio
- ECS-based runtime with plugin-based simulations
- Rendering is organized around a `RenderingContext` composed of focused services
- Centralized orchestration (frame loop, rendering orchestration, event bus) to avoid “logic scattered everywhere”

## Creating a new simulation (plugin)

The authoritative guide lives here:

- [docs/guides/creating-new-simulation.md](docs/guides/creating-new-simulation.md)

After adding a plugin folder under `src/plugins/`, regenerate the static plugin index:

```bash
npm run gen:plugins
```

---

## Development

### Linting & Formatting Migration
The project has fully migrated to **Biome** for TypeScript/JavaScript linting and formatting. The previous ESLint + GTS stack has been removed. Use:
```bash
npm run lint         # biome + css lint (non-writing)
npm run quality:fix  # biome write (auto-fix) + formatting
```
Stylelint remains for CSS.

### Test Logs
To show logs while running tests:
```bash
SHOW_TEST_LOGS=1 npm test
```

### Safety & Protocol
Follow the assistant protocol documents in `docs/protocols/` for TDD, safety checks, and change control.

Key scripts:
```bash
npm run gen:plugins   # Generate static plugin index
npm run test          # Run tests
npm run safety-check  # Full pipeline (biome check, structural gates, build, single test run w/ coverage, coverage guard)
npm run quality:fast  # Fast non-blocking biome scan + pattern + unused + duplication gates (no build/tests)
npm run quality:fix   # Auto-format & fix using biome (and CSS lint fix if configured)
npm run test:coverage # Single canonical coverage-producing test run
npm run pre-change    # Lightweight pre-change checklist (use PRE_CHANGE_RUN_TESTS=1 / PRE_CHANGE_RUN_BUILD=1 for extras)
```

Environment toggles (for `pre-change`):
```bash
PRE_CHANGE_RUN_TESTS=1 npm run pre-change   # Include baseline tests
PRE_CHANGE_RUN_BUILD=1 npm run pre-change   # Include build
```

## Generated Files
`src/plugins/__generated__/plugin-descriptors.ts` is source-controlled but must not be edited manually. The CI/build process should fail if manual edits cause divergence from regenerated output.

## Removed Legacy Code
The following were removed as part of the static pivot and should not reappear:
- Manifest loaders (browser/node)
- Manifest interfaces
- `autoRegisterPlugins` dynamic path
- Fallback rigid-body dynamic import

Reintroduction would require a new design task and is not supported inline.

## Contributing

- Follow the protocol docs in [docs/protocols](docs/protocols)
- Use the safety scripts: `npm run pre-change`, `npm test`, `npm run safety-check`
- For new simulations, follow [docs/guides/creating-new-simulation.md](docs/guides/creating-new-simulation.md)
