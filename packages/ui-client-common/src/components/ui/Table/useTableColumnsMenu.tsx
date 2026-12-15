import { produce } from 'immer';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/shallow';
import CheckBoxOutlinedIcon from '@mui/icons-material/CheckBoxOutlined';
import CheckBoxOutlineBlankOutlinedIcon from '@mui/icons-material/CheckBoxOutlineBlankOutlined';
import ToggleOffOutlinedIcon from '@mui/icons-material/ToggleOffOutlined';
import ToggleOnOutlinedIcon from '@mui/icons-material/ToggleOnOutlined';
import IndeterminateCheckBoxIcon from '@mui/icons-material/IndeterminateCheckBox';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import {
  useCallback,
  useMemo,
} from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { MenuItemData } from '@gen-epix/ui-core-components/models/nested-menu.models';

import type { HasCellDataFn } from '../../../models/table.models';
import { useTableStoreContext } from '../../../stores/tableStore';
import { TableUtil } from '../../../utils/TableUtil';


export type UseTableColumnsMenuProps<TRowData, TDataContext = null> = {
  readonly hasCellData?: HasCellDataFn<TRowData, TDataContext>;
};

export const useTableColumnsMenu = <TRowData, TDataContext = null>({ hasCellData }: UseTableColumnsMenuProps<TRowData, TDataContext>): MenuItemData => {
  const tableStore = useTableStoreContext<TRowData, TDataContext>();
  const emitTableEvent = useStore(tableStore, useShallow((state) => state.emitEvent));
  const tableColumns = useStore(tableStore, useShallow((state) => state.columns));
  const dataContext = useStore(tableStore, useShallow((state) => state.dataContext));
  const visibleColumnIds = useStore(tableStore, useShallow((state) => state.getCurrentColumnVisualSettings().filter(c => c.isVisible).map(c => c.id)));
  const columnDimensions = useStore(tableStore, useShallow((state) => state.columnDimensions));
  const isCondensed = useStore(tableStore, useShallow((state) => state.isCondensed));
  const sortedData = useStore(tableStore, useShallow((state) => state.sortedData));
  const { t } = useTranslation();

  const isCondensingSupported = useMemo(() => {
    return tableColumns.some(c => c.cellColorGetter);
  }, [tableColumns]);

  const onColumnsEditorMenuItemClick = useCallback(() => {
    emitTableEvent('openColumnsEditorDialog', hasCellData);
  }, [emitTableEvent, hasCellData]);

  const toggleItem = useCallback((columnId: string): void => {
    const newVisibleColumnIds = produce(visibleColumnIds, (draft) => {
      if (draft.includes(columnId)) {
        return draft.filter(c => c !== columnId);
      }
      draft.push(columnId);
      return draft;
    });
    emitTableEvent('columnVisibilityChange', newVisibleColumnIds);
  }, [emitTableEvent, visibleColumnIds]);

  const toggleDimension = useCallback((dimensionColumnIds: string[]): void => {
    const areAllVisible = dimensionColumnIds.every(columnId => visibleColumnIds.includes(columnId));
    const newVisibleColumnIds = produce(visibleColumnIds, (draft) => {
      if (areAllVisible) {
        return draft.filter(c => !dimensionColumnIds.includes(c));
      }
      dimensionColumnIds.forEach((columnId) => {
        if (!draft.includes(columnId)) {
          draft.push(columnId);
        }
      });
      return draft;
    });
    emitTableEvent('columnVisibilityChange', newVisibleColumnIds);
  }, [emitTableEvent, visibleColumnIds]);

  const onHideColumnsWithoutDataClick = useCallback(() => {
    emitTableEvent('columnVisibilityChange', TableUtil.getColumnIdsWithData<TRowData, TDataContext>({
      dataContext,
      hasCellData,
      sortedData,
      tableColumns,
      visibleColumnIds,
    }));

  }, [emitTableEvent, hasCellData, sortedData, tableColumns, visibleColumnIds, dataContext]);

  const onIsCondensedMenuItemClick = useCallback(() => {
    emitTableEvent('condensedChange', !isCondensed);
  }, [emitTableEvent, isCondensed]);

  const menuItemData: MenuItemData = useMemo(() => {
    const items: MenuItemData[] = [
      isCondensingSupported ? {
        autoCloseDisabled: true,
        callback: () => onIsCondensedMenuItemClick(),
        checked: isCondensed ? 'true' : 'false',
        divider: true,
        label: t`Condensed`,
        rightIcon: isCondensed ? <ToggleOnOutlinedIcon /> : <ToggleOffOutlinedIcon />,
      } : undefined,
      {
        callback: () => onColumnsEditorMenuItemClick(),
        divider: true,
        label: t`Column editor`,
        leftIcon: <EditOutlinedIcon sx={{ fontSize: '1.5rem' }} />,
      },
      {
        autoCloseDisabled: true,
        callback: () => emitTableEvent('reset'),
        label: t`Reset`,
      },
      {
        autoCloseDisabled: true,
        callback: () => {
          emitTableEvent('columnVisibilityChange', [...tableColumns.map(c => c.id)]);
        },
        label: t`Show all`,
      },
      {
        autoCloseDisabled: true,
        callback: () => {
          emitTableEvent('columnVisibilityChange', [...tableColumns.filter(c => c.frozen).map(c => c.id)]);
        },
        label: t`Hide all`,
      },
      {
        autoCloseDisabled: true,
        callback: () => onHideColumnsWithoutDataClick(),
        divider: true,
        label: t`Hide columns without data`,
      },
    ].filter(Boolean) as MenuItemData[];

    if (columnDimensions) {
      columnDimensions.forEach((columnDimension) => {
        const areAllVisible = columnDimension.columnIds.every(columnId => visibleColumnIds.includes(columnId));
        const areSomeVisible = columnDimension.columnIds.some(columnId => visibleColumnIds.includes(columnId));
        let dimensionChecked: MenuItemData['checked'] = 'false';
        let rightIcon: ReactNode = <CheckBoxOutlineBlankOutlinedIcon />;
        if (areAllVisible) {
          dimensionChecked = 'true';
          rightIcon = <CheckBoxOutlinedIcon />;
        } else if (areSomeVisible) {
          dimensionChecked = 'mixed';
          rightIcon = <IndeterminateCheckBoxIcon />;
        }

        items.push({
          autoCloseDisabled: true,
          callback: () => toggleDimension(columnDimension.columnIds),
          checked: dimensionChecked,
          items: columnDimension.columnIds.map((columnId) => {
            const checked = visibleColumnIds.includes(columnId);
            return {
              autoCloseDisabled: true,
              callback: () => toggleItem(columnId),
              checked: checked ? 'true' : 'false',
              label: tableColumns.find(c => c.id === columnId)?.headerName ?? '',
              rightIcon: checked ? <CheckBoxOutlinedIcon /> : <CheckBoxOutlineBlankOutlinedIcon />,
            };
          }),
          label: columnDimension.label,
          rightIcon,
        });
      });
    } else {
      tableColumns.filter(c => !c.frozen).forEach((column) => {
        const checked = visibleColumnIds.includes(column.id);
        items.push({
          autoCloseDisabled: true,
          callback: () => toggleItem(column.id),
          checked: checked ? 'true' : 'false',
          label: column.headerName,
          rightIcon: checked ? <CheckBoxOutlinedIcon /> : <CheckBoxOutlineBlankOutlinedIcon />,
        });
      });
    }

    return {
      items,
      label: t`Columns`,
      uppercase: true,
    };
  }, [isCondensed, isCondensingSupported, t, columnDimensions, onIsCondensedMenuItemClick, onColumnsEditorMenuItemClick, emitTableEvent, tableColumns, onHideColumnsWithoutDataClick, visibleColumnIds, toggleDimension, toggleItem]);

  return menuItemData;
};
