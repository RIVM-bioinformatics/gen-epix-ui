import { useMemo } from 'react';
import type { PropsWithChildren } from 'react';

import type { TableConfig } from './TableConfigContext';
import {
  DEFAULT_TABLE_CONFIG,
  TableConfigContext,
} from './TableConfigContext';

export type TableConfigContextProviderProps = PropsWithChildren<{
  readonly config?: Partial<TableConfig>;
}>;

export const TableConfigContextProvider = ({ children, config }: TableConfigContextProviderProps) => {
  const value = useMemo<TableConfig>(() => ({
    ...DEFAULT_TABLE_CONFIG,
    ...config,
  }), [config]);

  return (
    <TableConfigContext value={value}>
      {children}
    </TableConfigContext>
  );
};
