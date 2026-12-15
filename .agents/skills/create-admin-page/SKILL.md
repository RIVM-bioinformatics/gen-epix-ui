---
name: create-admin-page
description: Refresh an existing Gen-EpiX admin page such as FilesAdminPage in place against the current SDK and page standards. Accept a component symbol, IDE selection, file, or management route without an endpoint or mode argument. Also create or refresh CaseDB, SeqDB, or OMOPDB pages from a GetAll endpoint or CrudCommand.
---

# Create or update an admin page

## Infer the action from the target

Use the named target, or the IDE selection and its file if no target is named. Never ask the user to choose a mode.

- **Existing page:** `/create-admin-page #sym:FilesAdminPage` (or `/create-admin-page` with `FilesAdminPage` selected) means **update that component in place**. Resolve the symbol, barrel, file, or route to the implementation. Follow its main `fetchAll` through any helpers to the owning SDK, not a related lookup. For example, SeqDB's `FilesAdminPage` calls `SeqDbFileApi.filesGetAll`. The page alone is sufficient input; do not require the user to supply that endpoint or create another page or route.
- **Endpoint or command:** For a `*GetAll` endpoint or `*CrudCommand` enum member, find the resource as described in step 1. Search the owning client's pages and routes (including inherited routes) for the same resource and scope. Refresh the matching page if present; create and register one only if it is missing.

For an existing page, apply steps 1-4 and **make the changes**, even if the request contains only the symbol. If the user explicitly asks only for findings or an explanation, report without editing or running fixers.

- Read the **current generated SDK in the workspace** (read and write signatures, models, and commands), not just the page's existing imports or a past API diff. Reconcile calls, arguments, result handling, row identity, and permissions with the operations now supported. If an old endpoint disappeared and its replacement cannot be verified, report the missing contract rather than guessing.
- Compare the current read/write fields with what the page displays and submits. Account for added, removed, renamed, and retyped fields, including changes to requiredness, enums, and foreign keys. Update affected `FormFields`, payload adapters, schema, defaults, lookup hooks, fields, columns, `getName`, and `defaultSortByField`. A passing type-check alone will not reveal a newly added optional field.
- On update, keep an existing `id` column only if it meets the single-column exception below. Verify that `defaultSortByField` matches a `column.id` in the final `tableColumns` for every supported layout, including after removing a column.
- Check every options-backed model field uses `TableUtil.createOptionsColumn` with the actual field as `id` and the hook's `.options` unchanged. Compare all query hooks called by the page with the entries in `const loadables = useArray(...)`; none may be missing, even static enum queries. Review any scoped filtering or association writes the page already supports.
- Check its barrel and package export, list key and invalidation dependencies, and existing route registrations, translations, and read/write permissions.

Preserve intentional behavior such as read-only actions, custom validation, and parent-scoped routes. Report fixes and remaining exceptions with file locations and reasons. If the page already conforms and no other change was requested, leave it unchanged.

## 1. Identify the resource

- For a `*CrudCommand` target, resolve the enum member to its owning API resource before following the steps below. The command name is not itself an endpoint: use it only as a resource clue, then match the SDK's `GetAll` row model with the corresponding single-item write model and inspect the method signatures and route paths to identify the endpoint. Do not assume the command name singularizes directly to an endpoint. If more than one resource or client is a plausible match, ask which one the user means.

