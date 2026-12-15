import {
  format as dateFnsFormat,
  parseISO,
} from 'date-fns';
import min from 'lodash/min';
import max from 'lodash/max';
import type { ReactElement } from 'react';
import type { TFunction } from 'i18next';
import sumBy from 'lodash/sumBy';
import { StringUtil } from '@gen-epix/ui-core/utils/StringUtil';
import { DownloadUtil } from '@gen-epix/ui-core/utils/DownloadUtil';
import type { OptionBase } from '@gen-epix/ui-core-form/models/form.models';
import { DATE_FORMAT } from '@gen-epix/ui-core/constants/date.constants';
import { stringify } from 'csv/browser/esm/sync';
import writeXlsxFile from 'write-excel-file/browser';

import {
  DEFAULT_FILTER_GROUP,
  FILTER_MODE,
} from '../../classes/abstracts/FilterAbstract';
import { BooleanFilter } from '../../classes/filters/BooleanFilter';
import { DateFilter } from '../../classes/filters/DateFilter';
import { MultiSelectFilter } from '../../classes/filters/MultiSelectFilter';
import { NumberRangeFilter } from '../../classes/filters/NumberRangeFilter';
import { TextFilter } from '../../classes/filters/TextFilter';
import type { Filters } from '../../models/filter.models';
import type {
  GetTableCellRowComparatorProps,
  GetTableCellValueProps,
  HasCellDataFn,
  TableColumn,
  TableColumnActions,
  TableColumnBoolean,
  TableColumnDate,
  TableColumnDimension,
  TableColumnNumber,
  TableColumnOptions,
  TableColumnReadableIndex,
  TableColumnSelectable,
  TableColumnText,
  TableColumnVisualSettings,
  TableRowParams,
} from '../../models/table.models';
import {
  FIXED_COLUMN_ID,
  TABLE_COLUMN_FROZEN,
} from '../../models/table.models';
import { DependencyContainerUtil } from '../DependencyContainerUtil';

export class TableUtil {
  public static areColumnVisualSettingsValid<TData, TDataContext = null>(tableColumns: TableColumn<TData, TDataContext>[], columnVisualSettings: TableColumnVisualSettings[]): boolean {
    if (!columnVisualSettings?.length) {
      return false;
    }

    // Compare the sorted IDs so that duplicates and unknown IDs in the settings are rejected
    const sortedTableColumnIds = (tableColumns ?? []).map(c => c.id).sort((a, b) => a.localeCompare(b));
    const sortedColumnVisualSettingsIds = columnVisualSettings.map(c => c.id).sort((a, b) => a.localeCompare(b));

    const haveSameIds = sortedTableColumnIds.length === sortedColumnVisualSettingsIds.length && sortedTableColumnIds.every((id, index) => id === sortedColumnVisualSettingsIds[index]);
    if (!haveSameIds) {
      return false;
    }

    // Frozen columns cannot be hidden, so settings that hide them are invalid
    const frozenColumnIds = new Set(tableColumns.filter(c => c.frozen).map(c => c.id));
    return columnVisualSettings.every(c => !frozenColumnIds.has(c.id) || c.isVisible);
  }

  public static createActionsColumn<TData, TDataContext = null, TColumnContext = null>(kwArgs: { columnContext?: TColumnContext; getActions: (params: TableRowParams<TData, TDataContext>) => ReactElement[]; t: TFunction<'translation', undefined> }): TableColumnActions<TData, TDataContext, TColumnContext> {
    return {
      columnContext: kwArgs.columnContext,
      frozen: TABLE_COLUMN_FROZEN.RIGHT,
      getActions: kwArgs.getActions,
      headerName: kwArgs.t`Actions`,
      id: FIXED_COLUMN_ID.ACTIONS,
      isInitiallyVisible: true,
      resizable: false,
      type: 'actions',
      widthPx: 48,
    };
  }

  public static createBooleanCellRowComperator<TRowData, TDataContext = null, TColumnContext = null>({ column, dataContext, direction }: GetTableCellRowComparatorProps<TableColumnBoolean<TRowData, TDataContext, TColumnContext>, TDataContext>): (a: TRowData, b: TRowData) => number {
    return (a: TRowData, b: TRowData) => {
      const aValue = TableUtil.getTableBooleanCellValue({ column, dataContext, row: a, rowIndex: 0 }) ? 1 : 0;
      const bValue = TableUtil.getTableBooleanCellValue({ column, dataContext, row: b, rowIndex: 0 }) ? 1 : 0;


      return direction === 'asc' ? aValue - bValue : bValue - aValue;
    };
  }

  // Cell value getters

  public static createBooleanColumn<TData, TDataContext = null, TColumnContext = null>(kwArgs: { columnContext?: TColumnContext; filterLabel?: string; flex?: number; id?: keyof TData; name: string }): TableColumnBoolean<TData, TDataContext, TColumnContext> {
    return {
      columnContext: kwArgs.columnContext,
      comparatorFactory: TableUtil.createBooleanCellRowComperator,
      filterLabel: kwArgs.filterLabel,
      headerName: kwArgs.name,
      id: kwArgs.id as string,
      isInitiallyVisible: true,
      type: 'boolean',
      widthFlex: kwArgs.flex ?? 0.25,
    };
  }

