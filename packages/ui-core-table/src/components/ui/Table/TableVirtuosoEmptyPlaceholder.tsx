import { Box } from '@mui/material';
import type {
  HTMLAttributes,
  Ref,
} from 'react';

import type { TableVirtuosoComponentContext } from './TableVirtuosoComponentContext';

type TableVirtuosoEmptyPlaceholderProps = {
  readonly context?: TableVirtuosoComponentContext;
  readonly ref?: Ref<HTMLDivElement>;
} & HTMLAttributes<HTMLDivElement>;

export const TableVirtuosoEmptyPlaceholder = ({ context: _context, ref, ...props }: TableVirtuosoEmptyPlaceholderProps) => (
  <Box
    {...props}
    ref={ref}
  />
);
