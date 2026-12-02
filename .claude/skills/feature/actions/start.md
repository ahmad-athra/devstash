# Start Action

1. Read `context/current-feature.md` and verify Goals are populated.
2. If empty, stop with: "Run /feature load first"
3. Set Status to "In Progress" in the file.
4. Create and check out the branch, deriving the name from the H1 heading: `feature/{slug}` for a feature (e.g., `feature/add-navbar`), `fix/{slug}` when `## Type` is Fix (e.g., `fix/drawer-glass-home-redirect`).
5. List the goals back to the user, then implement them one by one, following `context/coding-standards.md`.
6. For a fix, keep the change to what the fix needs: reproduce the problem first (or confirm it in the code), fix the cause rather than the symptom, and don't refactor around it.
