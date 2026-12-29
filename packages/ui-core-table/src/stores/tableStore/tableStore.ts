import { createStore } from 'zustand';
import type { NavigateFunction } from 'react-router-dom';
import { produce } from 'immer';
import first from 'lodash/first';
import intersection from 'lodash/intersection';
import keyBy from 'lodash/keyBy';
import last from 'lodash/last';
import type { PersistOptions } from 'zustand/middleware';
import {
  createJSONStorage,
  persist,
} from 'zustand/middleware';
import type { UnwrapArray } from '@gen-epix/ui-core/models/generic.models';
import { ObjectUtil } from '@gen-epix/ui-core/utils/ObjectUtil';
import { WindowService } from '@gen-epix/ui-core/classes/services/WindowService';
import {
  DEFAULT_FILTER_GROUP,
  FILTER_MODE,
} from '@gen-epix/ui-core-filters/classes/abstracts/FilterAbstract';
import type {
  FilterDimension,
  FilterFactory,
  Filters,
  FilterValues,
} from '@gen-epix/ui-core-filters/models/filter.models';
import { DefaultFilterFactory } from '@gen-epix/ui-core-filters/classes/filters';

import type { TableEvent } from '../../classes/TableEventBus';
import { TableEventBus } from '../../classes/TableEventBus';
import type {
  TableColumn,
  TableColumnDimension,
  TableColumnVisualSettings,
  TableSortDirection,
} from '../../models/table.models';
import { TableUtil } from '../../utils/TableUtil';


/** Application-level configuration for a table, injected at store creation so
 * the table package does not depend on any client config or page event bus.
 * Defaults match the Gen-EpiX standard configuration. */
export type TableConfig = {
  readonly condensedWidthPx: number;
  readonly defaultOverscanMain: number;
  readonly defaultOverscanReverse: number;
  readonly filterFactory: FilterFactory;
  readonly mainContentId: string;
  readonly onPageEvent: (event: TablePageEvent) => void;
  readonly sidebarMenuWidth: number;
};

export type TablePageEvent = {
  readonly label: string;
  readonly type: 'table-row-index' | 'table-row';
};

export const DEFAULT_TABLE_CONFIG: TableConfig = {
  condensedWidthPx: 150,
  defaultOverscanMain: 30,
  defaultOverscanReverse: 30,
  filterFactory: new DefaultFilterFactory(),
  mainContentId: 'main-content',
  onPageEvent: () => undefined,
  sidebarMenuWidth: 4,
};

export interface CreateTableStoreInitialStateKwArgs<TData, TDataContext = null> {
  config?: Partial<TableConfig>;
  defaultSortByField?: string;
  defaultSortDirection?: TableSortDirection;
  idSelectorCallback: (row: TData) => string;
  isRowEnabledCallback?: (row: TData, dataContext: TDataContext) => boolean;
  navigatorFunction?: NavigateFunction;
  showMissingValuesFilter?: boolean;
}
export type CreateTableStoreKwArgs<TData, TDataContext = null> = {
  storageNamePostFix?: string;
  storageVersion?: number;
} & CreateTableStoreInitialStateKwArgs<TData, TDataContext>;

export type TableStore<TData, TDataContext = null> = TableStoreActions<TData, TDataContext> & TableStoreState<TData, TDataContext>;

