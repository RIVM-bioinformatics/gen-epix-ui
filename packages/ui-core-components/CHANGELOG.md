# Changelog

## [5.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.12.0...ui-core-components-v5.0.0) (2026-12-29)


### ⚠ BREAKING CHANGES

* TypeScript consumers may need to handle null or undefined values in callbacks, subscriptions, filters, and tree lookups, and provide required option values.

### Features

* expose strict nullability in public UI APIs ([132c9e7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/132c9e79824c835b64f0d44960b0a0a9987ae8b1))


### Bug Fixes

* small ui fixes ([8ccf73d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8ccf73d32fba2785a84cd34c9b62d1462e092d45))

## [4.12.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.11.0...ui-core-components-v4.12.0) (2026-12-14)


### Features

* update dependencies to latest ([8034524](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8034524647630a60ac1a638c12795cc3e1dfa8d8))

## [4.11.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.10.0...ui-core-components-v4.11.0) (2026-12-07)


### Features

* move widget menu to own dropdown ([4891516](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4891516fcdb7eb1fbfdfd4dbcbe761518c0d958a))


### Bug Fixes

* increase test coverage and remove dead code brandhes ([#224](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/224)) ([76986cb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/76986cb51306387672a0e19feb0cbe8b82b83fb0))

## [4.10.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.9.0...ui-core-components-v4.10.0) (2026-12-02)


### Features

* update dependencies to latest and fix seqdb peer dependencies ([43ab0b2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/43ab0b2e30c99fc71af3668fac521f5afb80ae15))

## [4.9.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.8.0...ui-core-components-v4.9.0) (2026-11-26)


### Features

* create component tests and fix some production issues ([6d4689e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6d4689ed4fa14ec5a3994599f42aa7ce84e3829d))
* rename nest menu components and export interfaces ([2c1b49b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2c1b49be3bb96f3e26e68cc81f39b03a596a0a41))
* update all dependencies to latest ([82387c2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/82387c293d6859ad5c8b045ce660599a78d14271))


### Bug Fixes

* dialog should not close when user is trying to close form element dropdown ([f138529](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f13852916ed6e8fb2aae7fbe7f8b5f7c7e22a26a))
* fix auto deploy dev branch (only acutal dev branch should deploy) ([acb0277](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/acb0277f7cf1430f80926b6e48eda5dd11ad167d))

## [4.8.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.7.0...ui-core-components-v4.8.0) (2026-11-17)


### Features

* update depencies and use nodejs 26.x ([ce650d3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ce650d33ad178a20b417f051dc36cef25bf7549e))

## [4.7.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.6.1...ui-core-components-v4.7.0) (2026-11-13)


### Features

* update all dependencies to latest ([d31fdbd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d31fdbd4c7f13acf6c1794ba55f4c89e300c2b8a))
* update dependencies ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))


### Bug Fixes

* don't close the dialog when the user is closing a popper. ([9d366d6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9d366d6ac080f72e9f6512c71860c0c136c1785c))
* fix osx scrollbar behavior ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))

## [4.6.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.6.0...ui-core-components-v4.6.1) (2026-10-30)


### Bug Fixes

