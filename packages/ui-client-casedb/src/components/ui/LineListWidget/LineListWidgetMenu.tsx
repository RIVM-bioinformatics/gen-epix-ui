import { container } from 'tsyringe';
import {
  use,
  useCallback,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/shallow';
import type {
  CaseDbApiPermission,
  CaseDbCase,
  CaseDbCaseSet,
  CaseDbCompleteCaseType,
} from '@gen-epix/api-casedb';
import {
  CaseDbCommandName,
  CaseDbPermissionType,
} from '@gen-epix/api-casedb';
import type { MenuItemData } from '@gen-epix/ui-core-components/models/nested-menu.models';
import type { TableColumn } from '@gen-epix/ui-client-common/models/table.models';
import { AuthorizationService } from '@gen-epix/ui-client-common/classes/services/AuthorizationService';
import { FeatureFlagsService } from '@gen-epix/ui-client-common/classes/services/FeatureFlagsService';
import { useTableColumnsMenu } from '@gen-epix/ui-client-common/components/ui/Table';
import last from 'lodash/last';

import { EventBusService } from '../../../classes/services/EventBusService';
import { DASHBOARD_COMPONENT_NAME } from '../../../constants/dashboard.constants';
import type { TreeWidgetData } from '../../../models/dashboard.models';
import { DashboardStoreContext } from '../../../stores/dashboardStore';
import { CaseUtil } from '../../../utils/CaseUtil';
import { TreeLineListLinkToggle } from '../TreeLineListLinkToggle';
import { WidgetMenu } from '../WidgetMenu';
import { SelectionFilter } from '../../../classes/filters/SelectionFilter';


export type LineListWidgetMenuProps = {
  readonly caseSet?: CaseDbCaseSet;
};


export const LineListWidgetMenu = ({
  caseSet,
}: LineListWidgetMenuProps) => {
  const dashboardStore = use(DashboardStoreContext);
  const { t } = useTranslation();
  const selectedIds = useStore(dashboardStore, useShallow((state) => state.selectedIds));
  const sortedData = useStore(dashboardStore, useShallow((state) => state.sortedData));
  const completeCaseType = useStore(dashboardStore, useShallow((state) => state.completeCaseType));
  const setFilterValue = useStore(dashboardStore, useShallow((state) => state.setFilterValue));
  const filters = useStore(dashboardStore, useShallow((state) => state.filters));
  const setSelectedIds = useStore(dashboardStore, useShallow((state) => state.setSelectedIds));
  const findSimilarCasesResults = useStore(dashboardStore, useShallow((state) => state.findSimilarCasesResults));
  const isTreeLinked = useStore(dashboardStore, (state) => state.getWidgetData<TreeWidgetData>(DASHBOARD_COMPONENT_NAME.TREE).zoomLevel === 1);
  const setSorting = useStore(dashboardStore, (state) => state.setSorting);

  const onLinkToggleClick = useCallback(() => {
    if (isTreeLinked) {
      container.resolve(EventBusService).emit('onUnlinkLineListAndTree', { userInitiated: true });
      return;
    }

    const perform = async () => {
      await setSorting(null, null);
      container.resolve(EventBusService).emit('onLinkLineListAndTree');
    };
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    perform();
  }, [isTreeLinked, setSorting]);

  const hasCellData = useCallback((row: CaseDbCase, tableColumn: TableColumn<CaseDbCase, CaseDbCompleteCaseType>, rowIndex: number) => {
    if (tableColumn.valueGetter) {
      return !!tableColumn.valueGetter({
        column: tableColumn,
        dataContext: completeCaseType,
        id: tableColumn.id,
        row,
        rowIndex,
      });
    }
    return !CaseUtil.getRowValue(row.content, completeCaseType.cols[tableColumn.id], completeCaseType).isMissing;
  }, [completeCaseType]);

  const createFilterFromSelectedRowCaseIds = useCallback(async () => {
    await setFilterValue('selected', selectedIds);
    setSelectedIds([]);
  }, [setFilterValue, selectedIds, setSelectedIds]);

  const hasSelectionFilter = filters.some((filter) => filter instanceof SelectionFilter && filter.filterValue.length > 0);
  const columnsMenuItem = useTableColumnsMenu({ hasCellData });

  /* v8 ignore next -- findSimilarCasesResults is typed as a non-nullable array, so the optional chaining and fallback are unreachable */
  const similarCaseIds = useMemo(() => findSimilarCasesResults?.flatMap((result) => result.similarCaseIds) || [], [findSimilarCasesResults]);

  const rowsWithoutSimilarCases = useMemo(() => {
    if (!findSimilarCasesResults?.length) {
      return sortedData;
    }
    return sortedData.filter((row) => !similarCaseIds.includes(row.id));
  }, [findSimilarCasesResults, sortedData, similarCaseIds]);

  const selectedRowsWithoutSimilarCases = useMemo(() => {
    return rowsWithoutSimilarCases.filter((row) => selectedIds?.includes(row.id));
  }, [rowsWithoutSimilarCases, selectedIds]);

  const selectedRows = useMemo(() => {
    return sortedData.filter((row) => selectedIds?.includes(row.id));
  }, [sortedData, selectedIds]);

  const menu = useMemo<MenuItemData[]>(() => {
    const shouldShowCreateEventMenuItem = container.resolve(AuthorizationService).doesUserHavePermission<CaseDbApiPermission>([{ command_name: CaseDbCommandName.CreateCaseSetCommand, permission_type: CaseDbPermissionType.EXECUTE }]);
    const shouldShowAddToEventMenuItem = container.resolve(AuthorizationService).doesUserHavePermission<CaseDbApiPermission>([{ command_name: CaseDbCommandName.CaseSetMemberCrudCommand, permission_type: CaseDbPermissionType.CREATE }]);
    const shouldShowRemoveFromEventMenuItem = !!caseSet && container.resolve(AuthorizationService).doesUserHavePermission<CaseDbApiPermission>([{ command_name: CaseDbCommandName.CaseSetMemberCrudCommand, permission_type: CaseDbPermissionType.DELETE }]);
    const shouldShowBulkEditCaseMenuItem = true;

    const actionsColumnMenuItem: MenuItemData = {
      items: [
        {
          callback: createFilterFromSelectedRowCaseIds,
          disabled: !selectedIds?.length || similarCaseIds.length > 0,
          divider: true,
          label: t`Create filter from selected cases`,
        },
        {
          callback: () => container.resolve(EventBusService).emit('openFindSimilarCasesDialog', {
            allRows: sortedData,
            completeCaseType,
            selectedRows: sortedData,
          }),
          disabled: hasSelectionFilter,
          label: t`Find similar cases`,
        },
        {
          callback: () => container.resolve(EventBusService).emit('openFindSimilarCasesDialog', {
            allRows: sortedData,
            completeCaseType,
            selectedRows,
          }),
          disabled: !selectedIds?.length || hasSelectionFilter,
          label: t`Find similar cases (based on selected cases)`,
        },
        {
          callback: () => container.resolve(EventBusService).emit('openRemoveFindSimilarCasesResultDialog', {
            completeCaseType,
          }),
          disabled: !findSimilarCasesResults?.length,
          label: t`Remove similar cases from results`,
        },
      ],
      label: t`Actions`,
      uppercase: true,
    };

    if (shouldShowCreateEventMenuItem) {
      actionsColumnMenuItem.items.push(
        {
          callback: () => container.resolve(EventBusService).emit('openCreateEventDialog', {
            completeCaseType,
            rows: selectedRows,
          }),
          disabled: !selectedIds?.length,
          label: t`Create new event with selected cases`,
        },
      );
    }

    if (shouldShowAddToEventMenuItem) {
      actionsColumnMenuItem.items.push(
        {
          callback: () => container.resolve(EventBusService).emit('openAddCasesToEventDialog', {
            currentCaseSet: caseSet,
            rows: selectedRows,
          }),
          disabled: !selectedIds?.length,
          label: t`Add selected cases to an existing event`,
        },
      );
    }

    if (shouldShowRemoveFromEventMenuItem) {
      actionsColumnMenuItem.items.push(
        {
          callback: () => container.resolve(EventBusService).emit('openRemoveCasesFromEventDialog', {
            caseSet,
            rows: selectedRowsWithoutSimilarCases,
          }),
          disabled: !selectedRowsWithoutSimilarCases.length,
          label: t`Remove selected cases from this event`,
        },
      );
    }
    /* v8 ignore else -- the base actions menu always has four items, so the length guard is always true */
    if (actionsColumnMenuItem.items.length > 3) {
      actionsColumnMenuItem.items[3].divider = true;
    }

    last(actionsColumnMenuItem.items).divider = true;
    /* v8 ignore else -- shouldShowBulkEditCaseMenuItem is a constant true */
    if (shouldShowBulkEditCaseMenuItem) {
      actionsColumnMenuItem.items.push(
        {
          callback: () => container.resolve(EventBusService).emit('openEditCases', selectedRows),
          disabled: !selectedIds?.length || container.resolve(FeatureFlagsService).featureFlags?.disable_upload,
          label: t`Edit selected cases`,
        },
      );
    }

    const menus: MenuItemData[] = [
      {
        callback: onLinkToggleClick,
        divider: true,
        label: isTreeLinked ? t`Unlink Tree and Line List` : t`Link Tree and Line List`,
        leftIcon: <TreeLineListLinkToggle isLinked={isTreeLinked} />,
        uid: 'tree-line-list-link-toggle',
      },
      columnsMenuItem,
      actionsColumnMenuItem,
    ];

    return menus;
  }, [caseSet, t, selectedIds?.length, hasSelectionFilter, similarCaseIds.length, createFilterFromSelectedRowCaseIds, findSimilarCasesResults?.length, columnsMenuItem, sortedData, completeCaseType, selectedRows, selectedRowsWithoutSimilarCases, onLinkToggleClick, isTreeLinked]);


  return <WidgetMenu menu={menu} />;
};
