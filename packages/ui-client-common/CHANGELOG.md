# Changelog

## [5.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.13.0...ui-client-common-v5.0.0) (2026-12-29)


### ⚠ BREAKING CHANGES

* TypeScript consumers may need to handle null or undefined values in callbacks, subscriptions, filters, and tree lookups, and provide required option values.

### Features

* expose strict nullability in public UI APIs ([132c9e7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/132c9e79824c835b64f0d44960b0a0a9987ae8b1))

## [4.13.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.12.0...ui-client-common-v4.13.0) (2026-12-14)


### Features

* update dependencies to latest ([8034524](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8034524647630a60ac1a638c12795cc3e1dfa8d8))


### Bug Fixes

* fix vite-config factory and support windows during build ([b19e2a5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b19e2a51318f0ebf7c4c93479ecb472b406d8804))
* resolve open sonarcube issues ([6caaeb9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6caaeb9a5a9bc2821d3bc7ddf03a6dfb02211b58))

## [4.12.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.11.0...ui-client-common-v4.12.0) (2026-12-07)


### Features

* add more information to 'Copy developer information to clipboard`' ([6ab716c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6ab716cc5501bc0f206228db82969aa724a4995e))
* move widget menu to own dropdown ([4891516](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4891516fcdb7eb1fbfdfd4dbcbe761518c0d958a))
* re-use data hooks ([56b2089](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/56b20892bedcec615c691fb5a2d77fb8d0dd044d))
* update packages to latest ([dd5b6d6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/dd5b6d6898ddbf373380f34d6a947d029b8d431d))


### Bug Fixes