  public static createCondensedVisualColumnSettingsFromColumnSettings<TData, TDataContext = null>(tableColumns: TableColumn<TData, TDataContext>[], tableColumnVisualSettings: TableColumnVisualSettings[]): TableColumnVisualSettings[] {
    const tableColumnVisualSettingsCopy = structuredClone(tableColumnVisualSettings.map((setting) => {
      const cloneableSetting: { widthPxFn?: unknown } & TableColumnVisualSettings = { ...setting };
      delete cloneableSetting.widthPxFn;
      return cloneableSetting;
    }));

    // Set condensed width for columns with cellColorGetter
    tableColumnVisualSettingsCopy.forEach(setting => {
      const tableColumn = tableColumns.find(c => c.id === setting.id);
      if (tableColumn?.cellColorGetter) {
        setting.widthPx = DependencyContainerUtil.resolveConfig().table.CONDENSED_WIDTH_PX;
        setting.isVisible = true;
      }
    });

    // Move condensed columns (with cellColorGetter, not frozen/static) after the left-pinned/static columns using handleMoveColumn.
    // Right-pinned columns must remain at the far right.
    const leftPinnedIds = new Set(tableColumns.filter(c => c.frozen === TABLE_COLUMN_FROZEN.LEFT).map(c => c.id));
    const condensedColumns = tableColumns.filter(c => c.cellColorGetter && !c.frozen);

    // Find the last left-pinned/static column's index in visual settings
    let insertIndex = -1;
    for (let i = 0; i < tableColumnVisualSettingsCopy.length; ++i) {
      if (leftPinnedIds.has(tableColumnVisualSettingsCopy[i].id)) {
        insertIndex = i;
      }
    }
    insertIndex++;

    // For each condensed column, move it to the correct position using handleMoveColumn
    // We need to use the actual TableUtil.handleMoveColumn logic for each move
    condensedColumns.forEach(condensedColumn => {
      const getCurrentIndex = () => tableColumnVisualSettingsCopy.findIndex(c => c.id === condensedColumn.id);
      let currentIdx = getCurrentIndex();
      if (currentIdx === -1) {
        return;
      }
      // A swap can jump over hidden columns, so the index is re-read after every move instead of being counted
      const direction = currentIdx > insertIndex ? -1 : 1;
      while (direction === -1 ? currentIdx > insertIndex : currentIdx < insertIndex) {
        const hasMoved = TableUtil.handleMoveColumn(
          [], // no dimensions
          tableColumnVisualSettingsCopy,
          tableColumns,
          condensedColumn,
          direction,
        );
        if (!hasMoved) {
          break;
        }
        currentIdx = getCurrentIndex();
      }
      insertIndex++;
    });

    return tableColumnVisualSettingsCopy;
  }

  public static createDateCellRowComperator<TRowData, TDataContext = null, TColumnContext = null>({ column, direction }: GetTableCellRowComparatorProps<TableColumnDate<TRowData, TDataContext, TColumnContext>, TDataContext>): (a: TRowData, b: TRowData) => number {
    return (a: TRowData, b: TRowData) => {
      const aValue = a[column.id as keyof TRowData] as string;
      const bValue = b[column.id as keyof TRowData] as string;

      if (aValue === bValue) {
        return 0;
      }
      if (aValue && !bValue) {
        return direction === 'asc' ? 1 : -1;
      }
      if (bValue && !aValue) {
        return direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return direction === 'asc' ? 1 : -1;
      }
      return direction === 'asc' ? -1 : 1;
    };
  }

  public static createDateColumn<TData, TDataContext = null, TColumnContext = null>(kwArgs: { columnContext?: TColumnContext; dateFormat?: typeof DATE_FORMAT[keyof typeof DATE_FORMAT]; filterLabel?: string; flex?: number; id?: keyof TData; name: string }): TableColumnDate<TData, TDataContext, TColumnContext> {
    return {
      columnContext: kwArgs.columnContext,
      comparatorFactory: TableUtil.createDateCellRowComperator,
      dateFormat: kwArgs.dateFormat ?? DATE_FORMAT.DATE,
      filterLabel: kwArgs.filterLabel,
      headerName: kwArgs.name,
      id: kwArgs.id as string,
      isInitiallyVisible: true,
      type: 'date',
      widthFlex: kwArgs.flex ?? 0.5,
    };
  }

