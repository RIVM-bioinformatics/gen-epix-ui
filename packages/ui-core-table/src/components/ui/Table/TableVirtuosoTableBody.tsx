import { Box } from '@mui/material';
import type { Ref } from 'react';
import type { TableBodyProps } from 'react-virtuoso';

import type { TableVirtuosoComponentContext } from './TableVirtuosoComponentContext';

type TableVirtuosoTableBodyProps = {
  readonly context?: TableVirtuosoComponentContext;
  readonly ref?: Ref<HTMLDivElement>;
} & TableBodyProps;

export const TableVirtuosoTableBody = ({ context, ref, ...props }: TableVirtuosoTableBodyProps) => (
  <Box
    {...props}
    ref={ref}
    sx={{
      font: context?.font,
    }}
  />
);
