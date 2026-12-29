import { Box } from '@mui/material';
import { useCallback } from 'react';
import type { Ref } from 'react';
import type { ItemProps } from 'react-virtuoso';

import type { TableVirtuosoComponentContext } from './TableVirtuosoComponentContext';

type TableVirtuosoTableRowProps = {
  readonly context?: TableVirtuosoComponentContext;
  readonly ref?: Ref<HTMLDivElement>;
} & ItemProps<unknown>;

export const TableVirtuosoTableRow = ({
  context,
  item,
  ref,
  ...props
}: TableVirtuosoTableRowProps) => {
  const tableContext = context;
  const onRowMouseEnter = tableContext.onRowMouseEnter;
  const onRowMouseLeave = tableContext.onRowMouseLeave;
  const isRowEnabled = tableContext.isRowEnabled(item);
  const onMouseEnter = useCallback(() => onRowMouseEnter(item), [item, onRowMouseEnter]);
  const onMouseLeave = useCallback(() => onRowMouseLeave(item), [item, onRowMouseLeave]);

  return (
    <Box
      data-id={tableContext.getRowId(item)}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      ref={ref}
      role={'row'}
      sx={{
        '&:hover, &.highlighted': {
          '*': {
            color: `${tableContext.theme.palette.text.primary} !important`,
          },
          '& [role=cell]': {
            '*': {
              color: `${tableContext.theme.palette.text.primary} !important`,
            },
            backgroundColor: tableContext.theme.palette.grey[100],
            color: `${tableContext.theme.palette.text.primary} !important`,
          },
          backgroundColor: tableContext.theme.palette.grey[100],
          color: `${tableContext.theme.palette.text.primary} !important`,
        },
        borderBottom: `1px solid ${tableContext.rowDivider}`,
        color: isRowEnabled ? undefined : 'text.disabled',
        cursor: isRowEnabled && tableContext.isRowClickable ? 'pointer' : undefined,
        display: 'flex',
        height: tableContext.rowHeight,
      }}
      {...props}
    />
  );
};
