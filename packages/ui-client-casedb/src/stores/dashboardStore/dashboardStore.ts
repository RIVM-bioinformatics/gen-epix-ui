import { container } from 'tsyringe';
import { createStore } from 'zustand';
import { produce } from 'immer';
import { t } from 'i18next';
import difference from 'lodash/difference';
import last from 'lodash/last';
import { persist } from 'zustand/middleware';
import type {
  CaseDbCase,
  CaseDbCaseQuery,
  CaseDbCaseQueryResult,
  CaseDbCol,
  CaseDbCompleteCaseType,
  CaseDbCompositeFilter,
  CaseDbPhylogeneticTree,
} from '@gen-epix/api-casedb';
import { CaseDbCaseApi } from '@gen-epix/api-casedb';
import type { CommonDbFiltersInner } from '@gen-epix/api-commondb';
import { AxiosUtil } from '@gen-epix/ui-client-common/utils/AxiosUtil';
import { TableConfigUtil } from '@gen-epix/ui-client-common/utils/TableConfigUtil';
import {
  createTableStoreActions,
  createTableStoreInitialState,
  createTableStorePersistConfiguration,
} from '@gen-epix/ui-core-table/stores/tableStore';
import { FILTER_MODE } from '@gen-epix/ui-core-filters/classes/abstracts/FilterAbstract';
import { NotificationService } from '@gen-epix/ui-client-common/classes/services/NotificationService';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';
import type {
  CreateTableStoreInitialStateKwArgs,
  CreateTableStoreKwArgs,
  TableStoreActions,
  TableStoreState,
} from '@gen-epix/ui-core-table/stores/tableStore';
import type {
  Filters,
  FilterValues,
} from '@gen-epix/ui-core-filters/models/filter.models';
import cloneDeep from 'lodash/cloneDeep';
import { ObjectUtil } from '@gen-epix/ui-core/utils/ObjectUtil';
import type { TreeNode } from '@gen-epix/ui-phylogenetic-tree/models/tree.models';
import { NewickUtil } from '@gen-epix/ui-phylogenetic-tree/utils/NewickUtil';
import { TreeService } from '@gen-epix/ui-phylogenetic-tree/classes/services/TreeService';

import type { FindSimilarCasesResult } from '../../models/case-db.models';
import type { TreeWidgetDataPersistable } from '../../models/dashboard.models';
import type {
  StratifiableColumn,
  Stratification,
} from '../../models/stratification.models';
import { STRATIFICATION_MODE } from '../../models/stratification.models';
import {
  SELECTION_FILTER_GROUP,
  TREE_FILTER_GROUP,
} from '../../utils/CaseTypeUtil';
import { FilterUtil } from '../../utils/FilterUtil';
import type { CaseDbConfig } from '../../models/config.models';
import { CASEDB_QUERY_KEY } from '../../constants/query.constants';
import { SelectionFilter } from '../../classes/filters/SelectionFilter';
import { TreeFilter } from '../../classes/filters/TreeFilter';
import { StratificationUtil } from '../../utils/StratificationUtil';
import { TreeWidgetUtil } from '../../utils/TreeWidgetUtil';
import { DASHBOARD_COMPONENT_NAME } from '../../constants/dashboard.constants';

export interface CreateDashboardStoreInitialStateKwArgs extends Omit<CreateTableStoreInitialStateKwArgs<CaseDbCase, CaseDbCompleteCaseType>, 'config'> {
  caseSetId: string;
  completeCaseType: CaseDbCompleteCaseType;
  config: CaseDbConfig;
}

export type CreateDashboardStoreKwArgs = {
  caseSetId: string;
  completeCaseType: CaseDbCompleteCaseType;
  config: CaseDbConfig;
} & Omit<CreateTableStoreKwArgs<CaseDbCase, CaseDbCompleteCaseType>, 'config'>;

