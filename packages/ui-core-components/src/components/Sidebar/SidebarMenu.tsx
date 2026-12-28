import {
  Box,
  useTheme,
} from '@mui/material';
import type { PropsWithChildren } from 'react';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';

export type SidebarMenuProps = PropsWithChildren<{
  readonly width?: number;
}>;

export const SidebarMenu = ({ children, width = 4 }: SidebarMenuProps) => {
  const theme = useTheme();

  return (
    <Box
      {...TestIdUtil.createAttributes('SidebarMenu')}
      sx={{
        borderRight: `1px solid ${theme.palette.divider}`,
        bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        left: 0,
        position: 'absolute',
        top: 0,
        width: theme.spacing(width),
        zIndex: 2,
      }}
    >
      {children}
    </Box>
  );
};
