import { createUiLibraryViteConfig } from '@gen-epix/common-config';

// eslint-disable-next-line import-x/no-default-export
export default createUiLibraryViteConfig({
  browserTestServerDepsInline: [
    '@gen-epix/ui-client-common',
    '@gen-epix/ui-phylogenetic-tree',
    '@gen-epix/ui-core',
    'vitest-browser-react',
  ],
  copyLocales: false,
  entryDirectories: ['classes', 'components', 'utils'],
  root: import.meta.dirname,
  useReactPlugin: true,
});
