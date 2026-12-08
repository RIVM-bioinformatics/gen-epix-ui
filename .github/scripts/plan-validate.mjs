// Plans the validate workflow: which workspace packages to check and how to shard their tests.
//
// Pushes run everything so SonarCloud receives coverage for the whole repository. Pull requests
// only run packages that changed, plus their workspace dependents. Each package's tests only
// report coverage for that package's own sources, so every changed file still gets complete
// coverage. Changes outside package folders (lockfile, workflows, root config) force a full run.
//
// Environment:
//   FULL_RUN       "true" to select every package.
//   BASE_REF       Git revision to diff HEAD against when FULL_RUN is not "true".
//   GITHUB_OUTPUT  File that receives the job outputs (stdout when unset).

import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  globSync,
  readFileSync,
} from 'node:fs';
import { join } from 'node:path';

const WORKSPACE_ROOTS = ['packages', 'examples'];
// Roughly the number of component test files one runner finishes in an acceptable time.
const TEST_FILES_PER_SHARD = 40;
// Unit tests run in jsdom and are much cheaper than browser component tests.
const UNIT_TEST_WEIGHT = 0.1;
const NON_CODE_ROOT_PATTERNS = [
  /\.md$/,
  /^LICENSE/,
  /^\.agents\//,
  /^\.claude\//,
  /^\.codex\//,
  /^\.vscode\//,
  /^graphify-out\//,
];

const readWorkspacePackages = () => WORKSPACE_ROOTS
  .flatMap((workspaceRoot) => globSync(`${workspaceRoot}/*/package.json`))
  .map((manifestPath) => {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const directory = manifestPath.replace(/\/package\.json$/, '');
    const dependencies = {
      ...manifest.dependencies,
      ...manifest.devDependencies,
      ...manifest.peerDependencies,
    };

    return {
      directory,
      name: manifest.name,
      scripts: manifest.scripts ?? {},
      workspaceDependencies: Object.entries(dependencies)
        .filter(([, version]) => String(version).startsWith('workspace:'))
        .map(([dependencyName]) => dependencyName),
    };
  })
  .sort((left, right) => left.directory.localeCompare(right.directory));

const getChangedFiles = (baseRef) => execFileSync('git', ['diff', '--name-only', baseRef, 'HEAD'], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

const addDependents = (packages, selectedNames) => {
  const result = new Set(selectedNames);
  let added = true;
  while (added) {
    added = false;
    for (const workspacePackage of packages) {
      if (!result.has(workspacePackage.name) && workspacePackage.workspaceDependencies.some((dependency) => result.has(dependency))) {
        result.add(workspacePackage.name);
        added = true;
      }
    }
  }
  return result;
};

const selectPackages = (packages, validatedPackages) => {
  if (process.env.FULL_RUN === 'true') {
    return { full: true, reason: 'full run requested', selected: validatedPackages };
  }
  if (!process.env.BASE_REF) {
    throw new Error('BASE_REF is required when FULL_RUN is not "true"');
  }

  const changedFiles = getChangedFiles(process.env.BASE_REF);
  const rootChanges = changedFiles.filter((file) => !WORKSPACE_ROOTS.some((workspaceRoot) => file.startsWith(`${workspaceRoot}/`))
    && !NON_CODE_ROOT_PATTERNS.some((pattern) => pattern.test(file)));
  if (rootChanges.length > 0) {
    return { full: true, reason: `root files changed: ${rootChanges.join(', ')}`, selected: validatedPackages };
  }

  // Use every workspace package for the dependency walk, so changes in packages without a
  // validate script (for example common-config or the API clients) still reach their dependents.
  const changedNames = packages
    .filter((workspacePackage) => changedFiles.some((file) => file.startsWith(`${workspacePackage.directory}/`)))
    .map((workspacePackage) => workspacePackage.name);
  const affectedNames = addDependents(packages, changedNames);

  return {
    full: false,
    reason: `changed packages: ${changedNames.join(', ') || 'none'}`,
    selected: validatedPackages.filter((workspacePackage) => affectedNames.has(workspacePackage.name)),
  };
};

const createShards = (workspacePackage) => {
  const sourceDirectory = join(workspacePackage.directory, 'src');
  if (!workspacePackage.scripts['test-run'] || !existsSync(sourceDirectory)) {
    return [];
  }
  const componentTestCount = globSync(`${sourceDirectory}/**/*.test.tsx`).length;
  const unitTestCount = globSync(`${sourceDirectory}/**/*.test.ts`).length;
  if (componentTestCount + unitTestCount === 0) {
    return [];
  }
  const total = Math.max(1, Math.ceil((componentTestCount + (unitTestCount * UNIT_TEST_WEIGHT)) / TEST_FILES_PER_SHARD));
  const id = workspacePackage.directory.replaceAll('/', '-');

  return Array.from({ length: total }, (_, index) => ({
    directory: workspacePackage.directory,
    id,
    name: workspacePackage.name,
    shard: index + 1,
    total,
  }));
};

const packages = readWorkspacePackages();
const validatedPackages = packages.filter((workspacePackage) => workspacePackage.scripts.validate);
const { full, reason, selected } = selectPackages(packages, validatedPackages);
const shards = selected.flatMap(createShards);
const testedPackages = [...new Map(shards.map((shard) => [shard.id, { directory: shard.directory, id: shard.id }])).values()];

const outputs = {
  'full': String(full),
  'lerna-scopes': selected.map((workspacePackage) => `--scope=${workspacePackage.name}`).join(' '),
  'test-matrix': JSON.stringify({ include: shards }),
  'tested-packages': JSON.stringify(testedPackages),
};

console.error(`Plan: ${full ? 'full' : 'affected'} run (${reason})`);
console.error(`Packages: ${selected.map((workspacePackage) => workspacePackage.name).join(', ') || 'none'}`);
console.error(`Test shards: ${shards.map((shard) => `${shard.name} ${shard.shard}/${shard.total}`).join(', ') || 'none'}`);

const outputText = Object.entries(outputs).map(([key, value]) => `${key}=${value}`).join('\n');
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `${outputText}\n`);
} else {
  console.log(outputText);
}