* fix theme ([#207](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/207)) ([7d43386](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7d4338679c3e0e7a7ec581e1098069c973dc7214))

## [4.6.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.5.1...ui-core-components-v4.6.0) (2026-10-27)


### Features

* update dependencies ([6a41e8f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6a41e8f267c3f257e28331badaf0c0b27a9940c4))

## [4.5.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.5.0...ui-core-components-v4.5.1) (2026-10-26)


### Bug Fixes

* add unit tests and optimize implementation ([4f96ee8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4f96ee8e79dd83f706086ebaaf59e293b818f510))
* **di:** use the shared TSyringe container for application setup ([44a8ba5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/44a8ba5b8ed37c31016d429ffd1abfebb4fb7c90))
* fix expose stepper models ([e6205b7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e6205b7a9186d2ea2e05b2d1406de686bd118012))

## [4.5.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.4.1...ui-core-components-v4.5.0) (2026-10-16)


### Features

* refactor di and use of di ([15f54f1](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/15f54f1ba8bbbdbe9407997ae33adce621c75fa4))

## [4.4.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.4.0...ui-core-components-v4.4.1) (2026-10-15)


### Bug Fixes

* fix frozen lockfile issue ([2bd1c94](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2bd1c94b441891b6108cbcf5d27cb724da3a3827))

## [4.4.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.3.1...ui-core-components-v4.4.0) (2026-10-14)


### Features

* setup dependency injection ([#194](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/194)) ([1f9140e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1f9140e7c0443f2a9c056af8ff85fa5263351185))


### Bug Fixes

* update eslint-config ([54b1a95](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/54b1a9511836d5d9bccb9175e177410258a1442e))

## [4.3.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.3.0...ui-core-components-v4.3.1) (2026-09-21)


### Bug Fixes

* fix api typings ([749cf9d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/749cf9d51cc3221299c112308745f83d60958576))

## [4.3.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.2.0...ui-core-components-v4.3.0) (2026-09-17)


### Features

* upgrade dependencies to latest ([d260568](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d26056823184da0edd5765520b1e40920df8d09b))


### Bug Fixes

* add validation rules in OrganizationAccessCasePolicies for private policies ([c757337](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c7573379d4df1a415fbb6eae489c0f5ff82fa381))

## [4.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.1.0...ui-core-components-v4.2.0) (2026-09-11)


### Features

* **ui-core-form:** support content slots and richer field options ([c89b2ba](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c89b2ba98f9980139fac3d015ae7367963e10733))

## [4.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.0.2...ui-core-components-v4.1.0) (2026-09-10)


### Features

* add FoleDropZone ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* add some tree features ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to add download fasta actions ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to inject component into dashboard ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))

## [4.0.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.0.1...ui-core-components-v4.0.2) (2026-09-03)


### Bug Fixes

* fix exports ([a97f608](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a97f6080402d6ae49d6d0a4a3a8274157b85eb3b))

## [4.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v4.0.0...ui-core-components-v4.0.1) (2026-09-03)


### Bug Fixes

* fix build ([d8fc239](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d8fc239c7119fcb8c6a37c320911b4dfef4aff31))

## [4.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-components-v3.2.0...ui-core-components-v4.0.0) (2026-09-03)


### ⚠ BREAKING CHANGES

* rename UI packages and update release configuration

### Features

* rename UI packages and update release configuration ([ac01335](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ac0133582dd9872e5ccc33b1b997fff182a2c861))


### Bug Fixes

* fix dependencies ([d7b5b57](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d7b5b57c31db60adb03c0f43f5b720d062be9a55))

## [3.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-form-v3.1.3...ui-core-form-v3.2.0) (2026-09-01)

### Features

* update dependencies ([d84eb74](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d84eb749eb95f385616ca6c0621e88128b15fd0d))

## [3.1.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-form-v3.1.2...ui-core-form-v3.1.3) (2026-08-31)

### Bug Fixes

* update package exports once more, fix /types export ([27e1d93](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/27e1d934e856f2164c0c76284226a541ff485b43))

## [3.1.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-form-v3.1.1...ui-core-form-v3.1.2) (2026-08-31)

### Bug Fixes

* fix types export ([6373072](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/63730727164f5db5f49ad73ee210525c9e44d75b))

## [3.1.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-form-v3.1.0...ui-core-form-v3.1.1) (2026-08-28)

### Bug Fixes

* fix incorrect build ([443cd25](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/443cd254e2cfed5c51bf8a04295027504dac4840))

## [3.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-form-v3.0.1...ui-core-form-v3.1.0) (2026-08-28)

### Features

* add esmExternalRequirePlugin ([e26062f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e26062f4180dab04dd46382d75ab4deb013cadda))

## [3.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-form-v3.0.0...ui-core-form-v3.0.1) (2026-08-28)

### Bug Fixes

* make react-i18next a peer dependency ([cbd0b86](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/cbd0b8609772783005c75e45dab116a46f4f1826))

## [3.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-form-v2.0.0...ui-core-form-v3.0.0) (2026-08-28)

### ⚠ BREAKING CHANGES

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files.

### Features

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files. ([af761ad](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af761ad078081432614bba1c58cc0b7dedc65990))

### Bug Fixes

* add ui-core-form to release please ([2e1caef](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2e1caef8dd53af0a0466240a85f4418a8a3c554a))
* fix dependencies ([d7b5b57](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d7b5b57c31db60adb03c0f43f5b720d062be9a55))
