# Phase 7: Engineering Protocols & Automation

This phase focuses on enforcing the development protocols through automation.

- [ ] **Git Hooks:**
  - [ ] Create a `pre-commit` hook script.
  - [ ] The script should run `npm run format` and `npm run lint`.
  - [ ] Ensure the hook prevents commits if linting fails.

- [ ] **Continuous Integration (CI):**
  - [ ] Create the `.github/workflows/ci.yml` file.
  - [ ] Configure the CI pipeline to trigger on pull requests.
  - [ ] The pipeline should execute the `npm run safety-check` command.
  - [ ] Ensure the CI blocks merging if any step in the safety check fails.
