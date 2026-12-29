# @gen-epix/ui-core-filters

Reusable filter classes, models and filter field components for data tables
and similar list views. The package is backend-agnostic: a filter knows how
to match a row value in the frontend, and — only if the consuming
application injects a mapper — how to translate itself into whatever filter
shape that application's backend expects. There is no dependency on any API
client.

## Installation

```bash
pnpm add @gen-epix/ui-core-filters
```

Peer dependencies: `react`, `react-hook-form`, `@mui/material`, `i18next`,
`@gen-epix/ui-core` and `@gen-epix/ui-core-form` (the filter fields are
built on its form fields).

## The builtin filters

| Class               | Filter value                       | Typical column  |
| ------------------- | ---------------------------------- | --------------- |
| `TextFilter`        | `string`                           | free text       |
| `BooleanFilter`     | `boolean \| null`                  | yes/no          |
| `MultiSelectFilter` | `(number \| string)[]`             | enum / category |
| `NumberRangeFilter` | `[number \| null, number \| null]` | numeric range   |
| `DateFilter`        | date range                         | dates           |
| `GeoFilter`         | geographic selection               | regions         |

Every filter extends `FilterAbstract` and is constructed with keyword
arguments: `id`, `label`, `filterMode` (`FILTER_MODE.FRONTEND` or
`FILTER_MODE.BACKEND`) and `filterPriority` (filters are applied in
priority groups; use `DEFAULT_FILTER_GROUP` for a single group).

### Frontend-only usage

Without a backend mapper, a filter simply matches row values locally:

```ts
import { FILTER_MODE } from '@gen-epix/ui-core-filters/classes/abstracts/FilterAbstract';
import { TextFilter } from '@gen-epix/ui-core-filters/classes/filters';

const nameFilter = new TextFilter({
  filterMode: FILTER_MODE.FRONTEND,
  filterPriority: 'DEFAULT',
  id: 'name',
  label: 'Name',
});

nameFilter.setFilterValue('wid');
nameFilter.matchRowValue('Widget'); // true
nameFilter.matchRowValue('Gadget'); // false
nameFilter.toBackendFilter(); // undefined: no mapper injected
```

### Injecting a backend filter mapper

If your backend accepts structured filters, inject a `toBackendFilter`
mapper. The backend shape is entirely yours — here is a made-up one:

```ts
import { FILTER_MODE } from '@gen-epix/ui-core-filters/classes/abstracts/FilterAbstract';
import { TextFilter } from '@gen-epix/ui-core-filters/classes/filters';

// Whatever your API expects; this package never sees the definition.
type MyBackendFilter = {
  field: string;
  operator: 'contains' | 'equals' | 'in';
  value: unknown;
};

const nameFilter = new TextFilter<MyBackendFilter>({
  filterMode: FILTER_MODE.BACKEND,
  filterPriority: 'DEFAULT',
  id: 'name',
  label: 'Name',
  toBackendFilter: (filter) => filter.filterValue
    ? { field: filter.id, operator: 'contains', value: filter.filterValue }
    : undefined,
});

nameFilter.setFilterValue('wid');
nameFilter.toBackendFilter();
// { field: 'name', operator: 'contains', value: 'wid' }
```

Filters that support it also offer an "include missing values" toggle. To
translate that into your backend shape, inject
`toBackendFilterWithMissingValues(filter, valueFilter)`, which receives the
already-mapped value filter and can wrap it, for example in an `OR` with an
"is empty" condition.

### Filter factories

Wiring a mapper into every filter by hand gets repetitive, so applications
usually implement the `FilterFactory` interface once and create all filters
through it:

```ts
import type { FilterFactory } from '@gen-epix/ui-core-filters/models/filter.models';
import {
  BooleanFilter,
  DateFilter,
  GeoFilter,
  MultiSelectFilter,
  NumberRangeFilter,
  TextFilter,
} from '@gen-epix/ui-core-filters/classes/filters';

export class MyFilterFactory implements FilterFactory<MyBackendFilter> {
  public createTextFilter(kwArgs) {
    return new TextFilter({
      ...kwArgs,
      toBackendFilter: (filter) => filter.filterValue
        ? { field: filter.id, operator: 'contains', value: filter.filterValue }
        : undefined,
    });
  }

  public createMultiSelectFilter(kwArgs) {
    return new MultiSelectFilter({
      ...kwArgs,
      toBackendFilter: (filter) => filter.filterValue.length
        ? { field: filter.id, operator: 'in', value: filter.filterValue }
        : undefined,
    });
  }

  // createBooleanFilter, createDateFilter, createGeoFilter and
  // createNumberRangeFilter follow the same pattern.
}
```

For frontend-only use, `DefaultFilterFactory` (from
`@gen-epix/ui-core-filters/classes/filters`) creates the builtin filters
without any backend mappers.

## Filter field components

Each builtin filter has a matching form field component that renders the
right input for it, bound to `react-hook-form` by the filter's `id`:

```tsx
import { TextFilterField } from '@gen-epix/ui-core-filters/components/filters/TextFilterField';
import { MultiSelectFilterField } from '@gen-epix/ui-core-filters/components/filters/MultiSelectFilterField';

<TextFilterField filter={nameFilter} />
<MultiSelectFilterField filter={categoryFilter} />
```

Available fields: `TextFilterField`, `BooleanFilterField`,
`MultiSelectFilterField`, `NumberRangeFilterField`, `DateFilterField` and
`GeoFilterField`, each exported from
`@gen-epix/ui-core-filters/components/filters/<Name>FilterField` and taking
a single `filter` prop.

## Custom filters

Extend `FilterAbstract<TFilterValue, TBackendFilter>` and implement
`filterValue`, `initialFilterValue`, `matchRowValue(rowValue)` and
`getPresentationValue()`. The abstract class handles URL search-parameter
(de)serialization of the filter value, the missing-values toggle and the
injected backend mappers.
