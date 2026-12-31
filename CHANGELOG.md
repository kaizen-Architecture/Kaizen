# Changelog

## [2.2.0](https://github.com/kaizen-Architecture/Kaizen/compare/kaizen-manga-downloader-v2.1.0...kaizen-manga-downloader-v2.2.0) (2026-12-31)


### Features

* **api:** add async per-manga Better Source Advisor with live per-source progress ([#59](https://github.com/kaizen-Architecture/Kaizen/issues/59)) ([e4a927a](https://github.com/kaizen-Architecture/Kaizen/commit/e4a927ae8a5753feb8724a3745f8b9b716f59184)), closes [#58](https://github.com/kaizen-Architecture/Kaizen/issues/58)


### Bug Fixes

* **db:** raise prisma connect_timeout default to 30s to absorb storage stalls ([bb74746](https://github.com/kaizen-Architecture/Kaizen/commit/bb74746ecb6edf3f9951bdaed53360fbd4f48a57))
* **queue:** add Redis keepalive and BullMQ error handlers ([a770675](https://github.com/kaizen-Architecture/Kaizen/commit/a770675ab11348ad43f46c82f159bb0cb16c13e0))
* **queue:** narrow Queue and Worker types in error handler helper ([f2acb90](https://github.com/kaizen-Architecture/Kaizen/commit/f2acb90285d69c1f61b0934d36212ab2d00ead53))
* **startup,queue:** bind HTTP server before starting BullMQ workers and use async CBZ header validation ([7b433a7](https://github.com/kaizen-Architecture/Kaizen/commit/7b433a74543d784b6b4ec048d526068f096726d1))

## [2.1.0](https://github.com/kaizen-Architecture/Kaizen/compare/kaizen-manga-downloader-v2.0.1...kaizen-manga-downloader-v2.1.0) (2026-11-23)


### Features

* **api:** add batch chapter operations endpoint (REST v1 + tRPC parity) (Closes [#56](https://github.com/kaizen-Architecture/Kaizen/issues/56)) ([20e7e55](https://github.com/kaizen-Architecture/Kaizen/commit/20e7e55e1a0ce29eff530e086f29261ee533607d))
* **chapters:** record download source per chapter and add Web range/multi-select batch actions ([e7ed325](https://github.com/kaizen-Architecture/Kaizen/commit/e7ed325ddd015cc67848addf7dc9e14288df3b7e))


### Bug Fixes

* **download:** enforce strictly monotonic chapter prefix alignment relative to preceding whole chapter ([d5d828d](https://github.com/kaizen-Architecture/Kaizen/commit/d5d828d1b87ddd6532e9e0132cb10738767c7838))
* **sync:** improve generic chapter token parsing and deduplicate multi-source chapters by canonical number ([8998025](https://github.com/kaizen-Architecture/Kaizen/commit/8998025f6fcd9f2325d17cc93f7792feba345422))

## [2.0.1](https://github.com/kaizen-Architecture/Kaizen/compare/kaizen-manga-downloader-v2.0.0...kaizen-manga-downloader-v2.0.1) (2026-11-22)


### Bug Fixes

* **docker:** use kaizen-mangal binary in s6 startup run script ([f03773f](https://github.com/kaizen-Architecture/Kaizen/commit/f03773fd0f280d5d88892d7555957f6471d599d6))

## [2.0.0](https://github.com/kaizen-Architecture/Kaizen/compare/kaizen-manga-downloader-v1.17.0...kaizen-manga-downloader-v2.0.0) (2026-11-22)


### ⚠ BREAKING CHANGES

* **core:** Legacy upstream mangal v4.0.6 and the temporary Stage 2 Labs migration tab have been removed. Kaizen now runs exclusively on kaizen-mangal.
* **core:** Default scraper core is now kaizen-mangal v1.2+ with autonomous SHA-256 and contract-verified in-place binary updates in /config/bin/kaizen-mangal.

### Features

* **api:** add live background progress for Better Source Advisor and REST v1 endpoints for iOS App ([517bd2a](https://github.com/kaizen-Architecture/Kaizen/commit/517bd2aa1ccd8069c20a3e1981da7a467939a5a6))
* **core:** add autonomous in-place kaizen-mangal updater, move updater to Kaizen Core and Better Source Advisor to Maintenance ([8b1a037](https://github.com/kaizen-Architecture/Kaizen/commit/8b1a037ade2d290a5f5dfd56d401c3b38a61adb4))
* **core:** add kaizen-mangal core integration and Settings -&gt; Labs gradual migration UI ([3ad9be8](https://github.com/kaizen-Architecture/Kaizen/commit/3ad9be8b70885b6c9c68424a068dbf312df877bf))
* **core:** retire legacy mangal v4.0.6 binary and temporary Labs tab (RFC 0001 Phase 8) ([f0f4f4f](https://github.com/kaizen-Architecture/Kaizen/commit/f0f4f4f0ff5a06441ee3d6aedb7f90e8f3d631dd))
* **core:** switch default core to kaizen-mangal v1.2.0, add periodic core compatibility checker and ISP block self-healing ([f6566c9](https://github.com/kaizen-Architecture/Kaizen/commit/f6566c9808ce7c351549c3253f7c27bce47cd1e3))
* **i18n:** add full ES/EN translations for Kaizen Core autonomous updater and Better Source Advisor ([32db488](https://github.com/kaizen-Architecture/Kaizen/commit/32db488121d54e8ae7fff4e36dcbe36b2e576f95))
* **settings:** rename Mangal Core to Kaizen Core, add TLS profile selector, and hide obsolete CLI/TUI keys ([d16326d](https://github.com/kaizen-Architecture/Kaizen/commit/d16326d8c796f368be621a6755980b4352652b91))
* **sources:** compare effective max chapter number and add releasing source advisor ([4c21b1f](https://github.com/kaizen-Architecture/Kaizen/commit/4c21b1f340204c85b64378071694e2f682d79908))


### Bug Fixes

* **anilist:** prevent repeated auto-scrobble spam on page scroll of already-read chapters ([033cfab](https://github.com/kaizen-Architecture/Kaizen/commit/033cfab4c758691a4b6f2fb716ff1982420de1a1))
* **chapters:** normalize shifted positional prefixes and deduplicate by canonical chapter number ([9ec52f7](https://github.com/kaizen-Architecture/Kaizen/commit/9ec52f7cdcca6c66c9d17472eb755a02ad6a335d))
* **core:** route global mangalExec calls through runtime defaultScraperCore ([fe1fcd3](https://github.com/kaizen-Architecture/Kaizen/commit/fe1fcd34b20764fac7834aef093120485e08cb34))
* **db:** default Prisma connection_limit=25 and pool_timeout=30 to prevent P2024 exhaustion ([669566b](https://github.com/kaizen-Architecture/Kaizen/commit/669566b7f6d4184cdaf80d306fc773641cb2e759))
* **integrity:** skip unnecessary preview extraction during background CBZ audit and prioritize reading mangas in Better Source Advisor ([0a66ccb](https://github.com/kaizen-Architecture/Kaizen/commit/0a66ccbdda375d6b6188b4452365ae56c36b7ecc))
* **labs:** auto-clear 24h circuit breaker on core migration and compact shifted bracket gaps ([598b04f](https://github.com/kaizen-Architecture/Kaizen/commit/598b04f2f1ea6d5d5be939a077851ea340e5c27e))
* **labs:** auto-migrate case-sensitive legacy built-in names to installed Lua equivalents ([723f718](https://github.com/kaizen-Architecture/Kaizen/commit/723f71822ca0e07b410e375c4c030a13e5678839))

## [1.17.0](https://github.com/kaizen-Architecture/Kaizen/compare/kaizen-manga-downloader-v1.16.0...kaizen-manga-downloader-v1.17.0) (2026-11-21)


### Features

* **api:** add chapter CBZ download endpoint and expose lastReadChapter ([11ff70b](https://github.com/kaizen-Architecture/Kaizen/commit/11ff70bd3403ac348f66159b86579967358aee84))
* **architecture:** add kaizen-architecture skill and AGENTS.md guidelines ([7a7c401](https://github.com/kaizen-Architecture/Kaizen/commit/7a7c4011b853c152d93d143bf63f2cac6bde0100))
* **download:** add deterministic circuit breaker and retry resilience ([d069735](https://github.com/kaizen-Architecture/Kaizen/commit/d06973535e9c95d0651ddbb328426819068146f9))
* **integrity:** add admin-configurable chapter integrity audit and cpu-safe verification ([d38a472](https://github.com/kaizen-Architecture/Kaizen/commit/d38a47288ce14e7fe60d94ccf98a6fe46654261f))
* **library:** add orphaned filter to search, source selector, sidebar and quick copy list with google search ([1bed922](https://github.com/kaizen-Architecture/Kaizen/commit/1bed922e299c3f2a94060021da186e7c9e1087c3))
* **library:** exclude completed manga from orphaned filter and add standalone admin override ([8a3399f](https://github.com/kaizen-Architecture/Kaizen/commit/8a3399f6d70766632d23f1a13c5ab16b255a3cb8))
* **reader,download:** auto-route chapters to canonical folder and add RFC 0002 ([c883331](https://github.com/kaizen-Architecture/Kaizen/commit/c883331cb7797b71caece2f79d299e398ee315ec))
* **settings:** make mangal export format configurable in admin UI with explicit apply action ([4684dbe](https://github.com/kaizen-Architecture/Kaizen/commit/4684dbeb4452dbb4e890f3d44392b63abc795fa2))
* **sources:** prune removed scrapers on sync and batch migrate orphaned manga ([4d25fc3](https://github.com/kaizen-Architecture/Kaizen/commit/4d25fc37b8390ce28456a5d9a216ac1766bc9cfb))


### Bug Fixes

* **api:** exclude prefetch and peek requests from auto-marking chapters as read ([ef3a34d](https://github.com/kaizen-Architecture/Kaizen/commit/ef3a34d001fbac96a4971c737ca53c6da411a2b8))
* **ci:** restore ghcr base image, fix ghcr login actor and add build retry ([aadde27](https://github.com/kaizen-Architecture/Kaizen/commit/aadde2741099bae0ebfe40ada7eb5b2d2ff1751a))
* **dashboard:** fix recent downloads navigation using router.push for Next 12 compatibility ([3353c21](https://github.com/kaizen-Architecture/Kaizen/commit/3353c215d48c0b2253f7bd3de85bd2b4c937d949))
* **docker:** add APT retries and Azure mirror fallback for Ubuntu Jammy builds ([e5502ae](https://github.com/kaizen-Architecture/Kaizen/commit/e5502ae0d6bc477503c565ba0bb1de6076b71f2a))
* **docker:** add retry and error handling to mangal binary download ([050676d](https://github.com/kaizen-Architecture/Kaizen/commit/050676df11dcea5206da589bf1f88b019a21fa32))
* **docker:** switch base image to Docker Hub to resolve GHCR 429 rate limit ([ff558e6](https://github.com/kaizen-Architecture/Kaizen/commit/ff558e67ef2f87bee600f4dab07fbc757f89839b))
* **download,integrity:** add missing imports in download.ts and apply 100KB single-page integrity check ([c8eec0b](https://github.com/kaizen-Architecture/Kaizen/commit/c8eec0bf9801e535d0a32c4093a5e1a62bf23947))
* **library:** add fallback textarea copy when navigator.clipboard is unavailable ([53d4c8b](https://github.com/kaizen-Architecture/Kaizen/commit/53d4c8b5c5ad05cc63b8e5ecff42fa5fb65a0ff0))
* **library:** fix scrolling and add live title search in batch migration modal ([d84d3e9](https://github.com/kaizen-Architecture/Kaizen/commit/d84d3e979d17500a397d09a93bebe259736037d4))
* **manga:** expand batch migration search candidates by stripping noise tags and subtitles ([6b6c955](https://github.com/kaizen-Architecture/Kaizen/commit/6b6c95555fb226445e3b19f6659df97e9540aed2))
* **manga:** include built-in mangal sources and active fallback sources in orphan detection ([07921ed](https://github.com/kaizen-Architecture/Kaizen/commit/07921ed7c39a05fff494f09ad4ffc679bdc7bea2))
* **queue:** persist recent downloads with redis volume and enable direct manga navigation ([13ce225](https://github.com/kaizen-Architecture/Kaizen/commit/13ce225c330a0098a146c688129c3437dc820d43))
* **reader,integrity,settings:** enforce cbz downloads, prevent audit purge, fix reader paths and sql DDL ([31ac382](https://github.com/kaizen-Architecture/Kaizen/commit/31ac382fd97b09c357f34a47497ff4d4311cb3ce))
* **reader,queues:** allow query token auth, fix session cookie validation, prevent audit purge storms and safe resolve paths ([5f0d0e6](https://github.com/kaizen-Architecture/Kaizen/commit/5f0d0e6fa6dea88d30736a29be54bfc694bdafa7))
* **reader:** remove duplicate closing token in pages API route ([dddd9ea](https://github.com/kaizen-Architecture/Kaizen/commit/dddd9eae624f702940ac1204f51ffb22f7561ce0))
* **reader:** show ready alert only for AVAILABLE requests and enable dismissal ([ef2f26e](https://github.com/kaizen-Architecture/Kaizen/commit/ef2f26edaee8dfb15e0d1c99acb4fc75093ffd03))
* **settings,notifications:** return update promise for loading state and enforce digest opt-in ([99d06a7](https://github.com/kaizen-Architecture/Kaizen/commit/99d06a719e7682b96cf48c18e959ff7e8c7e3c21))
* **ui,ai:** prevent vertical text wrap on notification events and shield ai azure configuration persistence ([30e36aa](https://github.com/kaizen-Architecture/Kaizen/commit/30e36aa4ade4e9bc49fa493efae1b84919e33848))
* **ui,covers:** prevent cdn anti-hotlink cover hijacking and unify kaizen fallback covers ([14e3d17](https://github.com/kaizen-Architecture/Kaizen/commit/14e3d1753b399fa2f9a7eafcb822fc1c51eb3bc5))
* **ui,dashboard:** prevent vertical text wrap in user settings and fix source health failure stats pagination ([b05181b](https://github.com/kaizen-Architecture/Kaizen/commit/b05181b60f6d57ac29542e7a4670d65e85eab9fd))

## [1.16.0](https://github.com/kaizen-Architecture/Kaizen/compare/kaizen-manga-downloader-v1.15.0...kaizen-manga-downloader-v1.16.0) (2026-10-21)


### Features

* 3-step AI generation (SearchManga → MangaChapters → ChapterPages) with real HTML fetch ([8fc101a](https://github.com/kaizen-Architecture/Kaizen/commit/8fc101a79619efab133fadfcc0044c8e92013538))
* add functional test for generated scrapers via mangal inline ([1fc8549](https://github.com/kaizen-Architecture/Kaizen/commit/1fc85496d81ee830e2b08b7ede144bc755f003b9))
* add optional searchUrl field to AI scraper UI ([0b14b8c](https://github.com/kaizen-Architecture/Kaizen/commit/0b14b8cd6254ba061890599aefd56762da8b3e15))
* **ai:** add full i18n support and fix Azure OpenAI v1 endpoint testing ([c5d755a](https://github.com/kaizen-Architecture/Kaizen/commit/c5d755a01318e47eddbc7d1bb420fd27ff8f2674))
* **ai:** add schema fields, auto migration, and i18n keys for modular AI subsystem ([f86cb56](https://github.com/kaizen-Architecture/Kaizen/commit/f86cb56d70be2fd539866b211141c9ccd15c64ed))
* **ai:** add test connection, dynamic model selection, and docker DB migration ([55d1175](https://github.com/kaizen-Architecture/Kaizen/commit/55d11755aed2f9bd61de4dd9dfce03d9b69461ab))
* **ai:** support dynamic Azure model listing and expand model defaults ([7330ea8](https://github.com/kaizen-Architecture/Kaizen/commit/7330ea899db7be5574a0b44fd01db59ba02f0af5))
* auto-discover search URL pattern and pass to gateway ([1b30d1c](https://github.com/kaizen-Architecture/Kaizen/commit/1b30d1c7db0b9ba418736c4d7f712429077298c4))
* capture functional test errors + i18n logging for AI scraper generation ([9ff3646](https://github.com/kaizen-Architecture/Kaizen/commit/9ff3646f4c41c4ab26b213d3685c5b004fdce55a))
* **dashboard:** add drill-down QueueJobsModal to inspect, retry, and clean queue jobs by status ([78cf134](https://github.com/kaizen-Architecture/Kaizen/commit/78cf1343139683d818dab7ffc3e7981ed902e6f0))
* **failed-jobs:** add individual delete button and clear all button in FailedJobsModal ([357494c](https://github.com/kaizen-Architecture/Kaizen/commit/357494c180cd39ab6c22fc07fadf1396168d77ac))
* implement retry loop with errorContext for scraper generation ([c0ac603](https://github.com/kaizen-Architecture/Kaizen/commit/c0ac603a66a7f40f8a0fef19e42fc6731ca186ac))
* multi-query functional test (3-phase) to prevent false negatives ([0cccad4](https://github.com/kaizen-Architecture/Kaizen/commit/0cccad4a5eab50043ff0c9f1e406e11fdd863a3d))
* **settings:** add AI Settings section for LLM providers, cloud keys, and gateway configuration ([2d6d03a](https://github.com/kaizen-Architecture/Kaizen/commit/2d6d03ad863542c23b73bf33e078685690b0a0b6))
* **settings:** make Kaizen AI Gateway URL fixed and read-only with official badge ([a1a7979](https://github.com/kaizen-Architecture/Kaizen/commit/a1a7979e3ad26d3e540ce5072ed540fc4ac1eaa7))
* **sources:** add AI Scraper Generator UI modal and tRPC gateway integration ([9d0ece9](https://github.com/kaizen-Architecture/Kaizen/commit/9d0ece9a0bef09fdf565e4dcb5f5217ea481252c))
* **sources:** add CBZ file size, 1st page visual preview, and auto-test prompt on AI generation ([6c81c90](https://github.com/kaizen-Architecture/Kaizen/commit/6c81c9093ca78b75cc343fdf34e6a6f8049dd461))
* **sources:** add PIPELINE_VERSION 2.1.0 and [@version](https://github.com/version) header tagging ([5552516](https://github.com/kaizen-Architecture/Kaizen/commit/5552516bb4f9bb4e5aeb2a86183a2c4cf522903e))
* **sources:** add real-time phase progress stepper and auto-closing completion dialog in AI generator modal ([2ca83ba](https://github.com/kaizen-Architecture/Kaizen/commit/2ca83ba4777b975c52dc25688845cfe9ab6e331a))
* **sources:** add scraper test validation suite with error-triggered AI refinement and i18n ([c4c8e71](https://github.com/kaizen-Architecture/Kaizen/commit/c4c8e71238377b1c72db22463afc390a47bf91c0))
* **sources:** add single-phase AI scraper refinement menu (search, chapters, pages) ([bd3a786](https://github.com/kaizen-Architecture/Kaizen/commit/bd3a786ad2875c0948dbcbad7576594b6f5aa750))
* **sources:** add sleek experimental badges and notice to AI generator button and modal ([cd98588](https://github.com/kaizen-Architecture/Kaizen/commit/cd9858820e392ffe41eeb321b93a175c566935a7))
* **sources:** adopt _AI suffix for AI generated scrapers and robust classification ([0f68bbe](https://github.com/kaizen-Architecture/Kaizen/commit/0f68bbe09effb5f2ff04d4f07b61f661b4554ca4))
* **sources:** dynamically display Failed Sources and Blacklist tabs only when items exist ([295f168](https://github.com/kaizen-Architecture/Kaizen/commit/295f168035d04bf9aea8604ea64442898fea5043))
* **sources:** expand reader HTML budget to 180KB and inject reader selectors guidance in Phase 3 ([0483485](https://github.com/kaizen-Architecture/Kaizen/commit/04834853b48b7f3441593bc40153faa82f0e453a))
* **sources:** fetch real search page HTML in Phase 1 and sanitize SearchManga title attribute fallback ([4969f44](https://github.com/kaizen-Architecture/Kaizen/commit/4969f440cd0a62929a67ebbb9d1d4373b8070cb3))
* **sources:** force [@author](https://github.com/author) Kaizen AI and guide SearchManga away from sidebar widgets ([448e1f2](https://github.com/kaizen-Architecture/Kaizen/commit/448e1f2c9bb5d48853dab3dae98aa4746c607a7e))
* **sources:** implement 3-phase incremental sequential AI scraper generation ([fd4c836](https://github.com/kaizen-Architecture/Kaizen/commit/fd4c8369f5376976161588ce66b58fef2368f31e))
* **sources:** implement 3-tab Site HTML vs Lua Selectors Comparator with image count discrepancy detection ([779175f](https://github.com/kaizen-Architecture/Kaizen/commit/779175fed41265d3ec3408f72488cd31978cac2e))
* **sources:** implement HTML Inspector and User Guidance Hints to assist AI in selecting the correct page parser ([b81d687](https://github.com/kaizen-Architecture/Kaizen/commit/b81d687345260e5eef89f19e745c06ddb6a154b2))
* **sources:** implement suspicious download warning, HTML inspector & manual Lua editor for hybrid AI+User refinement ([f40595c](https://github.com/kaizen-Architecture/Kaizen/commit/f40595c9adff826e0e3dd1cb1d490de6347b88bc))
* **sources:** inject universal Dean Edwards packed JS unpacker into Lua scrapers ([3c7a97e](https://github.com/kaizen-Architecture/Kaizen/commit/3c7a97ee85bc79e40b1f7c731fb43a2f5c01aa01))
* **sources:** instruct AI Generator on paginated select-option reader site structures ([1d62da0](https://github.com/kaizen-Architecture/Kaizen/commit/1d62da047c0b257a7fe3dd9abfd808d6e6e8acea))
* **sources:** log only function snippets and save full failed Lua to disabled/failed/ directory ([30f52bb](https://github.com/kaizen-Architecture/Kaizen/commit/30f52bb286f566d4fdf418857b3fa537b93d20ee))
* **sources:** organize sources into clean tabs for Active Sources, Failed Sources, and Blacklist ([5860bfa](https://github.com/kaizen-Architecture/Kaizen/commit/5860bfa15ae43b3ad8905c29f7206d7a46bd66d3))
* **sources:** remove bundled official scrapers and SSH sync logic for BYO framework ([5158c06](https://github.com/kaizen-Architecture/Kaizen/commit/5158c061cd84483140d4803ead798b76d61df43e))
* **sources:** support multi-result search selection and fix chapter fetch flag in testScraper ([e46b461](https://github.com/kaizen-Architecture/Kaizen/commit/e46b46104f4a205493f7c703af202832f8ef3a22))
* **sources:** verify ChapterPages image extraction and CBZ integrity during AI generation test before declaring success ([0c5a311](https://github.com/kaizen-Architecture/Kaizen/commit/0c5a311258190ec20a85efc0e166eb5a20d56040))


### Bug Fixes

* add error to JSON types + fix i18n placeholder type ([8c4e8f8](https://github.com/kaizen-Architecture/Kaizen/commit/8c4e8f874bd86c3f5c409a49dafa3f76db48ede4))
* add missing catch block and implement retry loop ([663f219](https://github.com/kaizen-Architecture/Kaizen/commit/663f2190c85eb6fefdd4c45fe7e628435125dfb9))
* add searchUrl to schema + declare discoveredSearchUrl ([6f0ab95](https://github.com/kaizen-Architecture/Kaizen/commit/6f0ab95022b090011a0b3d9f40597bdc4c64ebf4))
* **ai:** add direct LLM scraper generation fallback for Azure OpenAI ([6916df3](https://github.com/kaizen-Architecture/Kaizen/commit/6916df32472c3ffab7e91f6ce14518f818a30c48))
* **ai:** add missing aiAzureDeployment field to Settings UI ([cc84a8b](https://github.com/kaizen-Architecture/Kaizen/commit/cc84a8bc39e4fcb444b04cee2acff1774f195c4e))
* **ai:** fix Azure OpenAI direct LLM fallback with deployment-style URL + provider error detection + i18n + blacklist retry UX ([2989d11](https://github.com/kaizen-Architecture/Kaizen/commit/2989d11048b185e8f8dbea95aeec9bf4f08e40ca))
* **ai:** fix TypeScript errors in scraper generator fallback ([8e96273](https://github.com/kaizen-Architecture/Kaizen/commit/8e96273b80aab060309a1657ad5fbe3b9920c3dd))
* **ai:** update default AI Gateway URL and make settings inputs editable ([085e08d](https://github.com/kaizen-Architecture/Kaizen/commit/085e08d770263c88b8011c2aba3dafc0b555f4f6))
* **azure:** strip date suffix from model when using as deployment name fallback ([0c8b4b7](https://github.com/kaizen-Architecture/Kaizen/commit/0c8b4b7fbd7b1e41b8a2bfc671449d85ef94656e))
* clear luaCode on functional test failure to prevent stale scraper deployment ([0541161](https://github.com/kaizen-Architecture/Kaizen/commit/0541161c246bfbafc637b97dd78410fb01322b06))
* **db:** add missing columns and migration for LuaSource status fields ([a244170](https://github.com/kaizen-Architecture/Kaizen/commit/a2441702d6379d10a90679e05f023827a0260137))
* **db:** split raw query prepared statements and add prisma migration for ai settings ([434827a](https://github.com/kaizen-Architecture/Kaizen/commit/434827a547bd6c096dfa4c8a647cd6c5fd72d3c2))
* **docker:** configure secure NodeSource GPG keyring and upgrade pnpm to v8 ([d8c612f](https://github.com/kaizen-Architecture/Kaizen/commit/d8c612f2154c74cbe271bfffa311b4a45c88a6d8))
* gateway error privacy, settings persistence, gateway test clarity ([4d0ba92](https://github.com/kaizen-Architecture/Kaizen/commit/4d0ba920dbd1461f57eb731dea2d8d22831c65cf))
* gateway-only scraper generation, Lua validation, retry provider default ([27d53fa](https://github.com/kaizen-Architecture/Kaizen/commit/27d53fa053e8636f8ed78e60e76294132957a387))
* **i18n,queue:** localize queue labels for english and spanish, and fix TypeError reading opts in removeJob ([a131d94](https://github.com/kaizen-Architecture/Kaizen/commit/a131d94403bb98da8a99ff68d7f17d4e2dad6e62))
* **i18n:** localize all remaining hardcoded strings in scraper test modal ([a6bf20d](https://github.com/kaizen-Architecture/Kaizen/commit/a6bf20db07b305a7de994476dc33b6e69b318cb8))
* **i18n:** localize queues tab and dashboard navigation headers for english and spanish ([ddb38e7](https://github.com/kaizen-Architecture/Kaizen/commit/ddb38e703878e39eff64e96e94974af3c49394f5))
* include gateway upstream error in errorContext for retries ([75886ae](https://github.com/kaizen-Architecture/Kaizen/commit/75886aec4f9a743fb836d396b93238d1e56f659c))
* increase HTML sample truncation from 20KB/30KB to 80KB to preserve full search results for selector generation ([98ad020](https://github.com/kaizen-Architecture/Kaizen/commit/98ad020e2824563e60f164188cee04325c40c72d))
* **integration:** handle non-JSON responses and wrap platform scans with Promise.allSettled to prevent Unexpected token &lt; errors ([632e5fa](https://github.com/kaizen-Architecture/Kaizen/commit/632e5fa2cc8dc8b1a7f101386ab149a0ff661dfc))
* **integration:** safely parse Kavita libraries and series response to prevent filter TypeError ([44a1bfb](https://github.com/kaizen-Architecture/Kaizen/commit/44a1bfbb4691cbc4f71f4b1af239fa7ea199c4f3))
* **integrity:** add .avif to recognized image extensions in CBZ validation ([711356c](https://github.com/kaizen-Architecture/Kaizen/commit/711356cf17818e0c18df0b05b2ead2f3e478fefa))
* **integrity:** allocate and read header buffer before magic bytes check ([4a324a9](https://github.com/kaizen-Architecture/Kaizen/commit/4a324a9c538abffed5cedb10b65330267790fdf1))
* **integrity:** check PK zip magic bytes before checking for html error page ([090e1a1](https://github.com/kaizen-Architecture/Kaizen/commit/090e1a13d23ea5d7ebd246de410514b52fae22fd))
* **kavita:** add missing closing brace in scanLibrary function ([6596f9f](https://github.com/kaizen-Architecture/Kaizen/commit/6596f9f02cd42b0fcc400d8e6f92019bfcdec07f))
* parse mangal inline JSON response in both array and object formats ([75b3422](https://github.com/kaizen-Architecture/Kaizen/commit/75b3422ad50886f8cb008021df509fa5ffe54661))
* pass input.searchUrl to gateway + improve functional test error capture ([b5b98a7](https://github.com/kaizen-Architecture/Kaizen/commit/b5b98a79fa11b79d76cf38802eb248433f56b31c))
* **queue:** add lockDuration and lockRenewTime across all workers to prevent Missing lock for job errors ([9f1c806](https://github.com/kaizen-Architecture/Kaizen/commit/9f1c80641b342335b2c4a4d2483021f37bc20719))
* **queue:** force cancel and remove active stuck jobs from Redis BullMQ download queue ([1d639ff](https://github.com/kaizen-Architecture/Kaizen/commit/1d639ffc943dec954ab5609ca2685b79eb875b20))
* **sources:** add detailed Lua logging and filter empty search results ([4efb954](https://github.com/kaizen-Architecture/Kaizen/commit/4efb9545970d91de8030b8870c80f90e0c8b1634))
* **sources:** align refinePhase settings and logger typing ([6662cfa](https://github.com/kaizen-Architecture/Kaizen/commit/6662cfa4a1a0c6c4d350c3bd1a62ca818527e82e))
* **sources:** auto-inject normalize_url and absolutize helpers when referenced by AI ([08bd429](https://github.com/kaizen-Architecture/Kaizen/commit/08bd429762b8e7563898e8a53f97cac616ce080a))
* **sources:** correctly parse Mangal JSON output structure in Phase 1 and 2 tests ([17f2dcc](https://github.com/kaizen-Architecture/Kaizen/commit/17f2dcc5a15e0850b267be4134b5629d7f63f4be))
* **sources:** fix getBody Browser check to enable headless reader rendering ([a451beb](https://github.com/kaizen-Architecture/Kaizen/commit/a451beb4094b8a3ca5087c06099348977b42e8a7))
* **sources:** guarantee Strategy 2 JS unpacker injection in ChapterPages and stamp [@refined](https://github.com/refined) metadata ([48f7486](https://github.com/kaizen-Architecture/Kaizen/commit/48f748618c560a7116a820fee2ea3e42096220f5))
* **sources:** improve AI refinement UX in test modal with live progress and automatic re-testing ([65eebe3](https://github.com/kaizen-Architecture/Kaizen/commit/65eebe3599df4aa98188094bb9a37e8eb9c987db))
* **sources:** make removeBlockedSite resilient using deleteMany ([313ea98](https://github.com/kaizen-Architecture/Kaizen/commit/313ea98264453d5cc4dfe3a2c521cf6e20df1539))
* **sources:** optimize chapterUrl discovery in refinePhase without slow mangal chapter extraction ([6622175](https://github.com/kaizen-Architecture/Kaizen/commit/66221755a74f00cef5677ee60351412a03266625))
* **sources:** preserve manga stats & page preview card across warnings, and enforce 100% i18n localization for test warnings ([d2f6570](https://github.com/kaizen-Architecture/Kaizen/commit/d2f6570af07cbec987fb8538c4e39786a154657f))
* **sources:** properly dismiss refining loading notification with updateNotification ([9ef414a](https://github.com/kaizen-Architecture/Kaizen/commit/9ef414ac71ce7f2cd799b4a5d583de8208ca780a))
* **sources:** restore missing syncMutation in sources.tsx ([e98e420](https://github.com/kaizen-Architecture/Kaizen/commit/e98e420f52653c07279ccfbce54ef445b14d9f15))
* **sources:** sanitize Lua array indexing (#mangas+1) and clear in-memory cache on generation ([f98e35e](https://github.com/kaizen-Architecture/Kaizen/commit/f98e35e0130c217edc29bbc6474dfc2bdfff3593))


### Performance Improvements

* **api:** add high-speed cover disk-caching and ETag 304 response for instant thumbnails in Paperback ([8faf171](https://github.com/kaizen-Architecture/Kaizen/commit/8faf1710c38c648de0ccd76f045e351ab2815dcf))

## [1.15.0](https://github.com/kaizen-Architecture/Kaizen/compare/kaizen-manga-downloader-v1.14.1...kaizen-manga-downloader-v1.15.0) (2026-07-30)


### Features

* add official Kaizen sources sync using base64 encoded SSH key ([f7f2e4c](https://github.com/kaizen-Architecture/Kaizen/commit/f7f2e4c68441c3068de38da8b321b2bae966ed0b))
* **add-manga:** automatically skip to search step and search all sources when adding from request ([a263134](https://github.com/kaizen-Architecture/Kaizen/commit/a2631345f9283dff8235ff8b5eed9dfc30eb6f13))
* **anilist:** add AniList read progress tracker integration Phase 1 ([df49b29](https://github.com/kaizen-Architecture/Kaizen/commit/df49b292fa54ba689bbc12ee7bdae91ad7a4b341))
* **anilist:** add Client ID support and explanation for AniList OAuth ([8237bd3](https://github.com/kaizen-Architecture/Kaizen/commit/8237bd31dd9192d69b2af43e69bd62da94117368))
* **anilist:** implement Phase 2 progress import, export, and auto-scrobbling ([00d1bc4](https://github.com/kaizen-Architecture/Kaizen/commit/00d1bc4fab8e9725bd28be9df156fb188e716b96))
* **api:** support lastReadPage in batch chapters PATCH endpoint ([4529050](https://github.com/kaizen-Architecture/Kaizen/commit/4529050c8453e9f5e3191dbc9cb861ca299595fc))
* centralize source synchronization and reactivate failed sources with i18n fixes and library filtering ([353d0ed](https://github.com/kaizen-Architecture/Kaizen/commit/353d0ed1f907e2b463696c53751d7f63ade438e8))
* **i18n:** fix eslint issues and finalize translations ([8522b21](https://github.com/kaizen-Architecture/Kaizen/commit/8522b2103f12b9f5a6bbc45b72376c618467f78a))
* **i18n:** translate requests page and fix start chapter description ([ce655c7](https://github.com/kaizen-Architecture/Kaizen/commit/ce655c745f4d8192e9bb16f8113c39b1d7d3913c))
* implement 'Bring your library' and warnings for sourceless/failed mangas ([510defa](https://github.com/kaizen-Architecture/Kaizen/commit/510defad384927f41191453308ce46e2ac47baeb))
* implement reader request system and notifications ([69e5e61](https://github.com/kaizen-Architecture/Kaizen/commit/69e5e61af7b8ed17aa98483f12d0919c59d41427))
* implement update check notification and release notes modal ([ebb2a50](https://github.com/kaizen-Architecture/Kaizen/commit/ebb2a50549b7db485c8ff8f29f1615f7b3da1cd1))
* integrate interactive guide and localize reader module toggle ([c014655](https://github.com/kaizen-Architecture/Kaizen/commit/c0146550b801a636cf429c325e6189260821ff60))
* **integrations:** implement Phase 3 modular external reading list tracker engine & import UI ([50a6bfb](https://github.com/kaizen-Architecture/Kaizen/commit/50a6bfb98d4027c8425ca14d726ce52e72caa273))
* **integrations:** implement Phase 3 modular external reading list tracker engine & import UI ([3f1e2c0](https://github.com/kaizen-Architecture/Kaizen/commit/3f1e2c08ba17e04dd83bd6e1e6096a5af4379f54))
* **library:** display remote chapters progress badge on backlog cards ([1fdaf7e](https://github.com/kaizen-Architecture/Kaizen/commit/1fdaf7e855dbdde556817ff1e1ad245f3d4b9364))
* remove dedicated sourceless nav item and implement an interactive alert banner in the library ([d03dded](https://github.com/kaizen-Architecture/Kaizen/commit/d03dded030a3ac5581ad5fc0ab873cc35c5c3cf4))
* **requests:** translate pending table and sync title on approval ([8562159](https://github.com/kaizen-Architecture/Kaizen/commit/856215905a1c30a1f505acde4e626968d0cfade3))
* **user-settings:** refactor AniList integration to per-user level, add UserSettingsModal, audit badge and README update ([4a09abd](https://github.com/kaizen-Architecture/Kaizen/commit/4a09abd17ffa3994bcd99472fed9240b7f97cfe2))


### Bug Fixes

* add git and openssh-client to docker image for scraper syncing ([e14ef5a](https://github.com/kaizen-Architecture/Kaizen/commit/e14ef5a0a49ccf18a83fb6569aec0e52b889997f))
* **anilist:** add explicit type annotations to chapter filter parameters in anilist.ts ([91e57e3](https://github.com/kaizen-Architecture/Kaizen/commit/91e57e35c121af92f9704938587db882d8f2c443))
* **anilist:** invalidate settings cache on update & sanitize token whitespace ([d580002](https://github.com/kaizen-Architecture/Kaizen/commit/d5800021eaff2e5d002741ce6909a6127041541b))
* **api:** exclude empty backlog mangas from reader and API lists ([74288f6](https://github.com/kaizen-Architecture/Kaizen/commit/74288f6e71f7356ec2dc138bac1abf2b97b2c82d))
* **cache:** invalidate in-memory mangalCache on retry and sources sync ([cfd9410](https://github.com/kaizen-Architecture/Kaizen/commit/cfd94107e0b62560c52721de11b833ea08bbe943))
* **ci:** update docker registry to d4nj3s/kaizen ([af5b710](https://github.com/kaizen-Architecture/Kaizen/commit/af5b710a501b3cce3024d9dd80a36b98f408b6c0))
* **dashboard:** fix flexbox text truncation and title fallback formatting in RecentActivityFeed ([71c1dc4](https://github.com/kaizen-Architecture/Kaizen/commit/71c1dc41f1b144e9c993b23339ffad443008f2dd))
* **dashboard:** resolve alternative source default selection logic in FailedJobsModal ([a2a47be](https://github.com/kaizen-Architecture/Kaizen/commit/a2a47be12e9fc8a3b63d3aab4976d695aaed4ea7))
* **dashboard:** resolve missing manga title in activity feed and add Kaizen cover image fallback ([98ad46e](https://github.com/kaizen-Architecture/Kaizen/commit/98ad46e9f17b2b4f2d3ba394a0bca84c7b6aebf2))
* **dashboard:** use standard truncate CSS and high-contrast text color in RecentActivityFeed ([7601d29](https://github.com/kaizen-Architecture/Kaizen/commit/7601d29a45c3d030b27be3040f692740f9696ffa))
* **header:** restore missing useAppTheme and useStyles imports in KaizenHeader ([298847f](https://github.com/kaizen-Architecture/Kaizen/commit/298847fb8b901b34456656f35c3a602907f18a51))
* **header:** restore missing useAppTheme and useStyles imports in KaizenHeader ([cb9295d](https://github.com/kaizen-Architecture/Kaizen/commit/cb9295d70477ef10df1662f72f11f9b7dd8689a4))
* **i18n:** fix namespace nesting key paths for bringYourLibrary and sourceless keys ([40b456c](https://github.com/kaizen-Architecture/Kaizen/commit/40b456ca6f7dad84109bfdaf725a2f2c07fd7e28))
* **i18n:** fix reader module settings localization and default fallbacks ([43ba936](https://github.com/kaizen-Architecture/Kaizen/commit/43ba936c9723f9aa40c006b445888b6c3487190d))
* **i18n:** harden serverSideTranslations dynamic imports across all pages for production builds ([323778b](https://github.com/kaizen-Architecture/Kaizen/commit/323778b03343026870d1271ccc84d19cd6d854f3))
* **library:** default minChaptersForDownload to 10 when adding from Plan to Read ([2d20a40](https://github.com/kaizen-Architecture/Kaizen/commit/2d20a408ed689b8b5787ddb78097b83bcf124f72))
* **library:** dynamic import serverSideTranslations in getServerSideProps ([1c76c81](https://github.com/kaizen-Architecture/Kaizen/commit/1c76c8128a67e01bf859ef8c70cde18e894f0c2d))
* **library:** hide add manga button in plan to read filter view ([7311848](https://github.com/kaizen-Architecture/Kaizen/commit/7311848d5e7345eed1d04c32af692b450b229776))
* **library:** resolve request approval race and restore backlog addition ([e8ae44d](https://github.com/kaizen-Architecture/Kaizen/commit/e8ae44d24c73b9f2d5ac14fdc9ba473fe027b854))
* **library:** restore missing imports for serverSideTranslations, components, and hooks ([4c695a5](https://github.com/kaizen-Architecture/Kaizen/commit/4c695a57e9ee691839d20e812064a78d7523501f))
* **library:** support adding manga to Plan to Read backlog with chapter threshold ([87fe747](https://github.com/kaizen-Architecture/Kaizen/commit/87fe747c8b50f7f0395bf85744a00a6595095eec))
* **mangal:** isolate temp directories and add queue cancellation ([489b549](https://github.com/kaizen-Architecture/Kaizen/commit/489b549d8c5ffcc8883dbcfdd8f880c0e0514fea))
* **mangal:** retry on transient HTTP 5xx errors and network timeouts ([9ca6619](https://github.com/kaizen-Architecture/Kaizen/commit/9ca6619416191ad73160231602910812042b9521))
* **navbar:** add planToRead nav item and fix filter query param detection in both navbars ([985cb84](https://github.com/kaizen-Architecture/Kaizen/commit/985cb84c11e50c34d096ce7ef7dada50eb02feb1))
* **nav:** hide global management settings link from READER role users in ReaderNavbar ([a82fbe3](https://github.com/kaizen-Architecture/Kaizen/commit/a82fbe30d04371936370dda3edabb3e4bc9ecf84))
* **nav:** revert router.push back to window.location.href to resolve navigation freeze ([ee5bad3](https://github.com/kaizen-Architecture/Kaizen/commit/ee5bad35987368cc771f2603c3bb611fee5f8482))
* prevent theme flicker and settings tab flash on reload ([ae40eba](https://github.com/kaizen-Architecture/Kaizen/commit/ae40eba12631a9b4af6ce8cce32e8e6d505507a2))
* prevent theme flicker and settings tab flashing on navigation by using router.push and server-side props ([848888e](https://github.com/kaizen-Architecture/Kaizen/commit/848888ed53de7feff138ac5a6b31e148f054c04e))
* **reader-nav:** fix SPA router transitions, initialize synchronous readerMode and remove system settings link from ReaderNavbar ([e8fcb9c](https://github.com/kaizen-Architecture/Kaizen/commit/e8fcb9c906a58e58fcf434937177d430ab8f2a77))
* **reader-nav:** restore window.location.href in ReaderNavbar and fix Menu Select portal interaction ([e1afe2c](https://github.com/kaizen-Architecture/Kaizen/commit/e1afe2ca2ebc75aae61fed9a2fe66dde8be40a59))
* **reader:** add planToRead filter with user request filtering; add SSR theme hydration; fix navbar active states for filter params; show AddManga button in planToRead management tab ([2a68c08](https://github.com/kaizen-Architecture/Kaizen/commit/2a68c0816d07d6092e2d08233ff2d57be6982d5d))
* **reader:** preserve readerMode when navigating to settings from reader interface ([a639428](https://github.com/kaizen-Architecture/Kaizen/commit/a639428075aa29c808044c1c4fea1c9140d23ccf))
* **reader:** restore manga requests with user-scoped notifications and scraper concurrency limit ([fbf77b1](https://github.com/kaizen-Architecture/Kaizen/commit/fbf77b172231a5bb9f83b4a21854f3a7e308fedb))
* resolve chapter index mapping offset mismatch in downloadChapter ([ae8a208](https://github.com/kaizen-Architecture/Kaizen/commit/ae8a2084f7e8df80ab5757f7d6e3805b8dcf2d2f))
* **search & settings:** fix auto-search re-trigger loop, isolate reader settings & add missing i18n keys ([b6718a1](https://github.com/kaizen-Architecture/Kaizen/commit/b6718a11f55c3a58e82aa1fc6dbafe8d1d973de7))
* **settings:** add auto-healing DDL columns check for missing database schema fields ([6d17bcc](https://github.com/kaizen-Architecture/Kaizen/commit/6d17bcc6b3658cc7f75d84ff433904ac387dd061))
* **settings:** add safe defaults and error handling to integrations settings panel ([66aa29f](https://github.com/kaizen-Architecture/Kaizen/commit/66aa29f3dde306c2e1d4b7d5fc522846c21a5c5d))
* **settings:** use Prisma library relation connect in importExternalManga ([506fd3b](https://github.com/kaizen-Architecture/Kaizen/commit/506fd3b0f047f3aa28a44d7e57d5be37b37efcba))
* **theme:** add SSR theme hydration to eliminate desktop flicker; fix navbar active state conflict between /library and filter params ([a2175de](https://github.com/kaizen-Architecture/Kaizen/commit/a2175de631fbb405cd8b473c1773279e61e43660))
* **theme:** eliminate light/dark flicker with sync cookie read on init ([8dd440c](https://github.com/kaizen-Architecture/Kaizen/commit/8dd440cbbe7b6dc108b742b19fd8f557a418ad2f))
* **theme:** eliminate light/dark flicker with sync cookie read on init ([c8aebcb](https://github.com/kaizen-Architecture/Kaizen/commit/c8aebcb1a2ab9ceb70c62f7af5ba10bb0fd90e6c))
* **theme:** fix ReferenceError: theme is not defined in header ([299b3e5](https://github.com/kaizen-Architecture/Kaizen/commit/299b3e59b0e8781b986f02fab32f392f833e0adf))
* **theme:** fix TypeScript catch clause for compatibility ([68cc4a5](https://github.com/kaizen-Architecture/Kaizen/commit/68cc4a5744c7dba4098973defbc245529fb392fe))
* **theme:** improve visibility and contrast in light theme and organize settings ([bf68e7f](https://github.com/kaizen-Architecture/Kaizen/commit/bf68e7f0ccd21b8d64a36109aa6d1050ae62ad12))
* **theme:** merge main for theme flicker fix + reader translations ([0049123](https://github.com/kaizen-Architecture/Kaizen/commit/0049123e4f06328db934b0c137f2890e7e5ef606))
* update cookie on mount to resolve system theme flash ([75a3d06](https://github.com/kaizen-Architecture/Kaizen/commit/75a3d064f64ce2adb739c283a993c2ef274428e4))
* **user-settings:** add missing Center import from @mantine/core in UserSettingsModal ([c2a7f30](https://github.com/kaizen-Architecture/Kaizen/commit/c2a7f30f105a7bdd0f30a9981ef092638987a284))
* **ux:** eliminate theme flicker and fix active navbar item on route change ([d8ca9ee](https://github.com/kaizen-Architecture/Kaizen/commit/d8ca9eec7e9a377d8428ec1d472d068b0c2d3019))


### Reverts

* remove getInitialColorScheme - caused React hydration failure in Next.js SSR ([df45c67](https://github.com/kaizen-Architecture/Kaizen/commit/df45c674dea89b2d9599b5e328cc461bdc6458dd))

## [1.14.1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizen-manga-downloader-v1.14.0...kaizen-manga-downloader-v1.14.1) (2026-05-27)


### Bug Fixes

* **reader:** persist reading settings and add double-click/hotkey fullscreen ([b0444e0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b0444e064710f4da8cf99bc2419918fd62c62446))

## [1.14.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizen-manga-downloader-v1.13.0...kaizen-manga-downloader-v1.14.0) (2026-05-27)


### Features

* complete dual-panel reader, backlog thresholds, database independence, and tablet swipe zoom optimizations ([7ebcdaf](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7ebcdafb1883d471a1c43e74b5c718975dd12d4c))
* merge cbz reader and routing fixes ([ebd02c9](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/ebd02c91cca6ac63c554c1f84277c777dccebd42))
* **navigation:** introduce independent ReaderNavbar and global mode switch ([7ab2ce6](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7ab2ce6ddb0bd3a36d5a2aabcc9c4244fa0a0b75))
* **prisma:** add migration for reader progress and backlog fields ([c5a8052](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/c5a80525c0cbc17741c83f70410b445bb01c1565))
* **reader:** add fullscreen toggle and vertical gapless continuous image view setting ([6dc9992](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6dc99925e6f707ffc45fc7417adc9811c8ba4b55))
* **reader:** add persistent floating settings button on the left edge for easy mobile/tablet access ([6048457](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/604845741ebb5b32ee5a77146de828ab4394c367))
* **reader:** enhance UI layout, add preloading, local progress saving, and settings switch toggle ([12f5271](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/12f5271c694f363dd308868efcf21c72679c52a2))
* **reader:** introduce isolated ReaderLayout + ReaderHeader for full modular separation ([96df973](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/96df973b1425a0a598edeaaaa82b96ffaa04acb4))
* **reader:** make KaizenNavbar render different items based on readerMode ([3bf4edc](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/3bf4edc8581e035e79b2ecb79b4e3ccc752f59a8))
* **reader:** move Reader module toggle to General settings + wire to real DB setting ([d7f06ab](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/d7f06abb04c409109fccc29615242aa060f9192e))
* **reader:** two independent navbars (KaizenNavbar + ReaderNavbar) with route swap in _app.tsx ([b12ed91](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b12ed9199797e9b62cfad62fdcfe9411450e1a23))
* split library into reader and manager modules and fix menu active state ([7791f68](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7791f68250d5b7e3888c4c583f61610dacf863f9))


### Bug Fixes

* **auth:** correct user password check in session verification and hide Add Manga option in Reading Mode ([2812b24](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/2812b243f5787086552314c9460df129df06842f))
* **auth:** fix validateApiToken logic when authentication is disabled globally ([1964d0b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/1964d0b41d0e248061f01db4817cf3da1b5af75f))
* **build:** add missing icon imports (IconStar, IconClock, IconBookmark) to navbar ([dfc6851](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/dfc6851c3f00ddb48617fb29dd5bc375044657c6))
* finalize navbar translation, routing sync, defaultProps, and tsconfig build noise ([f89182c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f89182c25c7c637c0bdf495e932ce5a92abba38f))
* **library:** constrain LoadingOverlays inside relative-positioned containers to prevent blocking navbar navigation ([59b3432](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/59b34320d7bbe9cfc32f058530817a282faf4eac))
* **library:** derive filter directly from router.query to fix menu shallow nav ([17958a8](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/17958a8ba95bad9abeedd8a2d859c0db3a7079d3))
* **library:** prevent sort on undefined error and add query error handlers ([cda452d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/cda452d8042eec5254cfe55cf2617ff97bc73f69))
* **library:** resolve react rules of hooks crash by moving bookmarkedQuery to top ([61da560](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/61da560ba4f3cbe99b531412c8fd258ba766cfeb))
* **navbar:** restore navbar.tsx from main via git checkout to fix UTF-8 encoding corruption from PowerShell redirect ([c701cf8](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/c701cf897803c17bba8f5541a0f2fa02b54b4943))
* **navbar:** simplify router.push without shallow routing ([4d31c72](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/4d31c72daf61d91102201562958a3a1a9f94e5ed))
* **navbar:** use .finally() instead of .then() for reliable navigation handling ([fa8532f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/fa8532fa1f32bc8f2b2e3fe4bdf01e43d1822d26))
* **navbar:** use IconBook instead of IconBookOpen to fix build error ([c0d26ef](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/c0d26ef8262943a3167d49639f3bc9443ae0958a))
* **navbar:** use router.replace for same-path nav to trigger re-render on query changes ([60a12e2](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/60a12e2b73741afdc76d74405a9ce0cd027212f2))
* **nav:** functional setState in readerMode effects ([f88724e](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f88724ed8ae8653675b0b413ca536f0341aa2719))
* **navigation:** remove reader items from KaizenNavbar to fix ReferenceError ([318fa8c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/318fa8c90af13a3592e0608451c48e839596971c))
* **nav:** make menu and setting tabs reactive to query parameter changes ([e21e2c3](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e21e2c34e96ee7f525d7db1b91a6e7b07e08daf2))
* **nav:** remove key remount hack, fix shallow routing and restrict UI for reading mode users ([c4e538b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/c4e538bdc81ce877b6469ee1716f2e0801b247df))
* **nav:** replace undefined in router.push with explicit href to fix client side routing ([63aa565](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/63aa565f7f3eeac1bd279eeeb94d743d307ec06e))
* **nav:** resolve shallow query routing by passing key to app page Component and listening to asPath in query effects ([33ebb89](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/33ebb893c5f74a3acdefda7e3d4f9746f1cce5f3))
* **nav:** use window.location.href in KaizenNavbar ([897596f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/897596fffc23e4022a6b8257ba36d4e234fe067b))
* **reader/library:** derive filter from router.asPath instead of router.query for proper re-render on query changes ([605e103](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/605e103e660337003246ba80826078ad20f20175))
* **reader/library:** force re-render on routeChangeComplete via routeKey state so filter updates on nav click ([935d75f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/935d75f3fda6d8fb813737200c3320dcf51d6f64))
* **reader/library:** use reactive state for filter to ensure page updates on nav item click ([1f6dea8](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/1f6dea8291fecc4728f2e19bd726d6c2506ad270))
* **reader:** add settings FAB trigger and allow native scroll in fitMode width ([9de3e9d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/9de3e9dbf6555235a1d9c0949ccb5df86ece5d91))
* **reader:** fix getServerSideProps locale type and simplify navbar navigation ([8ee9f55](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/8ee9f559590952ef9dcbc75e1a16324be88d85af))
* **reader:** fix session cookie parsing, replace panel selector with switch, hide downloads in read-only mode ([90304ff](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/90304ffc996b2731e72f97a811a7f71c4cd22216))
* **reader:** fix vertical native scrolling on mobile and correct fitMode contain default ([515276a](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/515276a457117b69446e1afa05ad9239aba03169))
* **reader:** resolve eslint consistent-return and dependency hook warnings ([8a93216](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/8a93216cb973e9af6ad1d459531c7582e208783c))
* **reader:** restore isMounted effect and fix bookmarksQuery refs ([3778c9c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/3778c9c47c8d2844669075f3a2611329f9689c39))
* **reader:** support Fit Mode in vertical direction and group selectors into settings Menu on mobile/tablet ([4b9668a](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/4b9668aba41d1ba7edefb74778afc7a3505d3e88))
* resolve navbar routing issues and translation fallbacks ([6cbce73](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6cbce732497375aa992720110813af8ff09d40df))
* resolve navbar routing issues and translation fallbacks ([0950482](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/095048233f1c877063bb16824ee3c53c28f63adb))
* resolve navbar routing issues and translation fallbacks ([061955b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/061955beea1d7a82467238996d6b1d9e39ac56f7))
* resolve reader library and chapter navigation freeze by forcing page reloads ([058d670](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/058d6707005d99ba9c44c6b1c5990402766ca874))
* resolve routing sync blocks and hide settings/management icons in reader mode ([d75ab9f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/d75ab9fb9ab59450d192578a5133a408fb56322d))
* restore reader navbar with settings link and performance optimizations ([91b725f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/91b725f1722373bd0dd80b34111695fbd8e5aea3))
* restore shallow routing and fix container cache permissions ([7a21fc4](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7a21fc49cb0505e64b04603f23e75c4a868492be))
* **search:** make panelMode in SearchControl reactive to page routing/navigation ([8fdcd92](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/8fdcd9298f169172659fb90513da24092986d1ab))


### Performance Improvements

* add staleTime to AuthGuard settings query ([6e430c4](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6e430c4e34c7eed968dae1659900ef49e9072dd8))


### Reverts

* temporary rollback of isolated ReaderLayout ([b6c48e6](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b6c48e6aeb0e38d1b6f5579ea51e565339d2d2a4))

## [1.13.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizen-manga-downloader-v1.12.0...kaizen-manga-downloader-v1.13.0) (2026-05-21)


### Features

* add SERVICE role, role editing, Paperback dashboard stats, api call tracking and fix dynamic staging tags ([9c2cbd4](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/9c2cbd46227233a85be094909aa6e2c6f454b479))
* Paperback UA detection, API audit log in maintenance, fix integration card visibility and status ([716bd72](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/716bd7263bac5b293d859029c1b54138944a4465))


### Bug Fixes

* **ci:** remove Docker staging-latest push from feature branches in check.yml ([aecb962](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/aecb962a0692905415c090cca23c4ec9ba26e1e7))
* serve manga covers via secure proxy URL instead of raw Base64 payload in REST API ([2c7e8ec](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/2c7e8ec4ffcaa9c56f6606c968b1c297dddca4e7))
* translate all hardcoded strings in maintenance tab for EN/ES locales ([fb916cb](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/fb916cbe464ba80ed681077aa238408d69da2009))

## [1.12.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizen-manga-downloader-v1.11.1...kaizen-manga-downloader-v1.12.0) (2026-05-19)


### Features

* **db:** add dedicated database panel, backup export, and recovery/restore ([80fa761](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/80fa761520f96ee13dbcd742f733b6553b4f3a1c))
* **db:** add dedicated database panel, backup export, and recovery/restore ([0b9c016](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/0b9c0167d3e991413aee2874c02381d8b5a9af53))


### Bug Fixes

* **build:** solve compilation errors on database restore and mangal sources list ([efdb5ec](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/efdb5ec8a3bf3c2dc8bbd8b6e1043072718e2a1d))
* **favicon:** force browser cache bust for new Kaizen favicon ([e310465](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e3104659154c1a0539e0e311e91c00dd0ad72efd))
* **favicon:** force browser cache bust for new Kaizen favicon ([e870ecf](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e870ecf733132194baac831e30749f55b974156b))


### Performance Improvements

* **mangal:** add cache and in-flight promise coalescer for search queries ([187e9da](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/187e9da08829422816eea53438f66466fef90bb4))
* **mangal:** add cache and in-flight promise coalescer for search queries ([5efc25c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5efc25c5f90a12a184038ecb98314854f3bbfe31))

## [1.11.1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizen-manga-downloader-v1.11.0...kaizen-manga-downloader-v1.11.1) (2026-05-18)


### Bug Fixes

* **db:** increase database connection pool limit to 25 to prevent timeouts ([7574011](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/757401159d451d5acf0d122b7696eecf4da337e7))

## [1.11.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizen-manga-downloader-v1.10.0...kaizen-manga-downloader-v1.11.0) (2026-05-18)


### Features

* add detailed server diagnostics and logs for Kavita and Komga scans ([972b6bc](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/972b6bce8d0b9aec3d31819892f036ff6b6fecb6))
* add REST API to integrate with other apps ([b72ba02](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b72ba02feb956212dab35fb5daaba1d564371577))
* add users translation key to common locales for correct sidebar switching ([85eb0dc](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/85eb0dc95edf98ace15b2147cade6af4a3482e7b))
* **api:** add public /api/v1/info endpoint and display build commit in header ([3746b85](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/3746b8511854730ddad78064825be81a1e7145f7))
* **api:** expand REST API filters, PATCH mutations, real-time ServerLogViewer settings, and failed recovery i18n ([86f78b5](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/86f78b598f7dfcfdd0c9991fb656e7cb45452093))
* decouple web login auth from rest api toggle while keeping users page visible ([2445378](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/2445378f3fe251c7410a77377dc92485e63fdee3))
* embed Swagger UI documentation directly on-page and fix users session activation UX ([2c84df0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/2c84df05ddfcfd520b91511959d97bd9d509af6d))
* enforce consistent api and auth enabling and disabling state dependencies ([b870dd4](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b870dd4be3503fd4837174a64123af530ecd5514))
* implement automatic source swapping and pre-download chapter index validation ([6acc65f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6acc65ff537f01b8682a2e605f88937a0b2986ca))
* implement premium user profile card and working logout flow in navbar ([ec8b8b5](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/ec8b8b54ac845643f7682439c1ca261087d2fc8f))
* **integrations:** add manual retry table and percentage tracking for failed metadata integrations, fix prisma connection pool exhaustion ([c756002](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/c756002911c8355c8a07ae35c310ce863edefc0b))
* **logs:** add dynamic runtime server log level selector ([c3dc18b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/c3dc18b710e5c6f118b9016a7cd22ec359a82066))
* modular REST API with per-user token authentication ([a410441](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a410441828ee14f6ff98d677380b102be3fe58c7))
* native integration support, dashboard modular refactor, and CI fix ([d941f62](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/d941f622e01380011284eaa0f14f1fec5f82cb04))
* split developer settings and REST API toggle to a premium dedicated Desarrollo tab ([99c7cfa](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/99c7cfa4d7d82cafcae4e6a1073f71108e2ade23))
* **ui:** convert settings menu into a collapsible sidebar accordion and expand page layout ([243e16e](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/243e16eeb27fdbab26b31b0a98833daf3a8304d2))


### Bug Fixes

* add python3 to Dockerfile and copy kavita_inject.py to dist during build ([58a48ba](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/58a48bafcf06179d3314d566b4de1338cc316fbb))
* apply ultra-safe download logic to prevent missing flags and chapter mismatch ([3e2fa3c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/3e2fa3c8bc7ff0b5d29947f259e203582b768067))
* **build:** dynamic import logger in index.ts to fix nextjs webpack browser build ([66f9df5](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/66f9df556aef829745b40ac7ece7ad40cde9ce4d))
* connect kavita sync button and improve integration logging ([ce31a6e](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/ce31a6eaa4a3f5b95ea437d78ac0193c23880325))
* correct logger import paths in integration utils ([f5a906c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f5a906c3d29f2b3988c0349862b92f8abe513434))
* **db:** restrict prisma query logs to development environment ([a568bce](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a568bce74788a24d465d369c9c4cf70899a86ab1))
* **docker:** declare ARG after FROM to fix unknown gitCommit and buildDate gotcha ([79de543](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/79de54361183636dd33eeffb78884837867618d1))
* **i18n:** load settings namespace on all sidebar pages, bake git commit into info.ts API ([ce59dc7](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/ce59dc74d3dc515a26e21ca540969c8951db35ac))
* **kavita:** add robust fallback path resolution for kavita_inject.py inside nextjs trpc router context ([bef3e01](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/bef3e015fa5ac0df7fa64d41a97c2ff1517eef0f))
* **kavita:** use os.tmpdir() for tempXmlPath to avoid EACCES permission denied errors in read-only production directories ([83c94b0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/83c94b0097b2f8b1c67053d5953c1cb17d82c61c))
* **kavita:** validate CBZ magic bytes before python injection to skip corrupt files early ([40b4baf](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/40b4baf91fe54e272bd2bb633a4de01da9e77c39))
* **logs:** replace worker-based pino transports with custom synchronous write stream to bypass nextjs webpack thread resolution bugs ([3a5fe18](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/3a5fe187172a5d489f492c7898179f0079155f51))
* **logs:** resolve Docker container log file path to /logs/kaizen.log by default if env is empty ([c504f1a](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/c504f1aa72bf50a53800b5621fb2afeb91a7fd6a))
* **mangal:** always use index picker '1' for fuzzy fallback searches to prevent invalid manga picker pattern errors ([43bfaf2](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/43bfaf2d26977fde23cdcdd5e72a2a41f73c6648))
* pin pnpm to version 8 for node 18 compatibility ([9a0fd6c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/9a0fd6c9a306cb74c26b5f38408a030adb137305))
* prevent duplicate downloads by matching chapter names in findMissingChapterFiles ([81a7ace](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/81a7ace0c386800ee9a6499236457e5b1e8add15))
* remove CI cache to resolve path input error and ensure stability ([9f0f6fc](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/9f0f6fc5ca6f1f483dd6f6e81ea3a4ae9ea4b615))
* remove ghcr.io tags to prevent 403 forbidden error on push ([6fba1f0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6fba1f0f9b387dd01dc3ca6ee2de864da552a9cf))
* resolve vertical cutoff and horizontal overlap issues on mobile and tablet ([5284e5d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5284e5d5dc5bdd9ab432a02ecc692f849a87986e))
* **router:** restore missing closing brace on manga query procedure ([bef3831](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/bef38315a9fa6b67eab23e4d5af6b5961fa1cdb9))
* sanitize manga titles in kavita metadata injection and chapter deletion ([b640a19](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b640a19bee4b6a8eb724270927d00eadc1790b0a))
* **sidebar:** enable sidebar scrolling, translate maintenance to English, add insecure context logs copy fallback ([e7e63af](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e7e63afb0c58def01faa2a04f93435131739d090))
* **swagger:** restore public/swagger.json for Swagger UI docs ([b16f2b9](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b16f2b9c36411d0ef581e74391e78876ed6501e4))
* unify CI workflows with stable action versions to resolve pnpm installer failures ([5eb1ab3](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5eb1ab3f1c2a9b721d13717860905c1286f15518))


### Performance Improvements

* **logs:** read huge log files backwards in chunks to avoid OOM and the 2 GiB limit error ([9544534](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/9544534f32bdb278dc6e6019c091b775a6f85f12))
* optimize library db query and scheduler cron memoization, replace swagger with custom api explorer ([2274cc5](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/2274cc56a706e5529c4479beb531fcb567ac53a8))

## [1.10.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.9.0...kaizoku-v1.10.0) (2026-05-15)


### Features

* add TopManhua lua scraper based on AI prompt template ([f4a62b7](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f4a62b76708f7b4dd3f4039b3f4772d4ec2ea38a))
* import MangaDex and MangaKatana production scrapers from secondary repository ([748f1b3](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/748f1b3fbcc0830d8ecfab32ad7821cd06f27bad))

## [1.9.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.8.0...kaizoku-v1.9.0) (2026-05-14)


### Features

* implement multi-repo cloud sync, standalone accounts module, dynamic planner distribution graph, and context-aware scheduler cleanup ([d349a54](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/d349a54596c4f509654c2df5aa6fb0d4ec9b1b9d))

## [1.8.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.7.1...kaizoku-v1.8.0) (2026-05-14)


### Features

* sub-sistemas de Auditoría Ligera de Estados, Seguridad Multi-Usuario y Gráfica Dinámica ([b1a3ede](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b1a3ede2e97f85ff44082be0b89dbd32ea0ec2d7))

## [1.7.1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.7.0...kaizoku-v1.7.1) (2026-05-14)


### Bug Fixes

* **scheduler:** mapear los estados 'RELEASING' y 'FINISHED' de AniList a las pestañas y selectores de publicacion en el scheduler ([dbb3fbb](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/dbb3fbb42b6868c95e41094ab3851734fa2b5d84))


### Performance Improvements

* excluir descripciones largas (summary) de la consulta principal del catalogo de mangas para evitar exceder el limite de 4MB de respuesta en Next.js Serverless API ([e1bcb3d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e1bcb3d4e5add6bb750db1662f1c42f206493978))

## [1.7.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.6.1...kaizoku-v1.7.0) (2026-05-13)


### Features

* add i18n support and language switcher ([8f8f283](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/8f8f28326984f6a968785e14ceefabd50abca870))
* add initial sources management section (Phase 1) ([f02c80c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f02c80ceac1417c7d2c47aa62eee97426962015d))
* add KAIZEN_ environment variables with KAIZOKU_ fallback for backward compatibility ([d72d90d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/d72d90d5ab0a761db899ad68035ae286ac161188))
* add manga locking system to scheduler to prevent overwriting manual intervals ([03e5c47](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/03e5c4780a6c1354b1113fffecff463b09dce1da))
* complete internationalization for library and manga detail pages ([e1dc1ad](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e1dc1ad37401db5c1aedd0dccd2e3f6761119c27))
* complete rebranding to Kaizen Manga Downloader, blue theme, and smart scheduler optimizations ([11f7ef1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/11f7ef1bcc2744e7bcb8237f086a1e71efbe88ad))
* complete sources management and settings migration ([d878d99](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/d878d993a794229fb3b864a772c390dcd4bf6504))
* dashboard v1.1, mangadex rate limit fix, and deployment ready ([fb1d636](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/fb1d6361937b67c180dafad7e2f9347bdc96760a))
* dynamic app version in header (v2.0.0-kaizen) ([7fad3b6](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7fad3b6dbc69c4b7428a4233bb5623365ff0a3f4))
* finalize favicon fixes, i18n support, and startup optimizations v2.2.5-kaizen ([ecbd522](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/ecbd522dbc6fb531a41346eee52785b8fdf028fd))
* implement advanced dashboard failure management ([7417a45](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7417a45f8c7634bbe65b00ab6ff8a8f090859d97))
* implement smart auto-deactivation system for failed sources ([305db21](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/305db210aacaeae3b7eaeabd41c8d60563dd41c2))
* implement source origin tracking, manual upload and favicon fallback fixes ([5c74746](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5c747466efc85712bc21684b70454f6e6f37a2c0))
* implement sync by source and update rate limit logic ([dfa1a70](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/dfa1a70632f0df1225f08f2ccf00b45cafa0a2cf))
* improve download queue visibility and actions ([7f2e191](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7f2e191ae43c007f2ea184cd1ffdd8e1d22cb28c))
* improve error messages for better observability (v2.0.2-kaizen) ([1b8784c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/1b8784c63d090121d33ec98fe1b561d63a11990a))
* improve mobile/tablet responsiveness and migrate theme color to indigo ([4c04f14](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/4c04f14d25940e387f4f829d34726fda022e70f9))
* individual chapter deletion (v2.1.0-kaizen) ([cb7f4fd](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/cb7f4fd9445bb772e4cbef5395e90118c8dd6835))
* merge anilist fallback fix ([e885e25](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e885e25f7480055634220d071427e62eb60cc985))
* merge definitive search fix for long titles ([79c98cc](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/79c98cc9b79a8912e4691d91ffd11d711d0738f1))
* merge origin fixes ([36c4a54](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/36c4a54681a97270b9e3ed30feab9673771a1462))
* merge PR [#22](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/issues/22) smart auto-deactivation + favicon/i18n fixes v2.2.5-kaizen ([7bf43b5](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7bf43b57b94f1e1a4a3362c79b0719a72f9df859))
* merge search mode fix ([0e01ccc](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/0e01cccbfe08fc371779ef894fa7e4370f459c1c))
* merge user fixes for mangal search logic ([5bb18bd](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5bb18bdaeecd636f22a743eb44f15e0f0913c396))
* **metadata:** add intuitive file upload input to manual override modal allowing custom local device images ([dc20289](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/dc202899af858b0ee80137318b9cc3dabb1a06e2))
* **metadata:** automatically download and save manual cover edits as cover.jpg to satisfy Komga/Kavita integrations ([ac28184](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/ac28184bcf997976a3bebfef67fb63211e71ab1a))
* **metadata:** implement manual metadata override modal and modular priority fallback providers ([b45d807](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b45d8074d8ab0f415794659058a45c68530cae00))
* redesign sources page with active/inactive columns and file toggle logic ([bc3562d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/bc3562d15614e2fb0ea4c4ad657c167a02e6cfff))
* rediseño del scheduler inteligente organizado por pestañas de estado de publicación, override en vivo y acciones de optimizacion masivas ([3650069](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/3650069d61fc3b147511a5a3565f346593529774))
* refine comprehensive UX/UI omni-experience ([6e92d60](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6e92d6090e826b4d388e42a26c092d0931896640))
* replace LoadingOverlay with Skeleton in MangaPage ([abae577](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/abae577e135396eb91e6f41655aa5fa11b60ee91))
* replace LoadingOverlay with skeleton loader on manga page ([f5a10f0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f5a10f04a4d485268bfaf74f4a9979d42926a485))
* scheduler progress visibility and dashboard navigation ([08ba516](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/08ba516d77c22c9c2e2e3d3f5a015b4c6fb4c52d))
* simplify download queue UI and add history cleanup (v2.0.1-kaizen) ([77b622d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/77b622dbcaff0a3aa892fa00d33d18445c6bca89))
* soporte multi-fuente en creacion de manga, recuperacion quirurgica de capitulos y limpieza del repositorio ([907b407](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/907b4071b99575ac253fa2449dde2212def32336))
* stabilize UI and optimize performance v2.2.2-kaizen ([952aeeb](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/952aeeb4a64cd2e383da48b8e5c38a4e557ca55a))
* support multiple sources per manga with priority fallback ([64e2cb7](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/64e2cb7d48e3a05f721c826d8a932b4779f6e85e))
* throttled bulk retry + download queue modal ([304ef5a](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/304ef5af3e039e4566f97943041834207744e1aa))
* **ui:** implement kaizoku redesign plan v2.0 ([4424078](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/4424078b968967fd66161ec2a4af73770f890ce3))
* update kavita integration to update specific libraries, when specified ([#96](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/issues/96)) ([7432d05](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7432d0565c6e630a35dd9b0f98a52d6d52fb00b0))
* upgrade Scheduler V2 with timezone awareness, advanced editor, and auto-stagger all ([a72c6ad](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a72c6ad7f89cb9ce79dc156a0d4b36d6918a48c0))
* **ux:** Add aria-labels and tooltips to icon-only buttons ([5b069f4](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5b069f41b94dc10ad24136ba06aa3072906737ba))


### Bug Fixes

* actually fetch chapters during search and add query shortening fallback ([9c39546](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/9c39546c69c2a0afd12ceb9b36d0c832fb30b640))
* add @ prefix for mangal chapter filtering ([e47b74c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e47b74c71bc59b6de2d299b2c1e5bf3eba5c2108))
* add missing useRouter import in dashboard page ([1dcebb4](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/1dcebb4f61554afb9729ad3f274b95c48653d97d))
* apply search fallback logic to getChaptersFromRemote to fix queueing issues ([64f29ac](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/64f29acb64a2acc41a57a363d4d317db3672a7e7))
* complete translation dictionaries with all missing keys ([ed1aceb](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/ed1aceb51907512fb38fc56de4f0464efd898294))
* correct 'results' variable declaration ([fee2988](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/fee2988a41bc8f1b48a28336940531aa1658f1e1))
* **dashboard:** missing backend procedures for failure management ([efcdac1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/efcdac1eca4fb0552dea97aa05163faab86b0ed8))
* eliminar trabajos fallidos huerfanos de BullMQ de forma automatica al borrar una fuente de un manga ([5e235f4](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5e235f4a7551bf9735f835c5fcc23a61eafd29e3))
* ensure download command uses the same search mode as the initial search ([f002be1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f002be1467cf7819dbbef78031764b04e7bc5d48))
* explicit type casts for optimized prisma queries ([d69ac8f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/d69ac8fe1637eb3761d92955fbc58ff97d504082))
* hard-force mangal.ts search logic update ([e5f56cd](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e5f56cdb038a154009d807f2d0f2ebccf9a3de2a))
* implement Anilist fallback for manga metadata and detail retrieval ([cfe3422](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/cfe34221512286c2e2538e6f5e4b3906e43ccca5))
* implement search fallback without Anilist to avoid empty results ([bec0bb2](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/bec0bb26177583e2f97b5ca61db57e9119713dec))
* improve auto-stagger logic to support re-staggering daily crons ([731a59a](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/731a59a94a389308f74671b0860a0e831ed25721))
* include next-i18next.config.js in docker image ([4065572](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/4065572f4be5ae9f544953b85f11a479c6d3c2b0))
* include sources in all manga queries to fix compilation ([6cad280](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6cad2804262fa22fc39da6df91c0f4fe77b2f812))
* library chapter count and improve file scanning regex ([26cd691](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/26cd6910933de4f79c168e677fac0bdf299decc3))
* **library:** include chapters in manga query to fix missing counts ([623de4d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/623de4da033a82dc218d935f0017972b7bb39dd8))
* make auto-stagger range inclusive and improve cron detection with trim ([214d9fd](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/214d9fdece2ce2561f9e4a2c895589a2d1ea14b8))
* make MangaSources more robust and update types ([2320878](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/2320878560cccbebb14038431bab1b0061aea5bf))
* **metadata:** resolve silent failures in manual cover image sync by raising next API body parser payload size to 10mb, preventing UI string overrides, and using reliable commas splitting for data URLs buffer generation ([33b4495](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/33b4495e897638afa9b6a26206345363e0ac6d6a))
* **mobile:** add responsive hamburger menu for portrait mode ([61faf42](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/61faf425adc8bf228faba9be3246d92a9f4e24d6))
* **mobile:** optimize header layout and responsive search bar ([6dc0843](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6dc08433f943b2d54251ac94a91dace67d068878))
* properly expand 'all' sources and search in parallel ([95f5092](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/95f50925615cbd4e6ba8cc34d739cf7c231e08ec))
* resolve client-side crash in header search and restore summary data ([bcc4a00](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/bcc4a00bbe63eca624de2edba34a7dda147d2fce))
* resolve frontend type mismatches and missing MultiSelect import ([be45633](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/be45633b0b1dbfce32e21d616f177ebc37d246c6))
* resolve mangal index panics and prisma unique constraints ([065e253](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/065e253c0cb332e72aef3d4517f1aa255cec611d))
* resolve multi-source search bug and improve robustness with parallel execution ([cfb9466](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/cfb9466c70aa86db41043dec2744662f57e68173))
* resolve pnpm not found in docker startup script ([04fbeed](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/04fbeedd230b6d22a0544314fe4c09d8f410e26f))
* resolve Prisma Query Engine missing error in Docker ([380c309](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/380c309642cef9b2c0ed0986dee3b16ab3788b9e))
* resolve remaining merge markers and unify i18n logic in UI components ([6ea76f6](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6ea76f65b4ede3d5caabe23ecec64a6680f7eee3))
* resolve Synology deployment error (CRLF to LF) and implement multi-source selection support ([aff7301](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/aff7301a6d507c4953d42d2550c04177c111bd81))
* resolve syntax error in sources router caused by merge markers ([b044699](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b0446998694b8d8f8119fdeb2ec3a298d62749fe))
* resolve typescript errors in checkChapters worker ([f2b6a4f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f2b6a4f6caa90436339a920c58af3aec17ac27bd))
* restore react imports and remove duplicate notifications in scheduler ([2cdbd11](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/2cdbd115ac7ccd16ec76a7a89e7fe399f315d999))
* revert [@prefix](https://github.com/prefix) in mangal --chapters filter, invalid pattern for all sources ([e39d6aa](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e39d6aa619c5e1bb782c7787ce58e2f7f9c6778e))
* revert internal service rename for retro-compatibility ([179d6d2](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/179d6d20bd365409c5fb097bc3129cc2be73b49c))
* stabilize download process (Mangadex fallbacks, explicit indexing, and database upserts) ([8890890](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/8890890b2a18e512c27c9fcbb751e519918b15f9))
* **ui:** resolve fatal hook order violation and missing dayjs relativeTime plugin causing vertical details view crash on rotation ([a023d43](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a023d434d6ef1ea9cde4afa7a4a810bed357f580))
* use prisma validator for better type safety in checkChapters ([5a4415b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5a4415b8338d5d761eacb6a2c618c48c82c526b9))


### Performance Improvements

* limit manga fetching to id in out-of-sync procedures ([e17b884](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e17b8845d10975ea715ae81198333887f02660af))
* optimize O(N^2) complexity in chapter filtering and synchronization ([fdbb95a](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/fdbb95ab2bc392cf516fc239f929196cd0d9993f))
* optimize prisma queries and add index for out-of-sync chapters ([a2262f9](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a2262f9933c8c666657df15de240b6d423781692))
* optimize startup queue scheduling and further reduce trpc payload ([4b9c8d6](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/4b9c8d689e35638dfefb265c8e08c16f36bb867a))

## [1.6.1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.6.0...kaizoku-v1.6.1) (2023-02-07)


### Bug Fixes

* clear mangal cache when checking out of sync chapters ([6578201](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6578201736b2c7e523f1e2a0518802dd7fb3154c))
* use correct height for badge ([1ffdcae](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/1ffdcaed4b1ed8c17842f639dc74a2b5ee861a21))

## [1.6.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.5.1...kaizoku-v1.6.0) (2023-02-07)


### Features

* add links to navbar history items ([67bb111](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/67bb111e77457dba768703ce36a4504936dfacc0))


### Bug Fixes

* use binary engine ([#75](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/issues/75)) ([08662bb](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/08662bb72ffa75704d67a4a1aac1d2bd861341bc))
* use smaller card and title ([9dc7536](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/9dc7536767e218803a6a78ca349eb9012be138d4))

## [1.5.1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.5.0...kaizoku-v1.5.1) (2023-02-01)


### Bug Fixes

* try other date information from fs for `Download Date` if birthtime is not present ([d01aa98](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/d01aa985fa22e867b17e2d3e9a444e759129d18d))

## [1.5.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.4.1...kaizoku-v1.5.0) (2023-01-28)


### Features

* add ability to fix out-of-sync chapters ([6100e6c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6100e6c8809b133e52d714e2be0091bfbc447100))
* show out of sync chapters for each manga ([6b4dd53](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6b4dd53a8ef4cc3e33d5cdcee1d13654905b0fbb))


### Bug Fixes

* add jobid for bulk operations ([e0a939b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e0a939b7ec90651441dcb2fd03c8e39c1086ff76))
* check if the remote source has any chapters before marking ([a4d787d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a4d787d5390859b59299480ade6db332e8c738e6))
* remove leftover chapters when fixing out-of-sync ones ([5713cd6](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5713cd6f0cf51cda801c6007792e9a2bc91b52cf))
* remove title on smaller screens ([eb918d8](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/eb918d8969298195fadecf7b9d4b3b61f14a5175))
* search all mangas from mangasee ([de19737](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/de197373a1b3935b72cc9df16a22a4998974b3f2))

## [1.4.1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.4.0...kaizoku-v1.4.1) (2023-01-14)


### Bug Fixes

* update mangal to 4.0.6 to prevent chrome crashes ([f3d2b23](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f3d2b2330e8dfc7c86f117e64f152458f4d3f566))

## [1.4.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.3.1...kaizoku-v1.4.0) (2023-01-07)


### Features

* add refresh metadata button to cards ([cba8a74](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/cba8a74e9314b0b59d49196cd2ec97b30a9c0bc2))


### Bug Fixes

* show theme mode toggle shortcut ([f75c878](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f75c8782572a1f19c3b5bb3a80935b4baeebd53b))

## [1.3.1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.3.0...kaizoku-v1.3.1) (2022-12-10)


### Bug Fixes

* read port env variable after app.prepare ([0756894](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/0756894e29eb8be5f48dfe8f72ee21162bc2c67c))
* replace chown usage to speed up startup ([4d68ae9](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/4d68ae9a2cb7a4e4051fca94938c596cffbf451f))
* use unpaged param for komga series ([d4786d2](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/d4786d24eb2a7bfc22895c02dc591d5da1aa23d3))

## [1.3.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.2.1...kaizoku-v1.3.0) (2022-11-24)


### Features

* add kavita integration ([c19ee02](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/c19ee02dbd3feaf265e3c979f5f13cbbab42de40))


### Bug Fixes

* use correct env variable ([579d8d0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/579d8d0d3a2a4f78d4f3d45b12d8524ce65d53f7))
* use exact parameter instead of first during manga match ([aa4e32d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/aa4e32dd3d1ca09414498c19ce484b2603537c8f))

## [1.2.1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.2.0...kaizoku-v1.2.1) (2022-11-04)


### Bug Fixes

* pass include anilist manga to search ([a93da58](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a93da58a87e7a7b1ed9b57b81e43ac692c9d47aa))

## [1.2.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.1.1...kaizoku-v1.2.0) (2022-11-04)


### Features

* add apprise support ([7d6fe34](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7d6fe34db6c77a5d1b274da036cf8669fef6058d))
* add dark mode ([22f6689](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/22f6689f2306db619ec669497371bc92d6154ab4))
* add komga integration ([04c521d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/04c521de5b4b429172990fe45c579a3883fdc752))
* add settings table ([5cb4457](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/5cb44571830b014e62984e13ba7dbbe21d334622))
* add settings ui ([45980ec](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/45980ecb8b1883fbcc27bc159b7a89035ca96978))
* update mangal to v4, allow updating existing manga metadata ([43b2693](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/43b26938d4d158365ceaac1b80ef9800f70e9ceb))


### Bug Fixes

* auto size search results ([f8eb9c6](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/f8eb9c65f1a08baf9f208996413ebac85ee808f8))
* check the length of the tags and genres ([073fe01](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/073fe0166fa78c2e418f5c5a833eae370e8969da))
* disable search if there are no library created yet ([a18d166](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a18d1668596a6877a820a4262a792e44eef28154))
* don't overflow on latest downlods ([52ca56b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/52ca56b04776417a733ba98b0fc8d68b6b47c1a0))
* focus on library input ([9abb2f8](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/9abb2f846f755ae61e61c6d1d41f92bfe35eeccb))
* remove jobId from updateMetadata jobs ([99877bb](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/99877bb45aa543e1cfbf81afd74e8920cb3058a9))
* remove ongoing download jobs if exist ([e9f6bfe](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e9f6bfec237996a1b7355b0968ce5f3f15222ca9))
* remove trailing undescores from sanitized manga names ([c8c463d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/c8c463d6e12221af0bd130c9c47e5f75c365a5be))

## [1.1.1](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.1.0...kaizoku-v1.1.1) (2022-10-28)


### Bug Fixes

* prevent incorrect image generation ([31075fd](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/31075fd7aceb3d9dfe603541a52dd165d30e82c7))

## [1.1.0](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/compare/kaizoku-v1.0.0...kaizoku-v1.1.0) (2022-10-27)


### Features

* add ability to bind manga metadata to another anilist id ([a3a9252](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a3a9252bc8a613e570ea3df312b49a7e923cb9df))
* add support for custom interval. closes [#12](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/issues/12) ([a7323d8](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a7323d8c4c45312a551c8e82472e4bcd982bca08))
* implement update popup for metadata and interval ([e82d934](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e82d93452a7745603d5d9cdb2a93fc949d3ab79f))
* reschedule checkChapter jobs on startup. closes [#14](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/issues/14) ([ab14475](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/ab1447533bb888189778d47033323c3c1da1df73))


### Bug Fixes

* check for out-of-sync chapters ([caf6720](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/caf6720dacda4de28d8da2a5bf61442f55384245))
* don't store completed notification jobs ([373fc3b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/373fc3b8bd46b86fbc8f21cf362772b9d629b9b9))
* filter out empty lines when getting the sources ([b150575](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/b150575b7f1d869bd214ee4be707b1dec892c046))

## 1.0.0 (2022-10-22)


### Features

* add cascade on delete ([e09b656](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e09b656917a59e8a47cf67b077d1311be83ca9e4))
* add interval option to manga selection ([fb9dc13](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/fb9dc133cf9071b04f6f3f7c434991e5f28be620))
* add manga detail page ([707560e](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/707560ef2fe3ce02c5031ad2cb336a21f1dd8344))
* add manga route ([0bfc47d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/0bfc47d8a5979b5af952c850e6504c49c8f1961d))
* add mangal to docker image ([95bb65a](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/95bb65a2b65ede4af15338b1b0f28cf74f7ac806))
* add metadata ([a2c3d60](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/a2c3d605d4534c9ba704122367cd85356b77e2f3))
* add new manga card ([127382d](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/127382d220368b8bc7247db80c536d36ab8ecc41))
* add new manga to spotlight actions ([ae65666](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/ae65666aafb2cad523c1e16b0dc256997e9326d6))
* add scheduling ([bce4832](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/bce483282bc90ba7770a2d070affe59ab6842617))
* add search to header ([87f23cc](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/87f23cc8858415585cea16509af48612b45f5db7))
* add skeleton to main page ([787bbba](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/787bbbacfab6295332824cf6429a1385e501ec60))
* cancel job if exists ([130c339](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/130c3393734bdf850297808009cd0ccbffc08286))
* dockerize application ([5743227](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/57432270a5ce39ddbcdbb852fb1ef3fc09cbcfca))
* implement add manga ([8c45e0c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/8c45e0cb1aa543bfa2938fe2a7713f4ca0baf35f))
* implement nav bar ([6e9a6a4](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/6e9a6a4e018bea1c22386aa4987c55788d6fb956))
* implement remove files option to modal ([355c1ae](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/355c1aebde3d7283fbc548b990c656ca61f1cba1))
* initial commit ([7ed5e4f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7ed5e4f2e10125737a061c66a1fd343fa641c6e7))
* polish main page ([bdefdfc](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/bdefdfc3fc22fbcd4884408cf5f63e9e9173b45e))
* restrict height of the manga metadata in details page ([7aac2ef](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/7aac2ef54931bcad6c22c93b81165057678ea073))
* show source and interval in details ([155a367](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/155a367f1e47c4a3dc3542c5fa32e78c49b68236))
* sync db with files ([e6b6f64](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/e6b6f64513708b602af1a64f65647885dea6f611))
* use custom server for downloader ([077a7ba](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/077a7ba2f4adcf8d34a4a7ca62ac76f9cafb2d79))
* use mantine ([2ba146b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/2ba146b330a088f04715bedde1fa7bdb82a7d9db))


### Bug Fixes

* add alt to header image ([0152736](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/015273613c65bfc2deb8a826a465aa1338437acb))
* create single instance for prisma client ([879250c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/879250c0238c8f2c1f9b4139518b3bd4c0a556d4))
* dont create multiple prisma clients ([cea8da2](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/cea8da23abd990b40196661cb7843475590483c3))
* filter empty result ([977b3d8](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/977b3d8c321cfe6a37b74b3880adce46cfa7643d))
* hide navbar if window is too narrow ([1abe552](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/1abe552f23781763282bca2f498e36d6f3cb5bb3))
* rate limit notifications ([20ada9b](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/20ada9ba1abb69594e1998cda347b9faaec2d037))
* remove metadata when manga is removed ([76b688f](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/76b688f889d6d87d8951626013c7d0c901d388df))
* remove minutely from intervals ([bc5b14c](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/bc5b14c1c071e3b6ef09f2d40bd5515fb4ca941b))
* search selection ([216b926](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/216b9261e04e91a78c7e6729cc4b86c24be520b9))
* show error if user tries to add same manga ([cc2d6dd](https://github.com/kaizen-Architecture/Kaizen-Manga-Downloader/commit/cc2d6dda60a2854951c50d7e148dc0409f400276))
