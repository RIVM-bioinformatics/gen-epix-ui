import { container } from 'tsyringe';
import {
  Box,
  Button,
  ListItemIcon,
  ListItemText,
  MenuItem,
} from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import ContentCutIcon from '@mui/icons-material/ContentCut';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import AssignmentLateIcon from '@mui/icons-material/AssignmentLate';
import type { ReactElement } from 'react';
import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from 'zustand';
import { useDebouncedCallback } from 'use-debounce';
import type {
  CaseDbCaseSeqDistance,
  CaseDbRetrievePhylogeneticTreeRequestBody,
} from '@gen-epix/api-casedb';
import { CaseDbCaseApi } from '@gen-epix/api-casedb';
import type { MenuItemData } from '@gen-epix/ui-core-components/models/nested-menu.models';
import { useConfig } from '@gen-epix/ui-client-common/hooks/useConfig';
import { Spinner } from '@gen-epix/ui-core-components/components/Spinner';
import { useQueryMemo } from '@gen-epix/ui-client-common/hooks/useQueryMemo';
import { Subject } from '@gen-epix/ui-core/classes/Subject';
import { PhylogeneticTree } from '@gen-epix/ui-phylogenetic-tree/components/PhylogeneticTree';
import type {
  PhylogeneticTreeHighlightedNodeNamesSubjectValue,
  PhylogeneticTreePathClickEvent,
  PhylogeneticTreeRef,
  PhylogeneticTreeViewState,
} from '@gen-epix/ui-phylogenetic-tree/components/PhylogeneticTree';
import { TreeService } from '@gen-epix/ui-phylogenetic-tree/classes/services/TreeService';
import { DistanceLabelUtil } from '@gen-epix/ui-phylogenetic-tree/utils/DistanceLabelUtil';
import { NewickUtil } from '@gen-epix/ui-phylogenetic-tree/utils/NewickUtil';
import { QueryClientService } from '@gen-epix/ui-client-common/classes/services/QueryClientService';

import { EventBusService } from '../../../classes/services/EventBusService';
import type {
  DashboardTreeSettings,
  TreeConfiguration,
  TreeWidgetData,
  TreeWidgetDataPersistable,
} from '../../../models/dashboard.models';
import type { Highlighting } from '../../../models/case-db.models';
import { DashboardStoreContext } from '../../../stores/dashboardStore';
import { SELECTION_FILTER_GROUP } from '../../../utils/CaseTypeUtil';
import { CaseDbDownloadUtil } from '../../../utils/CaseDbDownloadUtil';
import { TreeWidgetUtil } from '../../../utils/TreeWidgetUtil';
import type { ContextMenuConfigWithPosition } from '../ContextMenu';
import { ContextMenu } from '../ContextMenu';
import { TreeDescription } from '../TreeDescription';
import { TreeLineListLinkToggle } from '../TreeLineListLinkToggle';
import { WidgetUnavailable } from '../WidgetUnavailable';
import { CASEDB_QUERY_KEY } from '../../../constants/query.constants';
import type { CaseDbConfig } from '../../../models/config.models';
import { STRATIFICATION_MODE } from '../../../models/stratification.models';
import { TreeFilter } from '../../../classes/filters/TreeFilter';
import { DashboardWidget } from '../Dashboard';
import { DASHBOARD_COMPONENT_NAME } from '../../../constants/dashboard.constants';
import { DashboardContext } from '../Dashboard/context/DashboardContext';
import { UserProfileStoreContext } from '../../../stores/userProfileStore/userProfileStoreContext';

import { TreeCutoffDialog } from './TreeCutoffDialog';
import type { TreeCutoffDialogRefMethods } from './TreeCutoffDialog';

type ZoomInMenuItemConfig = {
  caseIds?: string[];
  cutoffDistance: number;
  rootId?: string;
};

