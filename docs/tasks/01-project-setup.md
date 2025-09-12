# Phase 1: Project Setup & Configuration

This phase focuses on establishing the foundational structure and configuration of the project according to the blueprint.

- [ ] Create the recommended directory structure:
  - `src/core`
  - `src/studio`
  - `src/plugins`
  - `src/interfaces`
  - `test/core`
  - `test/plugins`
  - `test/mocks`
- [ ] Configure `tsconfig.json`:
  - [ ] Set up path aliases (`@core/*`, `@plugins/*`, etc.).
  - [ ] Ensure the `include` property covers all `src` and `test` files.
- [ ] Configure `vite.config.ts`:
  - [ ] Add configuration to resolve the same path aliases used in `tsconfig.json`.
- [ ] Configure `jest.config.js`:
  - [ ] Add `transformIgnorePatterns` to correctly handle ES modules from `three` and other libraries.
  - [ ] Set up mocks for static assets.
- [ ] Populate `package.json` with scripts:
  - [ ] `test`: `jest`
  - [ ] `build`: `vite build`
  - [ ] `dev`: `vite`
  - [ ] `lint`: `gts lint`
  - [ ] `format`: `gts fix`
  - [ ] `safety-check`: `npm run lint && npm run build && npm run test`
  - [ ] `pre-change`: `npm run safety-check`
