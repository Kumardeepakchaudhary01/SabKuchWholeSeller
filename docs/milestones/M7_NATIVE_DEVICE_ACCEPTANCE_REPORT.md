# M7 native device acceptance report

Date: 2026-12-24  
Branch: `main`  
HEAD: `050738538743bff5164d1fbe04c62487b2cf4617`  
Commit/push during this task: none

## 1. Scope

This report covers remaining M7 native Android acceptance for the SabKuch Wholesaler React Native host: responsive layouts, Seller bottom-tab wrapping, font scaling, measured touch targets, TalkBack, Maestro, regression checks, visual review, and evidence.

It does not start M8. It does not add production authentication, payments, payouts, calling, or other live integrations. The Guest/Buyer/Seller role switcher remains a development fixture.

Production evidence gates P-01 through P-22 and DEC-01 through DEC-03 are out of scope and remain unsatisfied.

## 2. Environment

| Item | Observed value |
|---|---|
| OS | Windows 10.0.26300 |
| JDK | Temurin 17.0.21.1 |
| Android SDK | `C:\Users\DeepakKumar\AppData\Local\Android\Sdk` |
| ADB | 37.0.3 |
| App ID | `com.sabkuchwholesaler` |
| Metro | port 8081, PID 30344 during device runs |
| Maestro | CLI 2.14.0 from the official GitHub `maestro.zip` |
| Local services | `sabkuch-postgres`, `sabkuch-redis`, `sabkuch-localstack`, `sabkuch-meilisearch` healthy |

Android Studio, JDK, SDK, NDK, Gradle, and Metro were not reinstalled.

## 3. Devices and emulator profiles tested

| Profile | How it was produced | Result |
|---|---|---|
| Medium Phone, about 411 dp | `Medium_Phone_API_37.0`, 1080x2400, density 420 | Tested |
| About 360 dp | Same emulator with `adb shell wm density 480` | Tested |
| About 320 dp | Same emulator with `adb shell wm density 540` | Tested |
| Dedicated `SabKuch_360dp_API_37` AVD | 720x1600 @ 320 dpi | Did not reach ADB `device`; stuck on the Google boot logo |
| Dedicated `SabKuch_320dp_API_37` AVD | 640x1280 @ 320 dpi | Not used after the 360 dp AVD failed to boot |
| iOS device or simulator | Windows host | Blocked |

Density override changes logical dp width on the existing emulator. It is not a separate physical device. Metrics are in `docs/milestones/m7-native-evidence/device-metrics.txt`.

## 4. Screen-by-screen verification

Evidence root: `docs/milestones/m7-native-evidence/`.

### Medium Phone, about 411 dp, font scale 1.0

Directory: `medium-411dp/`

| Screen | Observation |
|---|---|
| Guest Home, Categories, Search, Sign in | Tabs on one row; Hindi sample visible; no horizontal overflow observed |
| Buyer Home, Search, Cart, Orders, Account | Five tabs on one row |
| Seller Dashboard, Products, Purchase orders, Account | Tab label `Orders`; screen title `Purchase orders`; four tabs on one row |
| Role switcher | Development fixture remains marked as not production authentication |

Seller `Purchase orders` no longer wraps onto two lines at this width.

### About 360 dp

Directory: `narrow-360dp/`

Guest, Buyer, and Seller tabs stayed on one row. Seller still showed `Orders` in the tab and `Purchase orders` as the title. Hindi sample rendered. Tabs sat above the gesture area.

### About 320 dp

Directory: `narrow-320dp/`

Guest four tabs stayed on one row. Buyer and Seller tabs wrapped to two balanced rows so labels remained fully visible:

- Buyer: Home / Search / Cart, then Orders / Account
- Seller: Dashboard / Products, then Orders / Account

Scrolled captures `buyer-home-scrolled.png` and `seller-dashboard-scrolled.png` show later placeholder content remaining reachable. Tabs stayed above the gesture area.

The development fixture occupies a large share of the 320 dp viewport. That fixture is `__DEV__`-only. Production shells would not include it.

### Keyboard

Current M7 shells have no text inputs. Keyboard covering of controls was not applicable.

## 5. Screenshots and saved evidence

| Area | Path |
|---|---|
| 411 dp default | `docs/milestones/m7-native-evidence/medium-411dp/` |
| 360 dp | `docs/milestones/m7-native-evidence/narrow-360dp/` |
| 320 dp | `docs/milestones/m7-native-evidence/narrow-320dp/` |
| Font 1.3 / 1.5 / 2.0 | `docs/milestones/m7-native-evidence/medium-411dp-font-1p3/`, `...-1p5/`, `...-2p0/` |
| Pre-fix wrap issues | `docs/milestones/m7-native-evidence/issues-before-balanced-wrap/` |
| TalkBack | `docs/milestones/m7-native-evidence/talkback/` and `talkback/session-final/` |
| Maestro | `docs/milestones/m7-native-evidence/maestro/` |
| Regression logs | `docs/milestones/m7-native-evidence/regression/` |
| Touch targets | `touch-targets.csv` / `.json` in the measured profile directories |

