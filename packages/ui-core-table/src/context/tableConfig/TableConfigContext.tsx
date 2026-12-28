import { createContext } from 'react';
import type { FilterFactory } from '@gen-epix/ui-core-filters/models/filter.models';
import { DefaultFilterFactory } from '@gen-epix/ui-core-filters/classes/filters';

/**
 * Application-level configuration injected into the table package, so it
 * does not depend on any client config or page event bus. Defaults match
 * the Gen-EpiX standard configuration.
 */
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

export const TableConfigContext = createContext<TableConfig>(DEFAULT_TABLE_CONFIG);
