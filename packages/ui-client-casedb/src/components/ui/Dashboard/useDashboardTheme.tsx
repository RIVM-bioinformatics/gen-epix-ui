import { useTheme } from '@mui/material';
import { useMemo } from 'react';

export type DashboardTheme = {
  pageBackground: string;
};

export const useDashboardTheme = () => {
  const theme = useTheme();
  return useMemo<DashboardTheme>(() => ({
    pageBackground: theme.palette.background.default,
    ...theme.components?.GenEpixUiClientCasedbDashboard,
  }), [theme]);
};