  public static createFiltersFromColumns<TData, TDataContext = null,>(columns: TableColumn<TData, TDataContext>[], baseRows: TData[], dataContext: TDataContext): Filters {
    if (!columns?.length || !baseRows?.length) {
      return [];
    }

    const filters: Filters = [];
    columns.forEach((column) => {
      if (column.hideInFilter) {
        return;
      }
      if (column.type === 'text') {
        filters.push(new TextFilter({
          filterMode: FILTER_MODE.FRONTEND,
          filterPriority: DEFAULT_FILTER_GROUP,
          id: column.id,
          label: column.filterLabel ?? column.headerName,
        }));
      } else if (column.type === 'boolean') {
        filters.push(new BooleanFilter({
          filterMode: FILTER_MODE.FRONTEND,
          filterPriority: DEFAULT_FILTER_GROUP,
          id: column.id,
          label: column.filterLabel ?? column.headerName,
        }));
      } else if (column.type === 'number') {
        const values = baseRows.map(row => (row as { [key: string]: number })[column.id]);
        filters.push(new NumberRangeFilter({
          filterMode: FILTER_MODE.FRONTEND,
          filterPriority: DEFAULT_FILTER_GROUP,
          id: column.id,
          label: column.filterLabel ?? column.headerName,
          max: max(values),
          min: min(values),
        }));
      } else if (column.type === 'options') {
        let options: OptionBase<number | string>[];

        if (column.shouldFilterOptions) {
          const possibleOptions = new Set<unknown>(baseRows.map((row, index) => {
            const rowValue = column.valueGetter ? column.valueGetter({ column, dataContext, id: column.id, row, rowIndex: index }) : row[column.id as keyof TData];
            return rowValue;
          }).flatMap(rowValue => Array.isArray(rowValue) ? rowValue : [rowValue]));
          options = column.options.filter(option => option.value !== undefined && possibleOptions.has(option.value));
        } else {
          options = column.options;
        }

        filters.push(new MultiSelectFilter({
          filterMode: FILTER_MODE.FRONTEND,
          filterPriority: DEFAULT_FILTER_GROUP,
          id: column.id,
          label: column.filterLabel ?? column.headerName,
          maxNumOptionsExpanded: column.maxNumOptionsExpanded,
          options,
        }));
      } else if (column.type === 'date') {
        const values = baseRows.map(row => (row as { [key: string]: number | string })[column.id]).filter(x => !!x).map(x => TableUtil.parseDateValue(x));
        const minDate = new Date(Math.min.apply(null, values as unknown as number[]));
        const maxDate = new Date(Math.max.apply(null, values as unknown as number[]));
        return filters.push(new DateFilter({
          dateFormat: column.dateFormat ?? DATE_FORMAT.DATE,
          dateParser: TableUtil.parseDateValue,
          filterMode: FILTER_MODE.FRONTEND,
          filterPriority: DEFAULT_FILTER_GROUP,
          id: column.id,
          label: column.filterLabel ?? column.headerName,
          maxDate,
          minDate,
        }));
      }
    });

    const searchParams = new URL(document.location.href).searchParams;
    filters.forEach((filter) => {
      const value = searchParams.get(filter.id) as unknown;
      if (!value) {
        return;
      }
      filter.setFilterValue(filter.fromURLSearchParameterValue(value as string));
    });

    return filters;
  }

  public static createInitialVisualColumnSettings<TData, TDataContext = null>(tableColumns: TableColumn<TData, TDataContext>[]): TableColumnVisualSettings[] {
    return tableColumns.map<TableColumnVisualSettings>(column => {
      return {
        id: column.id,
        isVisible: column.isInitiallyVisible,
        label: column.headerName,
        widthFlex: column.widthFlex,
        widthPx: column.widthPx,
        widthPxFn: column.widthPxFn,
      };
    });
  }

  public static createNumberCellRowComperator<TRowData, TDataContext = null, TColumnContext = null>({ column, dataContext, direction }: GetTableCellRowComparatorProps<TableColumnNumber<TRowData, TDataContext, TColumnContext>, TDataContext>): (a: TRowData, b: TRowData) => number {
    return (a: TRowData, b: TRowData) => {
      const aValue = TableUtil.getTableNumberCellValue({ column, dataContext, row: a, rowIndex: 0 });
      const bValue = TableUtil.getTableNumberCellValue({ column, dataContext, row: b, rowIndex: 0 });
      return direction === 'asc' ? aValue - bValue : bValue - aValue;
    };
  }

  public static createNumberColumn<TData, TDataContext = null, TColumnContext = null>(kwArgs: { columnContext?: TColumnContext; filterLabel?: string; flex?: number; id?: keyof TData; name: string }): TableColumnNumber<TData, TDataContext, TColumnContext> {
    return {
      columnContext: kwArgs.columnContext,
      comparatorFactory: TableUtil.createNumberCellRowComperator,
      filterLabel: kwArgs.filterLabel,
      headerName: kwArgs.name,
      id: kwArgs.id as string,
      isInitiallyVisible: true,
      textAlign: 'right',
      type: 'number',
      widthFlex: kwArgs.flex ?? 1,
    };
  }

  public static createOptionsCellRowComperator<TRowData, TDataContext = null, TColumnContext = null>({ column, dataContext, direction }: GetTableCellRowComparatorProps<TableColumnOptions<TRowData, TDataContext, TColumnContext>, TDataContext>): (a: TRowData, b: TRowData) => number {
    return (a: TRowData, b: TRowData) => {
      const aValue = TableUtil.getTableOptionsCellValue({ column, dataContext, row: a, rowIndex: 0 });
      const bValue = TableUtil.getTableOptionsCellValue({ column, dataContext, row: b, rowIndex: 0 });

      const stringifiedAValue = (Array.isArray(aValue) ? aValue.join(', ') : aValue) ?? '';
      const stringifiedBValue = (Array.isArray(bValue) ? bValue.join(', ') : bValue) ?? '';

      return direction === 'asc' ? stringifiedAValue.localeCompare(stringifiedBValue) : stringifiedBValue.localeCompare(stringifiedAValue);
    };
  }