export interface TableStoreActions<TData, TDataContext = null> {
  addEventListener: <TEventName extends keyof TableEvent<TData, TDataContext>>(eventName: TEventName, callback: (payload: TableEvent<TData, TDataContext>[TEventName]) => void) => () => void;
  destroy: () => void;
  emitEvent: <TEventName extends keyof TableEvent<TData, TDataContext>>(eventName: TEventName, payload?: TableEvent<TData, TDataContext>[TEventName]) => void;
  fetchData: () => Promise<void> | void;
  getCurrentColumnVisualSettings: () => TableColumnVisualSettings[];
  initialize: (globalAbortSignal: AbortSignal) => Promise<void>;
  reloadFilterData: (fistFilterPriorityToFilterFrom?: string) => void;
  reloadFilterPriorityData: (filterPriority: string, data: TData[]) => TData[];
  reloadSelectedIds: () => void;
  reloadSortedData: () => void;
  resetColumns: () => void;
  resetFilters: () => Promise<void>;
  selectId: (id: string) => void;
  setBaseData: (items: TData[]) => void;
  setColumnDimensions: (columnDimensions: TableColumnDimension[]) => void;
  setColumns: (columns: TableColumn<TData, TDataContext>[]) => void;
  setColumnVisualSettingsCondensed: (columnVisualSettingsCondensed: TableColumnVisualSettings[]) => void;
  setColumnVisualSettingsUncondensed: (columnVisualSettingsUncondensed: TableColumnVisualSettings[]) => void;
  setCurrentColumnVisualSettings: (columnVisualSettings: TableColumnVisualSettings[]) => void;
  setFilters: (filters: Filters, filterDimensions: FilterDimension[], frontendFilterPriorities: string[]) => void;
  setFilterValue: (id: string, value: unknown, includeMissingValues?: boolean) => Promise<void>;
  setFilterValues: (filterValues: FilterValues) => Promise<void>;
  setIsCondensed: (isCondensed: boolean) => void;
  setNavigateFunction: (navigateFunction: NavigateFunction) => void;
  setSelectedIds: (selectedIds: string[]) => void;
  setSortedIds: (sortedIds: string[]) => void;
  setSorting(id: string, direction: TableSortDirection): Promise<void>;
  setVisibleFilterWithinDimension: (filterDimensionId: string, filterId: string) => void;
  setVisibleFilterWithinDimensions: (visibleFilters: { [key: string]: string }) => void;
  unselectId: (id: string) => void;
  updateUrl: (searchParams: URLSearchParams) => Promise<void>;
}

export interface TableStoreState<TData, TDataContext = null> {
  backendFilters: Filters;
  baseData: TData[];
  columnDimensions: TableColumnDimension[];
  columns: TableColumn<TData, TDataContext>[];
  columnVisualSettingsCondensed: TableColumnVisualSettings[];
  columnVisualSettingsUncondensed: TableColumnVisualSettings[];
  config: TableConfig;
  dataContext: TDataContext;
  dataError: Error;
  defaultSortByField: string;
  defaultSortDirection: TableSortDirection;
  eventBus: TableEventBus<TData, TDataContext>;
  fetchAbortController: AbortController;
  filterDimensions: FilterDimension[];
  filteredData: { [key: string]: TData[] };
  filters: Filters;
  filterValues: FilterValues;
  frontendFilterPriorities: string[];
  frontendFilters: { [key: string]: Filters };
  globalAbortSignal: AbortSignal;
  idSelectorCallback: (row: TData) => string;
  isCondensed: boolean;
  isDataLoading: boolean;
  isInitialized: boolean;
  isRowEnabledCallback: (row: TData, dataContext: TDataContext) => boolean;
  navigateFunction: NavigateFunction;
  selectedIds: string[];
  showMissingValuesFilter: boolean;
  sortByField: string;
  sortDirection: TableSortDirection;
  sortedData: TData[];
  sortedIds: string[];
  visibleFilterWithinDimensions: { [key: string]: string };
}

type Get<TData, TDataContext = null> = () => TableStore<TData, TDataContext>;

type Set<TData, TDataContext = null> = (partial: ((state: TableStore<TData, TDataContext>) => Partial<TableStore<TData, TDataContext>> | TableStore<TData, TDataContext>) | Partial<TableStore<TData, TDataContext>> | TableStore<TData, TDataContext>, replace?: false) => void;

export const createTableStoreInitialState = <TData, TDataContext = null>(kwArgs: CreateTableStoreInitialStateKwArgs<TData, TDataContext>): TableStoreState<TData, TDataContext> => {
  const { config, defaultSortByField, defaultSortDirection, idSelectorCallback, isRowEnabledCallback, navigatorFunction, showMissingValuesFilter } = kwArgs;
  const url = new URL(document.location.href);
  const searchParams = url.searchParams;

  let sortByField = defaultSortByField;
  let sortDirection = defaultSortDirection;

  if (navigatorFunction) {
    if (searchParams.get('sortByField')) {
      sortByField = searchParams.get('sortByField');
    }
    const searchSortDirection = searchParams.get('sortDirection');
    if (searchSortDirection === 'asc' || searchSortDirection === 'desc') {
      sortDirection = searchSortDirection;
    }
  }

  return {
    backendFilters: [],
    baseData: [],
    columnDimensions: null,
    columns: [],
    columnVisualSettingsCondensed: null,
    columnVisualSettingsUncondensed: [],
    config: { ...DEFAULT_TABLE_CONFIG, ...config },
    dataContext: null,
    dataError: null,
    defaultSortByField,
    defaultSortDirection,
    eventBus: new TableEventBus<TData, TDataContext>(),
    fetchAbortController: null,
    filterDimensions: [],
    filteredData: { [DEFAULT_FILTER_GROUP]: [] },
    filters: [],
    filterValues: {},
    frontendFilterPriorities: [DEFAULT_FILTER_GROUP],
    frontendFilters: { [DEFAULT_FILTER_GROUP]: [] },
    globalAbortSignal: null,
    idSelectorCallback,
    isCondensed: false,
    isDataLoading: false,
    isInitialized: false,
    isRowEnabledCallback,
    navigateFunction: navigatorFunction,
    selectedIds: [],
    showMissingValuesFilter: showMissingValuesFilter ?? false,
    sortByField,
    sortDirection,
    sortedData: [],
    sortedIds: null,
    visibleFilterWithinDimensions: {},
  };
};

