import { container } from 'tsyringe';
import type { ReactElement } from 'react';
import {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
} from '@mui/material';
import CopyrightIcon from '@mui/icons-material/Copyright';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DoneIcon from '@mui/icons-material/Done';
import { useTranslation } from 'react-i18next';
import { TestIdUtil } from '@gen-epix/ui-core/utils/TestIdUtil';
import { StringUtil } from '@gen-epix/ui-core/utils/StringUtil';

import type { LicensesDialogRefMethods } from '../LicensesDialog';
import { LicensesDialog } from '../LicensesDialog';
import { AuthorizationService } from '../../../classes/services/AuthorizationService';
import { BackendVersionService } from '../../../classes/services/BackendVersionService';
import { useConfig } from '../../../hooks/useConfig';

type InfoMenuProps = {
  readonly anchorElement: HTMLElement;
  readonly onClose: () => void;
};

export const InfoMenu = ({ anchorElement, onClose }: InfoMenuProps): ReactElement => {
  const popoverId = useMemo(() => StringUtil.createUuid(), []);
  const licensesDialogRef = useRef<LicensesDialogRefMethods>(null);
  const isInfoMenuOpen = !!anchorElement;
  const { t } = useTranslation();
  const config = useConfig();
  const [isCopied, setIsCopied] = useState(false);
  const onShowLicenseInformationButtonClick = useCallback(() => {
    licensesDialogRef.current.open();
  }, []);

  const onCopyDeveloperInformationButtonClick = useCallback(async () => {
    const user = container.resolve(AuthorizationService).user;
    const developerInformation = [
      `Frontend version: ${config.getSoftwareVersion()}`,
      `Backend version: ${container.resolve(BackendVersionService).version}`,
      `User key: ${user?.key ?? '-'}`,
      `User email: ${user?.email ?? '-'}`,
      `URL: ${window.location.href}`,
      `Date/time: ${new Date().toISOString()}`,
    ].join('\n');
    await navigator.clipboard.writeText(developerInformation);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  }, [config]);

  return (
    <Popover
      {...TestIdUtil.createAttributes('InfoMenu')}
      anchorEl={anchorElement}
      anchorOrigin={{
        horizontal: 'right',
        vertical: 'bottom',
      }}
      id={isInfoMenuOpen ? popoverId : undefined}
      onClose={onClose}
      open={isInfoMenuOpen}
      transformOrigin={{
        horizontal: 'right',
        vertical: 'top',
      }}
    >
      <List
        sx={{
          maxWidth: 300,
          minWidth: 200,
          width: '100%',
        }}
      >
        <ListItem
          divider
        >
          <ListItemText
            primary={t('Frontend version')}
            secondary={config.getSoftwareVersion()}
            slotProps={{
              primary: {
                sx: {
                  color: 'primary.main',
                  fontWeight: 'bold',
                },
              },
            }}
          />
        </ListItem>
        <ListItem
          divider
        >
          <ListItemText
            primary={t('Backend version')}
            secondary={container.resolve(BackendVersionService).version}
            slotProps={{
              primary: {
                sx: {
                  color: 'primary.main',
                  fontWeight: 'bold',
                },
              },
            }}
          />
        </ListItem>
        <ListItem
          divider
        >
          <ListItemButton
            onClick={onCopyDeveloperInformationButtonClick}
          >
            <ListItemIcon>
              {isCopied ? <DoneIcon color={'success'} /> : <ContentCopyIcon color={'secondary'} />}
            </ListItemIcon>
            <ListItemText
              primary={t`Copy developer information to clipboard`}
              slotProps={{
                primary: {
                  sx: {
                    color: 'secondary.main',
                    fontWeight: 'bold',
                  },
                },
              }}
            />
          </ListItemButton>
        </ListItem>
        <ListItem>
          <ListItemButton
            onClick={onShowLicenseInformationButtonClick}
          >
            <ListItemIcon>
              <CopyrightIcon color={'secondary'} />
            </ListItemIcon>
            <ListItemText
              primary={t`Show license information`}
              slotProps={{
                primary: {
                  sx: {
                    color: 'secondary.main',
                    fontWeight: 'bold',
                  },
                },
              }}
            />
          </ListItemButton>
          <LicensesDialog
            ref={licensesDialogRef}
          />
        </ListItem>

      </List>
    </Popover>
  );
};
