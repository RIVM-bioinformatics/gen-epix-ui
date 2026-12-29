# @gen-epix/ui-core-table

A reusable, virtualized data table for React: column definitions, sorting,
selection, filtering (via `@gen-epix/ui-core-filters`), a sidebar with
filters/download, column visibility editing and persisted view settings.
Application-specific concerns — layout constants, page-event reporting and
the backend filter shape — are injected as configuration when the table
store is created, so this package depends on no application config and no
API client.

## Installation

```bash
pnpm add @gen-epix/ui-core-table
```

Peer dependencies include `react`, `@mui/material`, `@mui/icons-material`,
`react-virtuoso`, `react-router-dom`, `react-hook-form`, `i18next`,
`react-i18next` and the `@gen-epix/ui-core`, `@gen-epix/ui-core-components`,
`@gen-epix/ui-core-filters` and `@gen-epix/ui-core-form` packages.

## Basic usage

One provider, `TableStoreContextProvider`, carries the table store (and,
inside it, the table configuration) to every table component:

```tsx
import { useMemo } from 'react';
import { Table } from '@gen-epix/ui-core-table/components/ui/Table';
import { useInitializeTableStore } from '@gen-epix/ui-core-table/hooks/useInitializeTableStore';
import type { TableColumn } from '@gen-epix/ui-core-table/models/table.models';
import {
  createTableStore,
  TableStoreContextProvider,
} from '@gen-epix/ui-core-table/stores/tableStore';

type Product = {
  category: string;
  id: string;
  inStock: boolean;
  name: string;
  price: number;
};

const columns: TableColumn<Product>[] = [
  {
    headerName: 'Name',
    id: 'name',
    isInitiallyVisible: true,
    type: 'text',
    valueGetter: ({ row }) => row.name,
  },
  {
    headerName: 'Category',
    id: 'category',
    isInitiallyVisible: true,
    options: [
      { label: 'Tools', value: 'tools' },
      { label: 'Toys', value: 'toys' },
    ],
    type: 'options',
    valueGetter: ({ row }) => row.category,
  },
  {
    headerName: 'Price',
    id: 'price',
    isInitiallyVisible: true,
    type: 'number',
    valueGetter: ({ row }) => row.price,
  },
  {
    headerName: 'In stock',
    id: 'inStock',
    isInitiallyVisible: true,
    type: 'boolean',
    valueGetter: ({ row }) => row.inStock,
  },
];

export const ProductsTable = ({ products }: { products: Product[] }) => {
  const tableStore = useMemo(() => createTableStore<Product>({
    defaultSortByField: 'name',
    defaultSortDirection: 'asc',
    idSelectorCallback: (row) => row.id,
  }), []);

  useInitializeTableStore({
    columns,
    createFiltersFromColumns: true,
    rows: products,
    store: tableStore,
  });

  return (
    <TableStoreContextProvider store={tableStore}>
      <div style={{ height: 600 }}>
        <Table<Product>
          getRowName={(row) => row.name}
          onRowClick={({ row }) => console.log('clicked', row.id)}
        />
      </div>
    </TableStoreContextProvider>
  );
};
```

Notes:

- The table fills its container; give the parent a height.
- `createFiltersFromColumns: true` derives a frontend filter per column
  (text, options, number range, boolean, date) and shows them in the
  filter sidebar / header filters. Omit it and supply your own filters via
  `store.getState().setFilters(...)` if you need full control.
- Sorting is built in: clicking a sortable header sorts, and
  `defaultSortByField` / `defaultSortDirection` set the initial sort.
- Add a column of `type: 'selectable'` (with `id: FIXED_COLUMN_ID.ROW_SELECT`,
  `frozen: TABLE_COLUMN_FROZEN.LEFT`, `disableEllipsis: true`,
  `resizable: false`) for row checkboxes; read the selection from
  `store.getState().selectedIds` or subscribe with zustand's `useStore`.
- `storageNamePostFix` + `storageVersion` on `createTableStore` persist
  column visibility/width, condensed mode and sorting to `localStorage`.

## Configuration

Pass `config` (a `Partial<TableConfig>`) to `createTableStore`; anything
omitted falls back to `DEFAULT_TABLE_CONFIG`, so a plain frontend table
needs no configuration at all:

```ts
const tableStore = createTableStore<Product>({
  config: {
    // Width of columns in condensed mode.
    condensedWidthPx: 120,
    // Virtualization overscan (rows rendered outside the viewport).
    defaultOverscanMain: 30,
    defaultOverscanReverse: 30,
    // Creates the filters; inject your own FilterFactory to give filters
    // backend mappers (see @gen-epix/ui-core-filters). Defaults to
    // DefaultFilterFactory (frontend-only filters).
    filterFactory: new MyFilterFactory(),
    // Id of the main content element, used by the sidebar menu.
    mainContentId: 'main-content',
    // Called on row / row-index clicks, e.g. for analytics.
    onPageEvent: (event) => analytics.track(event.type, { label: event.label }),
    // Sidebar menu width in theme spacing units.
    sidebarMenuWidth: 4,
  },
  idSelectorCallback: (row) => row.id,
});
```

Components inside the provider read the configuration from the store;
`useTableConfig()` (from `@gen-epix/ui-core-table/stores/tableStore`) is
available if your own components need it.

### Backend filtering

With a custom `filterFactory` (see the
[`@gen-epix/ui-core-filters` README](../ui-core-filters/README.md)), filters
created from columns carry your backend mappers. Collect them when fetching
data:

```ts
const backendFilters = tableStore.getState().filters
  .map((filter) => filter.toBackendFilter())
  .filter((filter) => filter !== undefined);

const products = await api.getProducts({ filters: backendFilters });
```

## Sidebar, menu and caption

Optional building blocks, all reading from the same store provider:

```tsx
import {
  TableCaption,
  TableMenu,
  TableSidebarMenu,
} from '@gen-epix/ui-core-table/components/ui/Table';

<TableStoreContextProvider store={tableStore}>
  <TableCaption caption={'Products'} component={'h2'} variant={'h2'} />
  <TableMenu />
  <TableSidebarMenu downloadAsFileName={'products'} />
  <Table<Product> />
</TableStoreContextProvider>
```

`TableSidebarMenu` renders the filter and download sidebar items;
`TableMenu` renders the table actions menu (columns editor, condensed mode,
reset). Leave room for the sidebar on the left of the table container
(`config.sidebarMenuWidth` theme spacing units).

## Column types

`TableColumn<TRowData, TDataContext>` is a discriminated union on `type`:
`text`, `number`, `boolean`, `date`, `options`, plus the fixed columns
`selectable`, `readableIndex` and `actions`. Common options include
`headerName`, `valueGetter`, `displayValueGetter`, `renderCell`,
`isInitiallyVisible`, `widthPx` / `widthFlex`, `frozen`
(`TABLE_COLUMN_FROZEN.LEFT` / `RIGHT`), `hideInFilter` and
`hideInDownload`. The optional `TDataContext` generic threads
application data (for example lookup tables) through `valueGetter` /
`renderCell` params and `useInitializeTableStore({ context })`.

## Store API

`createTableStore` returns a vanilla zustand store. Useful state/actions:
`sortedData`, `selectedIds`, `filters`, `setSorting(id, direction)`,
`setFilterValue(id, value)`, `resetFilters()`, `setIsCondensed(bool)` and
`addEventListener(...)` for table events. Inside the provider,
`useTableStoreContext<TRowData>()` returns the store.