export const updateSearchParams = (key: string, value: string, givenSearchParams?: URLSearchParams): URLSearchParams => {
  let searchParams: URLSearchParams;
  if (givenSearchParams) {
    searchParams = givenSearchParams;
  } else {
    const url = new URL(document.location.href);
    searchParams = url.searchParams;
  }
  searchParams.set(key, value);
  return searchParams;
};

type ColumnVisualSettingsState<TData, TDataContext> = Pick<TableStore<TData, TDataContext>, 'columns' | 'columnVisualSettingsCondensed' | 'columnVisualSettingsUncondensed' | 'config' | 'isCondensed'>;

// Stored settings can be restored before or after the live columns are set, so this is applied on hydration, on setColumns and on initialize
const reconcileColumnVisualSettingsState = <TData, TDataContext>({ columns, columnVisualSettingsCondensed, columnVisualSettingsUncondensed, config, isCondensed }: ColumnVisualSettingsState<TData, TDataContext>): Pick<TableStore<TData, TDataContext>, 'columnVisualSettingsCondensed' | 'columnVisualSettingsUncondensed'> => {
  const reconciledColumnVisualSettingsUncondensed = TableUtil.reconcileColumnVisualSettings(columns, columnVisualSettingsUncondensed);
  let reconciledColumnVisualSettingsCondensed = columnVisualSettingsCondensed ? TableUtil.reconcileColumnVisualSettings(columns, columnVisualSettingsCondensed) : null;
  if (isCondensed && !reconciledColumnVisualSettingsCondensed && columns?.length) {
    reconciledColumnVisualSettingsCondensed = TableUtil.createCondensedVisualColumnSettingsFromColumnSettings(columns, reconciledColumnVisualSettingsUncondensed, config.condensedWidthPx);
  }
  return {
    columnVisualSettingsCondensed: reconciledColumnVisualSettingsCondensed,
    columnVisualSettingsUncondensed: reconciledColumnVisualSettingsUncondensed,
  };
};

export const createTableStorePersistConfiguration = <TData, TDataContext, TStore extends TableStore<TData, TDataContext>>(storageNamePostFix: string, version: number, partialize?: (state: Partial<TStore>) => Partial<TStore>): PersistOptions<TStore> => {
  return {
    merge: (persistedState, currentState) => {
      const mergedState = { ...currentState, ...(persistedState as Partial<TStore>) };
      return { ...mergedState, ...reconcileColumnVisualSettingsState(mergedState) };
    },
    name: `GENEPIX-TableStore-${storageNamePostFix}`,
    partialize: (state) => ({
      columnVisualSettingsCondensed: state.columnVisualSettingsCondensed,
      columnVisualSettingsUncondensed: state.columnVisualSettingsUncondensed,
      isCondensed: state.isCondensed,
      sortByField: state.sortByField,
      sortDirection: state.sortDirection,
      ...partialize?.(state),
    } as TStore),
    storage: createJSONStorage(() => localStorage),
    version,
  } satisfies PersistOptions<TStore>;
};