Each captured screen also has a matching UIAutomator XML dump.

## 6. Responsive test results

| Check | 411 dp | 360 dp | 320 dp |
|---|---|---|---|
| Guest / Buyer / Seller navigation | Pass | Pass | Pass, with Buyer/Seller tab wrap |
| Home, Categories, Search, Cart, Orders, Account, Dashboard, Products, Purchase orders | Pass | Pass | Pass |
| Horizontal overflow | None observed | None observed | None observed |
| Clipped tab labels | None after `Orders` tab label | None observed | None observed |
| Overlapping tabs and content | Tabs sit below the scroll area | Same | Same; two-row bar reduces visible body height |
| Safe area / gesture bar | Tabs above gesture indicator | Same | Same |
| Scrolling | Pass | Pass | Pass, verified with scrolled captures |

The 320 dp Buyer/Seller wrap is a layout adaptation for readable labels and 48 dp targets. It is usable. It is also a different tab arrangement from Guest at that width.

## 7. Font scaling test results

`allowFontScaling` remains enabled. Font scaling was not disabled globally.

| Scale | Result |
|---|---|
| 1.0 | Pass on 411 / 360 / 320 dp |
| 1.3 | Buyer and Seller tabs remained on one row; labels intact; Hindi readable |
| 1.5 | Tabs wrapped to balanced rows; titles remained visible; labels did not split mid-word |
| 2.0 | Guest wrapped to two rows; Buyer and Seller used balanced two-row bars; body content scrolled; later Seller journeys were reachable in `seller-purchase-orders-scrolled.png` |

At 2.0, some card body text is clipped by the scroll viewport until the user scrolls. That is expected for a scrollable placeholder body. Screen titles remained visible.

## 8. Touch-target measurements

Measurements used UIAutomator clickable bounds converted with `dp = px * 160 / density`. Source `minHeight: 48` was not treated as evidence.

| Profile | Clickable nodes measured | Failures below 48x48 dp |
|---|---|---|
| 411 dp, font 1.0 | 29 | 0 |
| 360 dp, font 1.0 | 29 on the original full pass; 22 on the post-fix key-screen remeasure | 0 |
| 320 dp, font 1.0, after balanced wrap | 29 | 0 |
| 411 dp, font 2.0, after balanced wrap | 22 | 0 |

Representative heights were 48.0 dp at default font and 56.4 dp at font scale 2.0. No documented exception was required.

Header actions other than the development role buttons are not present in the current M7 shells. Dialog actions are not present.

## 9. TalkBack results

TalkBack was enabled on the emulator (`touchExplorationEnabled=true`, TalkBack bound). Testing used keyboard traversal, explore-by-touch taps, and screenshots of the green accessibility focus ring.

Verified:

- TalkBack could be turned on for `com.sabkuchwholesaler`
- Focus rings were observed on Guest / Buyer / Seller role buttons, Buyer Account, Seller Products, Seller Account, and the development fixture banner
- Double activation opened Buyer and Seller shells and the Seller Purchase orders screen
- Seller tab accessibility name remained `Purchase orders` while the visible tab text was `Orders`
- Focus moved across interactive controls and did not trap on a single control
- Hindi sample `थोक खरीद — Hindi shaping sample` is present in the accessibility tree as text

Not fully verified:

- A TalkBack focus ring on the Hindi sample was not captured. DPAD and ADB explore taps repeatedly left focus on other nodes.
- After TTS became ready, logcat showed TalkBack speech audio-focus and Google TTS synthesis requests, but it did not record the spoken strings. Early TalkBack startup logged `TTS is not ready` for `TalkBack on`, `SabKuch`, and the fixture banner.
- This session could not independently listen to emulator audio.

TalkBack is therefore **tested with remaining gaps**, not marked fully passed.

Historical TalkBack files remain under `talkback/`. The later session is under `talkback/session-final/`. Some earlier filenames such as `focus-guest-button.png` show the fixture banner ring rather than the named control; those files are retained as historical captures and are not used as proof of that control's focus.

## 10. Maestro results

Maestro 2.14.0 ran against `emulator-5554`.

Flows:

1. `apps/mobile/maestro/app-launch.yaml`
2. `apps/mobile/maestro/guest-buyer-seller.yaml`
3. `apps/mobile/maestro/hindi-scroll-and-tabs.yaml`

Latest run after the balanced-wrap change:

```
[Passed] app-launch (10s)
[Passed] guest-buyer-seller (19s)
[Passed] hindi-scroll-and-tabs (39s)
3/3 Flows Passed in 1m 7s
```

Output: `docs/milestones/m7-native-evidence/maestro/maestro-run.txt` and `maestro-junit.xml`.

The flows use the development role switcher. They do not perform production authentication.

## 11. Regression test results