export type DashboardStore = DashboardStoreActions & DashboardStoreState;
interface DashboardStoreActions extends TableStoreActions<CaseDbCase, CaseDbCompleteCaseType> {
  addTreeFilter: (nodeId: string) => Promise<void>;
  destroy: () => void;
  expandZone: (zone: string) => void;
  getWidgetData: <TData>(widgetName: string) => TData;
  getWidgetDataPersistable: <TData>(widgetName: string) => TData;
  mutateCachedCase: (caseId: string, item: CaseDbCase) => void;
  reloadFieldStratification: () => void;
  reloadStratifyableColumns: () => void;
  reloadTree: () => void;
  removeTreeFilter: () => Promise<void>;
  resetTreeAddresses: () => void;
  setFindSimilarCasesResults: (findSimilarCasesResults: FindSimilarCasesResult[]) => Promise<void>;
  setNumVisibleAttributesInSummary: (numVisibleAttributesInSummary: number) => void;
  setPhylogeneticTreeResponse: (phylogeneticTree: CaseDbPhylogeneticTree) => void;
  stratify: (mode: STRATIFICATION_MODE, col?: CaseDbCol, treeCutoffDistance?: number) => void;
  treeFilterStepOut: () => Promise<void>;
  updateWidgetData: <TData, TPartialData = Partial<TData>>(widgetName: string, data: TPartialData) => void;
  updateWidgetDataPersistable: <TData, TPartialData = Partial<TData>>(widgetName: string, data: TPartialData) => void;
}
interface DashboardStoreState extends TableStoreState<CaseDbCase, CaseDbCompleteCaseType> {
  caseSetId: string;
  completeCaseType: CaseDbCompleteCaseType;
  expandedZone: string;
  findSimilarCasesResults: FindSimilarCasesResult[];
  isMaxResultsExceeded: boolean;
  isMaxResultsExceededDismissed: boolean;
  newick: string;
  numVisibleAttributesInSummary: number;
  stratification: Stratification;
  stratifyableColumns: StratifiableColumn[];
  tree: TreeNode;
  treeAddresses: {
    [key: string]: {
      addresses: { [key: string]: string };
      algorithmCode: string;
    };
  };
  treeResponse: TreeNode;
  widgetData: {
    [key: string]: {
      [key: string]: unknown;
    };
  };
  widgetDataPersistable: {
    [key: string]: {
      [key: string]: unknown;
    };
  };

}

const createDashboardStoreInitialState = (kwArgs: CreateDashboardStoreInitialStateKwArgs): DashboardStoreState => {
  const { caseSetId, completeCaseType, config, ...createTableStoreInitialStateKwArgs } = kwArgs;

  return {
    ...createTableStoreInitialState<CaseDbCase, CaseDbCompleteCaseType>({ ...createTableStoreInitialStateKwArgs, config: TableConfigUtil.createTableConfig(config) }),
    caseSetId,
    completeCaseType,
    dataContext: completeCaseType,
    expandedZone: null,
    filteredData: {
      [SELECTION_FILTER_GROUP]: [],
      [TREE_FILTER_GROUP]: [],
    },
    findSimilarCasesResults: [],
    frontendFilterPriorities: [SELECTION_FILTER_GROUP, TREE_FILTER_GROUP],
    isMaxResultsExceeded: false,
    isMaxResultsExceededDismissed: false,
    newick: null,
    numVisibleAttributesInSummary: config.epi.INITIAL_NUM_VISIBLE_ATTRIBUTES_IN_CASE_SUMMARY,
    stratification: null,
    stratifyableColumns: [],
    tree: null,
    treeAddresses: {},
    treeResponse: null,
    widgetData: Object.entries(config.dashboard.WIDGETS).reduce((acc, [widgetName, widgetConfig]) => {
      acc[widgetName] = cloneDeep(widgetConfig.dataDefaultValues);
      return acc;
    }, {} as { [key: string]: { [key: string]: unknown } }),
    widgetDataPersistable: Object.entries(config.dashboard.WIDGETS).reduce((acc, [widgetName, widgetConfig]) => {
      acc[widgetName] = cloneDeep(widgetConfig.dataPersistableDefaultValues ?? widgetConfig.dataDefaultValues);
      return acc;
    }, {} as { [key: string]: { [key: string]: unknown } }),
  };
};

