/// <reference types="vitest" />

import { execSync } from 'child_process';
import { resolve } from 'path';
import { readFileSync } from 'fs';

import react from '@vitejs/plugin-react';
import { mergeLocales } from '@gen-epix/merge-locales';
import svgr from 'vite-plugin-svgr';
import {
  esmExternalRequirePlugin,
  normalizePath,
} from 'vite';
import { defineConfig } from 'vitest/config';
import { findGitRootPath } from '@gen-epix/tools-lib';

// eslint-disable-next-line import-x/extensions
import packageJson from './package.json' with { type: 'json' };

type UiClientPackageJson = {
  name: string;
  peerDependencies: Record<string, string>;
};

const uiClientPackageJson = JSON.parse(
  readFileSync(resolve(import.meta.dirname, 'node_modules/@gen-epix/ui-client-omopdb/package.json'), 'utf8'),
) as UiClientPackageJson;

let commitHash = 'not-a-git-repo';
try {
  commitHash = execSync('git rev-parse --short HEAD').toString().trim();
} catch {
  // not a git repo or git is unavailable
}

const proxyThrottleConfig: { [key: string]: number } = {
  // '/v1/outages/0191fb18-7ef9-e584-1666-28d37e8e4079': 5000,
};

const isCi = !!process.env.CI;

const gitRootPath = findGitRootPath();


const proxyResponseCodeConfig: {
  [key: string]: {
    code: number;
    method: 'DELETE' | 'GET' | 'POST' | 'PUT';
  };
} = {
  // '/v1/outages/0191fb18-7ef9-e584-1666-28d37e8e4079': {
  //   code: 500,
  //   method: 'DELETE',
  // },
};

// https://vitejs.dev/config/
// eslint-disable-next-line import-x/no-default-export
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        app: resolve(import.meta.dirname, 'index.html'),
      },
    },
  },
  define: {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    __COMMIT_HASH__: JSON.stringify(commitHash.trim()),
    // eslint-disable-next-line @typescript-eslint/naming-convention
    __PACKAGE_JSON_VERSION__: JSON.stringify((packageJson.version).trim()),
  },
  html: {
    cspNonce: '**CSP_NONCE**',
  },
  optimizeDeps: {
    rolldownOptions: {
      plugins: [esmExternalRequirePlugin()],
    },
  },
  plugins: [
    react(),
    svgr(),
    mergeLocales({
      outputPath: './locale',
      sourceDirectories: [
        './src/locale',
        normalizePath(resolve(gitRootPath, 'packages', 'ui-core-components', 'src', 'locale')),
        normalizePath(resolve(gitRootPath, 'packages', 'ui-core-form', 'src', 'locale')),
        normalizePath(resolve(gitRootPath, 'packages', 'ui-client-common', 'src', 'locale')),
        normalizePath(resolve(gitRootPath, 'packages', 'ui-client-omopdb', 'src', 'locale')),
      ],
    }),
  ],
  resolve: {
    // Dedupe the UI client package with its declared peer dependencies.
    dedupe: [uiClientPackageJson.name, ...Object.keys(uiClientPackageJson.peerDependencies)],
  },
  server: {
    https: process.env.NODE_ENV === 'development' && {
      cert: readFileSync(resolve(gitRootPath, 'cert', 'cert.pem')),
      key: readFileSync(resolve(gitRootPath, 'cert', 'key.pem')),
    },
    open: true,
    port: 5010,
    proxy: {
      '^\\/v[\\d\\.]+\\/.*': {
        bypass: async (req, res) => {
          const throttle = proxyThrottleConfig[req.url];
          const responseConfig = proxyResponseCodeConfig[req.url];

          if (throttle) {
            await new Promise((r) => setTimeout(r, throttle));
          }
          if (responseConfig?.method === req.method) {
            res.statusCode = responseConfig.code;
            res.end();
            return false;
          }
        },
        changeOrigin: true,
        secure: false,
        target: 'https://0.0.0.0:8002',
      },
    },
  },
  test: {
    environment: 'jsdom',
    fileParallelism: !isCi,
    globals: true,
    maxConcurrency: isCi ? 1 : 5,
    maxWorkers: isCi ? 1 : 2,
    server: {
      deps: {
        inline: ['@mui/material', 'react-transition-group'],
      },
    },
    setupFiles: ['./src/test/setup.ts'],
    testTimeout: 5000,
  },
});