| Command | Result | Evidence |
|---|---|---|
| `pnpm format:check` | Pass | `regression/format-check.txt` |
| `pnpm lint` | Pass | `regression/lint.txt` |
| `pnpm typecheck` | Pass | `regression/typecheck.txt` |
| `pnpm --filter @sabkuch/mobile test:unit` | Pass, 5 suites, 20 tests | `regression/mobile-unit.txt` |
| `pnpm --filter @sabkuch/design-tokens test:unit` | Pass, 7 tests | `regression/tokens-unit.txt` |
| `pnpm --filter @sabkuch/admin-web test:unit` | Pass, 9 tests | `regression/admin-unit.txt` |
| `pnpm secret:scan` | Pass | `regression/secret-scan.txt` |
| `pnpm test:migrations` | Pass, 1 suite, 1 test | `regression/backend-migrations.txt` |
| `pnpm test:integration` | Pass, 9 suites, 48 tests | `regression/backend-integration.txt` |
| `pnpm test:e2e` | Pass, 2 suites, 8 tests | `regression/api-e2e.txt` |
| `.\gradlew.bat assembleDebug -PreactNativeArchitectures=x86_64` | BUILD SUCCESSFUL | `regression/android-assembleDebug.txt` |

Jest continues to print the existing `react-test-renderer is deprecated` warning. That warning did not fail the suites.

## 12. Issues discovered

1. Seller tab label `Purchase orders` wrapped onto two lines at about 411 dp.
2. Large font scales split tab labels mid-word, then a horizontal tab scroller clipped the last tabs.
3. `ScreenPlaceholder` `flex: 1` inside the shell `ScrollView` clipped card text at large fonts.
4. At 320 dp and at 1.5x / 2.0x font scale, wrapping left a single full-width `Account` tab on the last row.
5. Dedicated 360 dp and 320 dp AVDs did not boot to an ADB-online state.
6. TalkBack TTS was not ready at service start. Hindi TalkBack focus and spoken utterance text were not captured.
7. iOS verification cannot run on this Windows machine.

## 13. Fixes implemented

1. Seller purchase-orders route keeps screen title and accessibility label `Purchase orders`, and uses tab label `Orders`.
2. Bottom tabs use `numberOfLines={1}` and wrap instead of mid-word splitting or clipped last tabs.
3. After a wrap that would leave one orphan tab, the bar reflows to a balanced split: 3+2 for five Buyer tabs, 2+2 for four Guest or Seller tabs.
4. Placeholder content no longer uses `flex: 1` inside the shell `ScrollView`.
5. Development role switching remains `__DEV__`-gated.
6. Layout contract tests cover 48 dp minima, one-line tab labels, wrapping, Seller accessibility naming, and font scaling.

No new major dependency was added. Architecture was not changed.

## 14. Outstanding limitations

- TalkBack Hindi announcement and post-init spoken strings remain unverified.
- iOS native verification is blocked on Windows.
- 360 dp and 320 dp results come from density override on Medium Phone, because the dedicated AVDs did not boot.
- Current M7 screens are shells and placeholders. Catalogue, cart, checkout, and Seller operations are not implemented in this milestone.
- Keyboard overlap was not applicable because these shells have no text fields.
- `docs/PROJECT_PROGRESS_TRACKER.md` still describes M7 as not started. That tracker was left unchanged because this task did not ask for a milestone-status rewrite.
- Production gates P-01 through P-22 and DEC-01 through DEC-03 remain separate and unsatisfied.

## 15. Final acceptance decision

**B. NOT LOCALLY ACCEPTED**

Most Android layout, navigation, font-scale, touch-target, Maestro, and regression checks now have device or command evidence. M7 is not locally accepted because TalkBack verification is incomplete: the Hindi sample was not confirmed as announced TalkBack content, and spoken labels after TTS initialization were not captured.

This decision is local M7 acceptance only. It is not production readiness.

## 16. Blocker-closure review (2026-12-24)

This section records the later acceptance-criteria review. Sections 1–15 remain the earlier native-run record.

HEAD remained `050738538743bff5164d1fbe04c62487b2cf4617` on `main`. No commit or push was made. No application code was changed in this review. Historical evidence under `docs/milestones/m7-native-evidence/` was preserved. New TalkBack files are under `talkback/session-blocker-closure/`.

### 16.1 Authoritative sources used

- `docs/FINAL_LLD_v1.3.md` §§1.2, 2.1, 2.7, 20.7
- `docs/PRODUCT_REQUIREMENTS_v1.0.md` mobile application scope
- `docs/FRONTEND_DESIGN_SYSTEM.md` §§3, 4, 9, 11
- `docs/FRONTEND_IMPLEMENTATION_ORDER.md` Stage A
- `docs/decisions/ADR-M7-001-design-tokens-and-ui-shells.md`
- `docs/decisions/ADR-M7-002-admin-visual-identity.md`
- `docs/decisions/ADR-M7-003-native-mobile-host.md`
- `docs/mobile/NATIVE_VERIFICATION.md`
- `docs/mobile/ANDROID_NATIVE_HOST.md`

No TalkBack, 360 dp AVD, or iOS-device sentence was invented beyond these documents.

### 16.2 Specific determinations

