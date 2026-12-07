import type { Theme } from '@mui/material';

export type TableVirtuosoComponentContext = {
  readonly font?: string;
  readonly getRowId: (row: unknown) => string;
  readonly isRowClickable: boolean;
  readonly isRowEnabled: (row: unknown) => boolean;
  readonly onRowMouseEnter: (row: unknown) => void;
  readonly onRowMouseLeave: (row: unknown) => void;
  readonly rowCount: number;
  readonly rowDivider: string;
  readonly rowHeight: string;
  readonly tableWidth: number;
  readonly theme: Theme;
};
