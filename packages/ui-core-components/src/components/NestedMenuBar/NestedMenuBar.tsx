import {
  Divider,
  styled,
} from '@mui/material';
import type { ReactNode } from 'react';
import {
  Fragment,
  isValidElement,
} from 'react';

import { MenuDataUtil } from '../../utils/MenuDataUtil';
import type { MenuItemData } from '../../models/nested-menu.models';
import { NestedDropdown } from '../NestedMenu/NestedMenu';

import { NestedMenuBarHeaderIconButton } from './NestedMenuBarHeaderIconButton';


const StyledDivider = styled(Divider)(({ theme }) => ({
  marginBottom: theme.spacing(0.5),
  marginLeft: theme.spacing(1),
  marginRight: theme.spacing(1),
  marginTop: theme.spacing(0.5),
}));

export type NestedMenuBarProps = {
  readonly menu: MenuItemData[] | ReactNode;
};

export const NestedMenuBar = ({
  menu,
}: NestedMenuBarProps) => {
  if (isValidElement(menu)) {
    return menu;
  }
  if (!MenuDataUtil.isMenuItemDataArray(menu)) {
    return null;
  }

  return (
    <>
      {menu?.map(menuItemsData => {
        const key = menuItemsData.items ? menuItemsData.label : menuItemsData.uid ?? menuItemsData.label;
        return (
          <Fragment key={key}>
            {menuItemsData.items && (
              <NestedDropdown
                ButtonProps={{
                  color: 'primary',
                  disabled: menuItemsData.disabled,
                  size: 'small',
                  variant: 'text',
                }}
                menuItemsData={menuItemsData}
                MenuProps={{ elevation: 3 }}
                showTopLevelTooltip={Boolean(menuItemsData.tooltip)}
                uppercase={menuItemsData.uppercase}
              />
            )}
            {!menuItemsData.items && (
              <NestedMenuBarHeaderIconButton
                disabled={menuItemsData.disabled}
                label={menuItemsData.label}
                // eslint-disable-next-line @eslint-react/kit/jsx-no-bind
                onClick={() => menuItemsData.callback()}
                size={'small'}
              >
                {menuItemsData.leftIcon || menuItemsData.rightIcon}
              </NestedMenuBarHeaderIconButton>
            )}
            {menuItemsData.divider && (
              <StyledDivider
                aria-hidden={'true'}
                flexItem
                orientation={'vertical'}
                variant={'middle'}
              />
            )}
          </Fragment>
        );
      })}
    </>
  );
};
