import { Box } from '@mui/material';
import type {
  HTMLAttributes,
  Ref,
} from 'react';

import type { TableVirtuosoComponentContext } from './TableVirtuosoComponentContext';

type TableVirtuosoTableHeadProps = {
  readonly context?: TableVirtuosoComponentContext;
  readonly ref?: Ref<HTMLDivElement>;
} & HTMLAttributes<HTMLDivElement>;

export const TableVirtuosoTableHead = ({ context: _context, ref, ...props }: TableVirtuosoTableHeadProps) => (
  <Box
    {...props}
    ref={ref}
  />
);