  public static createOptionsColumn<TData, TDataContext = null, TColumnContext = null>(kwArgs: { columnContext?: TColumnContext; filterLabel?: string; flex?: number; id?: keyof TData; maxNumOptionsExpanded?: number; name: string; options: OptionBase<number | string>[]; shouldFilterOptions?: boolean }): TableColumnOptions<TData, TDataContext, TColumnContext> {
    return {
      columnContext: kwArgs.columnContext,
      comparatorFactory: TableUtil.createOptionsCellRowComperator,
      filterLabel: kwArgs.filterLabel,
      headerName: kwArgs.name,
      id: kwArgs.id as string,
      isInitiallyVisible: true,
      maxNumOptionsExpanded: kwArgs.maxNumOptionsExpanded ?? 5,
      options: kwArgs.options,
      shouldFilterOptions: kwArgs.shouldFilterOptions,
      type: 'options',
      widthFlex: kwArgs.flex ?? 1,
    };
  }

  public static createReadableIndexColumn<TData, TDataContext = null, TColumnContext = null>(kwArgs: { columnContext?: TColumnContext; getAriaLabel?: (params: TableRowParams<TData, TDataContext>) => string } = {}): TableColumnReadableIndex<TData, TDataContext, TColumnContext> {
    return {
      columnContext: kwArgs.columnContext,
      disableEllipsis: true,
      frozen: TABLE_COLUMN_FROZEN.LEFT,
      getAriaLabel: kwArgs.getAriaLabel ?? (() => null),
      headerName: '',
      id: FIXED_COLUMN_ID.READABLE_INDEX,
      isInitiallyVisible: true,
      resizable: false,
      textAlign: 'right',
      type: 'readableIndex',
      widthPxFn: (dataLength) => (dataLength.toString().length * 10) + 16,
    };
  }

  public static createSelectableColumn<TData, TDataContext = null, TColumnContext = null>(kwArgs: { columnContext?: TColumnContext; isDisabled?: (params: TableRowParams<TData, TDataContext>) => boolean } = {}): TableColumnSelectable<TData, TDataContext, TColumnContext> {
    return {
      columnContext: kwArgs.columnContext,
      disableEllipsis: true,
      frozen: TABLE_COLUMN_FROZEN.LEFT,
      id: FIXED_COLUMN_ID.ROW_SELECT,
      isDisabled: kwArgs.isDisabled,
      isInitiallyVisible: true,
      resizable: false,
      type: 'selectable',
      widthPx: 38,
    };
  }

  public static createTextCellRowAdvancedComperator<TRowData, TDataContext = null>({ column, dataContext, direction }: GetTableCellRowComparatorProps<TableColumnText<TRowData, TDataContext>, TDataContext>): (a: TRowData, b: TRowData) => number {
    return (a: TRowData, b: TRowData) => {
      const aValue = TableUtil.getTableTextCellValue({ column, dataContext, row: a, rowIndex: 0 });
      const bValue = TableUtil.getTableTextCellValue({ column, dataContext, row: b, rowIndex: 0 });
      const result = StringUtil.advancedSortComperator(aValue ?? '', bValue ?? '');
      return direction === 'asc' ? result : -result;
    };
  }

  // Cell row comparators
  public static createTextCellRowComperator<TRowData, TDataContext = null>({ column, dataContext, direction }: GetTableCellRowComparatorProps<TableColumnText<TRowData, TDataContext>, TDataContext>): (a: TRowData, b: TRowData) => number {
    return (a: TRowData, b: TRowData) => {
      const aValue = TableUtil.getTableTextCellValue({ column, dataContext, row: a, rowIndex: 0 });
      const bValue = TableUtil.getTableTextCellValue({ column, dataContext, row: b, rowIndex: 0 });
      const result = (aValue ?? '').localeCompare(bValue ?? '');
      return direction === 'asc' ? result : -result;
    };
  }

  // Column creation helpers
  public static createTextColumn<TData, TDataContext = null, TColumnContext = null>(kwArgs: { advancedSort?: boolean; columnContext?: TColumnContext; filterLabel?: string; flex?: number; id?: keyof TData; name: string }): TableColumnText<TData, TDataContext, TColumnContext> {
    return {
      columnContext: kwArgs.columnContext,
      comparatorFactory: kwArgs.advancedSort ? TableUtil.createTextCellRowAdvancedComperator : TableUtil.createTextCellRowComperator,
      filterLabel: kwArgs.filterLabel,
      headerName: kwArgs.name,
      id: kwArgs.id as string,
      isInitiallyVisible: true,
      type: 'text',
      widthFlex: kwArgs.flex ?? 1,
    };
  }

  public static downloadAsCSV<TRowData, TDataContext = null>(sortedData: TRowData[], visibleColumnIds: string[], columns: TableColumn<TRowData, TDataContext>[], fileName: string, dataContext: TDataContext = null): void {
    const data = TableUtil.getExportData(sortedData, visibleColumnIds, columns, dataContext);
    const csv = stringify(data, {
      defaultEncoding: 'utf-8',
    });
    const base64 = DownloadUtil.arrayBufferToBase64(new TextEncoder().encode(csv).buffer);
    DownloadUtil.createDownloadUrl(`data:text/csv;base64,${base64}`, fileName);
  }

