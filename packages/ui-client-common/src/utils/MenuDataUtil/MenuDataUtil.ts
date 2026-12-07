import type { MenuItemData } from '@gen-epix/ui-core-components/models/nested-menu.models';

export class MenuDataUtil {

  public static isMenuItemData(value: unknown): value is MenuItemData {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return false;
    }

    const item = value as Record<string, unknown>;

    return MenuDataUtil.isOptionalFieldValid(item, 'uid', field => typeof field === 'string')
      && MenuDataUtil.isOptionalFieldValid(item, 'label', field => typeof field === 'string')
      && MenuDataUtil.isOptionalFieldValid(item, 'callback', field => typeof field === 'function')
      && MenuDataUtil.isOptionalFieldValid(item, 'items', field => Array.isArray(field) && field.every(MenuDataUtil.isMenuItemData))
      && MenuDataUtil.isOptionalFieldValid(item, 'disabled', field => typeof field === 'boolean')
      && MenuDataUtil.isOptionalFieldValid(item, 'divider', field => typeof field === 'boolean')
      && MenuDataUtil.isOptionalFieldValid(item, 'autoCloseDisabled', field => typeof field === 'boolean')
      && MenuDataUtil.isOptionalFieldValid(item, 'active', field => typeof field === 'boolean')
      && MenuDataUtil.isOptionalFieldValid(item, 'checked', field => ['false', 'mixed', 'true'].includes(field as string));
  }

  public static isMenuItemDataArray(value: unknown): value is MenuItemData[] {
    return Array.isArray(value) && value.every(MenuDataUtil.isMenuItemData);
  }

  private static isOptionalFieldValid(item: Record<string, unknown>, key: string, isValid: (value: unknown) => boolean): boolean {
    return item[key] === undefined || isValid(item[key]);
  }
}
