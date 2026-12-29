/// <reference types="vitest" />

import {
  globSync,
  readFileSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import {
  dirname,
  join,
  resolve,
} from 'node:path';

import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { findGitRootPath } from '@gen-epix/tools-lib';
import { mergeLocales } from '@gen-epix/merge-locales';
import {
  esmExternalRequirePlugin,
  normalizePath,
} from 'vite';
import dts from 'vite-plugin-dts';
import { libInjectCss } from 'vite-plugin-lib-inject-css';
import type { Target } from 'vite-plugin-static-copy';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import svgr from 'vite-plugin-svgr';
import { defineConfig } from 'vitest/config';
import type { PluginOption } from 'vite';

type DemoClientViteConfigOptions = {
  apiPort: number;
  domain: 'casedb' | 'omopdb' | 'seqdb';
  proxyResponseCodeConfig?: Record<string, ProxyResponseCodeConfig>;
  proxyThrottleConfig?: Record<string, number>;
  root: string;
};

type PackageManifest = {
  peerDependencies?: Record<string, string>;
  version: string;
};

type ProxyResponseCodeConfig = {
  code: number;
  method: 'DELETE' | 'GET' | 'POST' | 'PUT';
};

type UiClientPackageManifest = {
  name: string;
  peerDependencies?: Record<string, string>;
};

type UiLibraryViteConfigOptions = {
  browserTestServerDepsInline?: string[];
  copyLocales?: boolean;
  entryDirectories?: string[];
  excludedEntryDirectories?: string[];
  flatEntryDirectories?: string[];
  injectCss?: boolean;
  root: string;
  tsconfigPath?: string;
  unitTestPlugins?: PluginOption[];
  unitTestServerDepsInline?: string[];
  useReactPlugin?: boolean;
  useSvgrPlugin?: boolean;
};

const defaultEntryDirectories = [
  'classes',
  'components',
  'constants',
  'context',
  'dataHooks',
  'hoc',
  'hooks',
  'locale',
  'pages',
  'routes',
  'stores',
  'theme',
  'utils',
];

const defaultFlatEntryDirectories = [
  'models',
  'constants',
  'setup',
];

const readPackageManifest = (root: string): PackageManifest => JSON.parse(
  readFileSync(join(root, 'package.json'), 'utf8'),
) as PackageManifest;

const createPeerDependencyExternalPatterns = (root: string): RegExp[] => {
  const packageManifest = readPackageManifest(root);

  return Object.keys(packageManifest.peerDependencies ?? {}).map((dependency) => {
    const escapedDependency = dependency.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
    return new RegExp(`^${escapedDependency}(?:/.+)?$`);
  });
};

const discoverEntries = (
  root: string,
  entryDirectories: string[],
  flatEntryDirectories: string[],
): { entries: Record<string, string>; flatKeys: Set<string> } => {
  const entries: Record<string, string> = {};
  const flatKeys = new Set<string>();
  const normalizedRoot = normalizePath(root);
  const srcDirectory = normalizePath(join(root, 'src'));
  const srcDirectoryPrefix = `${srcDirectory}/`;
  const rootPrefix = `${normalizedRoot}/`;

  globSync(entryDirectories.map((directory) => join(srcDirectory, directory, '**', 'index.ts'))).forEach((file) => {
    const normalizedFile = normalizePath(file);
    const relativeKey = dirname(normalizedFile).replace(srcDirectoryPrefix, '');
    entries[relativeKey] = `./${normalizedFile.replace(rootPrefix, '')}`;
  });

  globSync(flatEntryDirectories.map((directory) => join(srcDirectory, directory, '*.ts')), {
    exclude: ['**/*.test.ts', '**/*.spec.ts'],
  })
    .map(normalizePath)
    .filter((file) => !file.endsWith('/index.ts'))
    .forEach((file) => {
      const relativeKey = file.replace(srcDirectoryPrefix, '').replace(/\.ts$/, '');
      entries[relativeKey] = `./${file.replace(rootPrefix, '')}`;
      flatKeys.add(relativeKey);
    });

  return { entries, flatKeys };
};

const createStaticCopyTargets = (root: string, copyLocales: boolean): Target[] => {
  const targets: Target[] = [
    {
      dest: '@types',
      rename: { stripBase: true },
      src: ['./src/@types/**/*.d.ts'],
    },
  ];

  if (copyLocales) {
    targets.push({
      dest: './locale',
      rename: { stripBase: true },
      src: ['./src/locale'],
    });
  }

  return targets.filter((target) => {
    const sources = Array.isArray(target.src) ? target.src : [target.src];
    return sources.some((source) => globSync(resolve(root, source)).length > 0);
  });
};

export const createApiLibraryViteConfig = (entry: string) => defineConfig({
  build: {
    copyPublicDir: false,
    lib: {
      entry,
      fileName: () => 'index.js',
      formats: ['es'],
    },
    rolldownOptions: {
      plugins: [
        esmExternalRequirePlugin({
          external: [
            /^axios(\/.+)?$/,
          ],
        }),
      ],
      treeshake: true,
    },
    sourcemap: true,
  },
  plugins: [
    dts({
      bundleTypes: true,
      insertTypesEntry: true,
      tsconfigPath: './tsconfig.json',
    }),
  ],
});

export const createUiLibraryViteConfig = (options: UiLibraryViteConfigOptions) => {
  const {
    browserTestServerDepsInline,
    copyLocales = true,
    entryDirectories = defaultEntryDirectories,
    excludedEntryDirectories = [],
    flatEntryDirectories = defaultFlatEntryDirectories,
    injectCss = false,
    root,
    tsconfigPath = './tsconfig.build.json',
    unitTestPlugins = [],
    unitTestServerDepsInline,
    useReactPlugin = false,
    useSvgrPlugin = false,
  } = options;
  const activeEntryDirectories = entryDirectories.filter((directory) => !excludedEntryDirectories.includes(directory));
  const { entries: libraryEntries, flatKeys } = discoverEntries(root, activeEntryDirectories, flatEntryDirectories);
  const plugins: PluginOption[] = [];

  if (useReactPlugin) {
    plugins.push(react());
  }
  if (useSvgrPlugin) {
    plugins.push(svgr());
  }
  if (injectCss) {
    plugins.push(libInjectCss());
  }

  plugins.push(
    dts({
      entryRoot: './src',
      insertTypesEntry: false,
      tsconfigPath,
    }),
    viteStaticCopy({
      targets: createStaticCopyTargets(root, copyLocales),
    }),
  );

  return defineConfig({
    build: {
      copyPublicDir: false,
      lib: {
        entry: libraryEntries,
        fileName: (_format, entryAlias) => {
          if (entryAlias === 'index') {
            return 'index.js';
          }
          return flatKeys.has(entryAlias) ? `${entryAlias}.js` : `${entryAlias}/index.js`;
        },
        formats: ['es'],
      },
      rolldownOptions: {
        output: {
          chunkFileNames: '_chunks/[name].js',
        },
        plugins: [
          esmExternalRequirePlugin({
            external: createPeerDependencyExternalPatterns(root),
          }),
        ],
        treeshake: true,
      },
      sourcemap: true,
    },
    plugins,
    test: {
      coverage: {
        exclude: [
          'node_modules/',
          'dist/',
          '.next/',
          'build/',
          'src/api/**/*',
          '**/*.config.{js,ts}',
          '**/*.test.{js,ts,jsx,tsx}',
          '**/*.spec.{js,ts,jsx,tsx}',
          '**/test/**',
          '**/tests/**',
          '**/constants/*',
          '**/models/*',
          '**/theme/demoTheme/*',
          '**/index.ts',
          '**/*.d.ts',
        ],
        include: [
          'src/**/*.{ts,tsx}',
        ],
        provider: 'v8',
        reporter: ['text', 'json', 'json-summary', 'html', 'lcov'],
        reportsDirectory: './coverage',
      },
      fileParallelism: true,
      maxConcurrency: process.env.CI ? 1 : 5,
      // GitHub-hosted runners provide 4 vCPUs; leave one for the Vite server and Chromium.
      maxWorkers: process.env.CI ? 3 : 2,
      projects: [
        {
          ...(unitTestPlugins.length > 0 && { plugins: unitTestPlugins }),
          test: {
            environment: 'jsdom',
            globals: true,
            include: ['src/**/*.test.ts'],
            name: 'unit',
            ...(unitTestServerDepsInline && {
              server: {
                deps: {
                  inline: unitTestServerDepsInline,
                },
              },
            }),
            setupFiles: ['./src/test/setup/setup-jsdom.ts'],
            testTimeout: 5000,
          },
        },
        {
          ...(!useReactPlugin && { plugins: [react()] }),
          test: {
            browser: {
              enabled: true,
              headless: process.argv.includes('run') || !!process.env.CI,
              instances: [{ browser: 'chromium' }],
              provider: playwright(),
              screenshotDirectory: join(root, '__screenshots__'),
              viewport: {
                height: 1080,
                width: 1920,
              },
            },
            globals: true,
            include: ['src/**/*.test.tsx'],
            name: 'browser',
            ...(browserTestServerDepsInline && {
              server: {
                deps: {
                  inline: browserTestServerDepsInline,
                },
              },
            }),
            setupFiles: ['./src/test/setup/setup-browser.ts'],
            testTimeout: 30000,
          },
        },
      ],
    },
  });
};

export const createUiClientViteConfig = (
  root: string,
  clientType: 'common' | 'domain',
) => createUiLibraryViteConfig({
  browserTestServerDepsInline: [
    '@gen-epix/ui-client-common',
    '@gen-epix/ui-phylogenetic-tree',
    '@gen-epix/ui-core',
    '@gen-epix/ui-core-filters',
    '@gen-epix/ui-core-table',
    ...(clientType === 'domain' ? ['@gen-epix/ui-core-form'] : []),
    'vitest-browser-react',
  ],
  excludedEntryDirectories: clientType === 'domain' ? ['context'] : [],
  flatEntryDirectories: [...defaultFlatEntryDirectories, 'types'],
  injectCss: true,
  root,
  unitTestServerDepsInline: ['@mui/material', 'react-transition-group'],
  useReactPlugin: true,
  useSvgrPlugin: true,
});

export const createDemoClientViteConfig = (options: DemoClientViteConfigOptions) => {
  const {
    apiPort,
    domain,
    proxyResponseCodeConfig = {},
    proxyThrottleConfig = {},
    root,
  } = options;
  const environmentWithoutPath = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => key.toUpperCase() !== 'PATH'),
  );
  const gitRootPath = process.env.DEMO_PROJECT_ROOT
    ? resolve(process.env.DEMO_PROJECT_ROOT)
    : findGitRootPath();
  const packageManifest = readPackageManifest(root);
  const uiClientPackageName = `@gen-epix/ui-client-${domain}`;
  const uiClientPackage = JSON.parse(
    readFileSync(resolve(root, 'node_modules', uiClientPackageName, 'package.json'), 'utf8'),
  ) as UiClientPackageManifest;
  const gitExecutablePath = process.platform === 'win32'
    ? String.raw`C:\Program Files\Git\cmd\git.exe`
    : '/usr/bin/git';

  let commitHash = 'not-a-git-repo';
  try {
    commitHash = execFileSync(gitExecutablePath, ['rev-parse', '--short', 'HEAD'], {
      cwd: gitRootPath,
      env: environmentWithoutPath,
    }).toString().trim();
  } catch {
    // not a git repo or git is unavailable
  }

  const localeSourceDirectories = [
    './src/locale',
    ...[
      'ui-core-components',
      'ui-core-filters',
      'ui-core-form',
      'ui-core-table',
      'ui-client-common',
      `ui-client-${domain}`,
    ].map((packageName) => normalizePath(resolve(gitRootPath, 'packages', packageName, 'src', 'locale'))),
  ];

  return defineConfig({
    build: {
      rollupOptions: {
        input: {
          app: resolve(root, 'index.html'),
        },
      },
    },
    define: {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      __COMMIT_HASH__: JSON.stringify(commitHash.trim()),
      // eslint-disable-next-line @typescript-eslint/naming-convention
      __PACKAGE_JSON_VERSION__: JSON.stringify(packageManifest.version.trim()),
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
        sourceDirectories: localeSourceDirectories,
      }),
    ],
    resolve: {
      dedupe: [uiClientPackage.name, ...Object.keys(uiClientPackage.peerDependencies ?? {})],
    },
    server: {
      host: process.env.HOST || 'localhost',
      https: process.env.DEMO_HTTPS !== 'false' && process.env.NODE_ENV === 'development'
        ? {
          cert: readFileSync(resolve(gitRootPath, 'cert', 'cert.pem')),
          key: readFileSync(resolve(gitRootPath, 'cert', 'key.pem')),
        }
        : undefined,
      open: process.env.DEMO_OPEN_BROWSER !== 'false',
      port: 5010,
      proxy: {
        [String.raw`^\/v[\d\.]+\/.*`]: {
          bypass: async (request, response) => {
            const requestUrl = request.url ?? '';
            const throttle = proxyThrottleConfig[requestUrl];
            const responseConfig = proxyResponseCodeConfig[requestUrl];

            if (throttle) {
              await new Promise<void>((complete) => setTimeout(complete, throttle));
            }
            if (responseConfig?.method === request.method && response) {
              response.statusCode = responseConfig.code;
              response.end();
              return false;
            }
          },
          changeOrigin: true,
          secure: false,
          target: `https://${process.env.DEMO_API_HOST || '0.0.0.0'}:${apiPort}`,
        },
      },
    },
    test: {
      environment: 'jsdom',
      fileParallelism: !process.env.CI,
      globals: true,
      maxConcurrency: process.env.CI ? 1 : 5,
      maxWorkers: process.env.CI ? 1 : 2,
      server: {
        deps: {
          inline: ['@mui/material', 'react-transition-group'],
        },
      },
      setupFiles: ['./src/test/setup.ts'],
      testTimeout: 5000,
    },
  });
};
