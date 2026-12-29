# Changelog

## [4.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.15.0...ui-core-v4.0.0) (2026-12-29)


### ⚠ BREAKING CHANGES

* TypeScript consumers may need to handle null or undefined values in callbacks, subscriptions, filters, and tree lookups, and provide required option values.

### Features

* expose strict nullability in public UI APIs ([132c9e7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/132c9e79824c835b64f0d44960b0a0a9987ae8b1))

## [3.15.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.14.1...ui-core-v3.15.0) (2026-12-14)


### Features

* update dependencies to latest ([8034524](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8034524647630a60ac1a638c12795cc3e1dfa8d8))


### Bug Fixes

* fix vite-config factory and support windows during build ([b19e2a5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b19e2a51318f0ebf7c4c93479ecb472b406d8804))

## [3.14.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.14.0...ui-core-v3.14.1) (2026-12-07)


### Bug Fixes

* increase test coverage and remove dead code brandhes ([#224](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/224)) ([76986cb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/76986cb51306387672a0e19feb0cbe8b82b83fb0))
* use Number.parseFloat ([31a4475](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/31a4475338d0794b987da76267a4e7c33fb00a22))

## [3.14.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.13.0...ui-core-v3.14.0) (2026-12-02)


### Features

* update dependencies to latest and fix seqdb peer dependencies ([43ab0b2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/43ab0b2e30c99fc71af3668fac521f5afb80ae15))

## [3.13.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.12.0...ui-core-v3.13.0) (2026-11-26)


### Features

* create component tests and fix some production issues ([6d4689e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6d4689ed4fa14ec5a3994599f42aa7ce84e3829d))
* rename nest menu components and export interfaces ([2c1b49b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2c1b49be3bb96f3e26e68cc81f39b03a596a0a41))
* update all dependencies to latest ([82387c2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/82387c293d6859ad5c8b045ce660599a78d14271))

## [3.12.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.11.0...ui-core-v3.12.0) (2026-11-17)


### Features

* update depencies and use nodejs 26.x ([ce650d3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ce650d33ad178a20b417f051dc36cef25bf7549e))


### Bug Fixes

* fix nonce support in useOsxScrollbarAlwaysVisible ([f7c00fd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f7c00fd89539fa21ecf1477339ddddc3e2062cc5))

## [3.11.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.10.0...ui-core-v3.11.0) (2026-11-13)


### Features

* update all dependencies to latest ([d31fdbd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d31fdbd4c7f13acf6c1794ba55f4c89e300c2b8a))
* update dependencies ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))


### Bug Fixes

* fix osx scrollbar behavior ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))

## [3.10.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.9.2...ui-core-v3.10.0) (2026-10-27)


### Features

* update dependencies ([6a41e8f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6a41e8f267c3f257e28331badaf0c0b27a9940c4))

## [3.9.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.9.1...ui-core-v3.9.2) (2026-10-26)


### Bug Fixes

* add unit tests and optimize implementation ([4f96ee8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4f96ee8e79dd83f706086ebaaf59e293b818f510))
* **di:** use the shared TSyringe container for application setup ([44a8ba5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/44a8ba5b8ed37c31016d429ffd1abfebb4fb7c90))

## [3.9.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.9.0...ui-core-v3.9.1) (2026-10-15)


### Bug Fixes

* fix frozen lockfile issue ([2bd1c94](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2bd1c94b441891b6108cbcf5d27cb724da3a3827))

## [3.9.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.8.1...ui-core-v3.9.0) (2026-10-14)


### Features

