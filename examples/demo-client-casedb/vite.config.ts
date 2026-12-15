import { createDemoClientViteConfig } from '@gen-epix/common-config';

// eslint-disable-next-line import-x/no-default-export
export default createDemoClientViteConfig({
  apiPort: 8000,
  domain: 'casedb',
  root: import.meta.dirname,
});
