import { createUiLibraryViteConfig } from '@gen-epix/common-config';

// eslint-disable-next-line import-x/no-default-export
export default createUiLibraryViteConfig({
  browserTestServerDepsInline: ['@gen-epix/ui-core', 'vitest-browser-react'],
  root: import.meta.dirname,
});
