# Contributing to FINVERSE

1. Follow the 11-phase roadmap in `docs/ROADMAP_110_PRS.md`.
2. Use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`).
3. Keep pure financial math and domain calculations in `src/lib/*` with decimal-safe arithmetic (`decimal.js`).
4. Add unit tests under `tests/unit/` for any new domain helpers, validation schemas, or UI components.
5. Ensure `npm run typecheck`, `npm run lint`, `npm run test:unit`, and `npm run build` pass before opening a PR.