- Start with the requested symbol (strip `#sym:` if present), its definition, and any explicit target client. Use the [create-datahook ownership and cache rules](../create-datahook/SKILL.md#resolve-the-owner-and-cache-key). `@gen-epix/api-<db>` normally maps to `@gen-epix/ui-client-<db>`, not to the app containing the closest example. If a bare method exists in multiple SDKs, use its declaring package or ask which client; don't default to CaseDB.
- Before creating a lookup hook, check whether its endpoint or model is declared in `@gen-epix/api-commondb`. If so, use the single common hook from `@gen-epix/ui-client-common`, its `COMMON_QUERY_KEY`, and the matching `API_*_TOKEN`; never create a client-local copy just because the domain SDK also generates that method or model. The client setup binds the token to its concrete API implementation. Import the shared hook by its common package subpath, and use the common key as `CrudPage.resourceQueryKeyBase` when the page itself manages that common resource. When moving a domain hook, delete the old domain module, barrel, test, and package subpath; do not leave a re-export shim.
- Read the public API method in the owning SDK's `packages/api-<db>/src/api.ts`, or in `packages/api-commondb/src/api.ts` when the contract is common. Verify the typed response, returned row model, and actual single-item write signatures. For CommonDB resources, use `CommonDb*` models and resolve `API_ORGANIZATION_TOKEN` (or the matching common token); the client setup supplies the concrete implementation. Record the row ID, editable fields, foreign keys, command names, and main list key. Don't infer these by singularizing the method name or edit generated SDK files.
- Reuse or add the main list key and its entry in the target's `src/constants/query.constants.ts`. After the page and any related hooks have their keys, **apply [update-query-dependencies](../update-query-dependencies/SKILL.md) to the entire owning map** on creation or refresh. Check every `GetAll` row's foreign keys, including existing lists that reference a newly added resource. Do not stop after adding an empty entry. Follow the skill's user-approval rule for removals.
- Check the target's `src/pages`, `src/routes/adminRoutes.tsx`, and the inherited common routes. Reuse an existing page/route instead of creating duplicates. A shared `@gen-epix/api-commondb` contract does not by itself mean the new page should appear in all three apps.
- Calibration: `diseasesGetAll` resolves to `CaseDbOntologyApi`, `CaseDbDisease`, `CASEDB_QUERY_KEY.DISEASES`, `CaseDbCommandName.DiseaseCrudCommand`, and the **existing** `/management/diseases` route. See [DiseasesAdminPage](../../../packages/ui-client-casedb/src/pages/DiseasesAdminPage/DiseasesAdminPage.tsx) for a scalar page.

## 2. Resolve related data and enum choices with `create-datahook`

**If a row has `x_id` and `x`, only `x_id` is populated by the backend. Never read or write `x`, not even as a display fallback.** Inspect other documented foreign keys too; not every field ending in `_id` is a foreign key (it may be the resource's own key or an external code).

For each relationship, **apply the [create-datahook skill](../create-datahook/SKILL.md)** to the *related* endpoint. Reuse or extend an existing hook before creating one. For a CommonDB model or endpoint, that hook must be the one common implementation; use its `CommonDb*` rows and ensure each option's `value` is the actual persisted ID and `label` is the resource name (with an explicit ID fallback only when the name is absent). Obtain all choices from that resource, not just IDs present in the current rows. Pass its `.options` and `isLoading` to the lookup field and options column unchanged; use its map or option labels for a composite name. Call hooks at the top of the component. No inline `useQuery`, effect, per-row fetch, or extra lookup inside `fetchAll`.

When verifying edit behavior, open an existing row and assert the form contains the stored foreign-key ID and the autocomplete displays the matching option label. A label-only assertion does not prove that the correct ID will be submitted.

For example, `etiologiesGetAll` needs **both** `useDiseaseOptionsQuery()` for `disease_id` and `useEtiologicalAgentOptionsQuery()` for `etiological_agent_id`. The write form is `OmitWithMetaData<CaseDbEtiology, 'disease' | 'etiological_agent'>`. The two options columns bind the same two IDs; a readable name can join the two labels, falling back to each original ID if its label is missing. See [EtiologiesAdminPage](../../../packages/ui-client-casedb/src/pages/EtiologiesAdminPage/EtiologiesAdminPage.tsx) for the wiring.

For **every API enum the page edits or displays**, apply the [static enum options workflow](../create-datahook/SKILL.md#static-enum-options). Call the hook once per enum and share its options between the form and the table. Don't define an inline choices array or a second label map.

### Options columns and loadables

When the page calls query hooks, import `useArray` from `@gen-epix/ui-core/hooks/useArray`. Collect **every** page-owned `xxxQuery` result exactly once, including list, map, validation, and static enum queries. Pass the named array as `loadables={loadables}` to `CrudPage`, never an inline array or a subset. For `AllelesAdminPage`:

```ts
const locusOptionsQuery = useLocusOptionsQuery();
const seqFormatOptionsQuery = useSeqFormatOptionsQuery();
const loadables = useArray([locusOptionsQuery, seqFormatOptionsQuery]);
```

**Bind options columns directly.** Use the actual model field as `id` and pass the same hook's `.options` unchanged to both field and column, as in [ConceptSetsAdminPage](../../../packages/ui-client-casedb/src/pages/ConceptSetsAdminPage/ConceptSetsAdminPage.tsx). The column declaration for the allele's sequence format is:

```ts
TableUtil.createOptionsColumn<TableData>({ id: 'seq_format', name: t`Sequence format`, options: seqFormatOptionsQuery.options })
```

Do not add a shadow field, `convertToTableData`, a page-side `.options.map(...)`, a cast, or a text-column `valueGetter` to make an enum fit. Keep `TableData` equal to the SDK row when no other enrichment is needed. If the direct binding fails, check the [enum hook and shared value contract](../create-datahook/SKILL.md#static-enum-options) rather than adapting the page.

## 3. Implement the page

Edit the existing component and barrel; for a new page, create `src/pages/<Resources>AdminPage/<Resources>AdminPage.tsx` and `index.ts` with `export * from './<Resources>AdminPage';`. Use named exports, local relative imports within the client, and public subpaths for common helpers. Build on [CrudPage](../../../packages/ui-client-common/src/pages/CrudPage/CrudPage.tsx); it owns the **main** list query, mutations, permissions, dialogs, loading/error handling, and table store.

| Callback | Contract for a typical `id`-based resource |
| --- | --- |
| `fetchAll(signal)` | Resolve the owning API with `container.resolve(...)`; return `(await api.xxxGetAll(null, null, { signal })).data`. Match the actual pagination/options signature. Don't call a React hook here. If the row's `id` is optional in the SDK, filter out rows without an ID (for example with a type guard) so one incomplete row does not fail the whole list. |
| `deleteOne(item)` | Call `api.xxxDeleteOne(item.id)`. |
| `updateOne(variables, item)` | Call `api.xxxPutOne(item.id, { ...writableFields, id: item.id })` when that is the declared body; return `.data`. |
| `createOne(variables)` | Call `api.xxxPostOne(writableFields)`. If the SDK row's `id` is optional, throw when the response has no `id`, because `CrudPage` needs the persisted ID for the cache and follow-up actions. Otherwise return `.data`. |

Use `useCallback` for these operations. Only pass supported mutations. If the SDK lacks a single-item write or its permission cannot be established, leave that action unavailable and report it; don't invent methods, substitute a bulk operation, or omit authorization to make it work.

**Check row identity, especially in OMOPDB.** `CrudPage` and its optimistic mutations use `row.id` in the *cached array*. For example, `OmopDbDomain` has `domain_id`, not `id`; `domain_str_id` is a different field. For a verified nonstandard primary key, adapt persisted rows to a typed UI row with `id` from that key at the fetch and mutation-response boundaries. Use the same row shape in any hook sharing the key. Send the real path ID and only SDK fields on writes, never the UI alias. `convertToTableData` or a type cast alone won't fix cache identity. If the endpoint has no verifiable stable ID, clarify before generating editable CRUD.

Define these together from the actual read/write models:

- **`FormFields`: always derive it with [`OmitWithMetaData`](../../../packages/ui-client-common/src/models/data.models.ts); never use `Pick`.** Start with the generated write model and pass only the additional keys the form excludes as the second type argument. This keeps new API fields visible to the form type instead of silently excluding them. In the allele form, `type FormFields = OmitWithMetaData<SeqDbAllele, 'length' | 'locus'>;` excludes the display-only length and expanded locus but already inherits `seq_format` with its exact type and optionality. Do not redeclare existing model fields with a union or intersection. Only extend the derived type for a genuinely form-only field (such as `colIds`); strip it before writing.
- **`getName` and `defaultSortByField`:** If the `GetAll` row model has `label` or `name`, include that field in `tableColumns` and use it for both the display name and the default sort. If it has both, choose the one users recognize as the row's display name. For example, a `name` column pairs `item.name` with `defaultSortByField="name"`.
  - If neither field exists, choose a meaningful alternative such as `code`. A relationship row can use a composite of lookup labels for its name and sort by the most useful corresponding column. Always choose `defaultSortByField` from the IDs in `tableColumns`, not merely from the row model.
  - `getName` must also work for unsaved form values. If an individual item's display value is empty, try another readable value, then its `id` if present. This per-item fallback does not change the table's default sort field.
  - Do not add a `getName` fallback that the UI cannot reach. Required key fields are blocked by form validation before `getName` runs, and `CrudPage.tryToGetName` already catches errors. Test only branches that can actually occur.
- **`schema`:** memoize `object<FormFields>().shape({...})` from Yup. Use `SchemaUtil.name`, `.code`, `.description`, `.rank`, etc. where their constraints actually fit. Match required/nullable values, enum values, ID formats, ranges, and cross-field rules. Don't assume every ID is UUIDv4.
  - **Dates:** never use a bare `string()` for a `DATE` or datetime field. The form emits a `Date`, and yup `string()` casts it with `toString()`, which the backend rejects. Use `SchemaUtil.isoString.required()` for required fields and `SchemaUtil.isoString.nullable().notRequired()` for optional ones. The backend sends and receives full ISO datetimes such as `2025-01-12T23:59:56.313000`. The table column must accept those values: use `TableUtil.createDateColumn` with ISO strings, never numeric timestamps.
  - **Nullable values:** yup `oneOf` and `string()` reject `null` unless `.nullable()` is added. Any optional enum, `SELECT`, or `AUTOCOMPLETE` value that the user can clear must be `.nullable()` and `.optional()` or `.notRequired()`, and the submitted value should be `null` when cleared. Don't leave this implicit.
  - **Create defaults:** every field the backend requires on create needs a value in the page's `defaultNewItem` (for example `is_integer_distance: false`). Check each required SDK field, including booleans, enums, and dates, because a missing default otherwise posts without it or blocks Save with a hidden validation error.
  - **Prefer `SchemaUtil` for scalar fields.** Map each model attribute by its name first, then by its type. Use `SchemaUtil` from `@gen-epix/ui-core-form/utils/SchemaUtil`:
    - `code` → `SchemaUtil.code` (TEXTFIELD)
    - `description` → `SchemaUtil.description` (RICH_TEXT)
    - `date` → `SchemaUtil.isoString` (DATE_TIME or DATE; choose DATE for calendar-only values and DATE_TIME when the backend stores a time)
    - `label` → `SchemaUtil.label` (TEXTFIELD)
    - `name` → `SchemaUtil.name` (TEXTFIELD)
    - `rank` → `SchemaUtil.rank` (TEXTFIELD with `type: 'number'`)
    - any other attribute of type `number` → `SchemaUtil.number` (TEXTFIELD with `type: 'number'`)
    - any attribute of type `boolean` → `SchemaUtil.boolean` (BOOLEAN). Do not use yup `boolean()` directly. The form's default for an unset BOOLEAN field is `''`, which yup `boolean()` rejects with "Field is mandatory". `SchemaUtil.boolean` maps `''` to `null` first, so an empty optional field is accepted. Chain `.nullable()` for optional booleans, and `.required()` for required ones (a required `SchemaUtil.boolean` rejects the empty value, which is intended). Conditional requiredness uses `SchemaUtil.boolean.when(...)`, as in `DimsAdminPage.tsx`.
  - **Requiredness:** the `SchemaUtil` helpers are required, non-nullable schemas (`description` is required too). For optional values, chain `.nullable().notRequired()`. `SchemaUtil.number` rejects an empty input, so optional numbers also need an empty-to-`undefined` transform. Use the pattern from `CostsAdminPage.tsx` or `PersonsAdminPage.tsx` in ui-client-omopdb:

    ```ts
    SchemaUtil.number.notRequired().transform((value: number, orig: number | string) => (orig === '' ? undefined : value))
    ```

  - **Identifiers and prefixed fields keep their own schema.** Do not map `*_id`, external codes such as `snomed_sctid`, or prefixed descriptions such as `source_code_description` by name. Use a regex or `string()` constraint that matches the actual ID format.
  - **Whitespace:** `ValidationUtil` rejects whitespace-only strings, so a test that enters only spaces should assert the validation message and that no POST is sent.
  - **Tests for `SchemaUtil` fields:** number inputs have role `spinbutton`, not `textbox`. For each optional number, add a test that fills a value and checks the POST body, and a test that clears the input and checks the value is `undefined` or `null`. Follow the [create-unit-test skill](../create-unit-test/SKILL.md) for coverage; do not create or update tests for source files excluded by the owning package's `vite.config.ts` `test.coverage.exclude`.
  - **`getName` fallbacks:** keep only fallbacks that can run. Required key fields are validated before `getName` is called, and API rows always have an `id`, so a fallback that is reachable only for malformed data should be covered with `/* v8 ignore start -- reason */` and an accurate reason. Do not use `v8 ignore else` on a value that is always set.
- **`formFieldDefinitions`:** use typed `FormFieldDefinition<FormFields>` and `FORM_FIELD_DEFINITION_TYPE`. Use `TEXTFIELD` for strings, multiline for descriptions, `NUMBER`/`BOOLEAN`/`DATE` for corresponding scalars and `AUTOCOMPLETE` or `SELECT` for relationships/enums. For boolean fields in admin pages, always use `FORM_FIELD_DEFINITION_TYPE.BOOLEAN` (the Yes/No select); never use `BOOLEAN_SWITCH`. The name and submitted value of a lookup field are the FK and selected ID, never the label or object.
- **`tableColumns`:** Omit the row's own `id` by default. Only when the page would otherwise define **exactly one non-ID data column** may it add an explicit `id` column as a second column. Do not count built-in controls such as row actions. Leave `CrudPage`'s `showIdColumn` off; foreign-key columns such as `locus_id` still display the related label.
  - For `FilesAdminPage`, if `content` is the only column, use `defaultSortByField="content"`. Sorting by `id` is valid only if `id` is explicitly added to `tableColumns`.
  - Memoize `TableColumn<TableData>[]`. Use `TableUtil.createOptionsColumn` for options-backed fields; reserve the text, number, boolean, and date factories for plain scalar columns. Use literal translations for headers, field labels, item name and titles; include `t` and changing lookups in memo dependencies.
- **Render:** use `<CrudPage<FormFields, Row, TableData, DB_QUERY_KEY, DbApiPermission>>` with the target client's types (`TableData = Row` unless enriched). Pass the callbacks, schema, definitions, columns, `crudCommandType`, `resourceQueryKeyBase`, sort field/direction, `itemName`, `title`, `createItemDialogTitle` for creation, `TestIdUtil.createAttributes('<Resources>AdminPage')` as `testIdAttributes`, and the lookup `loadables`.

### Choose the advanced pattern only when needed

| Situation | What to adapt |
| --- | --- |
| Set with editable members | [ColSetsAdminPage](../../../packages/ui-client-casedb/src/pages/ColSetsAdminPage/ColSetsAdminPage.tsx): load member rows and choices via hooks; derive synthetic `colIds` for `TRANSFER_LIST` and table display. Write the parent first, then use its persisted ID with the actual association endpoint. Keep synthetic fields out of POST/PUT; invalidate the member list via `associationQueryKeys`, and require the association command in the applicable `extra*OnePermissions`. |
| Parent-scoped or conditional editor | [RefColsAdminPage](../../../packages/ui-client-casedb/src/pages/RefColsAdminPage/RefColsAdminPage.tsx): reuse the global list and filter via `fetchAllSelect` for a route parameter; set/lock the parent ID when scoped. Use lookup and validation-rule hooks, dynamic definitions, conditional Yup validation and `onFormChange` to clear incompatible selections. Don't put a filtered list under the global cache key. |
| Nested write shape | [CaseTypesAdminPage](../../../packages/ui-client-casedb/src/pages/CaseTypesAdminPage/CaseTypesAdminPage.tsx): project nested properties into the form and translate them back on create/update. Use `getFormValuesFromItem`, `convertToTableData`, or `getOptimisticUpdateIntermediateItem` where the shapes differ. |

## 4. Register and verify

1. In **the owning client's** `src/routes/adminRoutes.tsx`, reuse the page's registration and preserve its path and nesting. Only if the intended route is missing, import the page barrel and add an object to `createAdminRoutes()` at `/management/<plural-kebab-name>` (or the relevant parent). Keep `...createCommonAdminRoutes<...>()` and existing overrides. No separate menu or demo route is needed.
2. Follow the [CaseDB route objects](../../../packages/ui-client-casedb/src/routes/adminRoutes.tsx): `Component`, `errorElement: <RouterErrorPage />`, and `handle` with an existing `ADMIN_PAGE_CATEGORY`, `requiresUserProfile: true`, literal translated `title` and `subTitle`, and `requiredPermissions`. Require the actual command and permission for **every** read needed to render, including lookups and member lists (normally `{ command_name: DbCommandName.XCrudCommand, permission_type: DbPermissionType.READ }`). Gate writes on the page, not route entry. Use common permission types for common contracts.
3. If a barrel is new or its package subpath is missing, run `pnpm run update-exports` in the affected UI package. After code changes run `pnpm run lint-fix`, `pnpm run lint`, `pnpm run check-types`, and `pnpm run test-run`. For changed labels run `pnpm run add-missing-translations`, fill the locale values, and run `pnpm run test-missing-translations`.
4. Verify the registered path and permissions, the list key and its dependency entry, and the actual POST/PUT/DELETE signatures. Try a row with only FK IDs: the form should preselect the right options, the table should show labels, and saving should send IDs only. For each enum, use an unmodified SDK row to check display, filtering, form preselection, and the submitted value and type. Type-checking the column alone does not verify value matching. Also open the create dialog, fill only the required fields, and check that the POST body contains every required field: dates as full ISO strings (not `Date.toString()`), cleared optional enums as `null`, and booleans from `defaultNewItem`. Add unit tests for these cases and for any `createOne` or `fetchAll` ID guard only when their source files are not excluded by the owning package's `vite.config.ts` `test.coverage.exclude`, following the [create-unit-test skill](../create-unit-test/SKILL.md). Those tests must follow its SonarCloud rules, which lint does not enforce: parameterize similar cases with `it.each` and titles that match their assertions (for example, the three deletion-error cases in [TaxonSetsAdminPage tests](../../../packages/ui-client-seqdb/src/pages/TaxonSetsAdminPage/TaxonSetsAdminPage.test.tsx)); use `toHaveLength` instead of `expect(x.length).toBe(n)`; don't mark a callback or render helper `async` unless it contains `await` (a render helper that returns a promise should be `async` and `return await`, which lint requires); pass a compare function to every `.sort()` (S2871); and keep `getName`, `createOne`, and `schema` helpers small enough that their branches stay simple (S3776). Report the client, route, hooks reused/created, and any unavailable actions.

**SeqDB example:** `protocolSetMembersGetAll` should produce `/management/protocol-set-members` in `ui-client-seqdb`, backed by `SeqDbSeqApi` and `SEQDB_QUERY_KEY.PROTOCOL_SET_MEMBERS`. Use `protocolSetsGetAll` and `protocolsGetAll` through two data hooks. The route needs READ on `ProtocolSetMemberCrudCommand`, `ProtocolSetCrudCommand`, and `ProtocolCrudCommand`; the two editable fields are `protocol_set_id` and `protocol_id`.
