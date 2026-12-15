import { DevicePixelRatioService } from '@gen-epix/ui-core/classes/services/DevicePixelRatioService';
import { KeyboardShortcutService } from '@gen-epix/ui-core/classes/services/KeyboardShortcutService';
import { WindowService } from '@gen-epix/ui-core/classes/services/WindowService';
import { container } from 'tsyringe';

import { QueryClientService } from '../classes/services/QueryClientService';
import { CONFIG_TOKEN } from '../constants/config.constants';
import { DependencyContainerUtil } from '../utils/DependencyContainerUtil';
import { StandardConfigUtil } from '../utils/StandardConfigUtil';
import { createDemoTheme } from '../theme/demoTheme';

import { setupClientCommon } from './setup';

describe('setupClientCommon', () => {
  beforeEach(() => {
    container.reset();
    DependencyContainerUtil.registerConfig({
      ...StandardConfigUtil.createConfig(),
      theme: createDemoTheme('light'),
    });
  });

  it('registers the ui-core singleton services', () => {
    setupClientCommon();

    expect(container.resolve(WindowService)).toBe(WindowService.getInstance());
    expect(container.resolve(DevicePixelRatioService)).toBe(DevicePixelRatioService.getInstance());
    expect(container.resolve(KeyboardShortcutService)).toBe(KeyboardShortcutService.getInstance());
  });

  it('registers a QueryClientService without query key dependencies', () => {
    setupClientCommon();

    const queryClientService = container.resolve(QueryClientService);

    expect(queryClientService).toBeInstanceOf(QueryClientService);
    expect(queryClientService.queryKeyDependencies).toEqual({});
  });

  it('configures the QueryClientService from the registered config', () => {
    setupClientCommon();

    const config = container.resolve(CONFIG_TOKEN);
    const queryClientService = container.resolve(QueryClientService);

    expect(queryClientService.queryClient.getDefaultOptions().queries?.retry).toBe(config.queryClient.retry);
    expect(queryClientService.queryClient.getDefaultOptions().queries?.retryDelay).toBe(config.queryClient.retryDelay);
  });
});