export const createTableStoreActions = <TData, TDataContext = null>(kwArgs: {
  get: Get<TData, TDataContext>;
  set: Set<TData, TDataContext>;
}): TableStoreActions<TData, TDataContext> => {
  const { get, set } = kwArgs;
  return {
    addEventListener: (eventName, callback) => {
      return get().eventBus.addEventListener(eventName, callback);
    },
    destroy: () => {
      const { emitEvent, eventBus } = get();
      emitEvent('destroy');
      eventBus.destroy();
    },
    emitEvent: (eventName, payload) => {
      get().eventBus.emit(eventName, payload);
    },
    fetchData: () => {
      const { reloadFilterData } = get();
      reloadFilterData();
    },
    getCurrentColumnVisualSettings: () => {
      const { columnVisualSettingsCondensed, columnVisualSettingsUncondensed, isCondensed } = get();
      return isCondensed ? columnVisualSettingsCondensed : columnVisualSettingsUncondensed;
    },
    initialize: async (globalAbortSignal: AbortSignal) => {
      set({ globalAbortSignal });
      const { destroy, fetchData, sortByField, sortDirection, updateUrl } = get();

      set(reconcileColumnVisualSettingsState(get()));

      const globalAbortSignalListener = () => {
        globalAbortSignal.removeEventListener('abort', globalAbortSignalListener);
        destroy();
      };
      globalAbortSignal.addEventListener('abort', globalAbortSignalListener);
      if (sortByField) {
        await updateUrl(updateSearchParams('sortByField', sortByField));
      }
      if (sortDirection) {
        await updateUrl(updateSearchParams('sortDirection', sortDirection));
      }
      await fetchData();
      set({ isInitialized: true });
    },
    reloadFilterData: (givenFistFilterPriorityToFilterFrom?: string) => {
      const { baseData, filteredData: previousFilteredData, frontendFilterPriorities, reloadFilterPriorityData, reloadSortedData } = get();
      const firstFilterPriorityToFilterFrom = givenFistFilterPriorityToFilterFrom || first(frontendFilterPriorities);
      const filteredData = Object.fromEntries(frontendFilterPriorities.map(frontendFilterPriority => [frontendFilterPriority, []] as [string, TData[]]));
      let data = baseData;

      if (givenFistFilterPriorityToFilterFrom) {
        // prefill with previous data
        frontendFilterPriorities.slice(0, frontendFilterPriorities.indexOf(firstFilterPriorityToFilterFrom)).forEach(filterPriority => {
          filteredData[filterPriority] = previousFilteredData[filterPriority];
          data = previousFilteredData[filterPriority];
        });
      }

      const filterPrioritiesToFilter = frontendFilterPriorities.slice(frontendFilterPriorities.indexOf(firstFilterPriorityToFilterFrom));
      filterPrioritiesToFilter.forEach(filterPriority => {
        data = reloadFilterPriorityData(filterPriority, data);
        filteredData[filterPriority] = data;
      });
      set({ filteredData });
      reloadSortedData();
    },
    reloadFilterPriorityData: (filterPriority: string, data: TData[]): TData[] => {
      const { columns, dataContext, frontendFilters } = get();
      const filters = frontendFilters[filterPriority];

      const columnMap = keyBy(columns, 'id');
      const items = data.filter((row, rowIndex) => {
        return filters.every(filter => {
          if (!filter.isFilterActive()) {
            return true;
          }

          const column = columnMap[filter.id];
          const value = column.valueGetter ? column.valueGetter({ column, dataContext, id: column.id, row, rowIndex }) : row[column.id as keyof TData];
          return filter.matchRowValueIncludingMissingValues(
            value,
            rowValue => (filter.matchRowValue as (value: unknown) => boolean)(rowValue),
          );
        });
      });

      return items;
    },
    reloadSelectedIds: () => {
      const { idSelectorCallback, selectedIds, setSelectedIds, sortedData } = get();
      setSelectedIds(intersection(selectedIds, sortedData.map(item => idSelectorCallback(item))));
    },
    reloadSortedData: () => {
      const { columns, dataContext, defaultSortByField, defaultSortDirection, filteredData, frontendFilterPriorities, idSelectorCallback, sortByField, sortDirection, sortedIds } = get();

      const preSortedData: TData[] = filteredData[last(frontendFilterPriorities)];
      let sanitizedSortByField = sortByField;
      let sanitizedSortDirection = sortDirection;

      if (sanitizedSortByField && sanitizedSortDirection) {
        // Sort according to the sortByField and sortDirection
        let column = columns.find(c => c.id === sortByField);

        if (!column || !(column as { comparatorFactory: unknown }).comparatorFactory) {
          console.warn(`Column not found or missing comparatorFactory for field '${sortByField}', reverting to default sort settings.`);
          sanitizedSortByField = defaultSortByField;
          sanitizedSortDirection = defaultSortDirection;
          column = columns.find(c => c.id === sanitizedSortByField);
        }

        if (!column || !(column as { comparatorFactory: unknown }).comparatorFactory) {
          console.error(`Column not found or missing comparatorFactory for field '${sortByField}'`);
          set({ sortedData: preSortedData });
          return;
        }

        // Note: as never because the type of column can be of different types
        const comparator = column.comparatorFactory?.({ column: column as never, dataContext, direction: sanitizedSortDirection });
        const sortedData = preSortedData.toSorted((a, b) => {
          if (column.comparatorFactory) {
            return comparator(a, b);
          }
          return 0;
        });
        set({ sortedData });
        return;
      }

      // Sort according to the sortedIds
      if (sortedIds) {
        const sortedIdIndexById = new Map<string, number>();
        sortedIds.forEach((id, index) => {
          if (!sortedIdIndexById.has(id)) {
            sortedIdIndexById.set(id, index);
          }
        });
        const sortedData = preSortedData.toSorted((a, b) => {
          const aIndex = sortedIdIndexById.get(idSelectorCallback(a)) ?? Infinity;
          const bIndex = sortedIdIndexById.get(idSelectorCallback(b)) ?? Infinity;
          return aIndex - bIndex;
        });
        set({ sortedData });
        return;
      }
      set({ sortedData: preSortedData });
    },
    resetColumns: () => {
      const { columns, isCondensed, setColumnVisualSettingsCondensed, setColumnVisualSettingsUncondensed } = get();
      setColumnVisualSettingsUncondensed(TableUtil.createInitialVisualColumnSettings(columns));
      setColumnVisualSettingsCondensed(isCondensed ? TableUtil.createCondensedVisualColumnSettingsFromColumnSettings(columns, get().columnVisualSettingsUncondensed, get().config.condensedWidthPx) : null);
    },
    resetFilters: async () => {
      const { filters, setFilterValues, showMissingValuesFilter } = get();
      const filterValues: FilterValues = {};
      filters.forEach(filter => {
        filterValues[filter.id] = filter.initialFilterValue;
        if (showMissingValuesFilter) {
          filterValues[filter.includeMissingValuesFormFieldName] = false;
        }
      });
      await setFilterValues(filterValues);
    },
    selectId: (id: string) => {
      const { selectedIds, setSelectedIds } = get();
      if (!selectedIds.includes(id)) {
        setSelectedIds([...selectedIds, id]);
      }
    },
    setBaseData: (items: TData[]) => {
      const { reloadFilterData } = get();
      set({ baseData: items });
      reloadFilterData();
    },
    setColumnDimensions: (columnDimensions: TableColumnDimension[]) => {
      set({ columnDimensions });
    },
    setColumns: (columns: TableColumn<TData, TDataContext>[]) => {
      const { columnVisualSettingsCondensed, columnVisualSettingsUncondensed, config, isCondensed } = get();
      set({ columns, ...reconcileColumnVisualSettingsState({ columns, columnVisualSettingsCondensed, columnVisualSettingsUncondensed, config, isCondensed }) });
    },
    setColumnVisualSettingsCondensed: (columnVisualSettingsCondensed: TableColumnVisualSettings[]) => {
      set({ columnVisualSettingsCondensed: columnVisualSettingsCondensed && TableUtil.removeDuplicateColumnVisualSettings(columnVisualSettingsCondensed) });
    },
    setColumnVisualSettingsUncondensed: (columnVisualSettingsUncondensed: TableColumnVisualSettings[]) => {
      set({ columnVisualSettingsUncondensed: TableUtil.removeDuplicateColumnVisualSettings(columnVisualSettingsUncondensed) });
    },
    setCurrentColumnVisualSettings: (columnVisualSettings: TableColumnVisualSettings[]) => {
      const { isCondensed } = get();
      const uniqueColumnVisualSettings = TableUtil.removeDuplicateColumnVisualSettings(columnVisualSettings);
      if (isCondensed) {
        set({ columnVisualSettingsCondensed: uniqueColumnVisualSettings });
      } else {
        set({ columnVisualSettingsUncondensed: uniqueColumnVisualSettings });
      }
    },
    setFilters: (filters: Filters, filterDimensions: FilterDimension[], frontendFilterPriorities: string[]) => {
      const { navigateFunction, showMissingValuesFilter } = get();
      filters.forEach(filter => {
        filter.setIncludeMissingValues(false);
      });
      set({ filterDimensions, filters, frontendFilterPriorities });
      set({ backendFilters: filters.filter(filter => filter.filterMode === FILTER_MODE.BACKEND) });
      set({
        frontendFilters: Object.fromEntries(frontendFilterPriorities.map(filterPriority => [filterPriority, filters.filter(filter => filter.filterPriority === filterPriority)])),
      });
      if (navigateFunction) {
        const searchParams = new URLSearchParams(WindowService.getInstance().window.document.location.search);
        filters.forEach(filter => {
          const searchParamStringValue = searchParams.get(filter.id);
          if (!searchParamStringValue) {
            return;
          }
          filter.setFilterValue(filter.fromURLSearchParameterValue(searchParamStringValue));
          if (!showMissingValuesFilter) {
            filter.setIncludeMissingValues(false);
          }
        });
      }
    },
    setFilterValue: async (id: string, value: unknown, includeMissingValues?: boolean) => {
      const { filterDimensions, filters, setFilterValues, setVisibleFilterWithinDimension, showMissingValuesFilter } = get();
      const filterValues: FilterValues = {};
      let foundFilter: UnwrapArray<Filters>;
      filters.forEach(filter => {
        if (filter.id === id) {
          filterValues[id] = value;
          foundFilter = filter;
        } else {
          filterValues[filter.id] = filter.filterValue;
        }
        if (showMissingValuesFilter) {
          filterValues[filter.includeMissingValuesFormFieldName] = filter.id === id
            ? includeMissingValues ?? filter.includeMissingValues
            : filter.includeMissingValues;
        }
      });

      if (foundFilter?.filterDimensionId) {
        const filterDimension = filterDimensions.find(f => f.id === foundFilter.filterDimensionId);
        const otherFiltersWithinDimension = filters.filter(filter => filter.filterDimensionId === filterDimension.id && filter.id !== foundFilter.id);
        otherFiltersWithinDimension.forEach(filter => {
          filterValues[filter.id] = filter.initialFilterValue;
          if (showMissingValuesFilter) {
            filterValues[filter.includeMissingValuesFormFieldName] = false;
          }
        });
        setVisibleFilterWithinDimension(foundFilter.filterDimensionId, foundFilter.id);
      }
      await setFilterValues(filterValues);
    },
    setFilterValues: async (filterValues: FilterValues) => {
      const { fetchData, filters, frontendFilterPriorities, navigateFunction, reloadFilterData, reloadSelectedIds, showMissingValuesFilter, updateUrl } = get();
      const backendFilterValues: FilterValues = {};
      const frontendFilterValues: { [key: string]: FilterValues } = {};

      const previousBackendFilterValues: FilterValues = {};
      const previousFrontendFilterValues: { [key: string]: FilterValues } = {};

      filters.forEach(filter => {
        if (filter.filterMode === FILTER_MODE.BACKEND) {
          previousBackendFilterValues[filter.id] = {
            filterValue: filter.filterValue,
            includeMissingValues: filter.includeMissingValues,
          };
        }
        if (filter.filterMode === FILTER_MODE.FRONTEND) {
          previousFrontendFilterValues[filter.filterPriority] = previousFrontendFilterValues[filter.filterPriority] || {};
          previousFrontendFilterValues[filter.filterPriority][filter.id] = {
            filterValue: filter.filterValue,
            includeMissingValues: filter.includeMissingValues,
          };
        }
      });

      const newFilters = produce(filters, (draft) => {
        draft.forEach(filter => {
          if (filterValues[filter.id] !== undefined) {
            filter.setFilterValue(filterValues[filter.id]);
          }
          const includeMissingValues = filterValues[filter.includeMissingValuesFormFieldName];
          if (showMissingValuesFilter && includeMissingValues !== undefined) {
            if (typeof includeMissingValues !== 'boolean') {
              throw new TypeError('Missing-value filter setting must be a boolean.');
            }
            filter.setIncludeMissingValues(includeMissingValues);
          }
        });
        return draft;
      });
      set({ filters: newFilters });

      if (navigateFunction) {
        const url = new URL(document.location.href);
        let searchParams = url.searchParams;
        newFilters.forEach(filter => {
          if (!filter.isFilterActive()) {
            searchParams.delete(filter.id);
            return;
          }
          searchParams = updateSearchParams(filter.id, filter.toURLSearchParameterValue(), searchParams);
        });
        await updateUrl(searchParams);
      }

      newFilters.forEach(filter => {
        if (filter.filterMode === FILTER_MODE.BACKEND) {
          backendFilterValues[filter.id] = {
            filterValue: filter.filterValue,
            includeMissingValues: filter.includeMissingValues,
          };
        }
        if (filter.filterMode === FILTER_MODE.FRONTEND) {
          frontendFilterValues[filter.filterPriority] = frontendFilterValues[filter.filterPriority] || {};
          frontendFilterValues[filter.filterPriority][filter.id] = {
            filterValue: filter.filterValue,
            includeMissingValues: filter.includeMissingValues,
          };
        }
      });

      const backendFilerValuesDiff = ObjectUtil.getObjectDiff(previousBackendFilterValues, backendFilterValues);
      if (backendFilerValuesDiff.length > 0) {
        await fetchData();
        return;
      }

      const fistFilterPriorityToFilterFrom = frontendFilterPriorities.find(filterPriority => {
        const filterValuesDiff = ObjectUtil.getObjectDiff(previousFrontendFilterValues[filterPriority], frontendFilterValues[filterPriority]);
        if (filterValuesDiff.length > 0) {
          return filterPriority;
        }
        return null;
      });
      reloadFilterData(fistFilterPriorityToFilterFrom);
      reloadSelectedIds();
    },
    setIsCondensed: (isCondensed: boolean) => {
      const { columns } = get();
      set((state) => {
        return {
          ...state,
          columnVisualSettingsCondensed: isCondensed ? state.columnVisualSettingsCondensed ?? TableUtil.createCondensedVisualColumnSettingsFromColumnSettings(columns, state.columnVisualSettingsUncondensed, state.config.condensedWidthPx) : state.columnVisualSettingsCondensed,
          isCondensed,
        };
      });
    },
    setNavigateFunction: (navigateFunction: NavigateFunction) => {
      set({ navigateFunction });
    },
    setSelectedIds: (selectedIds: string[]) => {
      set({ selectedIds });
    },
    setSortedIds: (sortedIds: string[]) => {
      set({ sortedIds });
    },
    setSorting: async (sortByField: string, sortDirection: TableSortDirection) => {
      const { reloadSortedData, sortByField: currentSortByField, sortDirection: currentSortDirection, updateUrl } = get();
      if (currentSortByField === sortByField && currentSortDirection === sortDirection) {
        return;
      }
      await updateUrl(updateSearchParams('sortByField', sortByField));
      await updateUrl(updateSearchParams('sortDirection', sortDirection));
      set({ sortByField, sortDirection });
      reloadSortedData();
    },
    setVisibleFilterWithinDimension: (filterDimensionId: string, filterId: string) => {
      const { visibleFilterWithinDimensions } = get();

      set({
        visibleFilterWithinDimensions: {
          ...visibleFilterWithinDimensions,
          [filterDimensionId]: filterId,
        },
      });
    },
    setVisibleFilterWithinDimensions: (visibleFilterWithinDimensions) => {
      set({ visibleFilterWithinDimensions });
    },
    unselectId: (id: string) => {
      const { selectedIds, setSelectedIds } = get();
      if (selectedIds.includes(id)) {
        setSelectedIds(selectedIds.filter(x => x !== id));
      }
    },
    updateUrl: async (searchParams: URLSearchParams) => {
      const { navigateFunction } = get();
      if (!navigateFunction) {
        return;
      }
      await navigateFunction(`${location.pathname}?${searchParams.toString()}`, { replace: true });
    },
  };
};

export const createTableStore = <TData, TDataContext = null>(kwArgs: CreateTableStoreKwArgs<TData, TDataContext>) => {
  const { storageNamePostFix, storageVersion, ...initialStateParams } = kwArgs;
  const initialState = createTableStoreInitialState<TData, TDataContext>(initialStateParams);

  if (!storageNamePostFix) {
    return createStore<TableStore<TData, TDataContext>>()(

      (set, get) => {
        return {
          ...initialState,
          ...createTableStoreActions<TData, TDataContext>({ get, set }),
        };
      },
    );
  }

  return createStore<TableStore<TData, TDataContext>>()(

    persist(
      (set, get) => {
        return {
          ...initialState,
          ...createTableStoreActions<TData, TDataContext>({ get, set }),
        };
      },
      createTableStorePersistConfiguration<TData, TDataContext, TableStore<TData, TDataContext>>(storageNamePostFix, storageVersion),
    ),
  );
};
