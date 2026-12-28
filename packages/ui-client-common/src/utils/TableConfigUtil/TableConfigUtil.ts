import { container } from 'tsyringe';
import type { TableConfig } from '@gen-epix/ui-core-table/context/tableConfig';

import { CommonDbFilterFactory } from '../../classes/services/CommonDbFilterFactory';
import { PageEventBusService } from '../../classes/services/PageEventBusService';
import type { ConfigBase } from '../../models/config.models';

/**
 * Bridges the client configuration and services to the configuration
 * injected into @gen-epix/ui-core-table.
 */
export class TableConfigUtil {
  public static createTableConfig(config: ConfigBase): Partial<TableConfig> {
    return {
      condensedWidthPx: config.table.CONDENSED_WIDTH_PX,
      defaultOverscanMain: config.table.DEFAULT_OVERSCAN_MAIN,
      defaultOverscanReverse: config.table.DEFAULT_OVERSCAN_REVERSE,
      filterFactory: container.resolve(CommonDbFilterFactory),
      mainContentId: config.layout.MAIN_CONTENT_ID,
      onPageEvent: (event) => {
        if (config.enablePageEvents) {
          container.resolve(PageEventBusService).emit('click', event);
        }
      },
      sidebarMenuWidth: config.layout.SIDEBAR_MENU_WIDTH,
    };
  }
}