* increase test coverage and remove dead code brandhes ([#224](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/224)) ([76986cb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/76986cb51306387672a0e19feb0cbe8b82b83fb0))

## [4.11.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.10.1...ui-client-common-v4.11.0) (2026-12-02)


### Features

* update dependencies to latest and fix seqdb peer dependencies ([43ab0b2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/43ab0b2e30c99fc71af3668fac521f5afb80ae15))

## [4.10.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.10.0...ui-client-common-v4.10.1) (2026-12-01)


### Bug Fixes

* fix saveColumnVisualSettingsToStore when dragging columns ([c6096df](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c6096df41506fd9dcdb235d33bbd7e0850ac3fb9))

## [4.10.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.9.0...ui-client-common-v4.10.0) (2026-12-01)


### Features

* add TableTheme that allows setting divider colors ([bebbe81](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bebbe818faef391b974fa6dbdda4bc54f26f2bda))

## [4.9.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.8.0...ui-client-common-v4.9.0) (2026-11-26)


### Features

* add all OMOPDB and SEQDB crud admin pages ([#214](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/214)) ([96e2a90](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/96e2a90106babb27004a3e7dfa6a9336041559c2))
* add alleles admin page ([8801c70](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8801c70eae15fa8f17b44109bf0be657d15ae69c))
* create component tests and fix some production issues ([6d4689e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6d4689ed4fa14ec5a3994599f42aa7ce84e3829d))
* update all dependencies to latest ([82387c2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/82387c293d6859ad5c8b045ce660599a78d14271))

## [4.8.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.7.0...ui-client-common-v4.8.0) (2026-11-17)


### Features

* add download as xls and csv feature to every table ([604062f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/604062fc61c41d293eb6ad28bc1334f78ad224dc))
* include missing data filter support ([#212](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/212)) ([b78b54e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b78b54e05f85045c2a2458abf240d0faed687a50))
* update depencies and use nodejs 26.x ([ce650d3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ce650d33ad178a20b417f051dc36cef25bf7549e))


### Bug Fixes

* fix nonce support in useOsxScrollbarAlwaysVisible ([f7c00fd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f7c00fd89539fa21ecf1477339ddddc3e2062cc5))

## [4.7.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.6.1...ui-client-common-v4.7.0) (2026-11-13)


### Features

* make table column editor more usable ([a108afe](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a108afe860f30bbc383cab10d980e6a2f3b47a52))
* performance updates ([#210](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/210)) ([5ed1107](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5ed1107ef33ab4154595b4f72b193e94403022dc))
* update all dependencies to latest ([d31fdbd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d31fdbd4c7f13acf6c1794ba55f4c89e300c2b8a))
* update dependencies ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))


### Bug Fixes

* fix osx scrollbar behavior ([7915c42](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7915c42d08fed9e82964c154d47443896a9e27bd))
* make colum editor drag handle aligned to the right ([f4b34df](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f4b34dfd2d3f5a0fc912758120f73df340756887))

## [4.6.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.6.0...ui-client-common-v4.6.1) (2026-10-30)


### Bug Fixes

* fix theme ([#207](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/207)) ([7d43386](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7d4338679c3e0e7a7ec581e1098069c973dc7214))

## [4.6.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.5.1...ui-client-common-v4.6.0) (2026-10-27)


### Features

* update dependencies ([6a41e8f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6a41e8f267c3f257e28331badaf0c0b27a9940c4))

## [4.5.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.5.0...ui-client-common-v4.5.1) (2026-10-26)


### Bug Fixes

* add unit tests and optimize implementation ([4f96ee8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4f96ee8e79dd83f706086ebaaf59e293b818f510))
* **di:** use the shared TSyringe container for application setup ([44a8ba5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/44a8ba5b8ed37c31016d429ffd1abfebb4fb7c90))

## [4.5.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.4.2...ui-client-common-v4.5.0) (2026-10-16)


### Features

* refactor di and use of di ([15f54f1](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/15f54f1ba8bbbdbe9407997ae33adce621c75fa4))

## [4.4.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.4.1...ui-client-common-v4.4.2) (2026-10-15)


### Bug Fixes

* fix frozen lockfile issue ([2bd1c94](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2bd1c94b441891b6108cbcf5d27cb724da3a3827))

## [4.4.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.4.0...ui-client-common-v4.4.1) (2026-10-14)


### Bug Fixes

* fix depenendy injection ([#196](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/196)) ([880f20b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/880f20bacd1632be4083d7c7848d088504562a58))

## [4.4.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.3.2...ui-client-common-v4.4.0) (2026-10-14)


### Features

* setup dependency injection ([#194](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/194)) ([1f9140e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1f9140e7c0443f2a9c056af8ff85fa5263351185))


### Bug Fixes

* update eslint-config ([54b1a95](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/54b1a9511836d5d9bccb9175e177410258a1442e))

## [4.3.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.3.1...ui-client-common-v4.3.2) (2026-09-21)


### Bug Fixes

* fix api typings ([749cf9d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/749cf9d51cc3221299c112308745f83d60958576))

## [4.3.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.3.0...ui-client-common-v4.3.1) (2026-09-17)


### Bug Fixes

* fix peer dependencies ([4b5c7e2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4b5c7e258fe6de0c79580fe86c7cbaee3a661b64))

## [4.3.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.2.0...ui-client-common-v4.3.0) (2026-09-17)


### Features

* feature flag upload ([#161](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/161)) ([2c22ac8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2c22ac8b149a842114fc43a707f848075dbe8444))
* update api specs to match gen-epix-api ([b9e25c3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b9e25c33ded4ab072701f603c38012be0c3f3a91))
* upgrade dependencies to latest ([d260568](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d26056823184da0edd5765520b1e40920df8d09b))

## [4.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.1.0...ui-client-common-v4.2.0) (2026-09-11)


### Features

* **ui-core-form:** support content slots and richer field options ([c89b2ba](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c89b2ba98f9980139fac3d015ae7367963e10733))

## [4.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.0.2...ui-client-common-v4.1.0) (2026-09-10)


### Features

* add FoleDropZone ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* add some tree features ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to add download fasta actions ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))
* allow consumers to inject component into dashboard ([0eb4f18](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0eb4f187ae882177519341cb253f117e5c2366dd))


### Bug Fixes

* update filter types across components and services ([263b772](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/263b7720040c3bffe0980542861a5247ab9075eb))
* update filter types across components and services ([8eb4db8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8eb4db8a718a79b978da4f10cf6d6d81ed35ee3e))

## [4.0.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.0.1...ui-client-common-v4.0.2) (2026-09-03)


### Bug Fixes

* fix exports ([a97f608](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a97f6080402d6ae49d6d0a4a3a8274157b85eb3b))

## [4.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v4.0.0...ui-client-common-v4.0.1) (2026-09-03)


### Bug Fixes

* fix build ([d8fc239](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d8fc239c7119fcb8c6a37c320911b4dfef4aff31))

## [4.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v3.2.0...ui-client-common-v4.0.0) (2026-09-03)


### ⚠ BREAKING CHANGES

* rename UI packages and update release configuration

### Features

* rename UI packages and update release configuration ([ac01335](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ac0133582dd9872e5ccc33b1b997fff182a2c861))


### Bug Fixes

* fix dependencies ([d7b5b57](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d7b5b57c31db60adb03c0f43f5b720d062be9a55))

## [3.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v3.1.3...ui-v3.2.0) (2026-09-01)


### Features

* update dependencies ([d84eb74](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d84eb749eb95f385616ca6c0621e88128b15fd0d))

## [3.1.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v3.1.2...ui-v3.1.3) (2026-08-31)


### Bug Fixes

* update package exports once more, fix /types export ([27e1d93](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/27e1d934e856f2164c0c76284226a541ff485b43))

## [3.1.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v3.1.1...ui-v3.1.2) (2026-08-31)


### Bug Fixes

* fix types export ([6373072](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/63730727164f5db5f49ad73ee210525c9e44d75b))

## [3.1.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v3.1.0...ui-v3.1.1) (2026-08-28)


### Bug Fixes

* fix incorrect build ([443cd25](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/443cd254e2cfed5c51bf8a04295027504dac4840))

## [3.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v3.0.1...ui-v3.1.0) (2026-08-28)


### Features

* add esmExternalRequirePlugin ([e26062f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e26062f4180dab04dd46382d75ab4deb013cadda))

## [3.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v3.0.0...ui-v3.0.1) (2026-08-28)


### Bug Fixes

* make react-i18next a peer dependency ([cbd0b86](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/cbd0b8609772783005c75e45dab116a46f4f1826))

## [3.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.10.0...ui-v3.0.0) (2026-08-28)


### ⚠ BREAKING CHANGES

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files.

### Features

* add @gen-epix/ui-core, @gen-epix/ui-core-form, @gen-epix/ui-phylogenetic-tree and change the way packages export files. ([af761ad](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af761ad078081432614bba1c58cc0b7dedc65990))
* implement anonymize user (right to be forgotton) ([a0df919](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a0df9190cf5584c638cf66cf0ee20e7593319b93))

## [2.10.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.9.0...ui-v2.10.0) (2026-07-16)


### Features

* force coordinated package release ([4801965](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4801965482eadf6119651075c4d4adda8633333f))

## [2.9.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.8.0...ui-v2.9.0) (2026-07-16)


### Features

* add own- other organization cases filter to find similar cases ([49c7436](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/49c7436a28b02389fa51541f13b97ecbd9f310f7))
* add search box in dashboard ([28c7dd5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/28c7dd58e38daad68a54c845d108c0e4acbcbe6b))
* histogram widget ([#156](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/156)) ([459f45f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/459f45fc07499e591281558313db2a558372d987))

## [2.8.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.7.0...ui-v2.8.0) (2026-07-03)


### Features

* update dependencies ([410ec9f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/410ec9f1243ba7dd329a82183eafc787c828b52a))

## [2.7.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.6.3...ui-v2.7.0) (2026-07-02)


### Features

* rename all managers to services ([98b087f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/98b087f031b70a92e0011f0428c442901e9be68a))

## [2.6.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.6.2...ui-v2.6.3) (2026-07-01)


### Bug Fixes

* allo config.consentDialog to be undefined ([d2366b4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d2366b422f9304a6ec4ba320b883cb3187504ef9))

## [2.6.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.6.1...ui-v2.6.2) (2026-07-01)


### Bug Fixes

* prevent demo theme from unnecessary creation in demo config ([c713406](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c713406161567a13ee71467842ebc091d337e102))

## [2.6.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.6.0...ui-v2.6.1) (2026-07-01)


### Bug Fixes

* fix build (after closing dts bug) ([eeee812](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/eeee812b5c021383ad9fd304d59c9478700bc01d))

## [2.6.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.5.0...ui-v2.6.0) (2026-07-01)


### Features

* flexible dashboard ([#148](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/148)) ([5ec990c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5ec990c5c851536376aaa542755e279a6f5cb69d))
* remove bugs from upload ([#147](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/147)) ([fac16a8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fac16a89a08dbfc8144ff3b5aaa33574ac6ceebc))

## [2.5.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.4.2...ui-v2.5.0) (2026-06-22)


### Features

* add add-to-event button directly in linelist ([37ce9eb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/37ce9eb2e1a307ca7337ec04f779081717c688a9))
* add copy version information to clipboard button ([4b8d758](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4b8d7584c1e83625f607eb2dff56a1b2af2de0fb))
* add select all to auto complete ([24133e5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/24133e525269e69875ce844db09e8ede61cbaa51))
* add singular item name to crud page items ([b2da758](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b2da758ecc770bd07b2ceb71ba183be1ee473afe))
* allow filtering on selecting cases through legend ([af1cf56](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af1cf56747cef89f5dd31303b4c23bff9b83f854))
* implement clone button to items on the admin pages ([33358eb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/33358eb020a94f1044522a44855acfc4125cd33d))
* update all dependencies to latest, fix all tests, add null pagination ([7d99f59](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7d99f599eb40a42d38b6bf7d5439c46ce0925cac))


### Bug Fixes

* add @microsoft/api-extractor as dependency ([26f2a2e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/26f2a2ee48b4e40318cc1e2ecdca295ce2770285))
* disable backdrop for menu's and implement custom click away ([2bf060f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2bf060f13a0dcf0d165832a72947ab3c65f9bde3))
* fix publish config in api-* packages and fix bug in unplug-dts path calculation ([27c21af](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/27c21af720e64633d912ebafae8a346785012316))
* fix test runner and update tests ([87c0c17](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/87c0c17dd8ff808fe2d549d56f2ad65d96b5d8c3))
* remove ROLE_ prefix in user invitations ([8bfc909](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8bfc909eaca138f9ee0520cc1e18fcb5aa862d99))
* update dependencies react-hook-form and uuid ([e73eadc](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e73eadc5eebacce2f5335b5a378ace2d735308a7))

## [2.4.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.4.1...ui-v2.4.2) (2026-06-12)


### Bug Fixes

* correctly set peer dependencies ([5745966](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5745966003e6bca7ec1599a0a0979efc2c6c3b82))

## [2.4.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.4.0...ui-v2.4.1) (2026-06-12)


### Bug Fixes

* upgrade all dependencies to latest ([b1e01aa](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b1e01aa0fc369405a620a38a964690d121e695b7))

## [2.4.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.3.0...ui-v2.4.0) (2026-06-12)


### Features

* add info-message to form elements ([775cbe4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/775cbe4d3aa572d4ec0ffc556623b51ef7584a64))
* allow selecting multimpe rows by holding shift-key ([a84d6ea](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a84d6ea7a2fedcd5a940be590d980bd76d67370e))
* implement frozen left- and right table columns ([#138](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/138)) ([2ab2912](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2ab2912ba361fc896df3d89ca936705b0d101a4a))
* update to latest API ([c3a06a4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c3a06a4f438506b54cc45783c7d4c1acbfc2fb76))
* use case upload logic to update individual and bulk cases from line list ([#140](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/140)) ([03cf612](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/03cf61272ad7224b1485d21158d9be0f969edd30))

## [2.3.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.2.4...ui-v2.3.0) (2026-05-20)


### Features

* condensed table / linelist ([#136](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/136)) ([d0fcdab](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d0fcdaba622ea0aac9b7241d5b637699bb02c51b))


### Bug Fixes

* re-fix rendering tree when all leaves have 0 distance ([ee2be7c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ee2be7cc6d1f938ca3c678b7e6a17996b9a19488))

## [2.2.4](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.2.3...ui-v2.2.4) (2026-05-14)


### Bug Fixes

* force release ([72e5083](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/72e5083b620e2f11dddfea5d9147f0fc52d511df))

## [2.2.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.2.2...ui-v2.2.3) (2026-05-14)


### Bug Fixes

* broaden the semver range for workspace dependencies ([4ddbac5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4ddbac55a35865cefabff8e0e8cad78a1d0aed39))

## [2.2.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.2.1...ui-v2.2.2) (2026-05-14)


### Bug Fixes

* fix publish config ([7ec047f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7ec047f6a967ec87765de60ac4d8bbf3eefcffda))

## [2.2.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.2.0...ui-v2.2.1) (2026-05-14)


### Bug Fixes

* fix peer dependencies ([ae4d888](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ae4d8885c4ae8a2282d6cfa93885e2a62538dc95))

## [2.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.1.1...ui-v2.2.0) (2026-05-14)


### Features

* move dependencies to peer dependencies ([d91409c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d91409cd21ce6653f8f027f49246a67324ff233b))

## [2.1.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.1.0...ui-v2.1.1) (2026-05-12)


### Bug Fixes

* fix build ([72b206b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/72b206b10f090015892c684140ce6bef835b94ee))
* fix build ([d6fbb5a](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d6fbb5ae88510e7a40aa61fbf93201c9295cbe55))

## [2.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.0.1...ui-v2.1.0) (2026-05-12)


### Features

* update dependencies, update api ([718d298](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/718d298416b0af7e46840964434d491ac947229e))


### Bug Fixes

* fix typing issues ([7e895f0](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7e895f07ea8f7331e3b653a8d4a914735d9743ad))

## [2.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v2.0.0...ui-v2.0.1) (2026-05-11)


### Bug Fixes

* fix typing exports ([e90d3e6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e90d3e69de59bb8db44dc80d9f2352c0a1881d85))

## [2.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.26.2...ui-v2.0.0) (2026-05-11)


### Miscellaneous Chores

* force release-please 2.0.0 ([67492fb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/67492fb1eefc7c4e2f64b5247c03cc82df921a82))

## [1.26.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.26.1...ui-v1.26.2) (2026-05-11)


### Bug Fixes

* fix build ([9d91efd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9d91efdf417efae0bbca87f2f15fa8703fb6221f))

## [1.26.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.26.0...ui-v1.26.1) (2026-05-11)


### Bug Fixes

* fix build ([eda2af3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/eda2af31ef2c3bf0fb5857113f2fa6923db8a758))

## [1.26.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.25.0...ui-v1.26.0) (2026-05-11)


### Features

* split and add frontends ([#120](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/120)) ([ca14f73](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ca14f735841f5e738d5310bc2a7def3945460b28))

## [1.25.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.24.0...ui-v1.25.0) (2026-04-16)


### Features

* add multi backend support ([#117](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/117)) ([56736ca](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/56736ca6431c8d0cd60947a786de5c576517e34a))

## [1.24.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.23.0...ui-v1.24.0) (2026-04-14)


### Features

* refactor packages ([#114](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/114)) ([644d330](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/644d330b9b5071221851acf27c7eff6260d9c197))

## [1.23.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.22.0...ui-v1.23.0) (2026-04-13)


### Features

* add integration test framework and add PhylogeneticTreeComponent canvas test ([6433db2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6433db2f9c49dde84d7309cb31fc0a9f6dfe83d2))
* split packages ([#112](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/112)) ([0d9657f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0d9657fe238c0ce46ca33f43040ce1f81dec0298))


### Bug Fixes

* fix upload button height ([0384ea9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0384ea9d679693349762ba4d8c1cef7d54fc1009))
* remove demo-config ([3d4113b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/3d4113ba50b66bf22d6aaa17f321df55d0cded7e))

## [1.22.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.21.2...ui-v1.22.0) (2026-04-13)


### Features

* update data collection visualization page ([73816ee](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/73816ee204092a989b783b19aaef75b2307bb81f))
* upgrade (9.x) mui and eslint (10.x) ([d8de2cd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d8de2cd4a5fa9b3bbb95629ea5c10d552884ff38))


### Bug Fixes

* fix map aspect scale calculation ([fc4b6b2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fc4b6b269122e7ead79e1c13464650d08fd76b78))
* show users own role list of roles in users admin page form ([a3e2bd1](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a3e2bd1b71cd7816aa2c579d1151f2b54e24a124))
* use hardcoded scale for map widget (to be fixed later) ([7126151](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7126151298f14c345eae8c0c08769dee15295f86))

## [1.21.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.21.1...ui-v1.21.2) (2026-04-07)


### Bug Fixes

* fix cache invalidation after submitting case set form ([632f0ed](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/632f0ede726ab4d7a8a744e2dc530d91523f6648))
* fix dialog title translation ([542adbd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/542adbd617a31b009f9799610826e776ce646354))
* load map aspectScale from shape ([dc71fad](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/dc71fad028b88780166221844ea8f1a0506c7eb9))
* move query client retry and retry delay to config ([6e1cb49](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6e1cb49e8167688a714c9ffac91d7005ff7c41c9))
* remove empty strings from content during upload ([f3e7ae0](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f3e7ae05052a50f70110a5f390347293ffc48b67))

## [1.21.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.21.0...ui-v1.21.1) (2026-04-07)


### Bug Fixes

* update peer dependencies to latest ([3644512](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/3644512e182154d5c54a5400cf42d55d7d85b5d6))

## [1.21.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.20.0...ui-v1.21.0) (2026-04-07)


### Features

* update dependencies to latest ([75b0519](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/75b05190489c40eecdc3d9b3016137be273da07c))

## [1.20.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.19.0...ui-v1.20.0) (2026-04-07)


### Features

* update dependencies to latest ([f1d09c6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f1d09c64bfdd6272285fb3360512ca9a6c78fad1))


### Bug Fixes

* fix add cases to existing event when current case set is not given ([ae0d9e5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ae0d9e536a4ec49046284b171778b5471536ead7))
* fix TableUtil.getColumnIdsWithData include columns that has data for SOME rows instead of EVERY row ([197886c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/197886c3db53883df95075a21750c35c9b31d334))
* when removing case from case set it should only be removed from given case set, not all case sets ([201c85d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/201c85d881c30ea44a00c26b664fa568718cc792))

## [1.19.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.18.1...ui-v1.19.0) (2026-04-07)


### Features

* EventsPage show case_set_date ([a407110](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a4071103f05d22d8373aac6c5b6fa0ef2ec8d8d7))
* snap tree leafs to line list ([#105](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/105)) ([f9b2631](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f9b26313687334f2bff0e0638b5f844034cade38))


### Bug Fixes

* CaseTypeAdminPage should use intermediate update item ([fd152fd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fd152fd9b251a5a49fba79e0c74191f7cafaabb1))
* fix NumberField - emit only numbers ([fd152fd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fd152fd9b251a5a49fba79e0c74191f7cafaabb1))
* fix sorting of options, use rank where available. ([434340c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/434340cd868fe0f228be354e586e0974a5eb176d))
* make description mandatory during event creation ([1a9caa7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1a9caa730a5927155342c5ca39b33e61c418f066))
* re-use of schema definitions for common fields ([fd152fd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fd152fd9b251a5a49fba79e0c74191f7cafaabb1))
* use case_set_date instead of created_at ([db27b6c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/db27b6cb8b1776e9b8fd459864f9f9dd73369c5e))

## [1.18.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.18.0...ui-v1.18.1) (2026-03-30)


### Bug Fixes

* add case set cateogry admin page (typos) ([1f95583](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1f955832a61e52e73d09858d97da2e9d6b040ce8))

## [1.18.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.17.0...ui-v1.18.0) (2026-03-30)


### Features

* add case set cateogry admin page ([abfb369](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/abfb3691a6a3989d5603eb10ea21496163e2f505))

## [1.17.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.16.2...ui-v1.17.0) (2026-03-30)


### Features

* update to latest API ([b2f8f4e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b2f8f4e4dbd35c5a3f7182f790f6af2e37fe4cbf))
* update to latest API ([65dd3e2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/65dd3e20653dc528fc315f93bdabd63e4deced05))
* update to latest backend API ([a03853d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a03853df3157f5eae83c66bc21393b4ebd9b2930))


### Bug Fixes

* fix empty cases and empty events page, create LoadableUtil to handle loadables better ([e3c5780](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e3c578001ee105f3db05b012c4a1d5a96c6e76f0))
* use Omit instead of Pick where possible ([b2f8f4e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b2f8f4e4dbd35c5a3f7182f790f6af2e37fe4cbf))

## [1.16.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.16.1...ui-v1.16.2) (2026-03-26)


### Bug Fixes

* update repository url in client-theme ([1922c6b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1922c6bfd78960cb30e9b01faac20d9539337d18))

## [1.16.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.16.0...ui-v1.16.1) (2026-03-26)


### Bug Fixes

* remove pnpm catalog to facalitate file protocol ([82c6183](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/82c6183a6067471117f6c809b60e8b16dd5484ee))

## [1.16.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.15.2...ui-v1.16.0) (2026-03-26)


### Features

* add description to user invitation- and user amdin page ([a52c67e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a52c67ee191e874cbb122dfac515265ac194e2f3))


### Bug Fixes

* update to latest api ([bea7964](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bea79644b791c961d668a85dadcc883f6d72c330))

## [1.15.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.15.1...ui-v1.15.2) (2026-03-25)


### Bug Fixes

* publish all files in the dist folder ([bdc4fa6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bdc4fa624ba9a599e41a3b3cf445eb9c02480e04))

## [1.15.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.15.0...ui-v1.15.1) (2026-03-25)


### Bug Fixes

* fix publish config ([f3008a1](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f3008a18641762c4c44631e4f9f8d32a9080d188))

## [1.15.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/ui-client-common-v1.14.5...ui-v1.15.0) (2026-03-25)


### Features

* create mono repo ([35a7e75](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/35a7e75f6b5569d4d3da622a50655e330f0a4f00))

## [1.14.5](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.14.4...v1.14.5) (2026-03-23)


### Bug Fixes

* fix build again ([d03aae9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d03aae9002e7628d74cf4c080f5a947c20c56b4a))

## [1.14.4](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.14.3...v1.14.4) (2026-03-23)


### Bug Fixes

* fix build ([b4f0554](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b4f0554d054ca9b59932d9e8cc300c76441bc5d0))

## [1.14.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.14.2...v1.14.3) (2026-03-23)


### Bug Fixes

* build with esmExternalRequirePlugin ([882192b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/882192b401da993a3aa51d0a436128ec63fa60f3))

## [1.14.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.14.1...v1.14.2) (2026-03-23)


### Bug Fixes

* fix locale copying ([11c2ec8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/11c2ec8cf4e58627b2ce3e1f958a2f0b15d0efb2))
* fix typings in dist ([11c2ec8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/11c2ec8cf4e58627b2ce3e1f958a2f0b15d0efb2))

## [1.14.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.14.0...v1.14.1) (2026-03-23)


### Bug Fixes

* fix typescript compiler config ([ec5cec8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ec5cec81f9fd712e08b2273cb99ce1d1a5bb7f42))

## [1.14.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.13.0...v1.14.0) (2026-03-23)


### Features

* add SEQDB_MAX_STORED_DISTANCE_FALLBACK to config and implementation ([9b1444a](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9b1444a5072da0ff55d7fec4d6ff685962c17db1))
* add tree tree tests and setup integration tests ([134be4a](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/134be4a9c78071b9f751e35c1f1570f5f1c74919))
* consume invitation by bearer token and make key optional in user invitation ([08315be](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/08315be81548255d283f85c42217b24f09ccacec))
* feature flags ([f1e2b11](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f1e2b11e8d8c4c89d0560923af5e5964e833b247))
* find similar cases ([#80](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/80)) ([69e97aa](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/69e97aac3d856550949f2db151d849b87ce4aa54))
* improve statification colors and ordering ([54e2460](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/54e2460732a7167f7033bf9a20e2e1165796fcbc))
* improve the way translations change ([a15a202](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a15a20286cf124d1a0111d2fc379e67cdd94ed3a))
* improve translations ([#82](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/82)) ([1c99b8b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1c99b8b428f8400a112f0a586ac9c11e005108bf))
* number slider ([#83](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/83)) ([be01cd3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/be01cd3689afa64f9b17bfdc5f044d5456f8da42))
* rename col and dim ([#81](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/81)) ([63b7346](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/63b73461962be1fa999f89569ba527299d5c6141))
* update to latest API ([119a89b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/119a89b362cca6b301bd4b767967597c70841cbb))


### Bug Fixes

* apply number transformation in forms ([b293b08](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b293b086bf4116daff52ed22b13ea91280a9703d))
* change feature flags loading error handling ([119a89b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/119a89b362cca6b301bd4b767967597c70841cbb))
* crudpage context menu in table row missing fix ([6603da5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6603da56509f04b0ad9698e78f810e9529cddec2))
* dependency cycle ([be01cd3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/be01cd3689afa64f9b17bfdc5f044d5456f8da42))
* fix accessibility of the table header dividers ([99e90e2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/99e90e2dfc6d6f86486a7abb7440c10ff5f53bbe))
* fix accessibility of the table header dividers ([8bdcaed](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8bdcaed6b022ac1a8c81b3a4b7124b36fdd42daf))
* fix action bar nav id to improve accessibility ([34aa3f9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/34aa3f9d92c026953a5e6d63d8840f5907281c9b))
* fix circular dependency through WidgetHeaderIconButton ([3c2949a](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/3c2949a9ab108e6bbf3a41850da634025ddbd46d))
* fix duplicate identity providers not available message ([3748b6d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/3748b6d42bf9c978f1bbcaf1b150d04cb101653d))
* fix EpiContactDetailsDialog to use latest API ([9231e8a](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9231e8a0cda365872eb1b4971ec5e141f23fa206))
* fix guide lines and scale not rendering in tree ([bcac280](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bcac280d7c54af97d8eb108214568ca68bfb887d))
* fix line list rendering cycle ([4bc5450](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4bc5450b4701570b02e539450958755a0a1c283c))
* fix number field rendering ([a4b230d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a4b230d96cd6bac5cbb8dc352266a63af5f9d79c))
* fix preventing dragging table column when not supposed to be dragged ([4231aab](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4231aabee8e2ba0678d499e283865bc89fc74038))
* fix table filter z-index ([c06773f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c06773f3609c6b43e2ada327d01e2991a16dfa35))
* improve spinner accessibility ([5189b3a](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5189b3ae7b5a90ec7cba25f0d421c66babd841b4))
* license information spacing ([be01cd3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/be01cd3689afa64f9b17bfdc5f044d5456f8da42))
* move EpiCustomTabPanel to separate component ([f324b84](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f324b8497456fc666a9445a4a21a18c7d7f2ae26))
* response rejected handling when temporaryToken is active ([b293b08](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b293b086bf4116daff52ed22b13ea91280a9703d))
* show footer as full width ([b293b08](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b293b086bf4116daff52ed22b13ea91280a9703d))

## [1.13.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.12.0...v1.13.0) (2026-02-23)


### Features

* further improve accessibility ([7266e6b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7266e6b1c781ba36d22c0e28e089f064fd670d7b))
* i18n ([#77](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/77)) ([1bb6fce](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1bb6fce689810fe8898ff84393ea60e2fcdf0f35))
* improve FileSelector accessibility ([af7f842](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af7f842d868ee0063ec8b74a9e4cda55ccb39587))
* improve table performance ([#78](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/78)) ([e38137e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e38137efd8935600068f9704eb51f377d9006dfa))
* update api ([699d8c8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/699d8c8664b87cfc34ff835a18fcf82337c4336f))


### Bug Fixes

* add case_type_id to request when downloading fasta ([7708da5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7708da582c8dd9419df49196cb847a47a8345374))
* disable organisation switcher ([5562598](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/55625988d4e30d017ca8303e44deeec75022e03c))
* fix re-rendering of users admin page on users error. ([f241b6c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f241b6c1052499785ad5da4cd47c3aeaef3b37f0))
* fix typo in enablePageEvents ([717ea1c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/717ea1c84265baf9aabceab69a8839a25b73dd95))
* fix upload progress indicator ([70c8d66](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/70c8d661be60943f1105b13bdb7b97b38816d6b5))
* fix user feedback dialog default form state ([4649d6b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4649d6be10c97cf70d0c979826f583aebb3717b1))
* make effective rights tester more robust ([f4e0ecf](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f4e0ecfa5b5193922063fe0ae8a4e598f87f3941))
* stop logging request headers ([f241b6c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f241b6c1052499785ad5da4cd47c3aeaef3b37f0))
* update api interface ([fe7e574](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fe7e57480f41dd664f746a9f903d55d6a71cf9ee))
* upgrade react-resizable-panels ([bc26153](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bc26153e0b77d64227948f376c0b0a41353bb389))
* when uploading with case id's, the case id's must be valid UUID's ([35d70fd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/35d70fdf74146e074780955173dac408bd44d59b))

## [1.12.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.11.0...v1.12.0) (2026-01-29)


### Features

* update peer dependencies ([859fb89](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/859fb89dd4cdab0d04016aa4ace82e81a0336199))

## [1.11.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.10.2...v1.11.0) (2026-01-29)


### Features

* update dependencies ([c89fb40](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c89fb40ebba8b7955b7a7072843a3ec635f25577))

## [1.10.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.10.1...v1.10.2) (2026-01-29)


### Bug Fixes

* fix npm authentication ([7d446d5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7d446d5114fc6f81b7dfbcf1b90eed3793c1737f))

## [1.10.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.10.0...v1.10.1) (2026-01-29)


### Bug Fixes

* fix npm authentication ([e97132e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e97132ef32db1db4ded945acfa18e1718b3bd4f6))

## [1.10.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.9.2...v1.10.0) (2026-01-29)


### Features

* add AfterIdentityProviderSelection and AfterLoginElement to config ([8084893](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8084893d2db4497902d1769d1537b25176f207e9))
* add aria labels to reset buttons ([f0a40e2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f0a40e23fa63ebeea9f78e42a3179a757416b16e))
* add case type dim and refactor everywhere accordingly ([129fabc](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/129fabc60555defbfea29076a2a8d279aab173dc))
* add excel template download action to cases page ([4e373c0](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4e373c0a8797a26c2561b02de5622144f905ccf9))
* allow all users to see their own api permissions ([cb0e786](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/cb0e78605d160e91298b795a910c30dcb910bdb0))
* allow user to dismiss the maximum results exceed message in the dashboard ([052db46](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/052db4690968e61a7ab56bd2a7500527fada9998))
* apply new uploading structure ([#69](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/69)) ([fa9724e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fa9724e1bf18c73c1f257fe188c8a757863d52af))
* better upload error feedback ([#70](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/70)) ([6cf325c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6cf325c63071a3d25399c7e57778ec8451fede27))
* expand case type admin page with new attributes ([e093c76](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e093c768e218f80b97b8d3ce2a819d8af1143eed))
* implement completeCaseType.create_max_n_cases ([9f66ecf](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9f66ecf709332ac412838df73f4b5da024bd067a))
* implement completeCaseType.delete_max_n_cases ([786447b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/786447bc9121ebff38abec6dd4d61bae845c7dcf))
* implement completeCaseType.read_max_n_cases, add maximum results exceeded message ([ca9bf60](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ca9bf6006ac39047b05b436cfee05721d9b9b3f8))
* implement completeCaseType.read_max_tree_size ([0030705](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/00307053e6babf58034a6ba5f1c954897af99f9a))
* improve accessibility ([#66](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/66)) ([fb7f8c9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fb7f8c90b3f281c12f91bbcfb62f973d2cc26aa7))
* improve delete confirmation dialog ([4ec503d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4ec503d5db2db797e39ebd48bf0eb622ae86518b))
* improve delete confirmation for all crud pages ([aab2e2d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/aab2e2d63416c1a51298ec5c76090fbda294432e))
* improve forms ([#65](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/65)) ([7e01c90](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7e01c9063291ffa17d1f6599cac90e9525556d16))
* re-enable home page trends with optimized query ([18fdad1](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/18fdad16cfe38c3fd62e51e04954df426ec2af75))
* selectable rows in a table can be disabled - implement disabled state for upload validation when row has errors ([009bb1f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/009bb1fcb17bd6ad20a23e7048fa666490e5da7f))
* update dependencies ([0729d0d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0729d0d4f981e43fdb5ea012c4ea133120012655))
* update to latest api - improve case stat performance ([daef8b4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/daef8b4d5618f216dfd790edc0557e17e109aed7))
* update user menu styling and ordering ([3383520](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/3383520b2c26ac84002beafc6ff1a93155d4980a))
* use useQueryMemo instead of useQuery ([18fdad1](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/18fdad16cfe38c3fd62e51e04954df426ec2af75))
* user effective rights tester ([#71](https://github.com/RIVM-bioinformatics/gen-epix-ui/issues/71)) ([b2bcbcf](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b2bcbcf3ee0e4317e7a46dc36e9ad488a20511e1))


### Bug Fixes

* add outage date formatting and filtering ([ee21447](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ee21447d7248278ee16bac3df354d4166286749d))
* column.isDisabled is not a function ([605c2bc](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/605c2bcac7b01d631439f24e6ed2a52d2d189ead))
* disable the home page trends ([1a698d3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1a698d32047d199521db61e262e9284861df25da))
* fix aria-label vertical resize handle ([9af0ab6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9af0ab6ee1f4ed35b0a3a5eccc0b2b712e144333))
* fix CASE_IDS_BY_QUERY cache invalidation ([2b3b895](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2b3b8959146bb7c2b10b59c5eaa88b71ac46913d))
* fix more forms ([c47ec3f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c47ec3f18a530093daab4e4772fc9846d5f9995d))
* fix runtime error caseSet.id in EpiDashboard ([1dc0372](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1dc0372f8966d87b274bf90c9ecba49a6b643b15))
* fix the select all checkbox so it takes disabled rows into condideration ([a6be018](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a6be018a09e44556fd44532c013715223c5964e2))
* fix user feedback dialog form ([a85d87a](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a85d87a3c874184ad61f67b738b11577fdf47f3f))
* hide save button and form when user has insufficient rights to create an event ([d3ecbb6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d3ecbb61e56ba8bc99c8cc6b14b32f870aa447c0))
* make selected sample column the first column in sequence mapping ([f9070d6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f9070d63115471074117e462aab53b91cdcf97cf))
* remove description column from table in admin pages ([e093c76](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e093c768e218f80b97b8d3ce2a819d8af1143eed))
* show cases even if max number of results has been exceeded ([220f9af](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/220f9af3cade1a7ec60e3d46e28a98c1991e89bc))
* swap n_cases with n_own_cases on events page ([9f18b6c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9f18b6cdc0027a4a13c728c22852e2d1d021acc8))
* the Maximum results exceeded message ([203bbf7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/203bbf7740b9e2d62c676f2e69cb45093bbb999e))

## [1.9.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.9.1...v1.9.2) (2025-11-28)


### Bug Fixes

* make file_content in request body of type string instead of bytes ([676ed9d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/676ed9dd998b6daf2e290acbec8cd93160ff9bbd))

## [1.9.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.9.0...v1.9.1) (2025-11-28)


### Bug Fixes

* use updateUser endpoint and fix role options in user edit form ([f46eb7d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f46eb7db98e97d92d57e6c6d475d9f4506189d01))

## [1.9.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.8.7...v1.9.0) (2025-11-28)


### Features

* disable all form fields if user is not allowed to edit item ([82ed9c3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/82ed9c34d46f72f43e6eacbb9b941fc3009873c8))


### Bug Fixes

* fix Your organization’s admins text ([b7e9bee](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b7e9beeea62a6305fd6853f0ea2f3591ab7bc172))
* remove DataCollectionVisualizationPage ([e995050](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e995050f435aec09abf0ae1ff9de3e9a544e0585))
* update immer to fix "Cannot assign to read only property" ([5fc1fa9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5fc1fa902f67838f79ff063dd8ca1c785d5067bb))
* use key instead of email property to populate email field for user invitations ([9d5a01d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9d5a01d9d439c8f3e81bab95a600611b0171a2e8))

## [1.8.7](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.8.6...v1.8.7) (2025-11-27)


### Bug Fixes

* fix dependency cycle ([0059da8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0059da854052cfe1c4855ffae4073d6e6562cc9e))
* force typescript version ([4221781](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4221781f9f64f5ad6b472f81494c10ab4357dc15))

## [1.8.6](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.8.5...v1.8.6) (2025-11-26)


### Bug Fixes

* set all peer dependencies as external in rollup build boptrions ([79e38a8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/79e38a8262a3195c7ad5e2e329d5f62b9f95627d))

## [1.8.5](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.8.4...v1.8.5) (2025-11-25)


### Bug Fixes

* move emotion cache to manager ([52742ec](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/52742ecde5c1ab7df7ede88d268875ee07a048d3))

## [1.8.4](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.8.3...v1.8.4) (2025-11-25)


### Bug Fixes

* fix style rendering ([4ba4419](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4ba44194487e0404541f4d22e3a4044275547e14))

## [1.8.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.8.2...v1.8.3) (2025-11-25)


### Bug Fixes

* remove peer dependencies from dependencies ([1ad5ece](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1ad5eceb776ffcfe680bba1e94aab961af16ad72))

## [1.8.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.8.1...v1.8.2) (2025-11-25)


### Bug Fixes

* fix dependencies ([d7b5b57](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d7b5b57c31db60adb03c0f43f5b720d062be9a55))
* list [@mui](https://github.com/mui) dependencies as peer dependencies ([0830e47](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0830e47f4e8be56cae5e3e8092e56c6828b61b53))

## [1.8.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.8.0...v1.8.1) (2025-11-25)


### Bug Fixes

* fix peer depencencies ([74159a9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/74159a9a9a9130a66e0b5b284cd7ae30811e4828))
* fix peer depencencies ([9443ef5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9443ef5451d689bd4d75b4f0e196074ecaffbfe4))

## [1.8.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.7.0...v1.8.0) (2025-11-25)


### Features

* pause inactivity notification when user is uploading ([d753002](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d753002b2a081b01b1049af441d08d904d02625b))
* update all dependencies to latest ([a400f8e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a400f8e2f8eec3468e37df53673e721c9310b765))


### Bug Fixes

* fix filter sidebar vor epi dashboard ([c2ad3da](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c2ad3da13a304dead93afcc317ba21b688d32b5b))

## [1.7.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.6.0...v1.7.0) (2025-11-20)


### Features

* add 409 response code error message ([5c081a2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5c081a224ce1d37d02e2ea1ae5c04e043f046b0b))
* add concept sets admin page ([766d944](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/766d9449920b2956d2c793ee2b36ae6a638097c5))
* add concept- and region relation management pages ([e0b0dec](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e0b0dec63a8ed28d996811a4c6cfeee2e1911355))
* add dialog title to all crud create dialogs ([a18baed](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a18baedec7013ec7ec6c6cc63f53e69e991142a5))
* add generic error handling to delete mutation ([e033694](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e03369499d90af75034b218b36b04abd42943381))
* add issue column in upload validation table and show issues in tooltip per cell ([cf91222](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/cf91222779e7d269ade24b351353db88bd8affd9))
* add privacy notice for RTE elements ([b21df3d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b21df3df0e5e40601ae91b71bb9be00790291e2c))
* add site- and contact management pages ([56e14c7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/56e14c7816e4f9e80ba21d62481996368f52709a))
* at nonce support for emotion ([ef6aa6e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ef6aa6ea15821b6264a33d974be641b97c42561c))
* change navlink name ([af1d2fe](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af1d2fefb461c866580b7b4dc8f17c78175ad4de))
* change navlink name ([b4310f5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b4310f5cad490aae5e5d49b3b493424807812af6))
* check for correct rights to upload ([9161830](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9161830b0747cae3054b34c5fb8321d8aebc24eb))
* check identity providers availability before logging in and restyle login and logout pages ([952ddb5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/952ddb5ec7ccbab6c8ec308b834595276441485c))
* checkbox to check/uncheck a sub-group of columns ([8b1b627](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8b1b62744fedcd397d9af158a92545b0bf342f8f))
* create (more) user friendly message when backend is unavailable ([ab1abea](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ab1abea51b6132a1d5b76982d704070826536081))
* create upload sequences file mapping logic ([da71bd4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/da71bd4f80018f324cdc3ce932e1f1c6bdeac5b5))
* download fasta using multi part form having token in request body ([79f6ca8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/79f6ca851f886fb8dacc2922c15b683d26ea6884))
* enhance rendering of issue cells (use strikethrough original value) ([6def59e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6def59e73bd4680aabadd95160b4f32dd0cc1f45))
* hide columns in upload validation result if all values are derived ([5693f14](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5693f1462a0665b515fc6b0d79c26e58952ec09e))
* if there is only one identity provider, use it automatically to log in ([1cfb3e3](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1cfb3e35514631674933eaca4780ee32372e528a))
* implement user invite constraints from backend ([61526e5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/61526e55399f9cad4abe79fe6e77c0f367f23fa6))
* make regions and region-set-shapes a sub-page of region-sets ([3cdfabf](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/3cdfabf2214d8f83c89e539dfe008038d7838d70))
* move download menus to single download in the sidebar ([7f43f27](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7f43f27d1a926732e6a77c2baa8b6511835f893b))
* refactor upload with store ([026bab6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/026bab65ae53749534862697019ae52e90a02328))
* roles as strings ([e67963e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e67963ef1267f1c99cd7ab4fa1e2b99b0c6788e0))
* show columns from file instead of system during file upload mapping ([6a70155](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6a7015525f1b3a67caee08ecbfb89a55c80ad7ea))
* show upload data preview in map columns step ([6014ffa](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6014ffa8de2b610bbf8cd98180837cabf43fd157))
* update api ([dffc1b7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/dffc1b7cd39ba856dff7fd7ff11104baffa5ad95))
* update api - fix upload ([e52dede](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e52dede68b332392c221f2bd6faa65bde309d117))
* update initial visible columns in line list ([f865f01](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f865f015c4e11aeb8594835cb6e042bae80ccd7c))
* update to latest API ([5dc2dcd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5dc2dcd0fe26f72a0afb71b78973743f24e16a6f))
* upload (part 1) ([ed21465](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ed214659c3bea683c9a11ac0db6b729b37970bb9))
* upload (work in progress) ([fbee738](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fbee738fc15f13448c5fd0b8fbee46e0f2de589a))
* upload (work in progress) ([06a70bd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/06a70bd1d2007bf0697028e3e64dd9e69d0a91b7))
* upload sequences ([85dfa94](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/85dfa9454b9c01b772fa7236d0b16e2078e6a81e))
* upload sequences ([e97a987](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e97a98725bc6f2060f034f8bbf34834a702f2cf6))
* use new 'invite_user' endpoint ([8bb154e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8bb154ec5660ba0a43c0daf790ef43b292f6dcc5))
* use write-excel-file in favour of exceljs ([b01c7ce](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b01c7ce198ae7f9db1c0e139bef7e1beec5f2749))


### Bug Fixes

* add CreateCasesCommand to required permission for upload ([ff646c4](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ff646c4e39f710417d7267c0ce644095fea1251e))
* add nonce support for react-resizable-panels ([63012e8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/63012e8a4ac655af8f59709f3d3a10ac6f059d95))
* add nullish coalescing in upload select file ([8813fdf](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8813fdf2217bd2a860212549b86f23c466f74008))
* allow downloading tree canvas even when unlinked ([cf804e0](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/cf804e0f71d8f136c56ed8b6d27ddd9169923fae))
* don't allow a string of empty space characters during validation of forms ([fd9c3a2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fd9c3a27f714190a3ba5a911d380b3954ebd4964))
* don't set censor if value is undefined ([6237b19](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6237b19545ff8211c893e5297d26ee4e932438c5))
* filter mapped columns during column mapping ([9b89d0e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9b89d0e906114525e237b64e7cc58eab27ff3040))
* fix 404 error notification message ([7f3f5c7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7f3f5c753a7e81381e50d030ef1147a2a19c2739))
* fix basurl for fasta download ([a68ffac](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a68ffacc060b23217e32cbf424b9ee4a554b31c0))
* fix column dragging in tables ([ced5099](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ced5099d770cd9955587ea58f1792593ec12936f))
* fix date range picker now that MUI has fixed their date-picker bugs ([cdece6b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/cdece6bd8a87f90df8fb9815618141b32a2043db))
* fix error handling in home page trends ([22f4964](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/22f4964e83376e82bac9cc8dece407c2a5a9291d))
* fix inactivity timeout causing chrome to crash ([ce2d833](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ce2d83334fdad544f6a42caef96edc10e8170b79))
* fix incidence map download labels ([6f4ebae](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6f4ebae9ae6007e84cb339de641b941257b368c5))
* fix logout behavior in generic error message ([cda73f8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/cda73f8fffa6996e3b25201e35083ff14c1f62c3))
* fix number columns ([c17a003](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c17a003586a8ed04b0ac784753728d4db24ed63d))
* fix organization name in user account menu ([63f2bf1](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/63f2bf1e0a7a13fd2b13e6a503ab7a3d28962ed0))
* fix possible race condition in editMutation, deleteMutation and createMutation ([5fdaf1a](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5fdaf1ac366cd726b46b1e6b1776f8ca188b9031))
* fix select sequence files form condition ([2c5b2fa](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2c5b2fab9da9f2bf9ef0b55991a364fce288fde0))
* fix setting case_id column to undefined in upload column mapping ([76b7f04](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/76b7f04698604a32a1ed9f17b302e9a4c7b0c5c0))
* fix shareInDataCollectionIds in upload ([013fb19](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/013fb1983f648fefd37beeb549c5c69d170aee2d))
* fix state when optimistic update fails ([0036388](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0036388e441b135d6a84f95b4168deb4f37bb171))
* fix table store initializer that was preventing a refresh of table data when the number of rows fall below 1 ([bcd504f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bcd504f77cbdb0fccccb3a11357e3f64e8397ff0))
* fix tree for empty branch length(s) ([5e995a6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5e995a6d32df60f8d0f1540deceea17a37ef792c))
* fix tree rending after updating case set ([5172ff6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5172ff6b905b914586ceb9a9eac37752a852a7c9))
* fix unable to map columns that were not previously mapped ([ffad138](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ffad138f4f83cf248d03e5ef2b6c60eca32e0e48))
* fix zIndex of sticky header in mapping ([6def59e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6def59e73bd4680aabadd95160b4f32dd0cc1f45))
* hide actions menu item if there are no actions in table cell ([5122eae](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/5122eae56abebc082de232afcb24a21f8ba29f09))
* hide users own organization if user does not have access to retrieve organizations ([0839a98](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/0839a98ad6945961f0fc7302b853cef578a21405))
* invalidate cases after upload ([78f5b91](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/78f5b91ab6cf9eda2807b0c89abf0861d76491bf))
* prevent table from initializing when the rows are not set (but allow rows with 0 length) ([8ddad36](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8ddad362fbefed7fdb754805f417b2419570328f))
* remember tree configuration from store ([eae31af](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/eae31af0df08f18c521450de93771e4d4adc1838))
* remove cell title from mapping cells ([6def59e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6def59e73bd4680aabadd95160b4f32dd0cc1f45))
* remove invite user constraints query from users admin page ([569b3fd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/569b3fd1bd17f58e7f78ab669b2b1cb40c9bf946))
* remove Outlet key to force a re-render ([4a8f231](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4a8f231a6caa550c359be877dce5cffe582b72d8))
* render phylogenetic tree leaf nodes last, so they are on top of the connecting lines ([ecad644](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ecad644e6c43c3ea72a834fc6faecbcf9821f092))
* show tree is unavailable when tree is NULL ([ef0d935](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ef0d935b5c0a46ff5c53e37f5b1a3b9109133f85))
* show unmapped columns during column mapping ([bfdf64c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bfdf64c7675001ff3d1c2e9fd127050b6bbc8a24))
* skip parsing of newick when invalid newick is provided ([e77d981](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e77d98162f14a0805e833b70344961ff1db737d3))

## [1.6.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.5.2...v1.6.0) (2025-08-21)


### Features

* use backend licence endpoint ([bf96b33](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bf96b33f79ef40a8cb8d9a6077143bb4a7e22a35))

## [1.5.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.5.1...v1.5.2) (2025-08-20)


### Bug Fixes

* downgrade @tanstack/react-query to 5.85.0 due to a known bug ([7433fe2](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7433fe2c4b18ae140ac8136aeb0a8cac357f20b7))

## [1.5.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.5.0...v1.5.1) (2025-08-20)


### Bug Fixes

* update dependencies ([7e33811](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/7e33811a1c09874269443a4e67336dca80735e90))
* update dependencies ([689c571](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/689c571f1986bc905bcc4915d1cce378cf143a9c))
* update peer dependencies ([8f0d1f0](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/8f0d1f0d10f6b91aba102c5f5c19aa818d88e942))

## [1.5.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.4.0...v1.5.0) (2025-08-20)


### Features

* update to latest API ([a0467d8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a0467d82fd8ad5c4c026f7937f973ee2fbd6aa84))


### Bug Fixes

* fix route permission for cases ([f0fc5d8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f0fc5d8e01f49823e2a4fbee0752e7504b768ed9))
* wrap retrieveOrganizationAdminNameEmails in an RBAC wrapper ([c675218](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c6752182ed79d5887ea517e9fbf8e67ef62036ec))

## [1.4.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.3.0...v1.4.0) (2025-08-14)


### Features

* add advances sorting algorithm to user:name and organization:name ([1beeb00](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1beeb00a8d3dd3efa8c61e473719d4196242563c))
* change copy permalink to clipboard icon, add permalink to case type dialog ([3a41a6b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/3a41a6b54cd1eca91dae726d2d66de715bec97aa))
* column order menu ([f10c8dd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f10c8dd19f207fc88d4e8de7ceb655a02faadb38))
* effective user rights ([d53bb4c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d53bb4ca1cd1d12789e4c0c128f707d4611d2e77))
* make advanced sorting part of TableUtil ([4a86897](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4a86897be0d73a397b83dbcd57709182850f426a))
* make edit- and create notification messages more descriptive bases on https status code ([9583ab7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9583ab7bc2aa4d89e98d333166225c72267c58da))
* on CrudPages you should always be able to open an item. ([b637e96](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b637e96eef31fe85d3ab8b2597ead63a9e6146c9))
* remove sheejs dependency in favour of exceljs ([bae188d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bae188d8bbbb5471e710493d743cbd237183c9f7))
* rename context providers ([f10c8dd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/f10c8dd19f207fc88d4e8de7ceb655a02faadb38))
* replace markdown editor with html editor ([c281ea7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c281ea7ce301d54f3c4d95e81af07fa36fe1c0fe))
* update api ([d84d3f9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d84d3f9db94430d4d049ec3de1c69caeaa2f2c57))


### Bug Fixes

* add baseBranches for renovate ([2cfbf8e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2cfbf8eb331a3aa9e1b72398110ce5a81833d681))
* add correct config renovate ([2091a94](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2091a94b4b4c83b20ad11cf631a5c087d22a59ac))
* allow organization name and organization legal entity code to contain an extended character set ([d144b8e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d144b8e667c7c737edd6e82861d0888fd9e496c6))
* disable organization link if organization data is missing ([02df1ab](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/02df1ab98054b4ff8459734bbdf81a30db72abe7))
* downgrade typescript to 5.8.3 because 5.9.x does not work with eslint parser ([bae188d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/bae188d8bbbb5471e710493d743cbd237183c9f7))
* epi list should show stratifying when stratifying on organization ([c28d5b6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/c28d5b62de96412205220b6b72a98dd2840ed02c))
* fix data collection sets admin page should call the correct endpoint ([67ac9bb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/67ac9bb5822fea1deffb889b6f6cdfb4ddcad126))
* fix StringUtil:advancedSortComperator so it doesn't fail on null and undefined values ([86d1422](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/86d142226270c99427dd146cc4e4bd2a78877650))
* fix table filter z-index so it appears on top of static table columns ([12405cd](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/12405cd0079d15f7fea6af1213665fe13c3eb9c5))
* fix tree rendering issues, show genetic distance from right to left (right being 0 distance) ([d97db0b](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d97db0b5316dc7f205cb91908e28d47de8eb31c3))
* fix user's name and organization not set after editing ([197a388](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/197a3888b1b28e7ba604cbcbbb4a193f8f83d948))
* frontend should not fail when backend returns a 500 error for case type stats ([aff5a0e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/aff5a0e42d7bc1029ef34530ec43fb505ec81d90))
* hide home page trends if user does not have permission to see them ([cbe8544](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/cbe85441c8b20419e231b98aadd6f7b97a3a3e7c))
* make cancel buttons more consistent by removing them. in case- and caseset dialog changed to 'go back' button ([b593783](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b5937833a9258ead05daf8d50b12fa90b9d8d317))
* number range filter upper_bound_censor when lower value and upper value are equal ([9ff8de5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/9ff8de5fdc78ea039279d1ab1e45c5fbe9c9b7ca))
* populate organization field in UserInvitationsAdminPage for root and app_admin (temporary solution) ([2fa5d67](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/2fa5d67801ef4cb01d488be610a25eedaeeed877))
* users should not be able to edit themselves ([4cf35d8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4cf35d8e5dd226e620d4fab40e5ed687104063cf))

## [1.3.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.2.0...v1.3.0) (2025-06-27)


### Features

* allow ApplicationFooterLink to receive box props ([90c0545](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/90c0545f5685d3fcc0923fb0de67927bb0e9a3bf))
* allow clicking and hovering tree lines in the tree ([16a881d](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/16a881d03ec680dadd70dc6591ebfb34cb92bd11))
* Download cases is in sort order of the screen ([1ff0cc8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1ff0cc82ece56ffa39405dc70e8315a736491560))
* Download line list should include case.id, case.case_type and case.case_date ([1ff0cc8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1ff0cc82ece56ffa39405dc70e8315a736491560))
* Download line list should only include visible rows ([1ff0cc8](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1ff0cc82ece56ffa39405dc70e8315a736491560))
* select event drop down shows created date ([473a5bb](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/473a5bb44f555ee4ba6c2ac847b5ae3609a31b8b))
* tree panning and zooming in ([117feca](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/117feca7703beb4f61922d3623f4dd9d0eb053f8))
* tree should snap to line list when subtree filter changes ([a47e582](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/a47e582c41346f5ca6469714119d0db40be6111e))


### Bug Fixes

* add more date picker fixes ([159b449](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/159b449c980786f5b60ab9afba84a53a3c6c7e0a))
* Created in data collection drop down is greyed out when there is only 1 choice ([e0778c6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e0778c65ed9ef16d22d58351580d53efcf7b6792))
* fix date format of last_case_month in cases page ([1767976](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1767976c4afd114b40cff7de832fec3a8473e3d5))
* fix date range picker ([ef530ad](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/ef530ad85657fc24537ea4dbddf68091ac66e771))
* re-render table when filters / sorting does not change results ([3e14442](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/3e144427f30366b82f0f33761303803f216e2b46))
* show ripple effect in dialog, transferlist  and netsted dropdown for stratification ([b7209d9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/b7209d92cc528edc4c492a37e2e0ef34f1872743))
* use isLoading instead of isPending ([4f0efd5](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4f0efd50742342ed7492f7a48d3ef8f30a159aae))

## [1.2.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.1.0...v1.2.0) (2025-06-10)


### Features

* Make created in data collection more clear ([dc1ff4e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/dc1ff4e1c0dc0555955165e1ae979689d45d724a))


### Bug Fixes

* Allow editMutation to receive an getIntermediateItem. This fixes "Editing event produces error" ([1846bfc](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1846bfc4bbb610e2e68a244d35874d77da09651b))
* deleting an event should not throw an error ([830b5b6](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/830b5b61bd839af6f8eafcfa12ef284716f778f9))
* fix table header header overflow after resizing column ([d3420c7](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/d3420c7af4b471af5046259860e7e51fcc40eb6e))
* make year numbering correct for week of year format ([e764784](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/e764784cea05600b7f2499fc31f22dfdde6d170f))
* take is_full_access into account for deleting/sharing/editing case(sets) ([4266b97](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/4266b973b150dc715b69f5f8a350165d1af39b4e))

## [1.1.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.0.4...v1.1.0) (2025-06-05)


### Features

* update dependencies and add @emotion/* as peer dependency ([85610de](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/85610de45d33197acd3195e05740db2cd46f55df))


### Bug Fixes

* fix hosting problem in route components ([eb80ce0](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/eb80ce0322e34895b038133eaad067f6563cec03))

## [1.0.4](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.0.3...v1.0.4) (2025-06-04)


### Miscellaneous Chores

* release 1.0.4 ([45fe990](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/45fe990b53e2a59ba37d3ef6e2944b947eb0544d))

## [1.0.3](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.0.2...v1.0.3) (2025-06-04)


### Miscellaneous Chores

* release 1.0.3 ([6679ea9](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/6679ea9d633c13b6098b44819644625cf3e07feb))

## [1.0.2](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.0.1...v1.0.2) (2025-06-04)


### Miscellaneous Chores

* release 1.0.2 ([895384c](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/895384c83329d98456e6828251d79d4845b50928))

## [1.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v1.0.0...v1.0.1) (2025-06-04)


### Miscellaneous Chores

* release 1.0.1 ([729c69f](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/729c69fcc0ff0d9e5e02c807151d8a77216fe907))

## [1.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/v0.0.5...v1.0.0) (2025-06-04)


### Miscellaneous Chores

* release 1.0.0 ([042b592](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/042b5927992eb28c1c01d445b3ffd809b5cdd8ea))

## [1.0.1](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/gen-epix-ui-v1.0.0...gen-epix-ui-v1.0.1) (2025-06-04)


### Miscellaneous Chores

* release 1.0.1 ([1ca9717](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/1ca9717720093bd2c040e7014604d4f5b65eb1af))

## [1.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/gen-epix-ui-v1.0.0...gen-epix-ui-v1.0.0) (2025-06-04)


### Miscellaneous Chores

* release 1.0.0 ([af3bf86](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/af3bf86e756a5da4f316aeff36881951679a0dbc))

## [1.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/gen-epix-ui-v0.0.5...gen-epix-ui-v1.0.0) (2025-06-04)


### Miscellaneous Chores

* release 1.0.0 ([fcf999e](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/fcf999ee7449a2e06569488d4eeed949e7266181))

## [1.0.0](https://github.com/RIVM-bioinformatics/gen-epix-ui/compare/gen-epix-ui-v0.0.5...gen-epix-ui-v1.0.0) (2025-06-04)


### Miscellaneous Chores

* release 1.0.0 ([47cce75](https://github.com/RIVM-bioinformatics/gen-epix-ui/commit/47cce7512e27b2c817cd314bf7b8fdace1678879))