| Question | Determination | Basis |
|---|---|---|
| Is iOS verification required for M7? | iOS host creation is in M7 scope. iOS device/simulator verification is required later and is blocked on this Windows machine. It is not claimed as passed. | ADR-M7-003: Windows cannot compile or run the iOS host; iOS verification remains blocked. Design system asks to verify Hindi rendering on Android/iOS. LLD requires one React Native Buyer/Seller app and later iOS Keychain/App Attest. |
| Are independent 360 dp and 320 dp AVDs mandatory? | No. The documents require narrow-phone / smaller-device layout checks, not a named independent AVD. | LLD has no AVD rule. Design system requires smaller devices and narrow mobile widths. `NATIVE_VERIFICATION.md` requires a profile near 360 dp and a second narrow phone. `ANDROID_NATIVE_HOST.md` asks to create those profiles. |
| Is density-override evidence acceptable for responsive layout? | Yes, for logical dp layout of these M7 shells. | React Native layout uses density-independent pixels. Override density 480 and 540 on the 1080 px Medium Phone produces 360 dp and 320 dp. Screenshots show the shells at those widths. This is not a separate physical device. |
| Is Hindi TalkBack spoken-output verification mandatory? | TalkBack device/emulator verification is mandatory. Hindi sample rendering is mandatory. Confirming that TalkBack can reach the Hindi sample and announce the correct text is part of that TalkBack run. Acoustic listen is required before spoken output can be marked passed. | ADR-M7-003: TalkBack needs a device or emulator run. Design system: screen-reader labels; test long Hindi strings and Devanagari shaping. `NATIVE_VERIFICATION.md`: TalkBack labels; Hindi rendering. |

### 16.3 Mandatory acceptance checklist

Classification key: **Passed**, **Failed**, **Unverified**, **Deferred**, **Blocked**.

| ID | Requirement | Class | Evidence |
|---|---|---|---|
| M7-01 | Shared design tokens used by mobile and Admin | Passed | ADR-M7-001; `packages/design-tokens`; token unit tests in `regression/tokens-unit.txt` |
| M7-02 | Guest / Buyer / Seller React Native shells | Passed | `medium-411dp/`; Maestro `guest-buyer-seller.yaml` |
| M7-03 | Next.js Admin layout shell | Passed | `apps/admin-web`; `regression/admin-unit.txt` |
| M7-04 | Loading / empty / error primitives | Passed | mobile/Admin unit tests |
| M7-05 | Development fixture marked, not production auth | Passed | screenshots; `__DEV__` gate |
| M7-06 | Android native host builds and launches | Passed | `regression/android-assembleDebug.txt`; emulator launch |
| M7-07 | Native compile is not acceptance; device/emulator run required | Passed | this report and evidence tree |
| M7-08 | Guest / Buyer / Seller navigation and role remount | Passed | screenshots; Maestro 3/3 |
| M7-09 | Layout near 360 dp and a second narrow phone | Passed | `narrow-360dp/`, `narrow-320dp/`, `device-metrics.txt` |
| M7-10 | Dynamic font scaling 1.0 / 1.3 / 1.5 / 2.0 | Passed | `medium-411dp-font-*` |
| M7-11 | Android 48×48 dp touch targets | Passed | `touch-targets.csv` / `.json` |
| M7-12 | Hindi / Devanagari rendering | Passed | Hindi sample visible in Guest/Buyer/Seller captures |
| M7-13 | Safe area; tabs above gesture area; scrolling | Passed | profile screenshots, including 320 dp scrolled captures |
| M7-14 | TalkBack labels for role buttons and tabs | Passed | earlier TalkBack focus rings; Seller tab name `Purchase orders` |
| M7-15 | TalkBack can enable, navigate, and announce shell controls | Passed | `talkback/session-final/`; `talkback/session-blocker-closure/talkback-enabled-initial.png` |
| M7-16 | TalkBack can reach the Hindi sample and expose the correct text | Passed | `talkback/session-blocker-closure/hindi-talkback-focus-final.png`, `emu-mouse-swipe-right-02.png` |
| M7-17 | Hindi TalkBack spoken announcement is understandable and correct | Unverified | Overlay text matches the sample. Acoustic listen was not completed. See `talkback/session-blocker-closure/SESSION_NOTES.md` |
| M7-18 | Maestro or Detox mobile E2E | Passed | `maestro/maestro-run.txt` 3/3 |
| M7-19 | Format, lint, typecheck, unit, secret scan, migrations, integration, API E2E | Passed | `regression/` |
| M7-20 | Playwright Admin E2E | Unverified | LLD §20.7 and ADR-M7-001 require Playwright. No Playwright suite or run evidence is present. Admin Jest tests are not Playwright evidence. |
| M7-21 | iOS native device/simulator verification | Blocked | Windows host; ADR-M7-003 |
| M7-22 | Independent 360/320 AVDs | Deferred | Not mandatory. Custom AVDs failed to boot. See §16.5 |
| M7-23 | Catalogue, cart, checkout, Seller operations, live auth/payments | Deferred | Out of M7 shell scope |
| M7-24 | Production gates P-01–P-22 and DEC-01–DEC-03 | Deferred | Remain unsatisfied |

No mandatory Android layout, token, navigation, font-scale, or 48 dp requirement was found failing in this review. No application code change was made.

### 16.4 Previously passed criteria