  public static async downloadAsExcel<TRowData, TDataContext = null>(sortedData: TRowData[], visibleColumnIds: string[], columns: TableColumn<TRowData, TDataContext>[], fileName: string, dataContext: TDataContext = null): Promise<void> {
    const data = TableUtil.getExportData(sortedData, visibleColumnIds, columns, dataContext);
    const exportColumns = TableUtil.getExportColumns(visibleColumnIds, columns);
    const excelData = data.map((row, rowIndex) => row.map((value, columnIndex) => {
      const column = rowIndex > 0 ? exportColumns[columnIndex] : undefined;
      if (column?.type === 'date' && typeof value === 'string' && value) {
        const dateValue = parseISO(value);
        if (!Number.isNaN(dateValue.getTime())) {
          return {
            format: column.dateFormat,
            type: Date,
            value: dateValue,
          };
        }
      }
      if (typeof value === 'number') {
        return { type: Number, value };
      }
      if (typeof value === 'boolean') {
        return { type: Boolean, value };
      }
      return { type: String, value };
    }));

    const blob = await writeXlsxFile(excelData, {
      columns: exportColumns.map(() => ({ width: 20 })),
      stickyRowsCount: 1,
    }).toBlob();
    const base64 = DownloadUtil.arrayBufferToBase64(await blob.arrayBuffer());
    DownloadUtil.createDownloadUrl(`data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64}`, fileName);
  }

  public static getColumnIdsWithData<TRowData, TDataContext = null>(params: { dataContext: TDataContext; hasCellData: HasCellDataFn<TRowData, TDataContext>; sortedData: TRowData[]; tableColumns: TableColumn<TRowData, TDataContext>[]; visibleColumnIds: string[] }): string[] {
    const { dataContext, hasCellData, sortedData, tableColumns, visibleColumnIds } = params;
    const columns = visibleColumnIds.map(id => tableColumns.find(c => c.id === id));
    let newVisibleColumnIds: string[];
    if (hasCellData) {
      newVisibleColumnIds = columns.filter(column => {
        if (column.frozen) {
          return true;
        }
        return sortedData.some((row, rowIndex) => hasCellData(row, column, rowIndex, dataContext));
      }).map(c => c.id);
    } else {
      newVisibleColumnIds = columns.filter(column => {
        if (column.frozen) {
          return true;
        }
        return sortedData.some((row, rowIndex) => {
          if (column.valueGetter) {
            return column.valueGetter({
              column,
              dataContext,
              id: column.id,
              row,
              rowIndex,
            });
          }
          return row[column.id as keyof TRowData] !== undefined;
        });
      }).map(c => c.id);
    }
    return newVisibleColumnIds;
  }

  public static getTableBooleanCellDisplayValue<TRowData, TDataContext, TColumnContext>({ column, dataContext, row, rowIndex, t }: GetTableCellValueProps<TRowData, TableColumnBoolean<TRowData, TDataContext, TColumnContext>, TDataContext>): string {
    const value = TableUtil.getTableBooleanCellValue({ column, dataContext, row, rowIndex });
    return value ? t('Yes') : t('No');
  }

  public static getTableBooleanCellValue<TRowData, TDataContext, TColumnContext>({ column, dataContext, row, rowIndex }: GetTableCellValueProps<TRowData, TableColumnBoolean<TRowData, TDataContext, TColumnContext>, TDataContext>): boolean {
    if (column.valueGetter) {
      return column.valueGetter({ column: column as TableColumn<TRowData, TDataContext>, dataContext, id: column.id, row, rowIndex });
    }
    return (row[column.id as keyof TRowData] as boolean);
  }

  public static getTableDateCellValue<TRowData, TDataContext = null, TColumnContext = null>({ column, dataContext, row, rowIndex }: GetTableCellValueProps<TRowData, TableColumnDate<TRowData, TDataContext, TColumnContext>, TDataContext>): string {
    if (column.valueGetter) {
      return column.valueGetter({ column: column as TableColumn<TRowData, TDataContext>, dataContext, id: column.id, row, rowIndex });
    }
    const value = row[column.id as keyof TRowData] as string;
    if (!value) {
      return '';
    }
    return dateFnsFormat(value, column.dateFormat);
  }

  public static getTableNumberCellValue<TRowData, TDataContext = null, TColumnContext = null>({ column, dataContext, row, rowIndex }: GetTableCellValueProps<TRowData, TableColumnNumber<TRowData, TDataContext, TColumnContext>, TDataContext>): number {
    if (column.valueGetter) {
      return column.valueGetter({ column: column as TableColumn<TRowData, TDataContext>, dataContext, id: column.id, row, rowIndex });
    }
    return row[column.id as keyof TRowData] as number;
  }

  public static getTableOptionsCellDisplayValue<TRowData, TDataContext = null, TColumnContext = null>({ column, dataContext, row, rowIndex }: GetTableCellValueProps<TRowData, TableColumnOptions<TRowData, TDataContext, TColumnContext>, TDataContext>): string {
    const value = TableUtil.getTableOptionsCellValue({ column, dataContext, row, rowIndex });
    return Array.isArray(value) ? value.join(', ') : value;
  }

  public static getTableOptionsCellValue<TRowData, TDataContext = null, TColumnContext = null>({ column, dataContext, row, rowIndex }: GetTableCellValueProps<TRowData, TableColumnOptions<TRowData, TDataContext, TColumnContext>, TDataContext>): string | string[] {
    if (column.valueGetter) {
      return column.valueGetter({ column: column as TableColumn<TRowData, TDataContext>, dataContext, id: column.id, row, rowIndex });
    }
    const values = row[column.id as keyof TRowData] as (number | string)[] | number | string;
    if (Array.isArray(values)) {
      return values.map(value => column.options.find(o => o.value === value)?.label ?? '');
    }
    return column.options.find(o => o.value === values)?.label ?? '';
  }

