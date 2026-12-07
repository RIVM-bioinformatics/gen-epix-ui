import { useTranslation } from 'react-i18next';
import DownloadIcon from '@mui/icons-material/Download';

import { SidebarItem } from '../Sidebar';
import type { SidebarItemSharedProps } from '../Sidebar';

import { TableDownloadSidebarItemContent } from './TableDownloadSidebarItemContent';
import type { TableDownloadSidebarItemContentProps } from './TableDownloadSidebarItemContent';

export type { TableDownloadSidebarItemContentProps } from './TableDownloadSidebarItemContent';

export type TableDownloadSidebarItemProps = SidebarItemSharedProps & TableDownloadSidebarItemContentProps;

export const TableDownloadSidebarItemIcon = DownloadIcon;

export { TableDownloadSidebarItemContent };

export const TableDownloadSidebarItem = ({ downloadAsFileName, onClose, open }: TableDownloadSidebarItemProps) => {
  const { t } = useTranslation();

  return (
    <SidebarItem
      closeIcon={<TableDownloadSidebarItemIcon />}
      closeIconTooltipText={t`Close download`}
      onClose={onClose}
      open={open}
      testIdAttributes={{ name: 'tableDownloadSidebarItem' }}
      title={t`Download`}
      width={60}
    >
      {open && <TableDownloadSidebarItemContent downloadAsFileName={downloadAsFileName} />}
    </SidebarItem>
  );
};
