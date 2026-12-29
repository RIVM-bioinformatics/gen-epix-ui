import { createUiLibraryViteConfig } from '@gen-epix/common-config';

// eslint-disable-next-line import-x/no-default-export
export default createUiLibraryViteConfig({
  browserTestServerDepsInline: [
    '@gen-epix/ui-core',
    '@gen-epix/ui-core-components',
    '@gen-epix/ui-core-filters',
    '@gen-epix/ui-core-form',
    'vitest-browser-react',
  ],
  entryDirectories: ['classes', 'components', 'context', 'hooks', 'stores', 'utils'],
  flatEntryDirectories: ['models'],
  root: import.meta.dirname,
  unitTestServerDepsInline: ['@mui/material', 'react-transition-group'],
  useReactPlugin: true,
});
