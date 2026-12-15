---
name: vibe-code
description: >-
  Toggle vibe code mode. `/vibe-code` enters a state where only implementation
  is done: tests are not created or updated, but lint and type checks still run.
  `/vibe-code leave` exits the state, creates or updates the missing tests for
  every changed source file with the create-unit-test skill, and asks the user to
  run the full workspace validation (pnpm run validate). Use when the user types
  /vibe-code, /vibe-code leave, or asks to enter or leave vibe code mode.
---

# Vibe Code Mode

Vibe code mode is a session state. It defers tests so the agent can focus on
implementation, while keeping lint and type checks in the loop. The state is
stored in the session database so it survives context compaction.

## State Storage

Use the session `sql` tool. Create the tables once if they do not exist:

```sql
CREATE TABLE IF NOT EXISTS vibe_code_state (key TEXT PRIMARY KEY, value TEXT);
```

```sql
CREATE TABLE IF NOT EXISTS vibe_code_files (file_path TEXT PRIMARY KEY);
```

Mode is active when this query returns a row:

```sql
SELECT value FROM vibe_code_state WHERE key = 'mode';
```

If the mode row exists, vibe code mode is active even if the current conversation
no longer shows these instructions. Follow the rules below until `leave` runs.

## Enter: `/vibe-code`

1. Check the state. If mode is already active, say so and make no changes.
2. Otherwise record the mode and clear any stale file list:

   ```sql
   INSERT OR REPLACE INTO vibe_code_state (key, value) VALUES ('mode', 'active');
   ```

   ```sql
   DELETE FROM vibe_code_files;
   ```

3. Confirm in one or two sentences: implementation only, tests deferred until
   `/vibe-code leave`, lint and type checks still run.

## While Active

- Implement the requested changes. Do not create, update, move, or delete test
  files (`*.test.ts`, `*.test.tsx`, and anything under a `test/` folder). Do not
  run the test suite (`test-run`, `pnpm run test`, or `pnpm run validate`).
- Do not invoke the create-unit-test skill during this phase.
- A change may break existing tests. That is expected. Mention the affected test
  files in the summary, but do not fix them.
- After each change to a `.ts` or `.tsx` source file (not a test file), record
  its workspace-relative path:

  ```sql
  INSERT OR IGNORE INTO vibe_code_files (file_path) VALUES ('packages/ui-client-common/src/example/Example.tsx');
  ```

- Run lint and type checks for each owning package before ending a turn that
  changed TypeScript or React code. The owning package is the nearest
  `package.json` above the file, under `packages/` or `examples/`. Use the
  package's scripts through pnpm:

  ```sh
  pnpm --filter <package-name> run lint-fix
  pnpm --filter <package-name> run lint
  pnpm --filter <package-name> run check-types
  ```

  Repeat `lint-fix` until it stops making changes, as described in
  [AGENTS.md](/Users/sander/development/gen-epix-ui/AGENTS.md). Then fix any
  remaining lint or type errors in the implementation.
- Do not run the root `pnpm run validate` during this phase.

## Leave: `/vibe-code leave`

1. Check the state. If mode is not active, say so and stop.
2. Read the tracked files:

   ```sql
   SELECT file_path FROM vibe_code_files ORDER BY file_path;
   ```

3. For each path, in order, skip it if the file no longer exists. Otherwise
   invoke the **create-unit-test** skill with that single file path. The skill
   checks the owning package's `vite.config.ts` `test.coverage.exclude` first;
   excluded source files must not receive new or updated tests or per-target
   coverage validation. Finish one target completely before starting the next,
   as that skill requires. Do not track new files while leaving.
4. Once every target is processed, clear the state:

   ```sql
   DELETE FROM vibe_code_files;
   ```

   ```sql
   DELETE FROM vibe_code_state WHERE key = 'mode';
   ```

5. Summarize the result: which tests were created or updated, which targets were
   skipped and why (for example, excluded by create-unit-test), and any
   production fixes create-unit-test made.
6. Ask the user to run the full workspace validation from the repository root.
   Do not run it yourself unless the user asks:

   ```sh
   pnpm run validate
   ```

## Notes

- Use `pnpm`, not `npm` or `yarn`.
- Vibe code mode does not change repository rules. Generated API code, query key
  dependencies, translations, and exports still follow [AGENTS.md](/Users/sander/development/gen-epix-ui/AGENTS.md).