The earlier native run already had evidence for M7-01 through M7-15, M7-18, and M7-19, except that Hindi TalkBack focus had not been captured. Those earlier files remain in place.

### 16.5 Newly verified criteria

- TalkBack Display speech output overlay was enabled and captured.
- TalkBack explore-by-touch reached the Hindi sample.
- TalkBack linear swipe navigation reached the Hindi sample.
- The focused Hindi node text and the speech overlay text were both `थोक खरीद — Hindi shaping sample`.

Density-override rationale: independent AVDs are not required by the LLD or ADRs. The existing 360 dp and 320 dp screenshots remain acceptable logical-width evidence.

Dedicated AVD failure, recorded without a repeated boot of the same configuration:

- Only one system image is installed: `android-37.0/google_apis_playstore/x86_64`.
- `SabKuch_360dp_API_37` and `SabKuch_320dp_API_37` were hand-cloned from Medium Phone with `hw.gpu.enabled=no`, `PlayStore.enabled=no` on a Play Store image, leftover snapshots/locks, and incomplete hardware keys.
- Previous boots stayed on the Google logo and never reached ADB `device`. Medium Phone was left running.

### 16.6 Remaining blockers

1. **Hindi TalkBack spoken output is unverified.** Overlay text is correct, but the acoustic announcement was not heard. Stereo Mix capture was silent. Manual listen steps are in `talkback/session-blocker-closure/SESSION_NOTES.md`.
2. **Playwright Admin E2E is unverified.** LLD and ADR-M7-001 still require it. This native review did not add Playwright.
3. **iOS device verification is blocked on Windows** and remains later work.

### 16.7 Regression in this review

No application code changed, so format/lint/typecheck/unit/backend/Maestro/assembleDebug were not re-run. The previous passing logs in `regression/` and `maestro/` remain the latest command evidence.

### 16.8 Final acceptance decision after blocker closure

**B. NOT LOCALLY ACCEPTED**

Mandatory local M7 criteria are still incomplete: Hindi TalkBack spoken output has not been acoustically verified, and Playwright Admin E2E has no evidence. iOS verification remains blocked on this Windows machine and is later work. Production gates P-01 through P-22 and DEC-01 through DEC-03 remain unsatisfied.

This decision is local M7 acceptance only. It is not production readiness.

## 17. Admin Playwright E2E evidence (2026-12-24)

This section records the later Admin Playwright run. Sections 1–16 remain the earlier native and blocker-closure record. Historical classifications in those sections were not rewritten.

HEAD remained `050738538743bff5164d1fbe04c62487b2cf4617` on `main`. No commit or push was made. M8 was not started.

### 17.1 Authoritative sources used

- `docs/FINAL_LLD_v1.3.md` §4.3 Admin navigation and §20.7 Playwright
- `docs/TECHNICAL_DECISIONS.md` test choices
- `docs/decisions/ADR-M7-001-design-tokens-and-ui-shells.md`
- `docs/FRONTEND_DESIGN_SYSTEM.md`

No backend Admin APIs, production authentication, or operational dashboard data were invented.

### 17.2 Playwright configuration

| Item | Value |
|---|---|
| Playwright | `@playwright/test` 1.66.1 |
| Browser | Chromium / Chrome for Testing 161.0.8219.4 (Playwright chromium v1260) |
| OS / Node | Windows 10.0.26300 / Node v24.18.0 |
| Admin server | `next build && next start --port 3012` |
| Base URL | `http://127.0.0.1:3012` |
| Config | `apps/admin-web/playwright.config.ts` |
| Scripts | `apps/admin-web` `test:e2e`; root `test:e2e:admin` |

`@playwright/test` was added because LLD §20.7 already selects Playwright for Admin. No other new runtime framework was added.

The suite runs against the production Next server so the existing Content-Security-Policy was not weakened for development `eval` or HMR.

### 17.3 Test cases

| Case | Result |
|---|---|
| Admin application launches and shell renders | Passed |
| All nine canonical navigation entries are present | Passed |
| Navigation, active state, heading and breadcrumbs update | Passed |
| Landmarks, skip navigation and empty-state copy | Passed |
| Keyboard skip navigation, tab order and visible focus | Passed |
| Loading, empty and error primitives on `/shell-states` fixture preview | Passed |
| Browser storage has no tokens; no `/api/v1/admin` requests | Passed |
| Selected token contrast samples | Passed |
| Shell usable at 1440×900, 1280×800, 1024×768, 768×1024, 375×812 | Passed |

The nine labels checked are Overview, Buyers, Sellers & Verification, Products & Catalogue, Orders & Fulfilment, Finance, Calls & Support, Reports & Analytics, and Risk, Access & Settings. The development fixture grants six permissions. Products & Catalogue, Calls & Support, and Reports & Analytics remain deferred `aria-disabled` items.

`/shell-states` is a marked development fixture preview so loading and error primitives can be observed in a real browser. It is not an operational dashboard.

### 17.4 Viewport, accessibility and security results

All five required viewports passed overflow, console, and page-error checks. At 768×1024 and 375×812 the drawer opened, closed with Escape, and returned focus to the navigation toggle.

