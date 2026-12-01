import { container } from 'tsyringe';
import type {
  SxProps,
  Theme,
} from '@mui/material';
import {
  Box,
  darken,
  lighten,
  useTheme,
} from '@mui/material';
import isNumber from 'lodash/isNumber';
import noop from 'lodash/noop';
import omit from 'lodash/omit';
import sumBy from 'lodash/sumBy';
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  Ref,
} from 'react';
import {
  forwardRef,
  Fragment,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from 'zustand';
import type {
  FillerRowProps,
  ItemProps,
  ListItem,
  ListRange,
  TableBodyProps,
  TableVirtuosoHandle,
  TableProps as VirtuosoTableProps,
} from 'react-virtuoso';
import { TableVirtuoso } from 'react-virtuoso';
import { useDebouncedCallback } from 'use-debounce';
import { useShallow } from 'zustand/shallow';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import type { Subject } from '@gen-epix/ui-core/classes/Subject';
import { useScrollbarSize } from '@gen-epix/ui-core/hooks/useScrollbarSize';
import { WindowService } from '@gen-epix/ui-core/classes/services/WindowService';

import { PageEventBusService } from '../../../classes/services/PageEventBusService';
import { useConfig } from '../../../hooks/useConfig';
import type {
  HasCellDataFn,
  TableColumn,
  TableColumnParams,
  TableColumnReadableIndex,
  TableColumnSelectable,
  TableColumnVisualSettings,
  TableDragEvent,
  TableRowParams,
} from '../../../models/table.models';
import { useTableStoreContext } from '../../../stores/tableStore';
import { TableUtil } from '../../../utils/TableUtil';

import { TableCellAsyncContent } from './TableCellAsyncContent';
import { TableHeaderCell } from './TableHeaderCell';
import { TableActionsCell } from './TableActionsCell';
import { TableCell } from './TableCell';
import type { TableCellProps } from './TableCell';
import { TableColumnsEditorDialog } from './TableColumnsEditorDialog';
import type {
  TableColumnsEditorDialogItem,
  TableColumnsEditorDialogRefMethods,
} from './TableColumnsEditorDialog';
import { TableCheckboxCell } from './TableCheckboxCell';
import { TableCheckboxHeader } from './TableCheckboxHeader';
import { TableReadableIndexCell } from './TableReadableIndexCell';
import { tableHeaderCellClassNames } from './classNames';

export type TableProps<TRowData, TDataContext = null> = {
  readonly font?: string;
  readonly forceHorizontalOverflow?: boolean;
  readonly getRowName?: (row: TRowData) => string;
  readonly headerHeight?: number;
  readonly initialVisibleItemIndex?: number;
  readonly onRangeChanged?: (range: ListRange) => void;
  readonly onReadableIndexClick?: (row: TRowData) => void;
  readonly onRowClick?: (row: TableRowParams<TRowData, TDataContext>) => void;
  readonly onRowMouseEnter?: (row?: TRowData) => void;
  readonly onRowMouseLeave?: (row?: TRowData) => void;
  readonly onVerticalScrollPositionChange?: (position: number) => void;
  readonly onVisibleItemIndexChange?: (index: number) => void;
  readonly overscanMain?: number;
  readonly overscanReverse?: number;
  readonly ref?: Ref<TableRef>;
  readonly renderColumnsEditorHeaderContent?: () => ReactNode;
  readonly renderColumnsEditorItemContent?: (item: TableColumnsEditorDialogItem<TRowData, TDataContext>) => ReactNode;
  readonly rowHeight?: number;
  readonly rowHighlightingSubject?: Subject<string[]>;
  readonly sx?: SxProps<Theme>;
};

export interface TableRef {
  scrollToIndex: (index: number, onScrolledToIndex?: () => void) => void;
  setVerticalScrollPosition: (position: number) => void;
}

export type TableTheme = {
  readonly headerDivider: string;
  readonly rowDivider: string;
};

export const Table = <TRowData, TDataContext = null>({
  font,
  forceHorizontalOverflow,
  getRowName,
  headerHeight = 4,
  initialVisibleItemIndex,
  onRangeChanged = noop,
  onReadableIndexClick,
  onRowClick,
  onRowMouseEnter = noop,
  onRowMouseLeave = noop,
  onVerticalScrollPositionChange,
  onVisibleItemIndexChange,
  overscanMain,
  overscanReverse,
  ref,
  renderColumnsEditorHeaderContent,
  renderColumnsEditorItemContent,
  rowHeight = 4,
  rowHighlightingSubject,
  sx,
}: TableProps<TRowData, TDataContext>) => {
  const theme = useTheme();
  const tableTheme = useMemo<TableTheme>(() => ({
    ...{
      headerDivider: darken(theme.palette.divider, 0.15),
      rowDivider: lighten(theme.palette.divider, 0.1),
    } satisfies TableTheme,
    ...(theme.components?.GenEpixUiClientCommonTable ?? {}),
  }), [theme]);
  const rowHeightCss = theme.spacing(rowHeight);
  const rowHeightPx = +rowHeightCss.replace('px', '');
  const { t } = useTranslation();
  const config = useConfig();
  const windowService = container.resolve(WindowService);
  const tableStore = useTableStoreContext<TRowData, TDataContext>();

  const { DEFAULT_OVERSCAN_MAIN, DEFAULT_OVERSCAN_REVERSE } = config.table;

  // make sure the table re-renders when the visible columns change
  useStore(tableStore, useShallow((state) => state.getCurrentColumnVisualSettings().filter(c => c.isVisible).map(c => c.id)));

  const setCurrentColumnVisualSettingsInStore = useStore(tableStore, useShallow((state) => state.setCurrentColumnVisualSettings));
  const sortedData = useStore(tableStore, useShallow((state) => state.sortedData));
  const idSelectorCallback = useStore(tableStore, useShallow((state) => state.idSelectorCallback));
  const tableColumns = useStore(tableStore, useShallow((state) => state.columns));
  const isStoreInitialized = useStore(tableStore, useShallow((state) => state.isInitialized));
  const isRowEnabledCallback = useStore(tableStore, useShallow((state) => state.isRowEnabledCallback));
  const addTableEventListener = useStore(tableStore, useShallow((state) => state.addEventListener));
  const dataContext = useStore(tableStore, useShallow((state) => state.dataContext));
  const isCondensed = useStore(tableStore, useShallow((state) => state.isCondensed));
  const setSelectedIds = useStore(tableStore, useShallow((state) => state.setSelectedIds));
  const columnDimensions = useStore(tableStore, useShallow((state) => state.columnDimensions));
  const tableColumnVisualSettingsRef = useRef<TableColumnVisualSettings[]>(null);
  const eventListenersCleanerRef = useRef<() => void>(noop);
  const [isInitialized, setIsInitialized] = useState(false);
  const fixedHeaderRowRef = useRef<HTMLDivElement>(null);
  const scrollbarSize = useScrollbarSize();
  const tableRef = useRef<TableVirtuosoHandle>(null);
  const tableWidthRef = useRef<number>(0);
  const tableRangeRef = useRef<ListRange>(null);
  const renderedItemIndexesRef = useRef<Set<number>>(new Set());
  const isScrollingRef = useRef(false);
  const pendingScrollToIndexRef = useRef<{ hasRendered: boolean; index: number; onScrolledToIndex: () => void }>(null);
  const [tableContainer, setTableContainer] = useState<HTMLDivElement>();
  const tableColumnsEditorDialogRef = useRef<TableColumnsEditorDialogRefMethods<TRowData, TDataContext>>(null);
  const lastClickedRowIdRef = useRef<string>(null);

  const dragConfigRef = useRef<{ clonedElement: HTMLDivElement; elementOffsetX: number; scrollPosition: number }>(null);

  // If applying filters or sorting and the results in the table don't change, we need to re-render the table manually to reflect the changes in filters / sorting in the headers.
  // re-render the table when the filters change
  useStore(tableStore, (state) => JSON.stringify(state.filters.map(filter => [filter.filterValue, filter.includeMissingValues])));
  // re-render the table when the sort by field or direction changes
  useStore(tableStore, useShallow((state) => state.sortByField));
  useStore(tableStore, useShallow((state) => state.sortDirection));

  const onTableRowClick = useCallback((row: TableRowParams<TRowData, TDataContext>, event: MouseEvent) => {
    if (onRowClick) {
      if (!getRowName) {
        throw new Error('getRowName is required when onRowClick is provided');
      }
      if (config.enablePageEvents) {
        container.resolve(PageEventBusService).emit('click', {
          label: getRowName(row.row),
          type: 'table-row',
        });
      }
      event.preventDefault();
      event.stopPropagation();
      onRowClick(row);
    }
  }, [config.enablePageEvents, getRowName, onRowClick]);

  const getVisibleTableSettingsColumns = useCallback(() => {
    // The ref is always set in the init effect before the header and body that call this are rendered (guarded by isInitialized)
    /* v8 ignore next -- unreachable fallback, see comment above */
    return tableColumnVisualSettingsRef?.current?.filter(c => c.isVisible) ?? [];
  }, []);

  const tableColumnsById = useMemo(() => {
    const columnsById = new Map<string, TableColumn<TRowData, TDataContext>>();
    tableColumns.forEach((column) => {
      columnsById.set(column.id, column);
    });
    return columnsById;
  }, [tableColumns]);

  const updateTableWidth = useCallback(() => {
    if (!tableColumnVisualSettingsRef?.current?.length || !tableContainer) {
      return;
    }
    const tableWidth = sumBy(getVisibleTableSettingsColumns(), tableSettingsColumn => tableSettingsColumn.calculatedWidth);
    const tableElement: HTMLDivElement = tableContainer.querySelector('[role=table]');
    tableWidthRef.current = tableWidth;
    if (tableElement) {
      // update the width of the table
      tableElement.style.width = `${tableWidth}px`;
    }
  }, [getVisibleTableSettingsColumns, tableContainer]);

  useLayoutEffect(() => {
    updateTableWidth();
  }, [updateTableWidth]);

  const renderReadableIndexCell = useCallback((tableColumn: TableColumnReadableIndex<TRowData, TDataContext>, cell: TableRowParams<TRowData, TDataContext>) => {
    return (
      <TableReadableIndexCell
        cell={cell}
        getRowName={getRowName}
        key={cell.id}
        onReadableIndexClick={onReadableIndexClick}
        tableColumn={tableColumn}
      />
    );
  }, [getRowName, onReadableIndexClick]);

  const renderSelectableHeaderContent = useCallback((tableColumnParams: TableColumnParams<TRowData, TDataContext>) => {
    return (
      <TableCheckboxHeader
        tableColumnParams={tableColumnParams}
      />
    );
  }, []);

  useEffect(() => {
    // reset the last clicked row id when the data changes, to prevent unexpected selection behavior when shift-clicking after the data has changed (e.g. due to filtering or sorting)
    lastClickedRowIdRef.current = null;
  }, [sortedData]);

  // Facilitate shift-click selection in the table by keeping track of the last clicked row id, and when a shift-click happens, select all rows between the last clicked row and the currently clicked row
  const onCheckBoxClick = useCallback((event: ReactMouseEvent, rowId: string) => {
    if (!event.shiftKey || !lastClickedRowIdRef.current) {
      lastClickedRowIdRef.current = rowId;
      return;
    }
    // select all rows between the last clicked row and the currently clicked row
    const lastClickedRowIndex = sortedData.findIndex(r => idSelectorCallback(r) === lastClickedRowIdRef.current);
    const currentClickedRowIndex = sortedData.findIndex(r => idSelectorCallback(r) === rowId);
    /* v8 ignore next 3 -- the reset effect on sortedData guarantees the last clicked row is in sortedData, and the clicked row comes from sortedData */
    if (lastClickedRowIndex === -1 || currentClickedRowIndex === -1) {
      return;
    }
    const [start, end] = lastClickedRowIndex < currentClickedRowIndex ? [lastClickedRowIndex, currentClickedRowIndex] : [currentClickedRowIndex, lastClickedRowIndex];
    const rowIdsInRange = sortedData.slice(start, end + 1).map(r => idSelectorCallback(r));
    const selectedIds = tableStore.getState().selectedIds;
    // If the row that was just shift-clicked is not selected, we want to select all rows in the range. If it is already selected, we want to deselect all rows in the range. This allows for selecting and deselecting multiple rows with shift-click in an intuitive way.
    const newSelectedIds = tableStore.getState().selectedIds.includes(rowId)
      ? selectedIds.filter(id => !rowIdsInRange.includes(id))
      : Array.from(new Set([...selectedIds, ...rowIdsInRange]));
    setSelectedIds(newSelectedIds);
    lastClickedRowIdRef.current = rowId;
  }, [idSelectorCallback, setSelectedIds, sortedData, tableStore]);

  const renderSelectableCell = useCallback((tableColumn: TableColumnSelectable<TRowData, TDataContext>, cell: TableRowParams<TRowData, TDataContext>) => {
    const id = idSelectorCallback(cell.row);

    return (
      <TableCheckboxCell<TRowData, TDataContext>
        cell={cell}
        key={id}
        onCheckBoxClick={onCheckBoxClick}
        tableColumn={tableColumn}
      />
    );
  }, [idSelectorCallback, onCheckBoxClick]);

  const updateColumnSizesInVisualSettings = useCallback(() => {
    if (!tableColumns.length || !tableContainer) {
      return;
    }

    const tableSettingsMap = TableUtil.updateColumnSizesInVisualSettings(
      tableContainer,
      scrollbarSize,
      sortedData,
      tableColumns,
      tableColumnVisualSettingsRef.current,
    );

    if (isInitialized) {
      // update the width of the cells in the current table imperatively
      tableContainer.querySelectorAll('[data-column-index]').forEach(cell => {
        const id = cell.getAttribute('data-id');
        (cell as HTMLDivElement).style.width = `${tableSettingsMap.get(id).calculatedWidth}px`;
      });
      updateTableWidth();
    }
  }, [isInitialized, scrollbarSize, sortedData, tableColumns, tableContainer, updateTableWidth]);

  // Initialize the table
  useEffect(() => {
    if (!tableContainer || isInitialized || !isStoreInitialized) {
      return;
    }

    tableColumnVisualSettingsRef.current = tableStore.getState().getCurrentColumnVisualSettings();
    updateColumnSizesInVisualSettings();
    updateTableWidth();
    setIsInitialized(true);
  }, [isInitialized, isStoreInitialized, tableContainer, tableStore, updateColumnSizesInVisualSettings, updateTableWidth]);


  const getScrollerElement = useCallback(() => tableContainer?.querySelector('[data-virtuoso-scroller=true]'), [tableContainer]);

  const saveColumnVisualSettingsToStore = useCallback(() => {
    // Store a snapshot so later in-place reordering of the ref does not mutate the store state
    setCurrentColumnVisualSettingsInStore(tableColumnVisualSettingsRef.current.map((columnVisualSettings) => ({ ...columnVisualSettings })));
  }, [setCurrentColumnVisualSettingsInStore]);

  const saveColumnVisualSettingsToStoreDebounced = useDebouncedCallback(() => {
    saveColumnVisualSettingsToStore();
  }, 500, { trailing: true });

  const updateColumnSize = useCallback((columnVisualSettings: TableColumnVisualSettings, newWidth: number) => {
    columnVisualSettings.calculatedWidth = newWidth;
    columnVisualSettings.widthPx = newWidth;
    columnVisualSettings.hasResized = true;
    updateColumnSizesInVisualSettings();
    saveColumnVisualSettingsToStoreDebounced();
  }, [updateColumnSizesInVisualSettings, saveColumnVisualSettingsToStoreDebounced]);

  const onColumnDividerKeyDown = useCallback((event: ReactKeyboardEvent<HTMLDivElement>, tableColumn: TableColumn<TRowData, TDataContext>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();

    const columnVisualSettings = tableColumnVisualSettingsRef.current.find(c => c.id === tableColumn.id);
    const currentWidth = columnVisualSettings.calculatedWidth;
    const newWidth = event.key === 'ArrowLeft' ? Math.max(50, currentWidth - 10) : currentWidth + 10;
    updateColumnSize(columnVisualSettings, newWidth);
  }, [updateColumnSize]);

  const onColumnDividerMouseDown = useCallback((event: ReactMouseEvent<HTMLDivElement>, tableColumn: TableColumn<TRowData, TDataContext>) => {
    event.preventDefault();

    const columnVisualSettings = tableColumnVisualSettingsRef.current.find(c => c.id === tableColumn.id);

    const staringX = event.clientX;
    const startingCellWidth = columnVisualSettings?.calculatedWidth;

    const mouseMoveListener = (moveEvent: MouseEvent) => {
      const currentX = moveEvent.clientX;
      if (staringX === currentX) {
        // no horizontal movement
        return;
      }
      const movementX = currentX - staringX;
      const newWidth = Math.max(50, startingCellWidth + movementX);
      if (startingCellWidth === newWidth) {
        return;
      }
      updateColumnSize(columnVisualSettings, newWidth);
    };
    const mouseUpListener = (_mouseUpEvent: MouseEvent) => {
      eventListenersCleanerRef.current();
      eventListenersCleanerRef.current = noop;
    };

    // create the document listeners only when the mouse is down
    document.addEventListener('mousemove', mouseMoveListener);
    document.addEventListener('mouseup', mouseUpListener);
    eventListenersCleanerRef.current = () => {
      document.removeEventListener('mousemove', mouseMoveListener);
      document.removeEventListener('mouseup', mouseUpListener);
    };
  }, [updateColumnSize]);

  useEffect(() => {
    return () => {
      eventListenersCleanerRef.current();
    };
  }, []);

  const moveColumn = useCallback((elementTableColumn: TableColumn<TRowData, TDataContext>, direction: -1 | 1): boolean => {
    return TableUtil.handleMoveColumn(
      columnDimensions,
      tableColumnVisualSettingsRef.current,
      tableColumns,
      elementTableColumn,
      direction,
    );
  }, [columnDimensions, tableColumns]);

  const updateColumnOrderInDOM = useCallback(() => {
    tableContainer.querySelectorAll('[data-column-index]').forEach(cell => {
      const id = cell.getAttribute('data-id');
      (cell as HTMLDivElement).style.order = tableColumnVisualSettingsRef.current.findIndex(c => c.id === id).toString();
    });
  }, [tableContainer]);

  useEffect(() => {
    const onWindowResize = () => {
      updateColumnSizesInVisualSettings();
      updateColumnOrderInDOM();
    };
    windowService.window.addEventListener('resize', onWindowResize);
    return () => {
      windowService.window.removeEventListener('resize', onWindowResize);
    };
  }, [updateColumnOrderInDOM, updateColumnSizesInVisualSettings, windowService.window]);

  const calculateColumnBoundaries = useCallback((tableColumn: TableColumn<TRowData, TDataContext>) => {
    const visibleTableSettingsColumns = getVisibleTableSettingsColumns();

    // Find the index of the column being dragged
    const elementIndex = visibleTableSettingsColumns.findIndex(c => c.id === tableColumn.id);

    // Create an array of the widths of all visible columns
    const widths = visibleTableSettingsColumns.map(c => c.calculatedWidth);

    return {
      elementIndex,
      visibleTableSettingsColumns,
      widths,
    };
  }, [getVisibleTableSettingsColumns]);

  /**
   * Handles the drag event for a table header cell to enable column reordering.
   *
   * The way this works is:
   * - On 'start': It creates a clone of the header cell being dragged, styles it for visibility, and appends it to the body. It also prevents page scrolling and text selection.
   * - On 'move': It updates the position of the cloned element to follow the mouse cursor. It checks if the cursor has crossed the boundary of adjacent columns and swaps them in the DOM if necessary.
   * - On 'end': It removes the cloned element and restores original styles and behaviors.
   *
   * If the table has a scrollbar, it takes that into account when calculating positions. The way the columns are swapped is by changing their 'order' CSS property, which is efficient and avoids re-rendering the entire table.
   * Dragging the column beyond the current scroll position works because of selecting text (default browser behavior), but text selection is disabled during the drag.
   *
   * @param event - The drag event containing details about the drag action.
   * @param tableColumn - The column being dragged.
   */
  const onTableHeaderCellDrag = useCallback((event: TableDragEvent, tableColumn: TableColumn<TRowData, TDataContext>) => {
    const body = windowService.body;
    const document = windowService.document;
    /* v8 ignore next 3 -- a browser window always has a document with a body, so this guard cannot be reached */
    if (!body || !document) {
      throw new Error('Cannot handle table column dragging without a document body.');
    }

    const columnBoundaries = calculateColumnBoundaries(tableColumn);

    if (event.type === 'start') {
      // Prevent a horizontal scroll on the entire page when dragging the column
      body.style.setProperty('overflow', 'hidden');

      // Prevent text selection while dragging
      tableContainer?.style.setProperty('--selection-background', 'none');

      // Set the opacity of the original element to 0.3 to indicate it's being dragged
      event.target.style.setProperty('opacity', '0.3');

      // Create a clone of the original element to drag around and store the properties
      dragConfigRef.current = {
        clonedElement: (event.target).cloneNode(true) as HTMLDivElement,
        elementOffsetX: columnBoundaries.widths.slice(0, columnBoundaries.elementIndex).reduce((acc, width) => acc + width, 0) - 15,
        scrollPosition: getScrollerElement().scrollLeft,
      };
      dragConfigRef.current.clonedElement.style.cssText = `
        font-weight: bold;
        position: absolute;
        top: ${event.target.getBoundingClientRect().top}px;
        left: ${event.clientX - event.elementOffsetX}px;
        z-index: ${theme.zIndex.modal.toString()};
        pointer-events: none;
        filter: blur(0.5px);
        box-shadow: 1px 2px 3px 0px rgba(0,0,0,0.5);
      `;
      body.appendChild(dragConfigRef.current.clonedElement);
      // Header icons must not react to hover while a column is being dragged. Set imperatively to avoid re-rendering the table.
      fixedHeaderRowRef.current?.style.setProperty('pointer-events', 'none');
    }
    if (event.type === 'end') {
      // Restore the original behaviors and styles
      fixedHeaderRowRef.current?.style.removeProperty('pointer-events');
      body.style.removeProperty('overflow');
      tableContainer?.style.setProperty('--selection-background', 'highlight');
      document.getSelection().empty();
      dragConfigRef.current.clonedElement.remove();
      event.target.style.setProperty('opacity', '1');
      saveColumnVisualSettingsToStore();
    }
    if (event.type === 'move') {
      // Move the cloned element to follow the mouse cursor
      dragConfigRef.current.clonedElement.style.setProperty('left', `${event.clientX - event.elementOffsetX}px`);
      dragConfigRef.current.clonedElement.style.setProperty('top', `${event.clientY}px`);

      // Check if we need to swap the column with the left or right column
      const relativeMousePosition = dragConfigRef.current.elementOffsetX + event.deltaX + event.elementOffsetX + (getScrollerElement().scrollLeft - dragConfigRef.current.scrollPosition);
      const leftBoundary = columnBoundaries.widths.slice(0, columnBoundaries.elementIndex - 1).reduce((acc, width) => acc + width, 0) + Math.min(16, columnBoundaries.widths?.[columnBoundaries.elementIndex - 1] ?? Infinity);
      const rightBoundary = columnBoundaries.widths.slice(0, columnBoundaries.elementIndex + 1).reduce((acc, width) => acc + width, 0) + Math.min(16, columnBoundaries.widths?.[columnBoundaries.elementIndex + 1] ?? Infinity);
      if ((relativeMousePosition < leftBoundary && moveColumn(tableColumn, -1)) || (relativeMousePosition > rightBoundary && moveColumn(tableColumn, 1))) {
        updateColumnOrderInDOM();
        calculateColumnBoundaries(tableColumn);
      }
    }
  }, [calculateColumnBoundaries, getScrollerElement, moveColumn, saveColumnVisualSettingsToStore, tableContainer?.style, theme.zIndex.modal, updateColumnOrderInDOM, windowService.body, windowService.document]);

  const renderFixedHeaderContent = useCallback(() => {
    return (
      <Box
        aria-rowindex={1}
        ref={fixedHeaderRowRef}
        role={'row'}
        sx={{
          [`&:hover .${tableHeaderCellClassNames.columnDivider}`]: {
            opacity: 1,
          },
          background: theme.palette.background.paper,
          borderBottom: `1px solid ${tableTheme.headerDivider}`,
          display: 'flex',
          fontWeight: 'bold',
          height: theme.spacing(headerHeight),
          zIndex: 3,
        }}
      >
        {getVisibleTableSettingsColumns().map((tableSettingsColumn, tableSettingsColumnIndex) => {
          const tableColumn = tableColumnsById.get(tableSettingsColumn.id);
          if (!tableColumn) {
            return null;
          }
          return (
            <TableHeaderCell<TRowData, TDataContext>
              column={tableColumn.type === 'selectable' ? { ...tableColumn, renderHeaderContent: renderSelectableHeaderContent } : tableColumn}
              columnIndex={tableSettingsColumnIndex}
              dividerColor={tableTheme.headerDivider}
              height={theme.spacing(headerHeight)}
              key={tableSettingsColumn.id}
              onColumnDividerKeyDown={onColumnDividerKeyDown}
              onColumnDividerMouseDown={onColumnDividerMouseDown}
              onCustomDrag={onTableHeaderCellDrag}
              order={tableSettingsColumnIndex}
              role={'columnheader'}
              width={tableSettingsColumn.calculatedWidth}
              xOffset={tableSettingsColumn.offsetX}
            />
          );
        })}
      </Box>
    );
  }, [theme, headerHeight, tableTheme, getVisibleTableSettingsColumns, tableColumnsById, renderSelectableHeaderContent, onColumnDividerMouseDown, onColumnDividerKeyDown, onTableHeaderCellDrag]);

  const renderItemContent = useCallback((index: number, row: TRowData) => {
    const isRowEnabled = isRowEnabledCallback ? isRowEnabledCallback(row, dataContext) : true;

    return (
      <>
        {getVisibleTableSettingsColumns().map((tableSettingsColumn, columnIndex) => {
          const tableColumn = tableColumnsById.get(tableSettingsColumn.id);
          if (!tableColumn) {
            return null;
          }
          let title: string;
          if (tableColumn.cellTitleGetter) {
            title = tableColumn.cellTitleGetter({ column: tableColumn, dataContext, id: tableSettingsColumn.id, row, rowIndex: index });
          } else if (tableColumn.type === 'text') {
            title = TableUtil.getTableTextCellValue({ column: tableColumn, dataContext, row, rowIndex: index });
          } else if (tableColumn.type === 'boolean') {
            title = TableUtil.getTableBooleanCellDisplayValue({ column: tableColumn, dataContext, row, rowIndex: index, t });
          } else if (tableColumn.type === 'number') {
            const numericValue = TableUtil.getTableNumberCellValue({ column: tableColumn, dataContext, row, rowIndex: index });
            title = isNumber(numericValue) ? numericValue.toString() : '';
          } else if (tableColumn.type === 'date') {
            title = TableUtil.getTableDateCellValue({ column: tableColumn, dataContext, row, rowIndex: index });
          } else if (tableColumn.type === 'options') {
            title = TableUtil.getTableOptionsCellDisplayValue({ column: tableColumn, dataContext, row, rowIndex: index });
          }

          const baseProps: Partial<TableCellProps<TRowData, TDataContext>> = {
            backgroundColor: isCondensed && tableColumn.cellColorGetter ? tableColumn.cellColorGetter({ column: tableColumn, dataContext, id: tableSettingsColumn.id, row, rowIndex: index }) : undefined,
            columnIndex,
            enabled: isRowEnabled,
            height: rowHeightCss,
            onClick: onTableRowClick,
            order: columnIndex,
            row,
            rowIndex: index,
            sx: tableColumn.sx,
            title,
            width: tableSettingsColumn.calculatedWidth,
            xOffset: tableSettingsColumn.offsetX,
          };

          if (tableColumn.type === 'actions') {
            return (
              <TableActionsCell<TRowData, TDataContext>
                key={tableSettingsColumn.id}
                {...baseProps as TableCellProps<TRowData, TDataContext>}
                column={tableColumn}
              />
            );
          }

          return (
            <TableCell
              key={tableSettingsColumn.id}
              {...baseProps as TableCellProps<TRowData, TDataContext>}
              column={tableColumn}
            >
              {!!tableColumn.renderCell && (
                <Fragment key={tableColumn.id}>
                  {tableColumn.renderCell({ column: tableColumn, dataContext, id: tableSettingsColumn.id, row, rowIndex: index })}
                </Fragment>
              )}
              {!tableColumn.renderCell && !!tableColumn.displayValueGetter && (
                <Fragment key={tableColumn.id}>
                  <TableCellAsyncContent content={tableColumn.displayValueGetter({ column: tableColumn, dataContext, id: tableSettingsColumn.id, row, rowIndex: index })} />
                </Fragment>
              )}
              {!tableColumn.displayValueGetter && !tableColumn.renderCell && tableColumn.type === 'text' && TableUtil.getTableTextCellValue({ column: tableColumn, dataContext, row, rowIndex: index })}
              {!tableColumn.displayValueGetter && !tableColumn.renderCell && tableColumn.type === 'boolean' && TableUtil.getTableBooleanCellDisplayValue({ column: tableColumn, dataContext, row, rowIndex: index, t })}
              {!tableColumn.displayValueGetter && !tableColumn.renderCell && tableColumn.type === 'number' && TableUtil.getTableNumberCellValue({ column: tableColumn, dataContext, row, rowIndex: index })}
              {!tableColumn.displayValueGetter && !tableColumn.renderCell && tableColumn.type === 'date' && TableUtil.getTableDateCellValue({ column: tableColumn, dataContext, row, rowIndex: index })}
              {!tableColumn.displayValueGetter && !tableColumn.renderCell && tableColumn.type === 'options' && TableUtil.getTableOptionsCellDisplayValue({ column: tableColumn, dataContext, row, rowIndex: index })}
              {!tableColumn.displayValueGetter && !tableColumn.renderCell && tableColumn.type === 'readableIndex' && renderReadableIndexCell(tableColumn, { dataContext, id: tableSettingsColumn.id, row, rowIndex: index })}
              {!tableColumn.displayValueGetter && !tableColumn.renderCell && tableColumn.type === 'selectable' && renderSelectableCell(tableColumn, { dataContext, id: tableSettingsColumn.id, row, rowIndex: index })}
            </TableCell>
          );
        })}
      </>
    );
  }, [getVisibleTableSettingsColumns, isRowEnabledCallback, onTableRowClick, renderSelectableCell, renderReadableIndexCell, rowHeightCss, t, tableColumnsById, dataContext, isCondensed]);

  const onRowMouseEnterCallback = useCallback((row: TRowData) => {
    onRowMouseEnter(row);
  }, [onRowMouseEnter]);

  const onRowMouseLeaveCallback = useCallback((row: TRowData) => {
    onRowMouseLeave(row);
  }, [onRowMouseLeave]);

  // Setup highlighting
  useEffect(() => {
    if (!rowHighlightingSubject) {
      return noop;
    }

    const unsubscribe = rowHighlightingSubject.subscribe((highlightedRowIds, previousHighlightedRowIds) => {
      if (!highlightedRowIds.length && !previousHighlightedRowIds.length) {
        return;
      }

      const currentHighlightedIds = new Set(highlightedRowIds);
      const previousHighlightedIds = new Set(previousHighlightedRowIds);
      tableContainer.querySelectorAll<HTMLElement>('[data-testid=virtuoso-item-list] [data-id]').forEach(rowNode => {
        const rowId = rowNode.getAttribute('data-id');
        /* v8 ignore next 3 -- the selector only matches elements that have a data-id attribute */
        if (rowId === null) {
          return;
        }

        if (currentHighlightedIds.has(rowId)) {
          rowNode.classList.add('highlighted');
        } else if (previousHighlightedIds.has(rowId)) {
          rowNode.classList.remove('highlighted');
        }
      });
    });
    return () => {
      unsubscribe();
    };
  }, [rowHighlightingSubject, tableContainer, theme.palette.action.hover, theme.palette.background.paper]);

  useEffect(() => {
    const updateTable = () => {
      updateColumnSizesInVisualSettings();
      updateColumnOrderInDOM();
      updateTableWidth();
      saveColumnVisualSettingsToStore();
    };

    const listeners = [
      addTableEventListener('condensedChange', (newIsCondensed: boolean) => {
        tableStore.getState().setIsCondensed(newIsCondensed);
        tableColumnVisualSettingsRef.current = tableStore.getState().getCurrentColumnVisualSettings();
        updateTable();
      }),
      addTableEventListener('reset', () => {
        tableStore.getState().resetColumns();
        tableColumnVisualSettingsRef.current = tableStore.getState().getCurrentColumnVisualSettings();
        updateTable();
      }),
      addTableEventListener('columnVisibilityChange', (columnIds: string[]) => {
        const frozenColumnIds = new Set(tableStore.getState().columns.filter(c => c.frozen).map(c => c.id));
        tableColumnVisualSettingsRef.current.forEach(column => {
          column.isVisible = frozenColumnIds.has(column.id) || columnIds.includes(column.id);
        });
        updateTable();
      }),
      addTableEventListener('columnOrderChange', (columnIds: string[]) => {
        tableColumnVisualSettingsRef.current.sort((a, b) => {
          return columnIds.indexOf(a.id) - columnIds.indexOf(b.id);
        });
        updateTable();
      }),
      addTableEventListener('openColumnsEditorDialog', (hasCellData: HasCellDataFn<TRowData, TDataContext>) => {
        tableColumnsEditorDialogRef.current.open({
          hasCellData,
        });
      }),
    ];

    return () => {
      listeners.forEach(cb => cb());
    };

  }, [addTableEventListener, saveColumnVisualSettingsToStore, tableColumns, tableStore, updateColumnOrderInDOM, updateColumnSizesInVisualSettings, updateTableWidth]);

  const onTableScroll = useCallback(() => {
    const scrollerElement = getScrollerElement();
    if (scrollerElement && onVerticalScrollPositionChange) {
      onVerticalScrollPositionChange(scrollerElement.scrollTop);
    }
    if (tableRef.current && onVisibleItemIndexChange) {
      const scrollTop = scrollerElement.scrollTop;
      const topItemIndex = Math.floor(scrollTop / rowHeightPx);
      onVisibleItemIndexChange(topItemIndex);
    }
  }, [getScrollerElement, onVerticalScrollPositionChange, onVisibleItemIndexChange, rowHeightPx]);

  /* v8 ignore next 3 -- Virtuoso never invokes itemSize when fixedItemHeight is set */
  const handleItemSize = useCallback(() => {
    return rowHeightPx;
  }, [rowHeightPx]);

  const setVerticalScrollPosition = useCallback((position: number) => {
    const scrollerElement = getScrollerElement();
    if (!scrollerElement) {
      return;
    }
    scrollerElement.scrollTop = position;
  }, [getScrollerElement]);

  const resolvePendingScrollToIndex = useCallback(() => {
    const pendingScrollToIndex = pendingScrollToIndexRef.current;
    if (!pendingScrollToIndex || isScrollingRef.current || !pendingScrollToIndex.hasRendered) {
      return;
    }
    pendingScrollToIndexRef.current = null;
    pendingScrollToIndex.onScrolledToIndex();
  }, []);

  const scrollToIndex = useCallback((index: number, onScrolledToIndex?: () => void) => {
    pendingScrollToIndexRef.current = onScrolledToIndex ? {
      hasRendered: renderedItemIndexesRef.current.has(index),
      index,
      onScrolledToIndex,
    } : null;
    tableRef.current?.scrollToIndex(index);
    resolvePendingScrollToIndex();
  }, [resolvePendingScrollToIndex]);

  useImperativeHandle(ref, () => ({
    scrollToIndex,
    setVerticalScrollPosition,
  }));

  const onVirtuosoRangeChanged = useCallback((range: ListRange) => {
    tableRangeRef.current = range;
    onRangeChanged(range);
  }, [onRangeChanged]);

  const onVirtuosoItemsRendered = useCallback((items: ListItem<TRowData>[]) => {
    renderedItemIndexesRef.current = new Set(items.map(item => item.index));
    const pendingScrollToIndex = pendingScrollToIndexRef.current;
    if (pendingScrollToIndex && renderedItemIndexesRef.current.has(pendingScrollToIndex.index)) {
      pendingScrollToIndex.hasRendered = true;
    }
    resolvePendingScrollToIndex();
  }, [resolvePendingScrollToIndex]);

  const onVirtuosoIsScrolling = useCallback((isScrolling: boolean) => {
    isScrollingRef.current = isScrolling;
    resolvePendingScrollToIndex();
  }, [resolvePendingScrollToIndex]);

  useEffect(() => {
    if (tableRangeRef.current) {
      onRangeChanged(tableRangeRef.current);
    }
  }, [onRangeChanged, sortedData]);

  return (
    <Box
      ref={setTableContainer}
      style={{ '--selection-background': 'highlight' } as CSSProperties}
      sx={{
        '*::selection': {
          backgroundColor: 'var(--selection-background) !important',
        },
        height: '100%',
        position: 'relative',
        width: '100%',
        ...sx,
      }}
    >
      {isInitialized && (
        <TableVirtuoso
          {...TestIdUtil.createAttributes('Table')}
          components={{
            // eslint-disable-next-line @eslint-react/no-forward-ref, @typescript-eslint/naming-convention, @eslint-react/kit/no-multi-comp
            EmptyPlaceholder: forwardRef((props: { readonly context?: unknown }, emptyPlaceHolderRef) => (
              <Box
                {...props}
                ref={emptyPlaceHolderRef}
              />
            )),
            // eslint-disable-next-line @eslint-react/no-forward-ref, @typescript-eslint/naming-convention, @eslint-react/kit/no-multi-comp
            FillerRow: forwardRef((props: FillerRowProps, fillerRowRef) => (
              <Box
                ref={fillerRowRef}
                style={{
                  height: props.height,
                }}
              />
            )),
            // eslint-disable-next-line @eslint-react/no-forward-ref, @typescript-eslint/naming-convention, @eslint-react/kit/no-multi-comp, react-hooks/refs
            Table: forwardRef((props: VirtuosoTableProps, tableElementRef) => (
              <Box
                {...props}
                data-row-count={sortedData.length}
                ref={tableElementRef}
                role={'table'}
                sx={{
                  minWidth: '100%',
                  position: 'relative',

                  width: tableWidthRef.current,
                }}
              />
            )),
            // eslint-disable-next-line @eslint-react/no-forward-ref, @typescript-eslint/naming-convention, @eslint-react/kit/no-multi-comp
            TableBody: forwardRef((props: TableBodyProps, tableBodyRef) => (
              <Box
                {...props}
                ref={tableBodyRef}
                sx={{
                  font,
                }}
              />
            )),
            // eslint-disable-next-line @eslint-react/no-forward-ref, @typescript-eslint/naming-convention, @eslint-react/kit/no-multi-comp
            TableHead: forwardRef((props: { readonly dataContext?: unknown }, tableHeadRef) => (
              <Box
                {...props}
                ref={tableHeadRef}
              />
            )),
            // eslint-disable-next-line @eslint-react/no-forward-ref, @typescript-eslint/naming-convention, @eslint-react/kit/no-multi-comp
            TableRow: forwardRef((props: ItemProps<TRowData>, tableRowRef) => {
              const isRowEnabled = isRowEnabledCallback ? isRowEnabledCallback(props.item, dataContext) : true;
              return (
                <Box
                  data-id={idSelectorCallback(props.item)}
                  // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
                  onMouseEnter={() => onRowMouseEnterCallback(props.item)}
                  // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
                  onMouseLeave={() => onRowMouseLeaveCallback(props.item)}
                  ref={tableRowRef}
                  role={'row'}
                  sx={{
                    '&:hover, &.highlighted': {
                      '*': {
                        color: `${theme.palette.text.primary} !important`,
                      },
                      '& [role=cell]': {
                        '*': {
                          color: `${theme.palette.text.primary} !important`,
                        },
                        backgroundColor: theme.palette.grey[100],
                        color: `${theme.palette.text.primary} !important`,
                      },
                      backgroundColor: theme.palette.grey[100],
                      color: `${theme.palette.text.primary} !important`,
                    },
                    borderBottom: `1px solid ${tableTheme.rowDivider}`,
                    color: isRowEnabled ? undefined : 'text.disabled',
                    cursor: isRowEnabled && onRowClick ? 'pointer' : undefined,
                    display: 'flex',
                    height: theme.spacing(rowHeight),
                  }}
                  {...omit(props, 'item')}
                />
              );
            }),
          }}
          data={sortedData}
          fixedHeaderContent={renderFixedHeaderContent}
          fixedItemHeight={rowHeightPx}
          initialTopMostItemIndex={initialVisibleItemIndex ?? 0}
          isScrolling={onVirtuosoIsScrolling}
          itemContent={renderItemContent}
          itemSize={handleItemSize}
          itemsRendered={onVirtuosoItemsRendered}
          onScroll={onTableScroll}
          overscan={{
            main: overscanMain ?? DEFAULT_OVERSCAN_MAIN,
            reverse: overscanReverse ?? DEFAULT_OVERSCAN_REVERSE,
          }}
          rangeChanged={onVirtuosoRangeChanged}
          ref={tableRef}
          style={{
            height: '100%',
            overflowX: forceHorizontalOverflow ? 'scroll' : 'auto',
          }}
          totalCount={sortedData.length}
        />
      )}
      <TableColumnsEditorDialog<TRowData, TDataContext>
        ref={tableColumnsEditorDialogRef}
        renderHeaderContent={renderColumnsEditorHeaderContent}
        renderItemContent={renderColumnsEditorItemContent}
      />
    </Box>
  );
};
