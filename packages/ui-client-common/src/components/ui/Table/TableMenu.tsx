import { Box } from '@mui/material';
import type { BoxProps } from '@mui/material';
import type { MenuItemData } from '@gen-epix/ui-core-components/models/nested-menu.models';
import {
  useCallback,
  useMemo,
} from 'react';
import { NestedMenuBar } from '@gen-epix/ui-core-components/components/NestedMenuBar';
import { useTranslation } from 'react-i18next';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/shallow';

import { useTableStoreContext } from '../../../stores/tableStore';
import { TableUtil } from '../../../utils/TableUtil';

import { useTableColumnsMenu } from './useTableColumnsMenu';


export type TableMenuProps = {
  // eslint-disable-next-line @typescript-eslint/naming-convention
  readonly ContainerProps?: Partial<BoxProps>;
  readonly downloadAsFileName: string;
  readonly selectable?: boolean;
};

export const TableMenu = ({ ContainerProps, downloadAsFileName, selectable }: TableMenuProps) => {
  const columnsMenu = useTableColumnsMenu({});
  const tableStore = useTableStoreContext<unknown, unknown>();
  const hasSelectedRows = useStore(tableStore, useShallow((state) => state.selectedIds.length > 0));
  const dataContext = useStore(tableStore, useShallow((state) => state.dataContext));

  const { t } = useTranslation();


  const getVisibleColumnIds = useCallback(() => {
    return tableStore.getState().getCurrentColumnVisualSettings().filter(x => x.isVisible).map(x => x.id);
  }, [tableStore]);

  const getColumns = useCallback(() => {
    return tableStore.getState().columns;
  }, [tableStore]);

  const getSelectedRows = useCallback(() => {
    const { idSelectorCallback, selectedIds, sortedData } = tableStore.getState();
    return sortedData.filter(row => selectedIds.includes(idSelectorCallback(row)));
  }, [tableStore]);

  const onDownloadAllRowsAsExcel = useCallback(async () => {
    await TableUtil.downloadAsExcel(
      tableStore.getState().sortedData,
      getVisibleColumnIds(),
      getColumns(),
      downloadAsFileName ? `${downloadAsFileName}.xlsx` : 'all_rows.xlsx',
      dataContext,
    );
  }, [dataContext, downloadAsFileName, getColumns, getVisibleColumnIds, tableStore]);

  const onDownloadAllRowsAsCSV = useCallback(() => {
    TableUtil.downloadAsCSV(
      tableStore.getState().sortedData,
      getVisibleColumnIds(),
      getColumns(),
      downloadAsFileName ? `${downloadAsFileName}.csv` : 'all_rows.csv',
      dataContext,
    );
  }, [dataContext, downloadAsFileName, getColumns, getVisibleColumnIds, tableStore]);

  const onDownloadSelectedRowsAsExcel = useCallback(async () => {
    await TableUtil.downloadAsExcel(
      getSelectedRows(),
      getVisibleColumnIds(),
      getColumns(),
      downloadAsFileName ? `${downloadAsFileName}__selected_rows.xlsx` : 'selected_rows.xlsx',
      dataContext,
    );
  }, [dataContext, downloadAsFileName, getColumns, getSelectedRows, getVisibleColumnIds]);

  const onDownloadSelectedRowsAsCSV = useCallback(() => {
    TableUtil.downloadAsCSV(
      getSelectedRows(),
      getVisibleColumnIds(),
      getColumns(),
      downloadAsFileName ? `${downloadAsFileName}__selected_rows.csv` : 'selected_rows.csv',
      dataContext,
    );
  }, [dataContext, downloadAsFileName, getColumns, getSelectedRows, getVisibleColumnIds]);


  const menu = useMemo<MenuItemData[]>(() => {
    return [
      columnsMenu,
      {
        items: [
          {
            callback: onDownloadAllRowsAsCSV,
            label: t`CSV `,
          },
          selectable && {
            callback: onDownloadSelectedRowsAsCSV,
            disabled: !hasSelectedRows,
            label: t`CSV (selected rows)`,
          },
          {
            callback: onDownloadAllRowsAsExcel,
            label: t`XLSX`,
          },
          selectable && {
            callback: onDownloadSelectedRowsAsExcel,
            disabled: !hasSelectedRows,
            label: t`XLSX (selected rows)`,
          },
        ].filter(Boolean),
        label: t`Export`,
        uppercase: true,
      },
    ];
  }, [columnsMenu, hasSelectedRows, onDownloadAllRowsAsCSV, onDownloadAllRowsAsExcel, onDownloadSelectedRowsAsCSV, onDownloadSelectedRowsAsExcel, selectable, t]);

  return (
    <Box
      sx={{
        alignItems: 'center',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      {...ContainerProps}
    >
      <NestedMenuBar
        menu={menu}
      />
    </Box>
  );

  // return (
  //   <NestedDropdown
  //     ButtonProps={{
  //       color: 'primary',
  //       size: 'small',
  //       variant: 'text',
  //     }}
  //     ContainerProps={ContainerProps}
  //     menuItemsData={menuItemsData}
  //     MenuProps={{ elevation: 3 }}
  //   />
  // );
};