export const createDashboardStore = (kwArgs: CreateDashboardStoreKwArgs) => {
  const { caseSetId, completeCaseType, config, ...createTableStoreKwArgs } = kwArgs;
  const tableStorePersistConfiguration = createTableStorePersistConfiguration<CaseDbCase, CaseDbCompleteCaseType, DashboardStore>(kwArgs.storageNamePostFix, kwArgs.storageVersion, (state) => {
    return {
      numVisibleAttributesInSummary: state.numVisibleAttributesInSummary,
      sortByField: undefined,
      sortDirection: undefined,
      widgetDataPersistable: state.widgetDataPersistable,
    };
  });
  const partializeTableStoreState = tableStorePersistConfiguration.partialize;
  const mergeTableStoreState = tableStorePersistConfiguration.merge;
  const dashboardStorePersistConfiguration = {
    ...tableStorePersistConfiguration,
    merge: (persistedState: unknown, currentState: DashboardStore): DashboardStore => {
      const mergedState = mergeTableStoreState(persistedState, currentState);
      const widgetDataPersistable = produce(mergedState.widgetDataPersistable, (draft) => {
        if (!draft[DASHBOARD_COMPONENT_NAME.TREE]) {
          draft[DASHBOARD_COMPONENT_NAME.TREE] = currentState.widgetDataPersistable[DASHBOARD_COMPONENT_NAME.TREE];
        }

        const treeWidgetData = draft[DASHBOARD_COMPONENT_NAME.TREE];
        treeWidgetData.treeConfiguration = TreeWidgetUtil.resolveTreeConfiguration(treeWidgetData.treeConfiguration, completeCaseType);
      });

      return { ...mergedState, widgetDataPersistable };
    },
    partialize: (state: DashboardStore): DashboardStore => {
      const partializedState = partializeTableStoreState(state);
      const widgetDataPersistable = produce(partializedState.widgetDataPersistable, (draft) => {
        const treeWidgetData = draft[DASHBOARD_COMPONENT_NAME.TREE];
        treeWidgetData.treeConfiguration = TreeWidgetUtil.treeConfigurationReplacer('treeConfiguration', treeWidgetData.treeConfiguration);
      });

      return { ...partializedState, widgetDataPersistable };
    },
  };

  const dashboardStore = createStore<DashboardStore>()(
    persist(
      (set, get) => {
        const initialState = createDashboardStoreInitialState({
          caseSetId,
          completeCaseType,
          config,
          ...createTableStoreKwArgs,
        });
        const tableStoreActions = createTableStoreActions<CaseDbCase, CaseDbCompleteCaseType>({
          get,
          set,
        });

        return {
          ...initialState,
          ...tableStoreActions,
          addTreeFilter: async (nodeId: string) => {
            const { filters, reloadSelectedIds, resetTreeAddresses, setFilterValue } = get();
            resetTreeAddresses();
            const treeFilter = filters.find(filter => filter instanceof TreeFilter);
            await setFilterValue(treeFilter.id, nodeId);
            reloadSelectedIds();
          },
          destroy: () => {
            tableStoreActions.destroy();
          },
          expandZone: (expandedZone: string) => {
            set({ expandedZone });
          },
          fetchData: async () => {
            set({ dataError: null, isMaxResultsExceeded: false, isMaxResultsExceededDismissed: false });
            const { fetchAbortController: previousFetchAbortController, findSimilarCasesResults, globalAbortSignal } = get();
            const queryClient = container.resolve(QueryClientService).queryClient;

            const similarCaseIds = findSimilarCasesResults.flatMap(result => result.similarCaseIds);

            if (previousFetchAbortController && !previousFetchAbortController.signal.aborted) {
              previousFetchAbortController.abort();
            }
            const fetchAbortController = new AbortController();
            const globalAbortSignalListener = () => {
              fetchAbortController.abort();
              globalAbortSignal.removeEventListener('abort', globalAbortSignalListener);
            };
            globalAbortSignal.addEventListener('abort', globalAbortSignalListener);

            set({ fetchAbortController });
            set({ isDataLoading: true });
            const { setBaseData } = get();
            const filters = get().filters as Filters<SelectionFilter | TreeFilter, CommonDbFiltersInner>;
            const activeFilters = filters
              .filter(filter => filter.filterMode === FILTER_MODE.BACKEND && filter.isFilterActive())
              .map(activeFilter => {
                const valueFilter = activeFilter.isInitialFilterValue(activeFilter.filterValue)
                  ? undefined
                  : activeFilter.toBackendFilter();
                return activeFilter.toBackendFilterWithMissingValues(valueFilter);
              })
              .filter((backendFilter): backendFilter is CommonDbFiltersInner => !!backendFilter);
            const compositeFilter: CaseDbCompositeFilter = activeFilters.length
              ? {
                filters: activeFilters,
                operator: 'AND',
                type: 'COMPOSITE',
              }
              : undefined;

            const caseQuery: CaseDbCaseQuery = {
              case_set_ids: caseSetId ? [caseSetId] : undefined,
              case_type_id: completeCaseType.id,
              filter: compositeFilter,
            };
            const retrieveCaseIdsByQueryQueryKey = [CASEDB_QUERY_KEY.CASE_IDS_BY_QUERY, completeCaseType.id, JSON.stringify(caseQuery)];

            try {
              let currentCaseIdsByQueryResponse = container.resolve(QueryClientService).getValidQueryData<CaseDbCaseQueryResult>(retrieveCaseIdsByQueryQueryKey);
              if (!currentCaseIdsByQueryResponse) {
                const retrieveCaseIdsByQueryResponse = (await container.resolve(CaseDbCaseApi).retrieveCaseIdsByQuery(caseQuery, { signal: fetchAbortController.signal })).data;
                currentCaseIdsByQueryResponse = retrieveCaseIdsByQueryResponse;
                queryClient.setQueryData(retrieveCaseIdsByQueryQueryKey, currentCaseIdsByQueryResponse);
              }

              // Note:  Combine the case ids from the query with similar case ids from the "find similar cases" feature, to make sure the similar cases are included in the data even if they do not match the current filters.
              //        It's possible the user added similar cases to the current case_set after. Then the case will be included in the query AND the similar case result. So we need to make sure to only include unique case ids.
              const caseIds = [...new Set([...currentCaseIdsByQueryResponse.case_ids, ...similarCaseIds])];

              const currentCases = container.resolve(QueryClientService).getValidQueryData<CaseDbCase[]>(container.resolve(QueryClientService).getGenericKey(CASEDB_QUERY_KEY.CASES_LAZY));
              const currentCaseIds = (currentCases ?? []).map(x => x.id);
              const missingCaseIds = difference(caseIds, currentCaseIds);
              if (missingCaseIds.length) {
                const missingCasesResult = (await container.resolve(CaseDbCaseApi).retrieveCasesByIds({
                  case_ids: missingCaseIds,
                  case_type_id: completeCaseType.id,
                }, { signal: fetchAbortController.signal })).data;
                queryClient.setQueryData(container.resolve(QueryClientService).getGenericKey(CASEDB_QUERY_KEY.CASES_LAZY), [...currentCases ?? [], ...missingCasesResult]);
              }

              const casesMap = new Map((container.resolve(QueryClientService).getValidQueryData<CaseDbCase[]>(container.resolve(QueryClientService).getGenericKey(CASEDB_QUERY_KEY.CASES_LAZY)) ?? []).map(x => [x.id, x]));
              casesMap.forEach((item) => {
                queryClient.setQueryData(container.resolve(QueryClientService).getGenericKey(CASEDB_QUERY_KEY.CASES_LAZY, item.id), item);
              });
              const cases = caseIds.map(id => casesMap.get(id));

              setBaseData(cases);
              set({ isDataLoading: false, isMaxResultsExceeded: currentCaseIdsByQueryResponse.is_max_results_exceeded });
            } catch (error: unknown) {
              if (get().fetchAbortController === fetchAbortController) {
                set({ isDataLoading: false });
                if (!AxiosUtil.isAxiosCanceledError(error)) {
                  set({ dataError: error as Error });
                }
              }
            } finally {
              globalAbortSignal.removeEventListener('abort', globalAbortSignalListener);
            }
          },
          getWidgetData: <TData>(widgetName: string): TData => {
            const widgetData = get().widgetData[widgetName];
            return widgetData as TData;
          },
          getWidgetDataPersistable: <TData>(widgetName: string): TData => {
            const widgetData = get().widgetDataPersistable[widgetName];
            return widgetData as TData;
          },
          mutateCachedCase: (caseId: string, item: CaseDbCase) => {
            const queryClient = container.resolve(QueryClientService).queryClient;
            const currentCases = container.resolve(QueryClientService).getValidQueryData<CaseDbCase[]>(container.resolve(QueryClientService).getGenericKey(CASEDB_QUERY_KEY.CASES_LAZY));
            queryClient.setQueryData(container.resolve(QueryClientService).getGenericKey(CASEDB_QUERY_KEY.CASES_LAZY), currentCases.map(c => c.id === caseId ? item : c));
          },
          reloadFieldStratification: () => {
            const { stratification, stratify, stratifyableColumns } = get();
            if (stratification?.mode === STRATIFICATION_MODE.FIELD) {
              const activeStratifyableColumn = stratifyableColumns.find(c => c.col.ref_col_id === stratification.col.ref_col_id);
              if (!activeStratifyableColumn?.enabled) {
                // column no longer stratifiable
                container.resolve(NotificationService).showNotification({
                  message: t`The grouping column is no longer available. Grouping has been removed.`,
                  severity: 'info',
                });
                stratify(null);
                return;
              }
            }
            if (stratification?.mode === STRATIFICATION_MODE.TREE_CUTOFF) {
              stratify(STRATIFICATION_MODE.TREE_CUTOFF, undefined, stratification.treeCutoffDistance);
            }
          },
          reloadFilterData: () => {
            const { reloadFieldStratification, reloadStratifyableColumns } = get();
            tableStoreActions.reloadFilterData();
            reloadStratifyableColumns();
            reloadFieldStratification();
          },
          // Private
          reloadFilterPriorityData: (filterPriority: string, data: CaseDbCase[]): CaseDbCase[] => {
            const { filters, reloadTree } = get();
            if (filterPriority === SELECTION_FILTER_GROUP) {
              const selectionFilter = filters.find(filter => filter instanceof SelectionFilter);
              let filteredCases: CaseDbCase[];
              if (!selectionFilter.isInitialFilterValue()) {
                const caseIdsInSelection = selectionFilter.filterValue;
                filteredCases = data.filter(c => caseIdsInSelection.includes(c.id));
              } else {
                filteredCases = data;
              }
              return filteredCases;
            }
            if (filterPriority === TREE_FILTER_GROUP) {
              const treeFilter = filters.find(filter => filter instanceof TreeFilter);
              reloadTree();
              const { tree } = get();
              let filteredCases: CaseDbCase[];
              if (!treeFilter.isInitialFilterValue()) {
                const { subTreeLeaveNames } = tree;
                filteredCases = data.filter(c => subTreeLeaveNames.includes(c.id));
              } else {
                filteredCases = data;
              }
              return filteredCases;
            }
            throw new Error(`Unknown filter group: ${filterPriority}`);
          },
          reloadStratifyableColumns: () => {
            const { filteredData, frontendFilterPriorities } = get();

            const data = filteredData[last(frontendFilterPriorities)];
            const stratifyableColumns = StratificationUtil.getStratifyableColumns({
              completeCaseType,
              data,
            });
            set({ stratifyableColumns });
          },
          reloadTree: () => {
            const { filters, getWidgetDataPersistable, treeResponse } = get();
            const treeConfiguration = getWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE).treeConfiguration;
            const zoomedInTreeNodeName = filters.find(filter => filter instanceof TreeFilter)?.filterValue;
            const tree = zoomedInTreeNodeName ? container.resolve(TreeService).findNewTreeRoot(treeResponse, zoomedInTreeNodeName, 'node') : treeResponse;
            if (tree) {
              set({
                treeAddresses: {
                  ...get().treeAddresses,
                  [treeConfiguration.col.id]: {
                    addresses: container.resolve(TreeService).createTreeAddresses(tree),
                    algorithmCode: treeConfiguration.treeAlgorithm.code,
                  },
                },
              });
            }
            set({ tree });
          },
          removeTreeFilter: async () => {
            const { filters, resetTreeAddresses, setFilterValue } = get();
            const treeFilter = filters.find(filter => filter instanceof TreeFilter);
            if (treeFilter.filterValue) {
              resetTreeAddresses();
              await setFilterValue(treeFilter.id, treeFilter.initialFilterValue);
            }
          },
          resetTreeAddresses: () => {
            set({ treeAddresses: {} });
          },
          // Overwrite table store actions
          setFilterValues: async (filterValues: FilterValues) => {
            const { filters: prevFilters } = get();
            const previousFilterValues: FilterValues = {};
            prevFilters.forEach(filter => {
              previousFilterValues[filter.id] = filter.filterValue;
            });
            const filterValuesDiff = ObjectUtil.getObjectDiff(previousFilterValues, filterValues);
            const treeFilter = prevFilters.find(filter => filter instanceof TreeFilter);
            const hadTreeFilter = !treeFilter.isInitialFilterValue(previousFilterValues[treeFilter.id]);
            if (hadTreeFilter && !filterValuesDiff.includes(treeFilter.id)) {
              container.resolve(NotificationService).showNotification({
                message: t`The tree filter has automatically been removed, because it's incompatible with the results of the other filters.`,
                severity: 'info',
              });
              await tableStoreActions.setFilterValues({
                ...filterValues,
                [treeFilter.id]: treeFilter.initialFilterValue,
              });
            } else {
              await tableStoreActions.setFilterValues(filterValues);
            }
          },
          setFindSimilarCasesResults: async (findSimilarCasesResults: FindSimilarCasesResult[]) => {
            const { filters, stratification, stratify } = get();
            const filterValues: FilterValues = {};
            filters.forEach(filter => {
              filterValues[filter.id] = filter.filterValue;
            });
            const treeFilter = filters.find(filter => filter instanceof TreeFilter);
            const hasTreeFilter = !treeFilter.isInitialFilterValue(filterValues[treeFilter.id]);
            if (hasTreeFilter) {
              container.resolve(NotificationService).showNotification({
                message: t`The tree filter has automatically been removed, because it's incompatible with the results of "Find Similar Cases".`,
                severity: 'info',
              });
              await tableStoreActions.setFilterValues({
                ...filterValues,
                [treeFilter.id]: treeFilter.initialFilterValue,
              });
            }
            set({ findSimilarCasesResults });
            await get().fetchData();
            if (stratification?.mode === STRATIFICATION_MODE.SIMILAR_CASES) {
              stratify(STRATIFICATION_MODE.SIMILAR_CASES);
            }
          },
          setNumVisibleAttributesInSummary: (numVisibleAttributesInSummary: number) => {
            set({ numVisibleAttributesInSummary });
          },

          setPhylogeneticTreeResponse: (phylogeneticTree: CaseDbPhylogeneticTree) => {
            const { newick, reloadSelectedIds, reloadSortedData, reloadTree } = get();

            if (newick === phylogeneticTree.newick_repr) {
              return;
            }

            if (phylogeneticTree.newick_repr && phylogeneticTree.newick_repr.trim().length > 0 && phylogeneticTree.newick_repr !== '();') {
              // parse the newick into a tree
              const parsedTree = NewickUtil.parse(phylogeneticTree.newick_repr);
              const fallbackDistance = phylogeneticTree.protocol_id
                ? completeCaseType.genetic_distance_protocols[phylogeneticTree.protocol_id]?.seqdb_max_stored_distance ?? undefined
                : undefined;
              const sanitizedTree = container.resolve(TreeService).sanitizeTree(parsedTree, fallbackDistance);

              // the tree determines the order of the line list
              const sortedIds = NewickUtil.getSortedNames(sanitizedTree);

              set({
                newick: phylogeneticTree.newick_repr,
                sortedIds,
                tree: sanitizedTree,
                treeResponse: sanitizedTree,
              });
            } else {
              set({
                newick: phylogeneticTree.newick_repr,
                sortedIds: [],
                tree: null,
                treeResponse: null,
              });
            }

            reloadTree();
            reloadSortedData();
            reloadSelectedIds();
            const { stratification } = get();
            if (stratification?.mode === STRATIFICATION_MODE.TREE_CUTOFF) {
              const treeConfiguration = get().getWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE).treeConfiguration;
              if (get().tree && treeConfiguration?.treeAlgorithm.is_ultrametric === true) {
                get().stratify(STRATIFICATION_MODE.TREE_CUTOFF, undefined, stratification.treeCutoffDistance);
              } else {
                get().stratify(null);
              }
            }
          },
          setSelectedIds: (selectedIds: string[]) => {
            tableStoreActions.setSelectedIds(selectedIds);

            const { stratification, stratify } = get();

            // Apply stratification
            if (selectedIds.length && (!stratification || stratification?.mode === STRATIFICATION_MODE.SELECTION)) {
              stratify(STRATIFICATION_MODE.SELECTION);
            } else if (stratification?.mode === STRATIFICATION_MODE.SELECTION && !selectedIds.length) {
              stratify(null);
            }
          },

          stratify: (mode: STRATIFICATION_MODE, col?: CaseDbCol, treeCutoffDistance?: number) => {
            const { filters, findSimilarCasesResults, newick, selectedIds, sortedData } = get();
            const treeConfiguration = get().getWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE).treeConfiguration;
            let treeCutoffClusters: string[][] | undefined;
            let treeCutoffSingletonCaseIds: string[] | undefined;
            if (mode === STRATIFICATION_MODE.TREE_CUTOFF
              && treeConfiguration?.treeAlgorithm.is_ultrametric === true
              && newick
              && treeCutoffDistance !== undefined) {
              const treeService = container.resolve(TreeService);
              const parsedTree = NewickUtil.parse(newick);
              const treeFilterNodeName = filters.find(filter => filter instanceof TreeFilter)?.filterValue;
              const cutoffRootNode = treeFilterNodeName
                ? treeService.findNewTreeRoot(parsedTree, treeFilterNodeName, 'node')
                : parsedTree;
              treeCutoffClusters = treeService.getTreeCutoffClusters(cutoffRootNode, treeCutoffDistance);
              treeCutoffSingletonCaseIds = treeService.getTreeCutoffSingletonCaseIds(cutoffRootNode);
            }
            set({
              stratification: StratificationUtil.getStratification({
                col,
                completeCaseType,
                mode,
                selectedIds,
                similarCaseIds: findSimilarCasesResults.flatMap(result => result.similarCaseIds),
                sortedData,
                treeCutoffClusters,
                treeCutoffDistance,
                treeCutoffSingletonCaseIds,
              }),
            });
          },
          treeFilterStepOut: async () => {
            const { filters, resetTreeAddresses, setFilterValue, treeResponse } = get();
            resetTreeAddresses();
            const treeFilter = filters.find(filter => filter instanceof TreeFilter);
            const zoomedInTreeNodeName = container.resolve(TreeService).findNewTreeRoot(treeResponse, treeFilter?.filterValue, 'parent').name;
            await setFilterValue(treeFilter.id, zoomedInTreeNodeName === treeResponse.name ? null : zoomedInTreeNodeName);
          },
          updateWidgetData: <T, TPartialData = Partial<T>>(widgetName: string, data: TPartialData) => {
            set({ widgetData: produce(get().widgetData, (draft) => ({ ...draft, [widgetName]: { ...draft[widgetName] as { [key: string]: T }, ...data } })) });
          },
          updateWidgetDataPersistable: <T, TPartialData = Partial<T>>(widgetName: string, data: TPartialData) => {
            set({ widgetDataPersistable: produce(get().widgetDataPersistable, (draft) => ({ ...draft, [widgetName]: { ...draft[widgetName] as { [key: string]: T }, ...data } })) });
          },
        };
      },
      dashboardStorePersistConfiguration,
    ),
  );
  dashboardStore.getState().setFilters(FilterUtil.createFilters(completeCaseType), FilterUtil.createFilterDimensions(completeCaseType), [SELECTION_FILTER_GROUP, TREE_FILTER_GROUP]);
  return dashboardStore;
};
