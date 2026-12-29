# Changelog

## [4.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.15.0...ui-phylogenetic-tree-v4.0.0) (2026-12-29)


### ⚠ BREAKING CHANGES

* TypeScript consumers may need to handle null or undefined values in callbacks, subscriptions, filters, and tree lookups, and provide required option values.

### Features

* expose strict nullability in public UI APIs ([132c9e7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/132c9e79824c835b64f0d44960b0a0a9987ae8b1))
* tree cut off ([#232](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/232)) ([ff65f1b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ff65f1bc9e555ebdccc47c17ccee15c9d19c58e1))


### Bug Fixes

* exclude singletons from clusters when applying tree cut-off ([82abc39](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/82abc3941469ecbc5e969d4cc387ccc52088ca30))

## [3.15.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.14.0...ui-phylogenetic-tree-v3.15.0) (2026-12-14)


### Features

* update dependencies to latest ([8034524](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8034524647630a60ac1a638c12795cc3e1dfa8d8))


### Bug Fixes

* fix optimal tick mark scale for the genetic distance axis ([ae36609](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ae36609750a48a8af194a8fb6c37df42ac0faea2))

## [3.14.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.13.1...ui-phylogenetic-tree-v3.14.0) (2026-12-09)


### Features

* add label to collapsed ancestor nodes ([5dae0f0](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5dae0f01f33d25d0268068ba6ce0fc83666179d1))


### Bug Fixes

* ancestor node label should be spaced according to dot size ([c97ba75](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c97ba756781b24e808b30400aa5afd0601a4a9ad))

## [3.13.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.13.0...ui-phylogenetic-tree-v3.13.1) (2026-12-08)


### Bug Fixes

* fix isLinked state based on hasLink ([46bb91c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/46bb91c13cbe092715821aa316d66f5c9ba6f7a7))

## [3.13.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.12.0...ui-phylogenetic-tree-v3.13.0) (2026-12-08)


### Features

* add collapse tree functionality ([7a52d9e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7a52d9ee7fa3fcdae1be58874c93f660e0d7a040))

## [3.12.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.11.0...ui-phylogenetic-tree-v3.12.0) (2026-12-07)


### Features

* add reference case functionality to tree widget ([a3a7360](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a3a736021b455c7d76cab9fbd892eb7037e5ffc8))
* improve distance labels in phylogenetic tree ([5847eb9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5847eb9ef35efc67b789bcbbfe39293480b496db))


### Bug Fixes

* fix 0 distance tree rendering ([d07f500](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d07f500c777bb13ffd5ae5595ce9331d3ea19649))
* increase test coverage and remove dead code brandhes ([#224](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/224)) ([76986cb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/76986cb51306387672a0e19feb0cbe8b82b83fb0))

## [3.11.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.10.0...ui-phylogenetic-tree-v3.11.0) (2026-12-02)


### Features

* update dependencies to latest and fix seqdb peer dependencies ([43ab0b2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/43ab0b2e30c99fc71af3668fac521f5afb80ae15))

## [3.10.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.9.0...ui-phylogenetic-tree-v3.10.0) (2026-11-26)


### Features

* create component tests and fix some production issues ([6d4689e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6d4689ed4fa14ec5a3994599f42aa7ce84e3829d))
* update all dependencies to latest ([82387c2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/82387c293d6859ad5c8b045ce660599a78d14271))

## [3.9.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.8.0...ui-phylogenetic-tree-v3.9.0) (2026-11-17)


### Features

* update depencies and use nodejs 26.x ([ce650d3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ce650d33ad178a20b417f051dc36cef25bf7549e))

## [3.8.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.7.1...ui-phylogenetic-tree-v3.8.0) (2026-11-13)


### Features

* **casedb:** add tree-line link toggle ([0a9f777](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0a9f7772530b08fcce5d0ce5e3cc99fb391ab398))
* performance updates ([#210](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/210)) ([5ed1107](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5ed1107ef33ab4154595b4f72b193e94403022dc))
* update all dependencies to latest ([d31fdbd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d31fdbd4c7f13acf6c1794ba55f4c89e300c2b8a))
* update dependencies ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))


### Bug Fixes

* fix osx scrollbar behavior ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))

## [3.7.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.7.0...ui-phylogenetic-tree-v3.7.1) (2026-10-30)


### Bug Fixes

* put PhylogeneticTreeComponentTheme in the correct place ([3fbafe0](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/3fbafe0e008177443abcc7d37d6fd0a21d3f0cbf))

## [3.7.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.6.2...ui-phylogenetic-tree-v3.7.0) (2026-10-29)


### Features

* add more theming support for ui-phylogenetic-tree ([8e47aba](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8e47abab3f10b6c98971435ae054d82573fd1508))

## [3.6.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.6.1...ui-phylogenetic-tree-v3.6.2) (2026-10-27)


### Bug Fixes

* trigger release ([df916c1](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/df916c128015c60d1d662640e784dac7f16c400c))

## [3.6.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.6.0...ui-phylogenetic-tree-v3.6.1) (2026-10-27)


### Bug Fixes

* fix copy@type files during build for ui-phylogenetic-tree ([7b5105f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7b5105f3b7c8221c3d802266ef25b3d575de4554))

## [3.6.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.5.2...ui-phylogenetic-tree-v3.6.0) (2026-10-27)


### Features

* update dependencies ([6a41e8f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6a41e8f267c3f257e28331badaf0c0b27a9940c4))

## [3.5.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.5.1...ui-phylogenetic-tree-v3.5.2) (2026-10-26)


### Bug Fixes

* add unit tests and optimize implementation ([4f96ee8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4f96ee8e79dd83f706086ebaaf59e293b818f510))
* **di:** use the shared TSyringe container for application setup ([44a8ba5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/44a8ba5b8ed37c31016d429ffd1abfebb4fb7c90))

## [3.5.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.5.0...ui-phylogenetic-tree-v3.5.1) (2026-10-15)


### Bug Fixes

* fix frozen lockfile issue ([2bd1c94](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2bd1c94b441891b6108cbcf5d27cb724da3a3827))

## [3.5.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.4.2...ui-phylogenetic-tree-v3.5.0) (2026-10-14)


### Features

* setup dependency injection ([#194](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/194)) ([1f9140e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1f9140e7c0443f2a9c056af8ff85fa5263351185))


### Bug Fixes

* update eslint-config ([54b1a95](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/54b1a9511836d5d9bccb9175e177410258a1442e))

## [3.4.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.4.1...ui-phylogenetic-tree-v3.4.2) (2026-09-21)


### Bug Fixes

* fix api typings ([749cf9d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/749cf9d51cc3221299c112308745f83d60958576))

## [3.4.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.4.0...ui-phylogenetic-tree-v3.4.1) (2026-09-17)


### Bug Fixes

* fix peer dependencies ([4b5c7e2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4b5c7e258fe6de0c79580fe86c7cbaee3a661b64))

## [3.4.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.3.0...ui-phylogenetic-tree-v3.4.0) (2026-09-17)


### Features

* upgrade dependencies to latest ([d260568](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d26056823184da0edd5765520b1e40920df8d09b))

## [3.3.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.2.0...ui-phylogenetic-tree-v3.3.0) (2026-09-11)


### Features

* don't show distance label when distance is rounded off to 0 ([54b80ab](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/54b80ab3eab95b8c0dca0976c790814bd96b23bd))

## [3.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.1.0...ui-phylogenetic-tree-v3.2.0) (2026-09-11)


### Features

* **ui-core-form:** support content slots and richer field options ([c89b2ba](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c89b2ba98f9980139fac3d015ae7367963e10733))

## [3.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.0.3...ui-phylogenetic-tree-v3.1.0) (2026-09-10)


### Features

* add FoleDropZone ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* add some tree features ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to add download fasta actions ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to inject component into dashboard ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))

## [3.0.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.0.2...ui-phylogenetic-tree-v3.0.3) (2026-09-04)


### Bug Fixes

* fix phylogenetic tree handling negative branch lengts ([2ddbcd7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2ddbcd71fcfdfea7d0c195f325e84c2afd894b9d))

## [3.0.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.0.1...ui-phylogenetic-tree-v3.0.2) (2026-09-03)


### Bug Fixes

* fix exports ([a97f608](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a97f6080402d6ae49d6d0a4a3a8274157b85eb3b))

## [3.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v3.0.0...ui-phylogenetic-tree-v3.0.1) (2026-09-03)


### Bug Fixes

* fix build ([d8fc239](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d8fc239c7119fcb8c6a37c320911b4dfef4aff31))

## [3.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v2.2.0...ui-phylogenetic-tree-v3.0.0) (2026-09-03)


### ⚠ BREAKING CHANGES

* rename UI packages and update release configuration

### Features

* rename UI packages and update release configuration ([ac01335](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ac0133582dd9872e5ccc33b1b997fff182a2c861))

## [2.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v2.1.1...ui-phylogenetic-tree-v2.2.0) (2026-09-01)


### Features

* update dependencies ([d84eb74](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d84eb749eb95f385616ca6c0621e88128b15fd0d))

## [2.1.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v2.1.0...ui-phylogenetic-tree-v2.1.1) (2026-08-28)


### Bug Fixes

* fix incorrect build ([443cd25](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/443cd254e2cfed5c51bf8a04295027504dac4840))

## [2.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v2.0.0...ui-phylogenetic-tree-v2.1.0) (2026-08-28)


### Features

* add esmExternalRequirePlugin ([e26062f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e26062f4180dab04dd46382d75ab4deb013cadda))

## [2.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-phylogenetic-tree-v1.0.0...ui-phylogenetic-tree-v2.0.0) (2026-08-28)


### ⚠ BREAKING CHANGES

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files.

### Features

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files. ([af761ad](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af761ad078081432614bba1c58cc0b7dedc65990))


### Bug Fixes

* fix dependencies ([d7b5b57](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d7b5b57c31db60adb03c0f43f5b720d062be9a55))