  public static getTableTextCellValue<TRowData, TDataContext = null>({ column, dataContext, row, rowIndex }: GetTableCellValueProps<TRowData, TableColumnText<TRowData, TDataContext>, TDataContext>): string {
    if (column.valueGetter) {
      return column.valueGetter({ column, dataContext, id: column.id, row, rowIndex });
    }
    return row[column.id as keyof TRowData] as string;
  }

  public static handleMoveColumn<TRowData, TDataContext = null>(
    columnDimensions: TableColumnDimension[],
    tableColumnVisualSettings: TableColumnVisualSettings[], // Will be mutated
    tableColumns: TableColumn<TRowData, TDataContext>[],
    elementTableColumn: TableColumn<TRowData, TDataContext>,
    direction: -1 | 1,
  ): boolean {
    if (!elementTableColumn || elementTableColumn.frozen) {
      return false;
    }

    const elementIndex = tableColumnVisualSettings.findIndex(c => c.id === elementTableColumn.id);
    const elementSettingsColumn = tableColumnVisualSettings[elementIndex];
    if (!elementSettingsColumn) {
      return false;
    }

    // find next/previous visible column
    let swappingElementIndex: number;
    let swappingElementTableColumn: TableColumn<TRowData, TDataContext>;
    let swappingElementSettingsColumn: TableColumnVisualSettings;
    for (let i = elementIndex + direction; i >= 0 && i < tableColumnVisualSettings.length; i += direction) {
      swappingElementSettingsColumn = tableColumnVisualSettings[i];
      if (!swappingElementSettingsColumn?.isVisible) {
        continue;
      }
      swappingElementTableColumn = tableColumns.find(c => c.id === tableColumnVisualSettings[i].id);
      if (swappingElementTableColumn && !swappingElementTableColumn.frozen) {
        swappingElementIndex = i;
        break;
      }
    }

    if (!swappingElementSettingsColumn || !swappingElementTableColumn || swappingElementTableColumn.frozen || swappingElementIndex === undefined) {
      return false;
    }

    // Simple swap if there are no dimensions
    if (!columnDimensions?.length) {
      TableUtil.swapTwoTableColumns(tableColumnVisualSettings, elementIndex, swappingElementIndex);
      return true;
    }

    return TableUtil.handleMoveColumnAcrossDimensions(
      columnDimensions,
      tableColumnVisualSettings,
      elementSettingsColumn,
      swappingElementSettingsColumn,
      elementIndex,
      swappingElementIndex,
      direction,
    );
  }

  /* Row values can be numeric (e.g. 20210505) even though they are typed as ISO strings; parseISO requires a string. */
  public static parseDateValue(value: number | string): Date {
    return parseISO(String(value));
  }

  /**
   * Makes the settings match the table columns: drops unknown and duplicate IDs, makes frozen columns visible and adds missing columns.
   * Returns the same array instance when nothing needs to change, and the input unchanged when no columns are known yet.
   */
  public static reconcileColumnVisualSettings<TData, TDataContext = null>(tableColumns: TableColumn<TData, TDataContext>[], columnVisualSettings: TableColumnVisualSettings[]): TableColumnVisualSettings[] {
    if (!tableColumns?.length || !columnVisualSettings) {
      return columnVisualSettings;
    }

    const tableColumnIds = new Set(tableColumns.map(c => c.id));
    const frozenColumnIds = new Set(tableColumns.filter(c => c.frozen).map(c => c.id));
    const reconciledSettings: TableColumnVisualSettings[] = [];
    const seenIds = new Set<string>();
    let hasChanged = false;

    columnVisualSettings.forEach(setting => {
      if (!tableColumnIds.has(setting.id) || seenIds.has(setting.id)) {
        hasChanged = true;
        return;
      }
      seenIds.add(setting.id);
      if (frozenColumnIds.has(setting.id) && !setting.isVisible) {
        hasChanged = true;
        reconciledSettings.push({ ...setting, isVisible: true });
        return;
      }
      reconciledSettings.push(setting);
    });

    // Missing columns are inserted after the nearest preceding column that is already present, so the table order is kept
    tableColumns.forEach((tableColumn, columnIndex) => {
      if (seenIds.has(tableColumn.id)) {
        return;
      }
      hasChanged = true;
      seenIds.add(tableColumn.id);
      const precedingColumn = tableColumns[columnIndex - 1];
      const precedingSettingIndex = precedingColumn
        ? reconciledSettings.findIndex(setting => setting.id === precedingColumn.id)
        : -1;
      const insertIndex = precedingSettingIndex + 1;
      reconciledSettings.splice(insertIndex, 0, TableUtil.createInitialVisualColumnSettings([tableColumn])[0]);
    });

    return hasChanged ? reconciledSettings : columnVisualSettings;
  }

  // Keeps the first setting per column ID. Returns the same array when there are no duplicates.
  public static removeDuplicateColumnVisualSettings(columnVisualSettings: TableColumnVisualSettings[]): TableColumnVisualSettings[] {
    const seenIds = new Set<string>();
    const uniqueColumnVisualSettings = columnVisualSettings.filter(setting => {
      if (seenIds.has(setting.id)) {
        return false;
      }
      seenIds.add(setting.id);
      return true;
    });

    return uniqueColumnVisualSettings.length === columnVisualSettings.length ? columnVisualSettings : uniqueColumnVisualSettings;
  }

