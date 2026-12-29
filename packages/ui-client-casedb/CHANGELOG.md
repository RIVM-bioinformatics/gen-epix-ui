# Changelog

## [5.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.15.0...ui-client-casedb-v5.0.0) (2026-12-29)


### ⚠ BREAKING CHANGES

* TypeScript consumers may need to handle null or undefined values in callbacks, subscriptions, filters, and tree lookups, and provide required option values.

### Features

* add management card for Genetic Distance Protocols ([08a4c58](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/08a4c58cc809cd961bfbee9ac3ab4e9bc61a49cc))
* add management card for Genetic Distance Protocols with CRUD functionality ([64f2663](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/64f2663ee1db5a38832ff22e86bdb0479f92b08b))
* create smarter and consistent tickmark scales for the y-axis in the epi curve and histogram ([abc3316](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/abc331604bd230857e601a033e5e2616be13aeb8))
* expose strict nullability in public UI APIs ([132c9e7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/132c9e79824c835b64f0d44960b0a0a9987ae8b1))
* tree cut off ([#232](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/232)) ([ff65f1b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ff65f1bc9e555ebdccc47c17ccee15c9d19c58e1))


### Bug Fixes

* correctly structured the query constants after pr review ([e240e47](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e240e475ebafef2eb33b169bb7557ac7f4313fad))
* exclude singletons from clusters when applying tree cut-off ([82abc39](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/82abc3941469ecbc5e969d4cc387ccc52088ca30))
* small ui fixes ([8ccf73d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8ccf73d32fba2785a84cd34c9b62d1462e092d45))
* tree configurations from backend should not be persisted in the frontend ([2ba5082](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2ba50821fac0ea17d5202bca3f5fdd69a357011d))

## [4.15.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.14.1...ui-client-casedb-v4.15.0) (2026-12-14)


### Features

* update dependencies to latest ([8034524](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8034524647630a60ac1a638c12795cc3e1dfa8d8))


### Bug Fixes

* check abac for showing add to event / create new event / remove from event ([ea49b66](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ea49b6653f71d1d8b86f69378c8b155780c51395))
* fix vite-config factory and support windows during build ([b19e2a5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b19e2a51318f0ebf7c4c93479ecb472b406d8804))
* resolve open sonarcube issues ([6caaeb9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6caaeb9a5a9bc2821d3bc7ddf03a6dfb02211b58))

## [4.14.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.14.0...ui-client-casedb-v4.14.1) (2026-12-09)


### Bug Fixes

* **casedb:** handle rejected line list range loads ([390c44f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/390c44f65a876e69c6f4eabca8edaf353fd81ef1))

## [4.14.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.13.0...ui-client-casedb-v4.14.0) (2026-12-08)


### Features

* add collapse tree functionality ([7a52d9e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7a52d9ee7fa3fcdae1be58874c93f660e0d7a040))

## [4.13.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.12.0...ui-client-casedb-v4.13.0) (2026-12-07)


### Features

* add reference case functionality to tree widget ([a3a7360](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a3a736021b455c7d76cab9fbd892eb7037e5ffc8))
* move widget menu to own dropdown ([4891516](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4891516fcdb7eb1fbfdfd4dbcbe761518c0d958a))
* re-use data hooks ([56b2089](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/56b20892bedcec615c691fb5a2d77fb8d0dd044d))
* update packages to latest ([dd5b6d6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/dd5b6d6898ddbf373380f34d6a947d029b8d431d))


### Bug Fixes

* fix 0 distance tree rendering ([d07f500](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d07f500c777bb13ffd5ae5595ce9331d3ea19649))
* increase test coverage and remove dead code brandhes ([#224](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/224)) ([76986cb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/76986cb51306387672a0e19feb0cbe8b82b83fb0))

## [4.12.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.11.0...ui-client-casedb-v4.12.0) (2026-12-02)


### Features

* merge widget menu's and change order ([42b5f69](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/42b5f6925de24d44d419a90856bc49c9ed99fce8))
* update dependencies to latest and fix seqdb peer dependencies ([43ab0b2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/43ab0b2e30c99fc71af3668fac521f5afb80ae15))

## [4.11.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.10.0...ui-client-casedb-v4.11.0) (2026-11-26)


### Features

* add alleles admin page ([8801c70](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8801c70eae15fa8f17b44109bf0be657d15ae69c))
* center the widget unavailable notification inside the widget ([1861953](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1861953e9f16d87d3839946139bf3fa50171048d))
* create component tests and fix some production issues ([6d4689e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6d4689ed4fa14ec5a3994599f42aa7ce84e3829d))
* update all dependencies to latest ([82387c2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/82387c293d6859ad5c8b045ce660599a78d14271))


### Bug Fixes

* don't persist sortfield and sortdirection in the linelist ([878c4d8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/878c4d8ac59cf169b30b44371fb5b6514f0fe7a8))

## [4.10.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.9.0...ui-client-casedb-v4.10.0) (2026-11-17)


### Features

* add download as xls and csv feature to every table ([604062f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/604062fc61c41d293eb6ad28bc1334f78ad224dc))
* include missing data filter support ([#212](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/212)) ([b78b54e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b78b54e05f85045c2a2458abf240d0faed687a50))
* update depencies and use nodejs 26.x ([ce650d3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ce650d33ad178a20b417f051dc36cef25bf7549e))

## [4.9.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.8.1...ui-client-casedb-v4.9.0) (2026-11-13)


### Features

* **casedb:** add tree-line link toggle ([0a9f777](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0a9f7772530b08fcce5d0ce5e3cc99fb391ab398))
* change order of event creation and update fields ([4b4db48](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4b4db4892455007049776025ed2440abaf179d9d))
* create separate x-axis and y-axis menu for the Historgram widget ([694ef6d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/694ef6d617ec22d0c9da8bd33c80d018869dbf91))
* make table column editor more usable ([a108afe](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a108afe860f30bbc383cab10d980e6a2f3b47a52))
* performance updates ([#210](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/210)) ([5ed1107](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5ed1107ef33ab4154595b4f72b193e94403022dc))
* snap tree to linelist after adding or removing similar cases ([b462440](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b4624408b4cb5504990d374c4d8ae8f8de13923c))
* update all dependencies to latest ([d31fdbd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d31fdbd4c7f13acf6c1794ba55f4c89e300c2b8a))
* update dependencies ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))


### Bug Fixes

* fix osx scrollbar behavior ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))
* fix translations ([1cda996](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1cda99683e7c7b48b53096578504078e9f5a7734))
* language labels should be shown in native language ([a754f17](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a754f17f2fe5f2be7745c10881f0bc8b52d7bee4))

## [4.8.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.8.0...ui-client-casedb-v4.8.1) (2026-10-30)


### Bug Fixes

* fix theme ([#207](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/207)) ([7d43386](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7d4338679c3e0e7a7ec581e1098069c973dc7214))

## [4.8.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.7.0...ui-client-casedb-v4.8.0) (2026-10-29)


### Features

* add more theming support for ui-phylogenetic-tree ([8e47aba](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8e47abab3f10b6c98971435ae054d82573fd1508))


### Bug Fixes

* download sequence dialog should not disable input when only one option is available ([1182428](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1182428d68caf757b660549ec62eb2f6df318635))
* enable animations in map widget ([1182428](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1182428d68caf757b660549ec62eb2f6df318635))
* fix app initialization and fix download options emitted when widget not ready ([12da8ba](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/12da8bae2fbe07818b9b760df4c3ed73c72559c0))
* select input should not show clear icon when required ([1182428](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1182428d68caf757b660549ec62eb2f6df318635))
* stabalize echarts options to prevent double animations ([1182428](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1182428d68caf757b660549ec62eb2f6df318635))

## [4.7.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.6.1...ui-client-casedb-v4.7.0) (2026-10-27)


### Features

* update dependencies ([6a41e8f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6a41e8f267c3f257e28331badaf0c0b27a9940c4))

## [4.6.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.6.0...ui-client-casedb-v4.6.1) (2026-10-26)


### Bug Fixes

* add unit tests and optimize implementation ([4f96ee8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4f96ee8e79dd83f706086ebaaf59e293b818f510))
* **di:** use the shared TSyringe container for application setup ([44a8ba5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/44a8ba5b8ed37c31016d429ffd1abfebb4fb7c90))

## [4.6.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.5.2...ui-client-casedb-v4.6.0) (2026-10-16)


### Features

* refactor di and use of di ([15f54f1](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/15f54f1ba8bbbdbe9407997ae33adce621c75fa4))

## [4.5.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.5.1...ui-client-casedb-v4.5.2) (2026-10-15)


### Bug Fixes

* fix frozen lockfile issue ([2bd1c94](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2bd1c94b441891b6108cbcf5d27cb724da3a3827))

## [4.5.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.5.0...ui-client-casedb-v4.5.1) (2026-10-14)


### Bug Fixes

* fix depenendy injection ([#196](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/196)) ([880f20b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/880f20bacd1632be4083d7c7848d088504562a58))

## [4.5.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.4.0...ui-client-casedb-v4.5.0) (2026-10-14)


### Features

* setup dependency injection ([#194](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/194)) ([1f9140e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1f9140e7c0443f2a9c056af8ff85fa5263351185))


### Bug Fixes

* update eslint-config ([54b1a95](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/54b1a9511836d5d9bccb9175e177410258a1442e))

## [4.4.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.3.2...ui-client-casedb-v4.4.0) (2026-10-01)


### Features

* impelement all modifier keys for KeyboardShortcutService and allow multiple modifier keys (to impelement OS differences) ([7cf344d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7cf344d2f9ecf04377ff288a336ddb285f0dd01e))

## [4.3.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.3.1...ui-client-casedb-v4.3.2) (2026-09-21)


### Bug Fixes

* fix api typings ([749cf9d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/749cf9d51cc3221299c112308745f83d60958576))

## [4.3.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.3.0...ui-client-casedb-v4.3.1) (2026-09-17)


### Bug Fixes

* fix peer dependencies ([4b5c7e2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4b5c7e258fe6de0c79580fe86c7cbaee3a661b64))

## [4.3.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.2.0...ui-client-casedb-v4.3.0) (2026-09-17)


### Features

* feature flag upload ([#161](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/161)) ([2c22ac8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2c22ac8b149a842114fc43a707f848075dbe8444))
* upgrade dependencies to latest ([d260568](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d26056823184da0edd5765520b1e40920df8d09b))


### Bug Fixes

* add validation rules in OrganizationAccessCasePolicies for private policies ([c757337](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c7573379d4df1a415fbb6eae489c0f5ff82fa381))
* import from mui/material instead of mui/system ([7798f00](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7798f00eba9fb96831fa9e3019f6991eee503730))

## [4.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.1.0...ui-client-casedb-v4.2.0) (2026-09-11)


### Features

* **ui-core-form:** support content slots and richer field options ([c89b2ba](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c89b2ba98f9980139fac3d015ae7367963e10733))

## [4.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.0.2...ui-client-casedb-v4.1.0) (2026-09-10)


### Features

* add FoleDropZone ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* add some tree features ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to add download fasta actions ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to inject component into dashboard ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* changed case_date to timed_at ([9d13656](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9d1365670b2d32bf28c9151a76814a24d53ecc92))


### Bug Fixes

* update filter types across components and services ([263b772](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/263b7720040c3bffe0980542861a5247ab9075eb))
* update filter types across components and services ([8eb4db8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8eb4db8a718a79b978da4f10cf6d6d81ed35ee3e))

## [4.0.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.0.1...ui-client-casedb-v4.0.2) (2026-09-03)


### Bug Fixes

* fix exports ([a97f608](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a97f6080402d6ae49d6d0a4a3a8274157b85eb3b))

## [4.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v4.0.0...ui-client-casedb-v4.0.1) (2026-09-03)


### Bug Fixes

* fix build ([d8fc239](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d8fc239c7119fcb8c6a37c320911b4dfef4aff31))

## [4.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v3.2.0...ui-client-casedb-v4.0.0) (2026-09-03)


### ⚠ BREAKING CHANGES

* rename UI packages and update release configuration

### Features

* rename UI packages and update release configuration ([ac01335](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ac0133582dd9872e5ccc33b1b997fff182a2c861))


### Bug Fixes

* fix dependencies ([d7b5b57](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d7b5b57c31db60adb03c0f43f5b720d062be9a55))

## [3.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v3.1.3...ui-casedb-v3.2.0) (2026-09-01)


### Features

* update dependencies ([d84eb74](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d84eb749eb95f385616ca6c0621e88128b15fd0d))

## [3.1.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v3.1.2...ui-casedb-v3.1.3) (2026-08-31)


### Bug Fixes

* update package exports once more, fix /types export ([27e1d93](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/27e1d934e856f2164c0c76284226a541ff485b43))

## [3.1.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v3.1.1...ui-casedb-v3.1.2) (2026-08-31)


### Bug Fixes

* fix types export ([6373072](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/63730727164f5db5f49ad73ee210525c9e44d75b))

## [3.1.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v3.1.0...ui-casedb-v3.1.1) (2026-08-28)


### Bug Fixes

* fix incorrect build ([443cd25](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/443cd254e2cfed5c51bf8a04295027504dac4840))

## [3.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v3.0.1...ui-casedb-v3.1.0) (2026-08-28)


### Features

* add esmExternalRequirePlugin ([e26062f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e26062f4180dab04dd46382d75ab4deb013cadda))

## [3.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v3.0.0...ui-casedb-v3.0.1) (2026-08-28)


### Bug Fixes

* make react-i18next a peer dependency in ui-casedb ([60e0868](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/60e0868208fbac9518d8ddd4377e10e19d885d4b))

## [3.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.11.0...ui-casedb-v3.0.0) (2026-08-28)


### ⚠ BREAKING CHANGES

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files.

### Features

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files. ([af761ad](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af761ad078081432614bba1c58cc0b7dedc65990))
* improve widget unavailable messages ([212d1bd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/212d1bd7c2cae5b90cb36b15e509454c24379d33))
* improve widget unavailable messages ([fb88637](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fb88637198a096f0bb68444eaddc9498e48f6075))
* update to latest API ([2220fb5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2220fb503410068571c18127b83bb075f18e8ccb))


### Bug Fixes

* add test attributes to search box and handle escape key better ([a98014e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a98014e4f2c0a565ea5c5df3d0f84db2005021ec))
* fix CSP violation in Histogram Tooltip ([91dd304](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/91dd304f16ddb00d636db841d5b352e741df2965))

## [2.11.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.10.0...ui-casedb-v2.11.0) (2026-07-16)


### Features

* force coordinated package release ([4801965](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4801965482eadf6119651075c4d4adda8633333f))

## [2.10.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.9.0...ui-casedb-v2.10.0) (2026-07-16)


### Features

* add own- other organization cases filter to find similar cases ([49c7436](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/49c7436a28b02389fa51541f13b97ecbd9f310f7))
* add search box in dashboard ([28c7dd5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/28c7dd58e38daad68a54c845d108c0e4acbcbe6b))
* add settings to search bar ([382df6d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/382df6daaf4cd0011107ac4aa901440db9dc3c06))
* group by similar cases result ([720cbef](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/720cbef8f3caae7d0323170470151eab4f35b3e5))
* histogram widget ([#156](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/156)) ([459f45f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/459f45fc07499e591281558313db2a558372d987))
* improve Histogram with highlighting and and selection/filter context menu ([1e71ed9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1e71ed92707b0851cd17d11741bceb44acfd4e34))
* show -is own case- in line list ([83db7f4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/83db7f4a51b1f36fc79fe2b1bfdc7db5e5acd80b))


### Bug Fixes

* add nonce support to histogram ([e75bd31](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e75bd31e4d5d7f59bb2310bc2de32b5e84be4395))
* fix highlighting in HistogramWidget and EpiCurveWidget ([b9e27b4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b9e27b409d224aa2affb84d248bbee226d5f6c7a))
* remove usage of deprecated triggerLineEvent in echarts ([b7b0c78](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b7b0c78352424c5fe5dd8043c9ed8a7fa2da287b))

## [2.9.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.8.0...ui-casedb-v2.9.0) (2026-07-03)


### Features

* update dependencies ([410ec9f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/410ec9f1243ba7dd329a82183eafc787c828b52a))

## [2.8.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.7.0...ui-casedb-v2.8.0) (2026-07-03)


### Features

* major renaming of files and components ([1d1b24d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1d1b24d1495c922d2528786be5ad871163d7d58b))

## [2.7.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.6.2...ui-casedb-v2.7.0) (2026-07-02)


### Features

* rename all managers to services ([98b087f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/98b087f031b70a92e0011f0428c442901e9be68a))


### Bug Fixes

* allow dates from before 20 years ago ([0fc3a8b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0fc3a8b53085b8853b5bb6761bd8666e345c2c4e))
* fix reset button label in widget settings ([cd6106d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/cd6106dad95bb2b32bc9c74676ff82c8cc17c379))

## [2.6.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.6.1...ui-casedb-v2.6.2) (2026-07-01)


### Bug Fixes

* prevent demo theme from unnecessary creation in demo config ([c713406](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c713406161567a13ee71467842ebc091d337e102))

## [2.6.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.6.0...ui-casedb-v2.6.1) (2026-07-01)


### Bug Fixes

* fix build (after closing dts bug) ([eeee812](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/eeee812b5c021383ad9fd304d59c9478700bc01d))

## [2.6.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.5.0...ui-casedb-v2.6.0) (2026-07-01)


### Features

* flexible dashboard ([#148](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/148)) ([5ec990c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5ec990c5c851536376aaa542755e279a6f5cb69d))
* remove bugs from upload ([#147](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/147)) ([fac16a8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fac16a89a08dbfc8144ff3b5aaa33574ac6ceebc))


### Bug Fixes

* fix echarts tooltip CSP violation ([164bbb5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/164bbb5f198d01936200492a1990c2eb9d488aea))
* fix non-passive wheel event ([1358f80](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1358f80ef94f5c1eaf5291c59f8331d7ba806c4b))

## [2.5.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.4.2...ui-casedb-v2.5.0) (2026-06-22)


### Features

* add add-to-event button directly in linelist ([37ce9eb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/37ce9eb2e1a307ca7337ec04f779081717c688a9))
* add select all to auto complete ([24133e5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/24133e525269e69875ce844db09e8ede61cbaa51))
* add singular item name to crud page items ([b2da758](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b2da758ecc770bd07b2ceb71ba183be1ee473afe))
* allow filtering on selecting cases through legend ([af1cf56](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af1cf56747cef89f5dd31303b4c23bff9b83f854))
* filter similar cases by case date ([#145](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/145)) ([72451eb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/72451eb6d8d6070d6222e26005b069759a600077))
* update all dependencies to latest, fix all tests, add null pagination ([7d99f59](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7d99f599eb40a42d38b6bf7d5439c46ce0925cac))


### Bug Fixes

* add @microsoft/api-extractor as dependency ([26f2a2e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/26f2a2ee48b4e40318cc1e2ecdca295ce2770285))
* fix multiple export of same types ([80aaded](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/80aaded81106af60887423c3d3fc9a188fd8a173))
* fix publish config in api-* packages and fix bug in unplug-dts path calculation ([27c21af](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/27c21af720e64633d912ebafae8a346785012316))
* fix test runner and update tests ([87c0c17](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/87c0c17dd8ff808fe2d549d56f2ad65d96b5d8c3))
* groupable columns now adhere to correct soring order as defined in complete case type ([8234961](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8234961386d090521993ace8c200ce28fdff6e67))
* pylogenetic tree is now clamped to the edges even when the width of the canvas changes ([dfb5597](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/dfb559759f736ecf5c1e0aa411db9de7e32671f5))
* update dependencies react-hook-form and uuid ([e73eadc](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e73eadc5eebacce2f5335b5a378ace2d735308a7))

## [2.4.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.4.1...ui-casedb-v2.4.2) (2026-06-12)


### Bug Fixes

* correctly set peer dependencies ([5745966](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5745966003e6bca7ec1599a0a0979efc2c6c3b82))

## [2.4.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.4.0...ui-casedb-v2.4.1) (2026-06-12)


### Bug Fixes

* upgrade all dependencies to latest ([b1e01aa](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b1e01aa0fc369405a620a38a964690d121e695b7))

## [2.4.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.3.0...ui-casedb-v2.4.0) (2026-06-12)


### Features

* add info-message to form elements ([775cbe4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/775cbe4d3aa572d4ec0ffc556623b51ef7584a64))
* implement frozen left- and right table columns ([#138](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/138)) ([2ab2912](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2ab2912ba361fc896df3d89ca936705b0d101a4a))
* stratification gradients ([#141](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/141)) ([f0b167f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f0b167fb62b4c6fd23bcd491060b786b683f7256))
* update to latest API ([c3a06a4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c3a06a4f438506b54cc45783c7d4c1acbfc2fb76))
* use case upload logic to update individual and bulk cases from line list ([#140](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/140)) ([03cf612](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/03cf61272ad7224b1485d21158d9be0f969edd30))


### Bug Fixes

* add missing translation ([1be7885](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1be78858f90d08ea6d33a245f7263d544968d0c6))
* fix find similar cases dirty state ([0177050](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/017705003bdb91ad1452313a2caf8b76f638e9f1))
* fix refresh data when deleting a case ([41bfb73](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/41bfb73fb996e4bff7faf5c7d5bb9003c8e223d3))
* fix sorting of case type cols ([db500e7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/db500e7b6cbdc60c2706402d5ccc0da850a88ead))
* reload selected id's after adding a tree filter ([9e1e9e0](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9e1e9e0abcf209ed74ce105318da886be65b4707))

## [2.3.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.2.3...ui-casedb-v2.3.0) (2026-05-20)


### Features

* condensed table / linelist ([#136](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/136)) ([d0fcdab](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d0fcdaba622ea0aac9b7241d5b637699bb02c51b))
* normalized area chart ([#135](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/135)) ([4d0c144](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4d0c144e95bea717622a575129448c7364c4fd1c))


### Bug Fixes

* fix rendering tree when all leaves have 0 distance ([0dce79b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0dce79b2b200c335961b3bb943621d4c2385160a))
* improve area epi curve performance ([ce9b06b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ce9b06b1b153afe1a1616961bc6fd2e22c23b01c))
* re-fix rendering tree when all leaves have 0 distance ([ee2be7c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ee2be7cc6d1f938ca3c678b7e6a17996b9a19488))

## [2.2.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.2.2...ui-casedb-v2.2.3) (2026-05-14)


### Bug Fixes

* force release ([72e5083](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/72e5083b620e2f11dddfea5d9147f0fc52d511df))

## [2.2.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.2.1...ui-casedb-v2.2.2) (2026-05-14)


### Bug Fixes

* broaden the semver range for workspace dependencies ([4ddbac5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4ddbac55a35865cefabff8e0e8cad78a1d0aed39))

## [2.2.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.2.0...ui-casedb-v2.2.1) (2026-05-14)


### Bug Fixes

* fix peer dependencies ([ae4d888](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ae4d8885c4ae8a2282d6cfa93885e2a62538dc95))

## [2.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.1.2...ui-casedb-v2.2.0) (2026-05-14)


### Features

* move dependencies to peer dependencies ([d91409c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d91409cd21ce6653f8f027f49246a67324ff233b))


### Bug Fixes

* fix legenda item disabledd state ([529eb65](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/529eb65c3d770d8b89c7969aee2c7102190ab2b3))

## [2.1.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.1.1...ui-casedb-v2.1.2) (2026-05-12)


### Bug Fixes

* fix build ([72b206b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/72b206b10f090015892c684140ce6bef835b94ee))
* fix build ([d6fbb5a](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d6fbb5ae88510e7a40aa61fbf93201c9295cbe55))

## [2.1.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.1.0...ui-casedb-v2.1.1) (2026-05-12)


### Bug Fixes

* add logging (debugging) ([51e2274](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/51e2274559be5a4b1227f2b49253a1d8e964202e))

## [2.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.0.1...ui-casedb-v2.1.0) (2026-05-12)


### Features

* update dependencies, update api ([718d298](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/718d298416b0af7e46840964434d491ac947229e))

## [2.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v2.0.0...ui-casedb-v2.0.1) (2026-05-11)


### Bug Fixes

* fix typing exports ([e90d3e6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e90d3e69de59bb8db44dc80d9f2352c0a1881d85))

## [2.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v1.0.6...ui-casedb-v2.0.0) (2026-05-11)


### Miscellaneous Chores

* force release-please 2.0.0 ([67492fb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/67492fb1eefc7c4e2f64b5247c03cc82df921a82))

## [1.0.6](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v1.0.5...ui-casedb-v1.0.6) (2026-05-11)


### Bug Fixes

* fix build ([9d91efd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9d91efdf417efae0bbca87f2f15fa8703fb6221f))

## [1.0.5](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v1.0.4...ui-casedb-v1.0.5) (2026-05-11)


### Bug Fixes

* fix build ([eda2af3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/eda2af31ef2c3bf0fb5857113f2fa6923db8a758))

## [1.0.4](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-casedb-v1.25.0...ui-casedb-v1.0.4) (2026-05-11)


### Features

* split and add frontends ([#120](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/120)) ([ca14f73](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ca14f735841f5e738d5310bc2a7def3945460b28))


### Bug Fixes

* fix dependencies ([d7b5b57](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d7b5b57c31db60adb03c0f43f5b720d062be9a55))


### Miscellaneous Chores

* release 1.0.0 ([042b592](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/042b5927992eb28c1c01d445b3ffd809b5cdd8ea))
* release 1.0.1 ([729c69f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/729c69fcc0ff0d9e5e02c807151d8a77216fe907))
* release 1.0.2 ([895384c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/895384c83329d98456e6828251d79d4845b50928))
* release 1.0.3 ([6679ea9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6679ea9d633c13b6098b44819644625cf3e07feb))
* release 1.0.4 ([45fe990](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/45fe990b53e2a59ba37d3ef6e2944b947eb0544d))
