# Agent Instructions

These instructions are the shared repository context for coding agents working on
`RIVM-bioinformatics/gen-epix-ui`. Keep this file tool-agnostic: GitHub
Copilot, Codex, and Claude Code should all be able to consume it without a
separate copy.

## Repository Overview

Gen-EpiX UI is a pnpm/Lerna monorepo for the frontend libraries and demo clients
of the Gen-EpiX genomic epidemiology platform.

- `packages/ui-client-common`: core React component library shared by all Gen-EpiX frontends.
- `packages/ui-core-table`: reusable data table components, store and utilities; application config and page events are injected as `config` at table store creation (`createTableStore`). Must not depend on `ui-client-common` or any `api-*` package.
- `packages/ui-core-filters`: reusable filter classes, models and filter field components; backend filter shapes are injected through a `FilterFactory` (see `CommonDbFilterFactory` in ui-client-common). Must not depend on `ui-client-common` or any `api-*` package.
- `packages/ui-client-casedb`: Case DB UI built on top of `@gen-epix/ui-client-common`.
- `packages/ui-client-omopdb`: OMOP DB UI built on top of `@gen-epix/ui-client-common`.
- `packages/ui-client-seqdb`: Sequence DB UI built on top of `@gen-epix/ui-client-common`.
- `packages/api-casedb`: generated Case DB API client.
- `packages/api-commondb`: generated Common DB API client.
- `packages/api-omopdb`: generated OMOP DB API client.
- `packages/api-seqdb`: generated Sequence DB API client.
- `packages/common-config`: shared Vite configuration for workspace packages and demo clients.
- `examples/demo-client-casedb`: Case DB Vite demo app with an OIDC mock server.
- `examples/demo-client-omopdb`: OMOP DB Vite demo app with an OIDC mock server.
- `examples/demo-client-seqdb`: Sequence DB Vite demo app with an OIDC mock server.

The repo uses TypeScript, Vite, React 19, MUI 9, TanStack Query, React Hook
Form, TipTap, Zustand, Vitest, ESLint, `vite-plugin-dts`, and generated OpenAPI
clients.

## Agent Workflow

- Start from the most concrete anchor available: a file, symbol, failing command,
 failing test, or nearby implementation.
- Keep investigation local until there is one falsifiable hypothesis and one
 cheap check that can disprove it.
- Make the smallest useful edit, then immediately run the narrowest relevant
 validation.
- Do not rewrite generated files, package metadata, lockfiles, or release config
 unless the task requires it.
- Immediately after creating, renaming, moving, or otherwise changing files in a
 way that affects package exports, run `pnpm update-exports`, before linting,
 type checking, or testing, so the package.json files stay synchronized.
- Do not revert user changes. Work with the current worktree and ignore unrelated
 dirty files.
- Prefer existing local patterns and helpers over new abstractions.
- Preserve public package APIs unless the requested change explicitly requires a
 breaking change.
- Use ASCII in edited files unless the file already uses non-ASCII for a clear
 reason.

## Graphify First

This repository has a generated graph in `graphify-out/graph.json`. For any
question about architecture, file relationships, component ownership, where code
lives, or how to add or modify behavior, query the graph before broad source
search:

```sh
graphify query "<question>"
```

Use these related commands when they fit better:

```sh
graphify path "<source concept>" "<target concept>"
graphify explain "<concept>"
```

Use `graphify-out/wiki/index.md` for broad navigation if present. Read
`graphify-out/GRAPH_REPORT.md` only for broad architecture review or when
`query`, `path`, or `explain` do not provide enough context. Read source files
when modifying/debugging specific code, when graph output lacks the needed
detail, or when the graph is stale.

## Package Management

- Use `pnpm`. The root `packageManager` is `pnpm@11.13.1`.
- Do not use `npm install` or `yarn` in this repo.
- Keep workspace dependencies as `workspace:^` where existing packages do so.
- Root scripts are orchestrated through Lerna.
- Avoid manually editing `pnpm-lock.yaml` except as the result of a package
 manager command.

## Common Commands

Install dependencies:

```sh
pnpm install
```

Start local demo apps with their OIDC mock server:

```sh
pnpm start
pnpm start-omop
pnpm start-seq
```

Validate all packages:

```sh
pnpm run validate
```

Run focused commands for one package:

```sh
pnpm --filter @gen-epix/ui-client-common run lint
pnpm --filter @gen-epix/ui-client-common run lint-fix
pnpm --filter @gen-epix/ui-client-common run check-types
pnpm --filter @gen-epix/ui-client-common run test-run
pnpm --filter @gen-epix/ui-client-common run validate
pnpm --filter @gen-epix/ui-client-common run build
```

Other useful root commands:

```sh
pnpm run lint
pnpm run lint-fix
pnpm run check-types
pnpm run test
pnpm run build
pnpm run generate-api
pnpm run add-missing-translations
```

## Validation Expectations

- After changing TypeScript or React code, run the package's `lint-fix` command
 before trying to solve ESLint problems manually. ESLint may need multiple
 `--fix` iterations as earlier fixes can reveal follow-up fixes. Only inspect
 and repair remaining lint errors after auto-fix stops making progress.
- After lint auto-fix is exhausted, run `lint`, `check-types`, and the narrowest
 relevant tests.
- Prefer package-scoped validation over whole-repo validation while iterating.
- For changed UI library files, run the owning package's `test-run` when tests
 exist; Vitest uses `--passWithNoTests` in package scripts.
- For translation changes, run the package's `test-missing-translations` or the
 root `add-missing-translations` flow when appropriate.
