import { Box } from '@mui/material';
import type { Ref } from 'react';
import type { FillerRowProps } from 'react-virtuoso';

type TableVirtuosoFillerRowProps = {
  readonly ref?: Ref<HTMLDivElement>;
} & FillerRowProps;

export const TableVirtuosoFillerRow = ({ height, ref }: TableVirtuosoFillerRowProps) => (
  <Box
    ref={ref}
    style={{
      height,
    }}
  />
);
