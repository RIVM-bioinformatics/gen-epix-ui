import { Box } from '@mui/material';
import type { BoxProps } from '@mui/material';
import type { MenuItemData } from '@gen-epix/ui-core-components/models/nested-menu.models';
import { useMemo } from 'react';
import { NestedMenuBar } from '@gen-epix/ui-core-components/components/NestedMenuBar';

import { useTableColumnsMenu } from './useTableColumnsMenu';

export type TableMenuProps = {
  // eslint-disable-next-line @typescript-eslint/naming-convention
  readonly ContainerProps?: Partial<BoxProps>;
};

export const TableMenu = ({ ContainerProps }: TableMenuProps) => {
  const columnsMenu = useTableColumnsMenu({});

  const menu = useMemo<MenuItemData[]>(() => {
    return [
      columnsMenu,
      {
        items: [],
        label: 'Actions',
        uppercase: true,
      },
    ];
  }, [columnsMenu]);

  return (
    <Box
      sx={{
        alignItems: 'center',
        display: 'flex',
        justifyContent: 'space-between',
      }}
    >
      <NestedMenuBar
        menu={menu}
      />
    </Box>
  );

  // return (
  //   <NestedDropdown
  //     ButtonProps={{
  //       color: 'primary',
  //       size: 'small',
  //       variant: 'text',
  //     }}
  //     ContainerProps={ContainerProps}
  //     menuItemsData={menuItemsData}
  //     MenuProps={{ elevation: 3 }}
  //   />
  // );
};