export const TreeWidget = () => {
  const { t } = useTranslation();
  const config = useConfig<CaseDbConfig>();
  const treeConfig = config.tree;
  const [treeCanvas, setTreeCanvas] = useState<HTMLCanvasElement>();
  const [isTreeLinked, setIsTreeLinked] = useState(true);
  const treeRef = useRef<PhylogeneticTreeRef>(null);
  const treeCutoffDialogRef = useRef<TreeCutoffDialogRefMethods>(null);
  const dashboardStore = use(DashboardStoreContext);
  const dashboardContext = use(DashboardContext);
  const userProfileStore = use(UserProfileStoreContext);
  const setPhylogeneticTreeResponse = useStore(dashboardStore, (state) => state.setPhylogeneticTreeResponse);
  const stratify = useStore(dashboardStore, (state) => state.stratify);
  const baseData = useStore(dashboardStore, (state) => state.baseData);
  const sortedData = useStore(dashboardStore, (state) => state.sortedData);
  const filteredCases = useStore(dashboardStore, (state) => state.filteredData[SELECTION_FILTER_GROUP]);
  const setSorting = useStore(dashboardStore, (state) => state.setSorting);
  const tree = useStore(dashboardStore, (state) => state.tree);
  const sortByField = useStore(dashboardStore, (state) => state.sortByField);
  const stratification = useStore(dashboardStore, (state) => state.stratification);
  const cutoffDistanceForAnchor = stratification?.mode === STRATIFICATION_MODE.TREE_CUTOFF
    ? stratification.treeCutoffDistance
    : undefined;
  const anchorGuides = useMemo(() => cutoffDistanceForAnchor === undefined ? [] : [cutoffDistanceForAnchor], [cutoffDistanceForAnchor]);
  const completeCaseType = useStore(dashboardStore, (state) => state.completeCaseType);
  const treeFilterNodeName = useStore(dashboardStore, (state) => state.filters.find(filter => filter instanceof TreeFilter)?.filterValue ?? null);
  const hasActiveTreeFilter = treeFilterNodeName !== null;
  const addTreeFilter = useStore(dashboardStore, (state) => state.addTreeFilter);
  const treeFilterStepOut = useStore(dashboardStore, (state) => state.treeFilterStepOut);
  const updateWidgetData = useStore(dashboardStore, (state) => state.updateWidgetData);
  const updateWidgetDataPersistable = useStore(dashboardStore, (state) => state.updateWidgetDataPersistable);
  const removeTreeFilter = useStore(dashboardStore, (state) => state.removeTreeFilter);
  const isCaseDataLoading = useStore(dashboardStore, (state) => state.isDataLoading);
  const newick = useStore(dashboardStore, (state) => state.newick);
  const resetTreeAddresses = useStore(dashboardStore, (state) => state.resetTreeAddresses);
  const isShowDistancesEnabled = useStore(userProfileStore, (state) => (state.dashboardWidgetSettings[DASHBOARD_COMPONENT_NAME.TREE] as DashboardTreeSettings).isShowDistancesEnabled);
  const isShowSupportLinesWhenUnlinkedEnabled = useStore(userProfileStore, (state) => (state.dashboardWidgetSettings[DASHBOARD_COMPONENT_NAME.TREE] as DashboardTreeSettings).isShowSupportLinesWhenUnlinkedEnabled);
  const [contextMenuConfig, setContextMenuConfig] = useState<ContextMenuConfigWithPosition | null>(null);
  const [zoomInMenuItemConfig, setZoomInMenuItemConfig] = useState<ZoomInMenuItemConfig>(null);
  const [extraLeafInfoId, setExtraLeafInfoId] = useState<string>(null);
  const [referenceCaseId, setReferenceCaseId] = useState<string>(null);
  const [treeConfiguration, setTreeConfiguration] = useState<TreeConfiguration>(dashboardStore.getState().getWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE).treeConfiguration);
  const treeHighlightingSubject = useMemo(() => new Subject<Highlighting>({
    caseIds: [],
    origin: null,
  }), []);
  const initialTreeViewState = useMemo<PhylogeneticTreeViewState>(() => {
    const widgetData = dashboardStore.getState().getWidgetData<TreeWidgetData>(DASHBOARD_COMPONENT_NAME.TREE);
    return {
      horizontalScrollPosition: widgetData?.horizontalScrollPosition !== undefined && !Number.isNaN(widgetData.horizontalScrollPosition) ? widgetData.horizontalScrollPosition : 0,
      verticalScrollPosition: widgetData?.verticalScrollPosition !== undefined && !Number.isNaN(widgetData.verticalScrollPosition) ? widgetData.verticalScrollPosition : 0,
      zoomLevel: widgetData?.zoomLevel !== undefined && !Number.isNaN(widgetData.zoomLevel) ? widgetData.zoomLevel : 1,
    };
  }, [dashboardStore]);

  const maxBranchLength = tree?.maxBranchLength?.toNumber();

  // Rounds the distances to the precision of the edge labels and computes the widest label once, so leaf labels can be padded to align.
  const selectSeqDistancesForReferenceCaseId = useCallback((data: CaseDbCaseSeqDistance[]) => {
    const referenceCase = data.find(x => x.id === referenceCaseId);
    if (!referenceCase?.distances) {
      return undefined;
    }
    const distances: Record<string, number> = {};
    let maxLabelLength = t`Ref.`.length;
    for (const [leafId, distance] of Object.entries(referenceCase.distances)) {
      const roundedDistance = DistanceLabelUtil.roundDistance(distance, maxBranchLength);
      distances[leafId] = roundedDistance;
      maxLabelLength = Math.max(maxLabelLength, String(roundedDistance).length);
    }
    return { distances, maxLabelLength };
  }, [maxBranchLength, referenceCaseId, t]);

  const { data: seqDistancesForReferenceCaseId, error: seqDistancesForReferenceCaseIdError, isLoading: isSeqDistancesForReferenceCaseIdLoading } = useQueryMemo({
    enabled: baseData.length > 0 && !!referenceCaseId,
    queryFn: async ({ signal }) => {
      const response = await container.resolve(CaseDbCaseApi).retrieveSeqDistancesByCases({
        case_ids: baseData.map(x => x.id),
        case_type_id: completeCaseType.id,
        filter_other_cases: true,
        genetic_distance_col_id: treeConfiguration.col.id,
      }, { signal });
      return response.data;
    },
    queryKey: container.resolve(QueryClientService).getGenericKey(CASEDB_QUERY_KEY.XXX_RETRIEVE_SEQ_DISTANCES_BY_CASES, baseData.map(x => x.id)),
    select: selectSeqDistancesForReferenceCaseId,
  });

  const sortedLeafNames = useMemo(() => {
    return sortedData.map(c => c.id);
  }, [sortedData]);

  const treeConfigurations = useMemo(() => TreeWidgetUtil.getTreeConfigurations(completeCaseType), [completeCaseType]);

  const treeCanvasAriaLabel = useMemo(() => {
    if (!treeConfiguration) {
      return t('Phylogenetic tree visualization');
    }

    const label = treeConfiguration.col?.label || t('data');
    const geneticDistanceProtocol = treeConfiguration.geneticDistanceProtocol?.name || t('unknown protocol');
    const treeAlgorithm = treeConfiguration.treeAlgorithm?.name || t('unknown algorithm');

    return t('Figure of a phylogenetic tree belonging to {{label}}. Generated using {{geneticDistanceProtocol}} and {{treeAlgorithm}}.', {
      geneticDistanceProtocol,
      label,
      treeAlgorithm,
    });
  }, [treeConfiguration, t]);

  useEffect(() => {
    const unsubscribeHighlightingManager = dashboardContext.highlightSubject.subscribe((highlighting) => {
      if (highlighting.origin === DASHBOARD_COMPONENT_NAME.TREE) {
        return;
      }
      treeHighlightingSubject.next(highlighting);
    });
    /* v8 ignore start -- treeHighlightingSubject only receives non-TREE origins (see the guard above), so this TREE-origin bridge never runs */
    const unsubscribeTreeHighlightingSubject = treeHighlightingSubject.subscribe((highlighting) => {
      if (highlighting.origin !== DASHBOARD_COMPONENT_NAME.TREE) {
        return;
      }
      dashboardContext.highlight(highlighting);
    });
    /* v8 ignore stop */

    return () => {
      unsubscribeHighlightingManager();
      unsubscribeTreeHighlightingSubject();
    };
  }, [dashboardContext, treeHighlightingSubject]);

  const caseIds = useMemo(() => filteredCases.map(c => c.id).sort((a, b) => a.localeCompare(b)), [filteredCases]);

  useEffect(() => {
    resetTreeAddresses();
  }, [caseIds, resetTreeAddresses]);

  const hasEnoughSequencesToShowTree = useMemo(() => caseIds.length >= 2 && caseIds.every(x => !!x), [caseIds]);
  const hasToManyResultsToShowTree = useMemo(() => caseIds.length > 0 && completeCaseType.props.read_max_tree_size > 0 && caseIds.length > completeCaseType.props.read_max_tree_size, [caseIds, completeCaseType.props.read_max_tree_size]);

  const retrievePhylogeneticTreeRequestBody = useMemo<CaseDbRetrievePhylogeneticTreeRequestBody>(() => ({
    case_ids: caseIds,
    case_type_id: completeCaseType.id,
    genetic_distance_col_id: treeConfiguration?.col.id,
    tree_algorithm_code: treeConfiguration?.treeAlgorithm.code,
  }), [caseIds, completeCaseType.id, treeConfiguration]);

  const { data: treeData, error: treeError, isLoading: isTreeLoading } = useQueryMemo({
    enabled: hasEnoughSequencesToShowTree && !!treeConfiguration && !hasToManyResultsToShowTree,
    queryFn: async ({ signal }) => {
      const response = await container.resolve(CaseDbCaseApi).retrievePhylogeneticTree(retrievePhylogeneticTreeRequestBody, { signal });
      return response.data;
    },
    queryKey: [CASEDB_QUERY_KEY.PHYLOGENETIC_TREE, JSON.stringify(retrievePhylogeneticTreeRequestBody)],
    retry: false,
    staleTime: Infinity,
  });

  const onOpenFiltersButtonClick = useCallback(() => {
    container.resolve(EventBusService).emit('openFiltersMenu');
  }, []);

  const isLoading = !!treeConfiguration && (isCaseDataLoading || (hasEnoughSequencesToShowTree && isTreeLoading));
  const isTreeUnavailable = !!seqDistancesForReferenceCaseIdError || hasToManyResultsToShowTree || !isCaseDataLoading && ((!isLoading && !!treeError) || !hasEnoughSequencesToShowTree || tree?.maxBranchLength?.toNumber() === 0 || tree?.size === 0 || !treeConfiguration || (!isLoading && tree === null));
  const shouldShowTree = !hasToManyResultsToShowTree && !!treeConfiguration && !isCaseDataLoading && !treeError && !isTreeLoading && tree?.size > 0 && hasEnoughSequencesToShowTree;

  const widgetUnavailableReason = useMemo<ReactElement | string>(() => {
    if (!isTreeUnavailable) {
      return null;
    }
    if (seqDistancesForReferenceCaseIdError) {
      return t`The phylogenetic tree cannot be displayed because there was an error retrieving sequence distances for the reference case.`;
    }
    if (!hasEnoughSequencesToShowTree) {
      return t`The phylogenetic tree cannot be displayed because there are not enough sequences available for the shown cases. A minimum of 2 sequences is required to generate a phylogenetic tree.`;
    }
    if (hasToManyResultsToShowTree) {
      return (
        (
          <>
            <Box
              sx={{
                marginBottom: 2,
              }}
            >
              {t('The phylogenetic tree cannot be displayed because the number of cases ({{caseCount}}) exceeds the maximum allowed number of cases ({{maxSize}}) to display a phylogenetic tree. Refine your filters to reduce the number of results.', {
                caseCount: caseIds.length,
                maxSize: completeCaseType.props.read_max_tree_size,
              })}
            </Box>
            <Button
              color={'inherit'}
              onClick={onOpenFiltersButtonClick}
              variant={'outlined'}
            >
              {t`Refine filters`}
            </Button>
          </>
        )
      );
    }
    if (hasEnoughSequencesToShowTree && !tree) {
      return t`The phylogenetic tree cannot be displayed because the tree could not be generated. Either there are no sequences available for the shown cases or the selected tree configuration does not yield a valid tree.`;
    }
  }, [caseIds.length, completeCaseType.props.read_max_tree_size, hasEnoughSequencesToShowTree, hasToManyResultsToShowTree, isTreeUnavailable, onOpenFiltersButtonClick, seqDistancesForReferenceCaseIdError, t, tree]);

  useEffect(() => {
    if (treeData) {
      setPhylogeneticTreeResponse(treeData);
    }
  }, [treeData, setPhylogeneticTreeResponse]);

  useEffect(() => {
    if (!treeConfigurations?.length) {
      setTreeConfiguration(null);
      updateWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE, {
        treeConfiguration: null,
      });
      return;
    }
    const newConfig = dashboardStore.getState().getWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE)?.treeConfiguration || treeConfigurations[0];

    setTreeConfiguration(newConfig);
    updateWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE, {
      treeConfiguration: newConfig,
    });
  }, [dashboardStore, treeConfigurations, updateWidgetDataPersistable]);

  const unlinkTree = useCallback(() => {
    treeRef.current?.unlink({
      positionX: 0,
      positionY: 0,
      zoomLevel: config.tree.INITIAL_UNLINKED_ZOOM_LEVEL,
    });
  }, [config.tree.INITIAL_UNLINKED_ZOOM_LEVEL]);

  useEffect(() => {
    if (sortByField && isTreeLinked && shouldShowTree) {
      unlinkTree();
    }
  }, [isTreeLinked, shouldShowTree, sortByField, unlinkTree]);

  const updateEpiTreeWidgetDataDebounced = useDebouncedCallback((viewState: PhylogeneticTreeViewState) => {
    updateWidgetData<TreeWidgetData>(DASHBOARD_COMPONENT_NAME.TREE, {
      horizontalScrollPosition: viewState.horizontalScrollPosition,
      verticalScrollPosition: viewState.verticalScrollPosition,
      zoomLevel: viewState.zoomLevel,
    });
  }, 500);

  const onTreeViewStateChange = useCallback((viewState: PhylogeneticTreeViewState) => {
    updateEpiTreeWidgetDataDebounced(viewState);
  }, [updateEpiTreeWidgetDataDebounced]);

  const onTreeCanvasChange = useCallback((canvas?: HTMLCanvasElement) => {
    setTreeCanvas(canvas);
  }, []);

  const onEpiContextMenuClose = useCallback(() => {
    setContextMenuConfig(null);
    setZoomInMenuItemConfig(null);
  }, []);

  const linkLineListToTree = useCallback(() => {
    const perform = async () => {
      await setSorting(null, null);
      treeRef.current?.syncScrollToVisibleTree();
    };

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    perform();

  }, [setSorting]);

  const onLinkToggleClick = useCallback(() => {
    if (isTreeLinked) {
      container.resolve(EventBusService).emit('onUnlinkLineListAndTree', { userInitiated: true });
      return;
    }

    linkLineListToTree();
  }, [isTreeLinked, linkLineListToTree]);

  const resetZoomLevelAndScrollPosition = useCallback(() => {
    treeRef.current?.link(0);
  }, []);

  const onAddTreeFilterMenuItemClick = useCallback(async (onMenuClose: () => void) => {
    await addTreeFilter(zoomInMenuItemConfig.rootId);
    resetZoomLevelAndScrollPosition();
    onMenuClose();
  }, [addTreeFilter, zoomInMenuItemConfig, resetZoomLevelAndScrollPosition]);

  const onRemoveTreeFilterButtonClick = useCallback(async () => {
    await removeTreeFilter();
    resetZoomLevelAndScrollPosition();
  }, [removeTreeFilter, resetZoomLevelAndScrollPosition]);

  const onTreeFilterStepOutButtonClick = useCallback(async () => {
    await treeFilterStepOut();
    resetZoomLevelAndScrollPosition();
  }, [resetZoomLevelAndScrollPosition, treeFilterStepOut]);

  const onCutTreeClick = useCallback(() => {
    const treeService = container.resolve(TreeService);
    const parsedTree = NewickUtil.parse(newick);
    const cutoffRootNode = treeFilterNodeName
      ? treeService.findNewTreeRoot(parsedTree, treeFilterNodeName, 'node')
      : parsedTree;
    const selectedCutoffDistance = stratification?.mode === STRATIFICATION_MODE.TREE_CUTOFF
      ? stratification.treeCutoffDistance
      : undefined;
    const maxDistance = Math.max(maxBranchLength, selectedCutoffDistance ?? 0);
    const integerNodeHeights = treeService.getTreeCutoffPoints(cutoffRootNode, maxBranchLength)
      .every(point => Number.isInteger(point.cutoffDistance));
    const protocol = treeConfiguration?.geneticDistanceProtocol;

    treeCutoffDialogRef.current?.open({
      cutoffPoints: treeService.getTreeCutoffPoints(cutoffRootNode, maxDistance, selectedCutoffDistance),
      initialCutoffDistance: selectedCutoffDistance,
      integerNodeHeights,
      isIntegerDistance: protocol?.seqdb_is_integer_distance,
      maxDistance,
      maxStoredDistance: protocol?.seqdb_max_stored_distance,
      onApply: cutoffDistance => stratify(STRATIFICATION_MODE.TREE_CUTOFF, undefined, cutoffDistance),
    });
  }, [maxBranchLength, newick, stratification, stratify, treeConfiguration?.geneticDistanceProtocol, treeFilterNodeName]);

  const onTreePathClick = useCallback(({ mouseEvent, pathProperties }: PhylogeneticTreePathClickEvent) => {
    setZoomInMenuItemConfig(null);
    setExtraLeafInfoId(null);

    if (pathProperties?.treeNode) {
      const { treeNode } = pathProperties;
      setContextMenuConfig({
        /* v8 ignore next -- NewickUtil and TreeService always set subTreeLeaveNames on tree nodes, so the fallback is unreachable */
        caseIds: treeNode.subTreeLeaveNames ? treeNode.subTreeLeaveNames : [treeNode.name],
        mouseEvent,
        position: {
          left: mouseEvent.clientX,
          top: mouseEvent.clientY,
        },
      });
      if (treeNode.subTreeNames.length && treeNode.name && treeNode.maxBranchLength.toNumber()) {
        setZoomInMenuItemConfig({
          caseIds: treeNode.subTreeLeaveNames,
          cutoffDistance: container.resolve(TreeService).getTreeNodeHeight(treeNode),
          rootId: treeNode.name,
        });
      }
      if (treeNode.name && !treeNode.subTreeNames.length) {
        setExtraLeafInfoId(treeNode.name);
      }
      return;
    }

    /* v8 ignore next -- every line path property is built from a non-empty leaf list, so subTreeLeaveNames is never nullish here */
    if (pathProperties?.subTreeLeaveNames?.length) {
      setContextMenuConfig({
        caseIds: pathProperties.subTreeLeaveNames,
        mouseEvent,
        position: {
          left: mouseEvent.clientX,
          top: mouseEvent.clientY,
        },
      });
    }
  }, []);

  const onShowDetailsSelectionMenuItemClick = useCallback((onMenuClose: () => void) => {
    container.resolve(EventBusService).emit('openCaseInfoDialog', {
      caseId: baseData.find(c => c.id === extraLeafInfoId).id,
      caseTypeId: completeCaseType.id,
    });
    onMenuClose();
  }, [extraLeafInfoId, baseData, completeCaseType.id]);


  // Labels only exist while a reference case with distances is selected; without them no leaf labels are shown
  const getLeafLabel = useMemo(() => {
    if (!seqDistancesForReferenceCaseId) {
      return undefined;
    }
    return (leafId: string) => {
      let label: string;
      if (leafId === referenceCaseId) {
        label = t`Ref.`;
      } else if (seqDistancesForReferenceCaseId.distances[leafId] === undefined || Number.isNaN(seqDistancesForReferenceCaseId.distances[leafId])) {
        label = '?';
      } else {
        label = t('{{distance}}', { distance: seqDistancesForReferenceCaseId.distances[leafId] });
      }
      // Figure spaces are as wide as digits, so left padding with them keeps the numbers aligned
      return label.padStart(seqDistancesForReferenceCaseId.maxLabelLength, '\u2007');
    };
  }, [referenceCaseId, seqDistancesForReferenceCaseId, t]);

  const onUseAsReferenceCaseMenuItemClick = useCallback((onMenuClose: () => void) => {
    setReferenceCaseId(extraLeafInfoId);
    onMenuClose();
  }, [extraLeafInfoId]);

  const onRemoveReferenceCaseMenuItemClick = useCallback((onMenuClose: () => void) => {
    setReferenceCaseId(undefined);
    onMenuClose();
  }, []);

  const onCutOffHereMenuItemClick = useCallback((cutoffDistance: number, onMenuClose: () => void) => {
    stratify(STRATIFICATION_MODE.TREE_CUTOFF, undefined, cutoffDistance);
    onMenuClose();
  }, [stratify]);

  const getEpiContextMenuExtraItems = useCallback((onMenuClose: () => void): ReactElement => {
    if (zoomInMenuItemConfig) {
      return (
        <>
          <MenuItem
            divider
            // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
            onClick={async () => await onAddTreeFilterMenuItemClick(onMenuClose)}
          >
            <ListItemIcon>
              <FilterAltIcon fontSize={'small'} />
            </ListItemIcon>
            <ListItemText>
              {t`Filter (show only this subtree)`}
            </ListItemText>
          </MenuItem>
          <MenuItem
            disabled={treeConfiguration?.treeAlgorithm.is_ultrametric !== true}
            divider
            // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
            onClick={() => onCutOffHereMenuItemClick(zoomInMenuItemConfig.cutoffDistance, onMenuClose)}
          >
            <ListItemIcon>
              <ContentCutIcon fontSize={'small'} />
            </ListItemIcon>
            <ListItemText>
              {t('Cut off here ({{distance}})', { distance: zoomInMenuItemConfig.cutoffDistance })}
            </ListItemText>
          </MenuItem>
        </>
      );
    }
    if (extraLeafInfoId) {
      return (
        <>
          <MenuItem
            divider
            // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
            onClick={() => onShowDetailsSelectionMenuItemClick(onMenuClose)}
          >
            <ListItemIcon>
              <InfoOutlinedIcon fontSize={'small'} />
            </ListItemIcon>
            <ListItemText>
              {t`Show details`}
            </ListItemText>
          </MenuItem>
          <MenuItem
            disabled={extraLeafInfoId === referenceCaseId}
            // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
            onClick={() => onUseAsReferenceCaseMenuItemClick(onMenuClose)}
          >
            <ListItemIcon>
              <AssignmentTurnedInIcon fontSize={'small'} />
            </ListItemIcon>
            <ListItemText>
              {t`Use as reference`}
            </ListItemText>
          </MenuItem>
          <MenuItem
            disabled={!referenceCaseId}
            divider
            // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
            onClick={() => onRemoveReferenceCaseMenuItemClick(onMenuClose)}
          >
            <ListItemIcon>
              <AssignmentLateIcon fontSize={'small'} />
            </ListItemIcon>
            <ListItemText>
              {t`Remove reference`}
            </ListItemText>
          </MenuItem>
        </>
      );
    }
  }, [zoomInMenuItemConfig, extraLeafInfoId, t, onAddTreeFilterMenuItemClick, onCutOffHereMenuItemClick, treeConfiguration?.treeAlgorithm.is_ultrametric, referenceCaseId, onShowDetailsSelectionMenuItemClick, onUseAsReferenceCaseMenuItemClick, onRemoveReferenceCaseMenuItemClick]);

  const dataMenu = useMemo<MenuItemData | string>(() => {
    if (!treeConfigurations?.length) {
      return t`Tree`;
    }

    const menu: MenuItemData = {
      disabled: !treeConfiguration,
      /* v8 ignore next -- treeConfigurations is always an array from useMemo, so the optional chaining is unreachable */
      items: treeConfigurations?.map<MenuItemData>(treeConfigurationConfig => ({
        active: !!treeConfiguration && treeConfiguration.computedId === treeConfigurationConfig.computedId,
        callback: () => {
          const perform = async () => {
            await removeTreeFilter();
            if (treeConfigurationConfig.treeAlgorithm.is_ultrametric !== true && stratification?.mode === STRATIFICATION_MODE.TREE_CUTOFF) {
              stratify(null);
            }
            updateWidgetDataPersistable<TreeWidgetDataPersistable>(DASHBOARD_COMPONENT_NAME.TREE, {
              treeConfiguration: treeConfigurationConfig,
            });
            setTreeConfiguration(treeConfigurationConfig);
            dashboardContext.linkedScrollSubject.next({
              origin: treeCanvas ?? document.body,
              position: 0,
            });
          };
          // eslint-disable-next-line @typescript-eslint/no-floating-promises
          perform();
        },
        label: TreeWidgetUtil.getTreeConfigurationLabel(treeConfigurationConfig),
        tooltip: (
          <TreeDescription
            treeConfiguration={treeConfigurationConfig}
          />
        ),
      })) ?? [],
      label: treeConfiguration ? TreeWidgetUtil.getTreeConfigurationLabel(treeConfiguration) : t`Tree`,
      tooltip: treeConfiguration
        ? (
          <TreeDescription
            treeConfiguration={treeConfiguration}
          />
        )
        : undefined,
    };

    return menu;
  }, [treeConfigurations, treeConfiguration, t, removeTreeFilter, updateWidgetDataPersistable, dashboardContext, stratification?.mode, stratify, treeCanvas]);

  const menu: MenuItemData[] = [
    ...(typeof dataMenu === 'string' ? [] : [{ ...dataMenu, divider: true }]),
    {
      callback: () => onLinkToggleClick(),
      divider: true,
      label: isTreeLinked ? t`Unlink Tree and Line List` : t`Link Tree and Line List`,
      leftIcon: <TreeLineListLinkToggle isLinked={isTreeLinked} />,
      uid: 'tree-line-list-link-toggle',
    },
    {
      callback: async () => await onTreeFilterStepOutButtonClick(),
      disabled: !hasActiveTreeFilter,
      label: t`Change tree filter to nearest ancestor`,
      leftIcon: <ArrowUpwardIcon />,
    },
    {
      callback: async () => await onRemoveTreeFilterButtonClick(),
      disabled: !hasActiveTreeFilter,
      label: t`Remove tree filter`,
      leftIcon: <ClearIcon />,
    },
    {
      callback: () => onCutTreeClick(),
      disabled: treeConfiguration?.treeAlgorithm.is_ultrametric !== true || isTreeUnavailable || !newick || maxBranchLength === undefined,
      label: t`Cut tree at distance X`,
      leftIcon: <ContentCutIcon fontSize={'small'} />,
    },
  ];

  useEffect(() => {
    const emitDownloadOptions = () => {
      const baseName = t('Phylogenetic Tree - {{geneticDistanceProtocol}} - {{treeAlgorithm}}',
        {
          geneticDistanceProtocol: treeConfiguration?.geneticDistanceProtocol.name ?? '',
          treeAlgorithm: treeConfiguration?.treeAlgorithm.name ?? '',
        });

      container.resolve(EventBusService).emit('onDownloadOptionsChanged', {
        disabled: isTreeUnavailable,
        items: [
          {
            callback: () => CaseDbDownloadUtil.downloadNewick(baseName, newick, completeCaseType, t),
            disabled: !treeCanvas,
            label: t`Save as Newick`,
          },
          {
            callback: () => CaseDbDownloadUtil.downloadCanvasImage(baseName, treeCanvas, 'jpeg', completeCaseType, t),
            disabled: !treeCanvas,
            label: t`Save as JPEG`,
          },
          {
            callback: () => CaseDbDownloadUtil.downloadCanvasImage(baseName, treeCanvas, 'png', completeCaseType, t),
            disabled: !treeCanvas,
            label: t`Save as PNG`,
          },
        ],
        zone: DASHBOARD_COMPONENT_NAME.TREE,
        zoneLabel: t`Phylogenetic Tree`,
      });
    };


    emitDownloadOptions();
    const eventBusService = container.resolve(EventBusService);
    eventBusService.addEventListener('onDownloadOptionsRequested', emitDownloadOptions);

    return () => {
      eventBusService.emit('onDownloadOptionsChanged', {
        items: null,
        zone: DASHBOARD_COMPONENT_NAME.TREE,
        zoneLabel: t`Tree`,
      });
      eventBusService.removeEventListener('onDownloadOptionsRequested', emitDownloadOptions);
    };
  }, [completeCaseType, isTreeLinked, isTreeUnavailable, newick, t, treeCanvas, treeConfiguration?.geneticDistanceProtocol.name, treeConfiguration?.treeAlgorithm.name]);


  useEffect(() => {

    const eventBusService = container.resolve(EventBusService);
    // eslint-disable-next-line @eslint-react/web-api-no-leaked-event-listener
    const removeLinkEventListener = eventBusService.addEventListener('onLinkLineListAndTree', () => treeRef.current?.link());
    // eslint-disable-next-line @eslint-react/web-api-no-leaked-event-listener
    const removeUnlinkEventListener = eventBusService.addEventListener('onUnlinkLineListAndTree', () => unlinkTree());
    return () => {
      removeLinkEventListener();
      removeUnlinkEventListener();
    };
  }, [unlinkTree]);


  const onLinkStateChange = useCallback((linked: boolean) => {
    setIsTreeLinked(linked);
  }, [setIsTreeLinked]);

  const phylogeneticTreeHighlightedNodeNamesSubject = useMemo(() => {
    const subject = new Subject<PhylogeneticTreeHighlightedNodeNamesSubjectValue>({
      highlightedNodeNames: dashboardContext.highlightSubject.data.caseIds,
      persistedHighlightedNodeNames: [],
    });
    return subject;
  }, [dashboardContext.highlightSubject.data.caseIds]);

  useEffect(() => {
    const unsubscribe = phylogeneticTreeHighlightedNodeNamesSubject.subscribe((data) => {
      if (data.highlightedNodeNames === dashboardContext.highlightSubject.data.caseIds) {
        return;
      }
      dashboardContext.highlight({
        caseIds: data.highlightedNodeNames,
        origin: DASHBOARD_COMPONENT_NAME.TREE,
      });
    });
    return () => {
      unsubscribe();
    };
  }, [phylogeneticTreeHighlightedNodeNamesSubject, dashboardContext]);

  useEffect(() => {
    const unsubscribe = dashboardContext.highlightSubject.subscribe(data => {
      if (data.origin === DASHBOARD_COMPONENT_NAME.TREE) {
        return;
      }
      phylogeneticTreeHighlightedNodeNamesSubject.next({
        highlightedNodeNames: data.caseIds,
        persistedHighlightedNodeNames: [],
      });
    });
    return () => {
      unsubscribe();
    };
  }, [dashboardContext.highlightSubject, phylogeneticTreeHighlightedNodeNamesSubject]);

  return (
    <DashboardWidget
      expandDisabled={isTreeUnavailable}
      menu={menu}
      title={t`Tree`}
      widgetName={DASHBOARD_COMPONENT_NAME.TREE}
    >
      <Box
        sx={{
          height: '100%',
          overflow: 'clip',
          position: 'relative',
          width: '100%',
        }}
      >
        {isTreeUnavailable && (
          <WidgetUnavailable
            reason={widgetUnavailableReason}
            widgetLabel={t`phylogenetic tree`}
          />
        )}
        {(isLoading && !isTreeUnavailable) && (
          <Spinner
            label={t`Loading`}
            takingLongerTimeoutMs={config.tree.TAKING_LONGER_TIMEOUT_MS}
          />
        )}
        {!isTreeUnavailable && shouldShowTree && (
          <PhylogeneticTree
            ancestorDotRadius={treeConfig.ANCESTOR_DOT_RADIUS}
            anchorGuides={anchorGuides}
            ariaLabel={treeCanvasAriaLabel}
            getLeafLabel={getLeafLabel}
            hasLink
            headerHeight={treeConfig.HEADER_HEIGHT}
            highlightedNodeNamesSubject={phylogeneticTreeHighlightedNodeNamesSubject}
            initialViewState={initialTreeViewState}
            itemHeight={config.lineList.TABLE_ROW_HEIGHT}
            leafDotRadius={treeConfig.LEAF_DOT_RADIUS}
            linkedScrollDebounceDelayMs={treeConfig.LINKED_SCROLL_DEBOUNCE_DELAY_MS}
            maxScaleWidthPx={treeConfig.MAX_SCALE_WIDTH_PX}
            maxZoomLevel={treeConfig.MAX_ZOOM_LEVEL}
            maxZoomSpeed={treeConfig.MAX_ZOOM_SPEED}
            minimumDistancePercentageToShowLabel={treeConfig.MINIMUM_DISTANCE_PERCENTAGE_TO_SHOW_LABEL}
            minScaleWidthPx={treeConfig.MIN_SCALE_WIDTH_PX}
            minZoomLevel={treeConfig.MIN_ZOOM_LEVEL}
            minZoomSpeed={treeConfig.MIN_ZOOM_SPEED}
            nodeNameColors={stratification?.caseIdColors}
            onCanvasChange={onTreeCanvasChange}
            onLinkStateChange={onLinkStateChange}
            onPathClick={onTreePathClick}
            onViewStateChange={onTreeViewStateChange}
            panningThreshold={treeConfig.PANNING_THRESHOLD}
            ref={treeRef}
            scaleIncrements={treeConfig.SCALE_INCREMENTS}
            scrollSubject={dashboardContext.linkedScrollSubject}
            shouldShowDistances={isShowDistancesEnabled}
            shouldShowLeafLabels={!!referenceCaseId && !!seqDistancesForReferenceCaseId}
            shouldShowSupportLinesWhenUnlinked={isShowSupportLinesWhenUnlinkedEnabled}
            sortedLeafNames={sortedLeafNames}
            tree={tree}
            treePadding={treeConfig.TREE_PADDING}
            visibleRangeSubject={dashboardContext.lineListRangeSubject}
          />
        )}
        {isSeqDistancesForReferenceCaseIdLoading && (
          <Spinner
            label={t`Loading reference cases`}
          />
        )}
      </Box>
      <ContextMenu
        config={contextMenuConfig}
        getExtraItems={getEpiContextMenuExtraItems}
        onMenuClose={onEpiContextMenuClose}
      />
      <TreeCutoffDialog
        ref={treeCutoffDialogRef}
      />

    </DashboardWidget>
  );
};