* setup dependency injection ([#194](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/194)) ([1f9140e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1f9140e7c0443f2a9c056af8ff85fa5263351185))


### Bug Fixes

* update eslint-config ([54b1a95](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/54b1a9511836d5d9bccb9175e177410258a1442e))

## [3.8.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.8.0...ui-core-v3.8.1) (2026-10-07)


### Bug Fixes

* export types from KeyboardShortcutService ([60d0a87](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/60d0a87d133fbbd7155d29a8b3751091db12e4cc))

## [3.8.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.7.0...ui-core-v3.8.0) (2026-10-06)


### Features

* KeyboardShortcutService allows to set an element ([e7ea22b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e7ea22bb8cc8120fc86c6f85af62fbae57a76f49))

## [3.7.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.6.1...ui-core-v3.7.0) (2026-10-02)


### Features

* improve KeyboardShortcutService so that it supports both AND and OR conditions for modifier keys ([474ee08](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/474ee08d84f536bce0edc74f924d82ff43423778))

## [3.6.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.6.0...ui-core-v3.6.1) (2026-10-01)


### Bug Fixes

* KeyboardShortcutService should not return when modifier is not matched ([ffc6586](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ffc65860e48e0e9d3b5b27943a3e86835bc4f9fb))

## [3.6.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.5.0...ui-core-v3.6.0) (2026-10-01)


### Features

* impelement all modifier keys for KeyboardShortcutService and allow multiple modifier keys (to impelement OS differences) ([7cf344d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7cf344d2f9ecf04377ff288a336ddb285f0dd01e))

## [3.5.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.4.0...ui-core-v3.5.0) (2026-09-30)


### Features

* allow KeyboardShortcutService to operate without key or code ([9b9af33](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9b9af33285793723dfaaa044cc1ec7186d5b943b))

## [3.4.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.3.1...ui-core-v3.4.0) (2026-09-30)


### Features

* improve KeyboardShortcutService so it can take a code besides key ([e7079bd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e7079bd3fef51274ef449bd3d829b49d44b13921))

## [3.3.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.3.0...ui-core-v3.3.1) (2026-09-21)


### Bug Fixes

* fix api typings ([749cf9d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/749cf9d51cc3221299c112308745f83d60958576))

## [3.3.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.2.0...ui-core-v3.3.0) (2026-09-17)


### Features

* upgrade dependencies to latest ([d260568](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d26056823184da0edd5765520b1e40920df8d09b))

## [3.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.1.0...ui-core-v3.2.0) (2026-09-11)


### Features

* **ui-core-form:** support content slots and richer field options ([c89b2ba](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c89b2ba98f9980139fac3d015ae7367963e10733))

## [3.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.0.2...ui-core-v3.1.0) (2026-09-10)


### Features

* add FoleDropZone ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* add some tree features ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to add download fasta actions ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to inject component into dashboard ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))

## [3.0.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.0.1...ui-core-v3.0.2) (2026-09-03)


### Bug Fixes

* fix exports ([a97f608](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a97f6080402d6ae49d6d0a4a3a8274157b85eb3b))

## [3.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v3.0.0...ui-core-v3.0.1) (2026-09-03)


### Bug Fixes

* fix build ([d8fc239](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d8fc239c7119fcb8c6a37c320911b4dfef4aff31))

## [3.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v2.2.0...ui-core-v3.0.0) (2026-09-03)


### ⚠ BREAKING CHANGES

* rename UI packages and update release configuration

### Features

* rename UI packages and update release configuration ([ac01335](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ac0133582dd9872e5ccc33b1b997fff182a2c861))

## [2.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v2.1.1...ui-core-v2.2.0) (2026-09-01)

### Features

* update dependencies ([d84eb74](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d84eb749eb95f385616ca6c0621e88128b15fd0d))

## [2.1.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v2.1.0...ui-core-v2.1.1) (2026-08-28)

### Bug Fixes

* fix incorrect build ([443cd25](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/443cd254e2cfed5c51bf8a04295027504dac4840))

## [2.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v2.0.0...ui-core-v2.1.0) (2026-08-28)

### Features

* add esmExternalRequirePlugin ([e26062f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e26062f4180dab04dd46382d75ab4deb013cadda))

## [2.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-core-v1.0.0...ui-core-v2.0.0) (2026-08-28)

### ⚠ BREAKING CHANGES

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files.

### Features

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files. ([af761ad](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af761ad078081432614bba1c58cc0b7dedc65990))

### Bug Fixes

* fix dependencies ([d7b5b57](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d7b5b57c31db60adb03c0f43f5b720d062be9a55))
