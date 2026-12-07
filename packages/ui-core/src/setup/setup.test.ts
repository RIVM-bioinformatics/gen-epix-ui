// @vitest-environment jsdom

import { container } from 'tsyringe';

import { DevicePixelRatioService } from '../classes/services/DevicePixelRatioService';
import { KeyboardShortcutService } from '../classes/services/KeyboardShortcutService';
import { WindowService } from '../classes/services/WindowService';

import { setupUiCore } from './setup';

describe('setupUiCore', () => {
  beforeEach(() => {
    container.reset();
  });

  it('registers the WindowService singleton instance', () => {
    setupUiCore();

    expect(container.isRegistered(WindowService)).toBe(true);
    expect(container.resolve(WindowService)).toBe(WindowService.getInstance());
  });

  it('registers the DevicePixelRatioService singleton instance', () => {
    setupUiCore();

    expect(container.isRegistered(DevicePixelRatioService)).toBe(true);
    expect(container.resolve(DevicePixelRatioService)).toBe(DevicePixelRatioService.getInstance());
  });

  it('registers the KeyboardShortcutService singleton instance', () => {
    setupUiCore();

    expect(container.isRegistered(KeyboardShortcutService)).toBe(true);
    expect(container.resolve(KeyboardShortcutService)).toBe(KeyboardShortcutService.getInstance());
  });
});