- Keep translatable strings in forms recognized by `translation-util`: a
  single-quoted literal passed directly to `t(...)` or a non-empty tagged
  template such as ``t`literal``. Do not pass a variable, helper-produced,
  or dynamically constructed key to `t(...)`; the extractor scans source text
  for these literal forms and will not discover indirect keys.
- For generated API clients, prefer regenerating through `pnpm run generate-api`
 or the relevant package script instead of hand-editing generated output.
- For documentation-only edits, a focused diff review is acceptable when no
 executable validation applies.

## Code Style

- TypeScript is ESM throughout package code.
- Follow the repo ESLint config and existing formatting. Do not reformat
 unrelated code.
- Prefer named, descriptive variables. Do not introduce one-letter variables.
- Keep comments sparse and useful; explain non-obvious behavior, not simple
 assignments.
- Keep imports and exports aligned with package entrypoints.
- Do not leak private internal types through exported public props or package
 exports.
- Preserve strict type behavior; avoid `any` unless the surrounding generated or
 compatibility code already requires it.
- SonarCloud rules that lint does not enforce, and that must be followed in
 both production and test code:
- Always pass a compare function to `.sort()` (S2871), for example
   `.sort((a, b) => a.localeCompare(b))`.
- Throw `new Error(...)`, never `throw Error(...)` (S7723).
- Only mark a function `async` when it contains an `await` (S7503). Functions
   that return a promise must still be `async` for lint, so write
   `async (...) => await render(...)` instead of dropping `async`.
- Keep functions under the cognitive complexity limit by moving branches into
   named helpers (S3776).
- Use `toHaveLength(n)` instead of `expect(x.length).toBe(n)` (S5906).
- Merge similar test cases into `it.each` tables (S5976).

The UI packages (`ui-client-common`, `ui-client-casedb`, and the thinner
`ui-client-omopdb`/`ui-client-seqdb`) share one top-level `src/` taxonomy:
`components/`, `hooks/`, `dataHooks/`, `classes/`, `constants/`, `models/`,
`context/`, `stores/`, `pages/`, `routes/`, `utils/`, `test/`, `theme/`,
`setup/`. The domain packages omit folders they don't need.

**Universal rule:** almost every unit (component, hook, class, store, service)
gets its own PascalCase-or-camelCase folder matching the unit name, containing
the implementation file plus an `index.ts` barrel (`export * from './Xxx';`).
This is load-bearing, not just style: `package.json` `exports` maps expose each
 folder as its own subpath (e.g. `"./classes/services/NotificationService"`), so new
public units need the same folder+barrel shape to be consumable.

- **Components**: `src/components/<subarea>/<ComponentName>/ComponentName.tsx`
 with an `index.ts` barrel. Subareas: `app/` (bootstrap/shell), `ui/` (generic
 widgets like `Table`, `Sidebar`, dialogs), `filters/` (filter fields),
 domain folders like `epi/`. Sub-parts used only by one component are sibling
 files in the same folder (e.g. `Table/TableActionsCell.tsx`), re-exported
 selectively from that folder's `index.ts`. Components are
 `export const Name = (...) => {...}` arrow functions, never default exports.
 Props types are named `<ComponentName>Props`, declared with `type` (not
 `interface`), with `readonly` members, directly above the component.
- **Hooks**: generic/behavior hooks live in `src/hooks/useXxx/useXxx.ts(x)`;
 query-fetching hooks live separately in `src/dataHooks/useXxxQuery/`. Folder
 name matches the hook name exactly, plus an `index.ts` barrel. Hook option/
 props types are named `Use<HookName>Props`.
- **Classes** (managers, singletons, event buses): `src/classes/services/`
 (singletons suffixed `Service`, e.g. `NotificationService`),
 `src/classes/abstracts/` (base classes suffixed `Abstract`), `src/classes/
 filters/` (concrete filter classes), and similar grouping folders (e.g.
 casedb's `classes/errors/` for `*Error` classes). Services use tsyringe
 `@singleton()` and are resolved from the application container; do not add
 private static singleton state or HMR singleton wrappers.
- **Constants**: flat files under `src/constants/*.ts`, one per domain, no
 subfolders or barrel. Identifiers are `UPPER_SNAKE_CASE`, declared `as const`,
 with a same-named companion type derived via
 `typeof X[keyof typeof X]` (with an eslint-disable for the intentional
 redeclare). Most enum-like/shape constants actually live in `models/`, not
 `constants/`; `constants/` is for concrete runtime values like query-key maps.
- **Utils**: `src/utils/<XxxUtil>/XxxUtil.ts` + `index.ts` barrel. Utils are
 written as all-static classes used as namespaces
 (`export class AxiosUtil { public static isAxiosBadRequestError(...) {} }`),
 not free-function modules. Co-locate tests as `XxxUtil.test.ts` in the same
 folder. Domain packages prefix domain-specific utils with the domain
 (`CaseDbDataUtil`, `OmopDbStandardConfigUtil`) and leave generic ones
 unprefixed (`CaseUtil`, `AbacUtil`).
- **Types/interfaces**: co-located in `src/models/*.ts`, one file per concern
 (`api.ts`, `auth.ts`, `filter.ts`, `table.ts`, ...) rather than beside
 components, though one-off component-local types are declared inline in the
 component file. Use `interface` for extendable/object shapes, `type` for
 unions, mapped types, and function signatures. No `I`-prefix or `T`-suffix
 convention for regular types; generic type parameters do use a `T`-prefix
 (`TRowData`, `TDataContext`, `TValue`).
- **Enums**: also co-located in `src/models/*.ts` (or inline in the one
 class/component that owns them). Both the enum name and its members are
 `UPPER_SNAKE_CASE`, with string values mirroring the key
 (`FIXED_COLUMN_ID.ROW_SELECT = 'ROW_SELECT'`).
- **Services/API layer**: same folder pattern as classes, under
 `src/classes/services/<ServiceName>/`. Generated OpenAPI clients are
 tsyringe singletons registered directly under typed API tokens; do not add an
 API facade or an `initialize(...)` lifecycle.
- **Context**: `src/context/<contextName>/` with four files —
 `XxxContext.tsx` (the `createContext` call), `XxxContextProvider.tsx`
 (provider component), `useXxxContext.tsx` (consumer hook), and an `index.ts`
 barrel.
- **Zustand stores**: `src/stores/<xxxStore>/` (camelCase, `Store` suffix)
 using vanilla `createStore` (not the React hook directly) plus `persist`/
 `createJSONStorage` middleware where needed. State/actions are typed as
 `interface <Name>StoreState`, `interface <Name>StoreActions`, combined into
 `export type <Name>Store = <Name>StoreActions & <Name>StoreState;`, with a
 `create<Name>StoreInitialState` factory. Stores that need per-instance
 injection (e.g. `tableStore`) add their own Context wrapper alongside.
- **Tests**: co-located next to the unit under test as `<Name>.test.ts(x)`
 (no `__tests__` directory). Uses Vitest (`describe`/`it`/`expect` from
 `'vitest'`). Shared test setup/helpers live in `src/test/` (e.g.
 `test/lib/render.tsx`, `test/setup/setup-browser.ts`).
- **Barrel exports**: there is no single package-wide `src/index.ts`; instead
 every unit folder has its own `index.ts`, and `package.json` `exports` maps
 one subpath per folder to that barrel. When adding a new unit, add its
 folder's `index.ts` and, if it should be publicly consumable, a matching
 `exports` entry in `package.json`.

## React And UI Conventions

- Match existing MUI-based design patterns and component composition.
- Keep shared, domain-neutral UI in `packages/ui-client-common`.
- Keep Case DB, OMOP DB, and Sequence DB behavior in their domain packages.
- Prefer existing hooks, managers, services, routing helpers, table helpers,
 filter helpers, and form field components before adding new ones.
- Be careful with React Router versions: this repo has both `react-router` and
 `react-router-dom` dependencies in different contexts.
- Treat browser-only test helpers and package exports carefully so unit and
 browser test modes both continue to resolve.
- Avoid render-time mutations and unstable refs in hooks and components.
- Keep MUI theme augmentation types compatible with optional custom theme keys.

## Query Key Dependencies

In each client's `src/constants/query.constants.ts`, every value in
`XXX_QUERY_KEY` must have an entry in `XXX_QUERY_DEPENDENCIES`. Read
`[A]: [B, C]` as **invalidate A when either B or C changes**. It does not mean
that changing A invalidates B or C. Use `[A]: []` when A has no upstream
dependencies; other queries can still depend on A.

For example, in the [CaseDB dependency map](packages/ui-client-casedb/src/constants/query.constants.ts),
`CASE_SET_STATS` lists `CASE_SET_MEMBERS`, `CASE_SETS`, and `CASES`. Changes
to membership, the sets themselves, or the underlying cases can each make the
cached stats stale.

Each domain client registers its map alongside the common map.
[`QueryClientService.getQueryKeyDependencies`](packages/ui-client-common/src/classes/services/QueryClientService/QueryClientService.ts)
starts from the changed key and finds its direct and transitive dependents.
When adding a key or changing a backing model, use
[update-query-dependencies](.agents/skills/update-query-dependencies/SKILL.md)
to recheck **every entry** in the owning map. For a `GetAll` list, a foreign
key on its row model makes the referenced resource's list a source, even if
the API returns only the ID. Rendering two unrelated queries on one page
does not create a dependency. Keep existing dependencies unless the user
explicitly approves their removal.

## API Client Conventions

- API packages are generated from OpenAPI schemas with `generate-api` scripts.
- Do not hand-edit generated API code unless the task is explicitly about a local
 generator workaround and regeneration is not feasible.
- Keep shared API behavior in `packages/api-commondb` when it is common to all
 domain clients.
- When build output or declaration generation fails, check `vite-plugin-dts`,
 `entryRoot`, source export boundaries, and copied static/package manifest
 behavior before applying local patches.

## Testing Notes

- Package UI tests use Vitest and may collect coverage.
- The owning package's `vite.config.ts` `test.coverage.exclude` is the single source of truth for whether a source file is excluded from test coverage. Before creating or updating tests, compare the source path relative to its package with those configured patterns. Do not create or update tests for an excluded source file, and do not require per-file coverage for it. Other skill-specific eligibility rules may further restrict test creation, but must not override this configured exclusion. Leave existing tests untouched unless the user explicitly asks to remove them.
- Some browser-oriented tests require Playwright/browser dependencies.
- Prefer the package script over invoking raw `vitest` unless there is a specific
 reason.
- Tests rendering React hooks or components that use `react-i18next` must provide
 an initialized i18n instance through `I18nextProvider` or configure the
 instance with `initReactI18next`. Calling `i18next.init()` alone does not
 connect it to React; avoid `NO_I18NEXT_INSTANCE` warnings, and prefer an
 isolated instance to prevent shared test state.
- Vitest concurrency is controlled by each `vite.config.ts` `test` block, which
 sets `fileParallelism`, `maxConcurrency`, and `maxWorkers` from `isCi`
 (`!!process.env.CI`): serial on CI, parallel locally. Do not pass
 `--maxWorkers` in `test-run` scripts, because the CLI flag overrides config.
 CI runs `pnpm run validate-ci` (Lerna `--concurrency=1`), not `validate`.
- Keep tests focused on observable behavior and existing public APIs.
- Do not broaden snapshots or coverage churn while fixing a narrow bug.

## Demo App Notes

- Demo clients live under `examples/` and are development sandboxes, not
 publishable libraries.
- The root `start`, `start-omop`, and `start-seq` scripts run a Vite app plus the
 OIDC mock server concurrently.
- Local auth depends on `oidc-mock-server.config.json`; copy from
 `oidc-mock-server.config.example.json` if the config is missing.
- Keep demo routing and app setup aligned with the related domain package.
- The demo Vite dev server (port `5010`) proxies the backend through the frontend.
 The generated API clients use an empty `BASE_PATH` (for example
 `packages/api-casedb/src/base.ts`), so API calls are same-origin. Requests
 matching `^/v<version>/` (for example `/v1/...`) are forwarded to the `target`
 in the demo's `server.proxy` config.
- Backend ports are defined in each demo's `vite.config.ts`: Case DB
 `https://0.0.0.0:8000` (`examples/demo-client-casedb/vite.config.ts`), Sequence DB
 `https://0.0.0.0:8001` (`examples/demo-client-seqdb/vite.config.ts`), and OMOP DB
 `https://0.0.0.0:8002` (`examples/demo-client-omopdb/vite.config.ts`). Check these
 files rather than assuming a port when debugging API calls.

## Generated And Build Artifacts

- Do not edit `dist`, coverage output, or generated graph artifacts unless the
 task explicitly targets them.
- Do not commit accidental generated metadata for agent tools.
- Preserve release configuration and changelogs unless release work is requested.

## Agent Customization Source Of Truth

This repo keeps shared agent assets under `.agents`.

- Put repository-wide agent context in `AGENTS.md`.
- Put reusable skills in `.agents/skills/<skill-name>/SKILL.md`.
- Put reusable hook/helper scripts in `.agents/scripts/`.
- Keep `CLAUDE.md` as a thin wrapper that imports `@AGENTS.md`.
- Keep `.claude/skills` as a symlink to `../.agents/skills`.
- Keep `.github/skills` as a symlink to `../.agents/skills` for VS Code Copilot
  project-skill discovery.
- Do not create duplicated skill copies in `.codex/skills` or per-skill
  directories under `.claude/skills`.
- Do not keep generated `agents/openai.yaml` files.

When creating or updating skills:

- Use lowercase hyphenated skill names.
- Use only `name` and `description` in skill YAML frontmatter unless a local
 convention requires more.
- Put trigger phrases in the `description`; the skill body only loads after the
 skill is selected.
- Keep skill bodies concise and procedural.
- Reference shared scripts by `.agents/scripts/...` paths.

Validate agent wiring with:

```sh
test -f .agents/skills/<skill-name>/SKILL.md
test ! -e .agents/skills/<skill-name>/agents/openai.yaml
find .agents/skills -maxdepth 2 -type f | sort
find -L .claude/skills -maxdepth 2 -type f | sort
readlink .github/skills
find -L .github/skills -maxdepth 2 -type f | sort
rg -n --glob '!**/skill-generation/SKILL.md' "\.github/skills|\.codex/skills|agents/openai\.yaml|\.claude/skills/[^ ]" CLAUDE.md .claude .github .agents/skills
```

The final `rg` command should not find stale source-of-truth references.
Legitimate references to `.github/skills` and `.claude/skills` as folder-level
symlinks are okay.

## Pull Request And Git Guidance

- Do not create branches or commits unless the user asks.
- Keep commits focused when asked to commit.
- Use conventional commit style where it fits existing history, for example
 `fix(ui): preserve table filter state` or `feat(agents): add skill workflow`.
- Before summarizing work, check the relevant diff and mention validations run.
- Report unrelated pre-existing failures separately from failures caused by the
 change.

## Security And Data Handling

- Do not print secrets, tokens, certificates, or private config values.
- Treat OIDC config and cert material as sensitive unless the user explicitly
 asks to inspect them.
- Use non-interactive commands where possible. If a command prompts for a secret,
 stop and ask the user to enter it directly in their terminal.

## Known Local Pitfalls

- Always run `eslint --fix` through the package `lint-fix` script before asking
 an AI agent to reason through ESLint output by hand. Repeat if the output shows
 auto-fixable changes were applied.
- `eslint --fix` handles many issues, but empty functions often need a manual
 replacement such as `() => undefined` when appropriate.
- TypeScript declaration generation can fail when source exports leak ambient or
 private types.
- `vite-plugin-dts` settings, `entryRoot`, and externalized peers are common
 causes of package build issues.
- MUI custom theme keys should stay optional in `ThemeOptions` augmentation.
- React Router should generally be externalized from shared UI build outputs.
- Table, filter, query, route, and manager singletons often rely on generic type
 erasure patterns already present in the repo; reuse the established pattern.
