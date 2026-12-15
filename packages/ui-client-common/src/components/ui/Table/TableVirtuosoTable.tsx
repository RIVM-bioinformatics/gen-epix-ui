import { Box } from '@mui/material';
import type { Ref } from 'react';
import type { TableProps as VirtuosoTableProps } from 'react-virtuoso';

import type { TableVirtuosoComponentContext } from './TableVirtuosoComponentContext';

type TableVirtuosoTableProps = {
  readonly context?: TableVirtuosoComponentContext;
  readonly ref?: Ref<HTMLDivElement>;
} & VirtuosoTableProps;

export const TableVirtuosoTable = ({ context, ref, ...props }: TableVirtuosoTableProps) => {
  const tableContext = context;

  return (
    <Box
      {...props}
      data-row-count={tableContext.rowCount}
      ref={ref}
      role={'table'}
      sx={{
        minWidth: '100%',
        position: 'relative',
        width: tableContext.tableWidth,
      }}
    />
  );
};
