import FilterAltIcon from '@mui/icons-material/FilterAlt';
import { useTranslation } from 'react-i18next';

import { SidebarItem } from '../Sidebar';
import type { SidebarItemSharedProps } from '../Sidebar';

import { TableFiltersSidebarItemContent } from './TableFiltersSidebarItemContent';

export type TableFiltersSidebarItemProps = SidebarItemSharedProps;

export const TableFiltersSidebarItemIcon = FilterAltIcon;

export { TableFiltersSidebarItemContent };

export const TableFiltersSidebarItem = ({ onClose, open }: TableFiltersSidebarItemProps) => {
  const { t } = useTranslation();

  return (
    <SidebarItem
      closeIcon={<TableFiltersSidebarItemIcon />}
      closeIconTooltipText={t`Close filters`}
      onClose={onClose}
      open={open}
      testIdAttributes={{ name: 'tableFiltersSidebarItem' }}
      title={t`Filters`}
      width={60}
    >
      {open && <TableFiltersSidebarItemContent onClose={onClose} />}
    </SidebarItem>
  );
};
