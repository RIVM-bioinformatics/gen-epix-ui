import { createDemoClientViteConfig } from '@gen-epix/common-config';

// eslint-disable-next-line import-x/no-default-export
export default createDemoClientViteConfig({
  apiPort: 8002,
  domain: 'omopdb',
  root: import.meta.dirname,
});