Automated accessibility checks covered landmarks, accessible names, skip navigation, keyboard order, focus visibility, and Escape for the drawer. Selected contrast samples were body 14.92:1, sidebar 6.51:1, and active nav 11.31:1. These checks do not establish complete WCAG 2.2 AA conformance.

Security checks found empty local/session storage, no document cookies, no browser requests to `/api/v1/admin`, and no uncaught page errors on the passing run.

### 17.5 Counts and evidence

Final Playwright run: **13 passed, 0 failed, 0 skipped**.

Evidence is under `docs/milestones/m7-native-evidence/playwright/`:

- `execution.log`, `results.json`, `html-report/`, `environment.json`
- `screenshots/`
- `console/`
- `accessibility/contrast-samples.json`
- `security/browser-boundary.json`
- `regression/` format, lint, typecheck, unit and secret-scan logs
- Earlier failing runs retained as `execution-first-run.log` and `execution-second-run.log`

### 17.6 Regression after Playwright work

| Check | Result | Evidence |
|---|---|---|
| `pnpm format:check` | Passed | `playwright/regression/format-check.log` |
| `pnpm lint` | Passed | `playwright/regression/lint.log` |
| `pnpm typecheck` | Passed | `playwright/regression/typecheck.log` |
| Admin unit tests | Passed, 9/9 | `playwright/regression/admin-unit.log` |
| Full unit tests | Passed | `playwright/regression/unit.log` |
| Playwright Admin E2E | Passed, 13/13 | `playwright/execution.log` |
| `pnpm secret:scan` | Passed | `playwright/regression/secret-scan.log` |

Shared `package.json`, lockfile, CI workflow and Admin shell files changed, so full unit tests were re-run. Backend integration, API E2E, Maestro and Android assembleDebug were not re-run in this Playwright task.

### 17.7 Known limitations

- `pnpm install` did not complete on this Windows machine after `@playwright/test` was added. Every attempt that ran to completion failed with `ERR_PNPM_EPERM` while renaming package folders, and one hung attempt was stopped. The cause of the denied renames was not identified. Only `pnpm install --lockfile-only` succeeded.
- The Playwright, typecheck and unit results above therefore came from a manually repaired `node_modules`: `next` 16.5.3 was copied between pnpm store folders, `playwright` 1.66.1 was extracted from its `npm pack` tarball, and the Admin `next`, `@playwright/test` and `ts-jest` links plus the `next` and `playwright` command shims were created by hand. A clean `pnpm install --frozen-lockfile` followed by a re-run is still needed to confirm reproducibility.
- The suite was started by calling the Playwright CLI directly. The `test:e2e` and `test:e2e:admin` package scripts and the new CI steps have not been executed.
- Chromium was downloaded to a temporary tool cache, so another terminal may need `playwright install chromium` first.
- Automated accessibility checks are not a complete WCAG 2.2 AA audit.
- `/shell-states` is a development fixture preview, not a production Admin route contract.
- Hindi TalkBack acoustic verification remains a separate manual acceptance requirement.
- iOS device verification remains blocked on this Windows machine.
- Production gates P-01 through P-22 and DEC-01 through DEC-03 remain unsatisfied.

### 17.8 Current remaining M7 blockers

1. **Hindi TalkBack spoken output is unverified.** Acoustic listen was not completed.
2. **iOS device verification is blocked on Windows** and remains later work.

Playwright Admin E2E now has local run evidence. That does not complete the remaining manual and platform blockers.

### 17.9 Final acceptance decision after Playwright evidence

**B. NOT LOCALLY ACCEPTED**

M7 is not locally accepted. Hindi TalkBack acoustic verification remains outstanding. iOS verification remains blocked on Windows. Production gates P-01 through P-22 and DEC-01 through DEC-03 remain unsatisfied.

This decision is local M7 acceptance only. It is not production readiness.

## 18. Clean-install verification and TalkBack audio preparation (2026-12-24)

This section records later verification. Sections 1–17 remain the earlier native, blocker-closure, and provisional Playwright record. Historical classifications in those sections were not rewritten.

HEAD remained `050738538743bff5164d1fbe04c62487b2cf4617` on `main`. No commit, push, reset, or clean was made. M8 was not started.

### 18.1 Clean-install verification

`pnpm install --frozen-lockfile` completed successfully after Metro was stopped. The command logs show exit code 0, lockfile unchanged, and a second frozen install after targeted removal of leftover hand-made dependency artifacts also exited 0.

| Check | Result | Evidence |
|---|---|---|
| `pnpm install --frozen-lockfile` | Passed, exit 0 | `playwright/clean-install-2026-12-24/01-install-frozen-lockfile.txt` |
| Second frozen install after leftover removal | Passed, exit 0 | `playwright/clean-install-2026-12-24/03-install-after-targeted-removal.txt` |
| Lockfile hash | Unchanged `185002D28D8B472A0A5CB7991869DF3AFD837E75F3AB21DBE2E448FBAE499E2C` | `playwright/clean-install-2026-12-24/lockfile-sha256-before.txt` |
| Current tree | Installed lock matches `pnpm-lock.yaml`; Admin `next`, `@playwright/test`, and `ts-jest` are pnpm junctions | current `node_modules` inspection on 2026-12-24 evening |

