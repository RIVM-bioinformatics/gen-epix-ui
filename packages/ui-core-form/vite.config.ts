import { createUiLibraryViteConfig } from '@gen-epix/common-config';

// eslint-disable-next-line import-x/no-default-export
export default createUiLibraryViteConfig({
  browserTestServerDepsInline: [
    '@gen-epix/ui-core',
    '@gen-epix/ui-core-components',
    'vitest-browser-react',
  ],
  entryDirectories: ['classes', 'components', 'utils'],
  flatEntryDirectories: ['models', 'setup'],
  root: import.meta.dirname,
  unitTestServerDepsInline: ['@mui/material', 'react-transition-group'],
  useReactPlugin: true,
});
