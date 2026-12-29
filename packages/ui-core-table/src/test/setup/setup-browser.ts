import 'reflect-metadata';
import { setupCoreTestI18n } from '@gen-epix/ui-core-components/test/lib';
import { formTestLocales } from '@gen-epix/ui-core-form/test/lib';
import { filterTestLocales } from '@gen-epix/ui-core-filters/test/lib';
import { beforeEach } from 'vitest';
import { setupUiCoreForm } from '@gen-epix/ui-core-form/setup/setup';

import { tableTestLocales } from '../lib/locales';

setupCoreTestI18n(formTestLocales, filterTestLocales, tableTestLocales);
beforeEach(setupUiCoreForm);
globalThis.TextEncoder = TextEncoder;
globalThis.TextDecoder = TextDecoder;

export const setupTestEnvironment = () => {

  vi.setConfig({
    testTimeout: 10000,
  });
};
