import { useTheme } from '@mui/material';
import { useMemo } from 'react';

export type DashboardTheme = {
  pageBackground: string;
  widget: {
    background: string;
    border: string;
    borderRadius: number;
  };
};

export const useDashboardTheme = () => {
  const theme = useTheme();
  return useMemo<DashboardTheme>(() => ({
    pageBackground: theme.palette.background.default,
    widget: {
      background: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.shape.borderRadius,
    },
    ...theme.components?.GenEpixUiClientCasedbDashboard,
  }), [theme]);
};