The earlier `ERR_PNPM_EPERM` failures were reproduced by a rename probe while Metro was watching the workspace root, and the same probe succeeded after Metro was stopped. Passing tests were not used as install proof.

This later verification turn did not re-run the frozen install. Metro had been restarted for the mobile listening session, and the earlier install logs plus the current tree were conclusive.

### 18.2 Playwright execution

| Command | Exit code | Result | Evidence |
|---|---|---|---|
| `pnpm --filter @sabkuch/admin-web exec playwright install chromium` | 0 | Chromium already present after the clean-install download | `playwright/final-verify-2026-12-24/01-chromium-install.txt` |
| `pnpm test:e2e:admin` | 0 | 13 passed, 0 failed, 0 skipped | `playwright/final-verify-2026-12-24/02-test-e2e-admin.txt`, `results.json` |

The suite ran through the root package script. Viewports remained 1440×900, 1280×800, 1024×768, 768×1024, and 375×812. The nine-entry check now compares the rendered sidebar labels with the canonical nine. Drawer coverage now includes the Close navigation button as well as Escape.

These automated checks do not establish complete WCAG 2.2 AA conformance. The Admin development fixture is not production authentication.

### 18.3 Regression results

No application or configuration source changed after the clean-install regression runs. Those logs remain the latest command evidence. This later verification turn did not re-run them.

| Check | Result | Evidence |
|---|---|---|
| `pnpm format:check` | Passed, exit 0 | `playwright/clean-install-2026-12-24/regression/format-check.txt` |
| `pnpm lint` | Passed, exit 0 | `playwright/clean-install-2026-12-24/regression/lint.txt` |
| `pnpm typecheck` | Passed, exit 0 | `playwright/clean-install-2026-12-24/regression/typecheck.txt` |
| Admin unit tests | Passed, 9/9 | `playwright/clean-install-2026-12-24/regression/admin-unit.txt` |
| Full unit tests | Passed, 79 tests | `playwright/clean-install-2026-12-24/regression/unit.txt` |
| `pnpm test:integration` | Passed, 48/48 | `playwright/clean-install-2026-12-24/regression/backend-integration.txt` |
| `pnpm test:e2e` | Passed, 8/8 | `playwright/clean-install-2026-12-24/regression/api-e2e.txt` |
| `pnpm secret:scan` | Passed, exit 0 | `playwright/clean-install-2026-12-24/regression/secret-scan.txt` |
| `pnpm test:e2e:admin` | Passed, 13/13 | `playwright/final-verify-2026-12-24/02-test-e2e-admin.txt` |

Unit total is 1 + 7 + 8 + 20 + 34 + 9. The provisional repaired-environment logs under `playwright/regression/` are historical and are not the clean-install evidence.

Maestro and Android `assembleDebug` were not re-run in this verification. Shared mobile native code was not changed after the earlier M7 native runs.

### 18.4 Emulator audio preparation

The emulator was prepared for a physical listen. Preparation is recorded in `talkback/session-listen-prep-2026-12-24/README.md`.

Before preparation, media and TTS volumes were 0, accessibility volume was 1, and TTS language was unset. After preparation:

- SabKuch is in the foreground with TalkBack and touch exploration enabled.
- The Hindi sample is visible.
- Media, TTS, and accessibility volumes are 12 / 15 and unmuted.
- Android output is the built-in speaker.
- Windows default playback was not muted.

### 18.5 Actual acoustic verification status

Hindi TalkBack spoken output remains **unverified**. No person has confirmed hearing the announcement. Screenshots, captions, TTS metadata, and accessibility-tree text are not acoustic proof.

A Hindi voice is now installed and selected: Google TTS, Hindi (India), Voice I. That selection does not complete the listen.

### 18.6 Remote CI status

GitHub CLI is not installed. The repository has no configured git remote. No GitHub Actions run evidence is available.

The local workflow file matches the locally tested commands: frozen install, format, lint, typecheck, build, unit tests, migrations, integration, API E2E, Playwright Chromium install, `pnpm test:e2e:admin`, and secret scan. Remote CI execution remains unverified. CI was not reported as failed.

### 18.7 iOS limitations

iOS device or simulator verification remains blocked on this Windows machine. It is later work and is not claimed as passed.

### 18.8 Final acceptance decision after this verification

**B. NOT LOCALLY ACCEPTED**

M7 is not locally accepted. Hindi TalkBack acoustic verification is still outstanding. iOS verification remains blocked on Windows. Production gates P-01 through P-22 and DEC-01 through DEC-03 remain unsatisfied.

This decision is local M7 acceptance only. It is not production readiness.

## 19. Manual Hindi TalkBack confirmation and acceptance reassessment (24 December 2026)

This section records the later manual listen and the current acceptance reassessment. Sections 1–18 remain the earlier native, blocker-closure, Playwright, and audio-preparation record. Historical classifications in those sections were not rewritten.