  public static updateColumnSizesInVisualSettings<TRowData, TDataContext = null>(
    container: HTMLDivElement,
    scrollbarSize: number,
    sortedData: TRowData[],
    tableColumns: TableColumn<TRowData, TDataContext>[],
    allColumnVisualSettings: TableColumnVisualSettings[],
  ): Map<string, TableColumnVisualSettings> {
    const tableColumnMap = new Map(tableColumns.map(c => [c.id, c]));
    const visibleColumnVisualSettings = allColumnVisualSettings.filter(c => c.isVisible);

    // As soon as the user resizes a column width widthFlex, we need to convert all columns to widthPx
    const hasResizedColumn = visibleColumnVisualSettings.some(column => column.hasResized);
    const hasFlexColumn = visibleColumnVisualSettings.some(column => column.widthFlex);
    if (hasResizedColumn && hasFlexColumn) {
      allColumnVisualSettings.forEach(column => {
        if (!column.widthPx && column.calculatedWidth) {
          column.widthPx = column.calculatedWidth;
          column.widthFlex = undefined;
        }
      });
    }

    // Divide the available width between the columns
    const totalFlexWidth = sumBy(visibleColumnVisualSettings, column => column.hasResized ? 0 : column.widthFlex);
    const totalFixedWidth = sumBy(visibleColumnVisualSettings, column => tableColumnMap.get(column.id)?.widthPxFn ? tableColumnMap.get(column.id)?.widthPxFn(sortedData.length) : column.widthPx);
    const totalAvailableWidth = container.getBoundingClientRect().width - scrollbarSize;
    const availableFlexWidth = totalAvailableWidth - totalFixedWidth;
    const flexRatio = totalFlexWidth > 0 ? availableFlexWidth / totalFlexWidth : 1;

    allColumnVisualSettings.forEach(column => {
      let width: number;
      if (column.hasResized) {
        width = column.widthPx;
      } else if (column.widthFlex) {
        width = column.widthFlex * flexRatio;
      } else if (tableColumnMap.get(column.id)?.widthPxFn) {
        width = tableColumnMap.get(column.id)?.widthPxFn(sortedData.length);
      } else {
        width = column.widthPx;
      }
      column.calculatedWidth = width;
      column.offsetX = 0;
    });

    let leftOffset = 0;
    visibleColumnVisualSettings.forEach(column => {
      const tableColumn = tableColumnMap.get(column.id);
      if (tableColumn?.frozen !== TABLE_COLUMN_FROZEN.LEFT) {
        return;
      }

      column.offsetX = leftOffset;
      leftOffset += column.calculatedWidth;
    });

    let rightOffset = 0;
    for (let i = visibleColumnVisualSettings.length - 1; i >= 0; --i) {
      const column = visibleColumnVisualSettings[i];
      const tableColumn = tableColumnMap.get(column.id);
      if (tableColumn?.frozen !== TABLE_COLUMN_FROZEN.RIGHT) {
        continue;
      }

      column.offsetX = rightOffset;
      rightOffset += column.calculatedWidth;
    }

    return new Map(allColumnVisualSettings.map(c => [c.id, c]));
  }

  private static getExportColumns<TRowData, TDataContext>(visibleColumnIds: string[], columns: TableColumn<TRowData, TDataContext>[]): Array<{ id: string } & TableColumn<TRowData, TDataContext>> {
    const fixedColumnIds: string[] = Object.values(FIXED_COLUMN_ID);
    return visibleColumnIds
      .filter(id => !fixedColumnIds.includes(id))
      .map(id => columns.find(column => column.id === id))
      .filter((column): column is { id: string } & TableColumn<TRowData, TDataContext> => {
        return !!column && !column.hideInDownload;
      });
  }

  private static getExportData<TRowData, TDataContext>(sortedData: TRowData[], visibleColumnIds: string[], columns: TableColumn<TRowData, TDataContext>[], dataContext: TDataContext): Array<Array<boolean | number | string>> {
    const exportColumns = TableUtil.getExportColumns(visibleColumnIds, columns);
    const headers = exportColumns.map(column => column.headerName ?? column.id);
    const rows = sortedData.map((row, rowIndex) => {
      return exportColumns.map((column) => {
        const params = {
          column,
          dataContext,
          id: column.id,
          row,
          rowIndex,
        };
        let value: unknown;
        if (column.displayValueGetter) {
          value = column.displayValueGetter(params);
        } else if (column.valueGetter) {
          value = column.valueGetter(params);
        } else {
          value = row[column.id as keyof TRowData];
        }
        if (!column.displayValueGetter && column.type === 'options') {
          const getOptionLabel = (optionValue: unknown): string => {
            return column.options.find(option => option.value === optionValue)?.label ?? '';
          };
          value = Array.isArray(value) ? value.map(getOptionLabel) : getOptionLabel(value);
        }
        return TableUtil.toExportValue(value);
      });
    });
    return [headers, ...rows];
  }

