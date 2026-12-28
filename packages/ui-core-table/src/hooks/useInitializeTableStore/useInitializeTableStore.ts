import { useStore } from 'zustand';
import type { StoreApi } from 'zustand';
import { useEffect } from 'react';
import { DEFAULT_FILTER_GROUP } from '@gen-epix/ui-core-filters/classes/abstracts/FilterAbstract';

import { useTableConfigContext } from '../../context/tableConfig';
import type { TableColumn } from '../../models/table.models';
import type { TableStore } from '../../stores/tableStore';
import { TableUtil } from '../../utils/TableUtil';

export type UseInitializeTableStoreKWArgs<TData, TDataContext = null> = {
  readonly columns: TableColumn<TData, TDataContext>[];
  readonly context?: TDataContext;
  readonly createFiltersFromColumns?: boolean;
  readonly rows: TData[];
  readonly store: StoreApi<TableStore<TData, TDataContext>>;
};


export const useInitializeTableStore = <TData, TDataContext = null>({ columns, context, createFiltersFromColumns, rows, store }: UseInitializeTableStoreKWArgs<TData, TDataContext>) => {
  const setColumns = useStore(store, (state) => state.setColumns);
  const setBaseData = useStore(store, (state) => state.setBaseData);
  const setFilters = useStore(store, (state) => state.setFilters);
  const initialize = useStore(store, (state) => state.initialize);
  const { filterFactory } = useTableConfigContext();

  useEffect(() => {
    if (!columns || !rows) {
      return;
    }
    const abortController = new AbortController();
    setColumns(columns);
    setBaseData(rows);
    if (createFiltersFromColumns) {
      setFilters(TableUtil.createFiltersFromColumns(columns, rows, context, filterFactory), [], [DEFAULT_FILTER_GROUP]);
    }

    void initialize(abortController.signal);
    return () => {
      abortController.abort();
    };
  }, [columns, initialize, setColumns, setFilters, setBaseData, createFiltersFromColumns, rows, context, filterFactory]);
};