HEAD remained `050738538743bff5164d1fbe04c62487b2cf4617` on `main`. No commit, push, reset, or clean was made. M8 was not started.

### 19.1 Manual listening confirmation

Listener: User (manual physical listening verification)  
Date: 24 December 2026  
Exact clock time: not recorded  
Audio recording or audio file: none

The user physically listened to TalkBack after swiping right to focus `थोक खरीद — Hindi shaping sample`.

| Check | Manual result |
|---|---|
| Audio heard | PASS |
| Hindi text understandable | PASS |
| English phrase spoken correctly | PASS |
| Audio clear | PASS |

The user confirmed that the spoken output was audible and understandable.

Evidence: `talkback/session-listen-prep-2026-12-24/MANUAL_CONFIRMATION.md` and section 7 of that folder’s `README.md`.

This result is manual listening confirmation. It is distinct from screenshots, accessibility-tree inspection, TalkBack captions, and TTS configuration evidence. Those earlier files remain preparation or tree evidence only.

### 19.2 Authoritative sources used for the reassessment

- `docs/FINAL_LLD_v1.3.md` §§1.2, 2.1, 2.7, 20.7
- `docs/PRODUCT_REQUIREMENTS_v1.0.md` React Native Buyer/Seller application scope
- `docs/FRONTEND_DESIGN_SYSTEM.md` §§3, 4, 9
- `docs/FRONTEND_IMPLEMENTATION_ORDER.md` Stage A
- `docs/decisions/ADR-M7-001-design-tokens-and-ui-shells.md`
- `docs/decisions/ADR-M7-003-native-mobile-host.md`
- `docs/mobile/NATIVE_VERIFICATION.md`
- `docs/IMPLEMENTATION_ROADMAP.md` Phase 6

### 19.3 iOS determination

| Question | Determination | Basis |
|---|---|---|
| Is iOS host creation in M7 scope? | Yes. The generated iOS host is present under `apps/mobile/ios/`. | ADR-M7-003 |
| Is iOS device or simulator verification mandatory for local M7 acceptance on this Windows machine? | No. It is a documented platform limitation and deferred verification. It is not claimed as passed. | ADR-M7-003: this Windows workspace cannot compile or run the iOS host; iOS verification remains blocked on this Windows machine. `NATIVE_VERIFICATION.md` requires the native checklist on an Android emulator or physical device. LLD requires one React Native Buyer/Seller app and later iOS Keychain/App Attest; it does not make an iOS simulator run a Windows local-acceptance gate. |
| Do later iOS checks remain required? | Yes, later, on macOS with Xcode. Design-system Hindi rendering and Stage A small-dimension layout checks on iOS remain deferred until that environment exists. | `FRONTEND_DESIGN_SYSTEM.md` §3; `FRONTEND_IMPLEMENTATION_ORDER.md` Stage A; ADR-M7-003 |

### 19.4 Current acceptance criteria

Historical classifications in §16.3 were not rewritten. Current status after later evidence:

| ID | Requirement | Current class | Evidence |
|---|---|---|---|
| M7-01 to M7-16 | Tokens, shells, Android layout, Hindi rendering, TalkBack labels and Hindi focus | Passed | earlier native and TalkBack evidence |
| M7-17 | Hindi TalkBack spoken announcement is understandable and correct | Passed | manual listen in §19.1 |
| M7-18 | Maestro or Detox mobile E2E | Passed | `maestro/maestro-run.txt` 3/3 |
| M7-19 | Format, lint, typecheck, unit, secret scan, migrations, integration, API E2E | Passed | `playwright/clean-install-2026-12-24/regression/` |
| M7-20 | Playwright Admin E2E | Passed | `playwright/final-verify-2026-12-24/02-test-e2e-admin.txt` 13/13 |
| M7-21 | iOS native device/simulator verification | Deferred | Documented Windows platform limitation; ADR-M7-003. Not claimed as passed. |
| M7-22 | Independent 360/320 AVDs | Deferred | Not mandatory. See §16.5 |
| M7-23 | Catalogue, cart, checkout, Seller operations, live auth/payments | Deferred | Out of M7 shell scope |
| M7-24 | Production gates P-01–P-22 and DEC-01–DEC-03 | Deferred | Remain unsatisfied |

Remote GitHub Actions execution remains unverified. That is separate from local M7 acceptance.

### 19.5 Remaining limitations

- iOS device or simulator verification remains deferred on this Windows machine.
- Independent 360/320 AVDs remain deferred and are not mandatory.
- Remote CI remains unverified.
- Production gates P-01 through P-22 and DEC-01 through DEC-03 remain unsatisfied.
- Current M7 screens remain shells and placeholders.

No mandatory local M7 criterion remains incomplete.

### 19.6 Final acceptance decision after manual TalkBack confirmation

**A. LOCALLY ACCEPTED**

Local M7 acceptance is granted for the Android native host, TalkBack Hindi spoken output, Admin Playwright shell checks, and the recorded regression evidence. iOS device verification remains a documented deferred platform limitation and is not claimed as passed.

This decision is local M7 acceptance only. It is not production readiness.