  private static handleMoveColumnAcrossDimensions(
    columnDimensions: TableColumnDimension[],
    tableColumnVisualSettings: TableColumnVisualSettings[], // Will be mutated
    elementSettingsColumn: TableColumnVisualSettings,
    swappingElementSettingsColumn: TableColumnVisualSettings,
    elementIndex: number,
    swappingElementIndex: number,
    direction: -1 | 1,
  ): boolean {

    const elementDimension = columnDimensions?.find(columnDimension => columnDimension.columnIds.includes(elementSettingsColumn.id));
    const swappingElementDimension = columnDimensions?.find(columnDimension => columnDimension.columnIds.includes(swappingElementSettingsColumn.id));

    if (columnDimensions?.length && (!elementDimension || !swappingElementDimension)) {
      return false;
    }

    if (elementDimension.id === swappingElementDimension.id) {
      // if the columns are in the same dimension
      TableUtil.swapTwoTableColumns(tableColumnVisualSettings, elementIndex, swappingElementIndex);
      return true;
    }

    const elementDimensionVisibleColumnCount = elementDimension.columnIds.filter(id => tableColumnVisualSettings.find(c => c.id === id)?.isVisible).length;
    const swappingElementDimensionVisibleColumnCount = swappingElementDimension.columnIds.filter(id => tableColumnVisualSettings.find(c => c.id === id)?.isVisible).length;

    if (elementDimensionVisibleColumnCount > 1 || swappingElementDimensionVisibleColumnCount > 1) {
      // if there is more than one visible column in the dimension
      TableUtil.swapTwoTableColumns(tableColumnVisualSettings, elementIndex, swappingElementIndex);
      return true;
    }

    const elementDimensionColumnsCount = elementDimension.columnIds.length;
    const elementDimensionIndices = elementDimension.columnIds.map(id => tableColumnVisualSettings.findIndex(c => c.id === id));
    const elementDimensionMinIndex = Math.min(...elementDimensionIndices);
    const elementDimensionMaxIndex = Math.max(...elementDimensionIndices);
    if (elementDimensionMaxIndex - elementDimensionMinIndex !== elementDimensionColumnsCount - 1) {
      // if the columns are NOT next to each other in the dimension
      TableUtil.swapTwoTableColumns(tableColumnVisualSettings, elementIndex, swappingElementIndex);
      return true;
    }

    const swappingElementDimensionIndices = swappingElementDimension.columnIds.map(id => tableColumnVisualSettings.findIndex(c => c.id === id));
    const swappingElementDimensionMinIndex = Math.min(...swappingElementDimensionIndices);
    const swappingElementDimensionMaxIndex = Math.max(...swappingElementDimensionIndices);

    const elementDimensionSettingColumns = elementDimension.columnIds.map(id => tableColumnVisualSettings.find(c => c.id === id));
    const swappingElementSettingsColumns = swappingElementDimension.columnIds.map(id => tableColumnVisualSettings.find(c => c.id === id));
    const swappingElementSettingsColumnsCount = swappingElementSettingsColumns.length;

    if (swappingElementDimensionMaxIndex - swappingElementDimensionMinIndex === swappingElementDimension.columnIds.length - 1) {
      // The swapping element columns are next to each other in the dimension

      // Swap all columns within the element dimension with the all the columns in the swapping element dimension
      tableColumnVisualSettings.splice(elementDimensionMinIndex, elementDimensionColumnsCount, ...swappingElementSettingsColumns);
      if (direction === 1) {
        tableColumnVisualSettings.splice(
          (swappingElementDimensionMinIndex - elementDimensionColumnsCount) + swappingElementSettingsColumnsCount,
          swappingElementSettingsColumnsCount,
          ...elementDimensionSettingColumns,
        );
      } else {
        tableColumnVisualSettings.splice(
          swappingElementDimensionMinIndex,
          swappingElementSettingsColumnsCount,
          ...elementDimensionSettingColumns,
        );
      }
    } else {
      // The swapping element columns are NOT next to each other in the dimension

      // Build the new order in a single pass so that every column keeps exactly one slot:
      // the first slot of the element dimension block takes the swapping element, and the swapping element's slot takes the whole element dimension block
      const swappingElementCurrentIndex = tableColumnVisualSettings.findIndex(c => c.id === swappingElementSettingsColumn.id);
      const elementDimensionBlockEndIndex = elementDimensionMinIndex + elementDimensionColumnsCount;
      const updatedTableColumnVisualSettings = tableColumnVisualSettings.flatMap((setting, index) => {
        if (index === elementDimensionMinIndex) {
          return [swappingElementSettingsColumn];
        }
        if (index > elementDimensionMinIndex && index < elementDimensionBlockEndIndex) {
          return [];
        }
        if (index === swappingElementCurrentIndex) {
          return elementDimensionSettingColumns;
        }
        return [setting];
      });
      tableColumnVisualSettings.splice(0, tableColumnVisualSettings.length, ...updatedTableColumnVisualSettings);
    }
    return true;
  }

  private static swapTwoTableColumns(tableColumnVisualSettings: TableColumnVisualSettings[], elementIndex: number, swappingElementIndex: number): void {
    tableColumnVisualSettings[elementIndex] = tableColumnVisualSettings.splice(swappingElementIndex, 1, tableColumnVisualSettings[elementIndex])[0];
  }

  private static toExportValue(value: unknown): boolean | number | string {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return value;
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    return JSON.stringify(value) ?? '';
  }
}
