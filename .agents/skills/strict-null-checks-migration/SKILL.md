---
name: strict-null-checks-migration
description: "Enable and migrate one TypeScript package at a time to `strictNullChecks: true`. Use when asked to turn on strict null checks, fix nullability errors after enabling them, or migrate a package to strict null safety."
---

# Strict Null Checks Migration

Migrate exactly one package per run. Preserve its runtime behavior and public
API; do not broaden the change to other packages or shared TypeScript
configuration.

## Workflow

1. Identify the target package from the user's path or package name. If it is
   ambiguous, ask which package to migrate.
2. Read its `tsconfig.json`, `package.json`, and relevant source. Check inherited
   compiler options, project references, package scripts, and whether reported
   files are generated. Do not assume `strict: true` enables null checks when
   `strictNullChecks` is explicitly false.
3. Run the package's existing `check-types` command before changing anything.
   Record pre-existing failures so they are not misattributed to this migration.
4. Set `strictNullChecks` to `true` in the target package's own TypeScript
   configuration. Do not edit a shared/root config or another package's config.
5. Run `check-types` and resolve diagnostics in the target package's
   handwritten source, working in small groups and rechecking as you go:
   - Establish whether a value may be `null`, `undefined`, or both from its
     actual contract. Represent legitimate absence in the type.
   - Narrow values with guards before use. Use optional chaining or a default
     only when it preserves the existing runtime behavior.
   - Correct API, form, and model types at the source of the contract rather
     than masking errors at each call site.
   - Keep public API behavior and type compatibility unless a change is
     explicitly requested.
6. Do not use blanket non-null assertions, broad casts, `any`, `@ts-ignore`, or
   compiler suppressions to make the migration pass. Use one only when the
   invariant is established and no sounder local representation is available.
7. Do not hand-edit generated files. If generated output has diagnostics,
   trace the issue to its schema or generator and regenerate through the
   package's existing workflow. If fixing it requires changing another
   package, a shared config, or a public contract, stop at that boundary and
   report the blocker instead of silently expanding scope.
8. Add or update focused tests only for changed behavior or nullability edge
   cases. Follow the
   [create-unit-test skill](../create-unit-test/SKILL.md) when creating or
   updating tests. Do not alter behavior merely to satisfy the compiler.
9. After TypeScript source edits, run the target package's `lint-fix` script,
   then its `lint`, `check-types`, and relevant `test-run` scripts. Use the
   package's existing scripts and follow its test coverage exclusions. If
   applicable, finish with the package's `validate` script.
10. Report the package and configuration changed, the migration fixes made,
    validation commands and results, and any remaining pre-existing failures
    or scope blockers. Do not claim completion while new diagnostics remain.
