import { createDemoClientViteConfig } from '@gen-epix/common-config';

// eslint-disable-next-line import-x/no-default-export
export default createDemoClientViteConfig({
  apiPort: 8001,
  domain: 'seqdb',
  root: import.meta.dirname,
});
