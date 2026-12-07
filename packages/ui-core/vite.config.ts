import { createUiLibraryViteConfig } from '@gen-epix/common-config';

// eslint-disable-next-line import-x/no-default-export
export default createUiLibraryViteConfig({
  root: import.meta.dirname,
  unitTestPlugins: [
    {
      configResolved: () => {
        // createIndex();
      },
      name: 'on-config-resolved',
    },
  ],
});
