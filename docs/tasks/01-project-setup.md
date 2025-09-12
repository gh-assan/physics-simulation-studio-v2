# Phase 1: Project Setup & Configuration

This phase focuses on establishing the foundational structure and configuration of the project according to the blueprint.

- [x] Create the recommended directory structure:
  - `src/core`
  - `src/studio`
  - `src/plugins`
  - `src/interfaces`
  - `test/core`
  - `test/plugins`
  - `test/mocks`
- [x] Configure `tsconfig.json`:
  - [x] Set up path aliases (`@core/*`, `@plugins/*`, etc.).
  - [x] Ensure the `include` property covers all `src` and `test` files.
- [x] Configure `vite.config.ts`:
  - [x] Add configuration to resolve the same path aliases used in `tsconfig.json`.
- [x] Configure `jest.config.js`:
  - [x] Add `transformIgnorePatterns` to correctly handle ES modules from `three` and other libraries.
  - [x] Set up mocks for static assets.
- [x] Populate `package.json` with scripts:
  - [x] `test`: `jest`
  - [x] `build`: `tsc`
  - [x] `dev`: `vite`
  - [x] `lint`: `gts lint`
  - [x] `format`: `gts fix`
  - [x] `safety-check`: `npm run lint && npm run build && npm test`
  - [x] `pre-change`: `npm run safety-check`
