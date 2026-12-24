# Native mobile verification checklist

These checks must be executed on an Android emulator or physical device. Mocked React Native Jest tests are not evidence for this checklist.

Status: **PARTIAL**. The debug app launched on `Medium_Phone_API_37.0` (`emulator-5554`, Android 17 / API 37, 1080x2400, density 420, about 411dp width). Guest, Buyer and Seller shells rendered. Remaining checklist items below are still outstanding, including a ~360dp profile, a second narrow phone, large font scale, TalkBack and Maestro. M7 is not locally accepted.

## Later device-acceptance update (2026-12-24)

The historical status above is retained. A later Android run recorded 411 dp, 360 dp and 320 dp layouts, font scales 1.0 / 1.3 / 1.5 / 2.0, measured 48 dp targets, Maestro 3/3, and TalkBack navigation. Seller tabs now show `Orders` while the screen title and accessibility name remain `Purchase orders`.

M7 remains **not locally accepted**. TalkBack Hindi announcement and spoken utterance text were not fully verified. Details and evidence paths are in `docs/milestones/M7_NATIVE_DEVICE_ACCEPTANCE_REPORT.md`.

## Required evidence

Capture screenshots and device metrics for:

1. Guest home/navigation
2. Buyer home/navigation
3. Seller home/navigation
4. Role switching
5. Narrow-screen layout near 360dp and a second narrow phone
6. Large font scaling
7. Hindi text rendering

## Scenarios

- Guest shows Home, Categories, Search and Sign in only
- Buyer shows Home, Search, Cart, Orders and Account only
- Seller shows Dashboard, Products, Purchase orders and Account only
- Role switching remounts the shell and does not keep the previous role tree
- Development fixture remains marked as not production authentication
- No horizontal overflow, clipped tabs or content hidden behind system navigation
- Safe-area insets keep the fixture header and bottom tabs usable
- Scroll the placeholder content
- Rotate if the device allows it; the current iOS host is portrait-first
- Measure role-switch and bottom-tab targets; Android minimum is 48dp
- Increase font scale and confirm navigation remains usable
- Confirm Inter for Latin text and Noto Sans Devanagari for Hindi
- TalkBack labels for role buttons and tabs

## Maestro flows

Prepared flows live in `apps/mobile/maestro/`:

- `app-launch.yaml` — app launch and Guest shell rendering
- `guest-buyer-seller.yaml` — Guest/Buyer/Seller navigation and role switching
- `hindi-scroll-and-tabs.yaml` — Hindi sample, tab changes and scrolling

Run them only after the app is installed:

```powershell
maestro test apps/mobile/maestro
```

Small-screen layout, large font scale, safe-area insets, 48dp touch targets, system navigation overlap and TalkBack still require a real emulator or device. Mocked Jest assertions in `layout-contracts.spec.tsx` only check source styles and host props.

Do not mark these flows passed unless Maestro actually ran against a device.

Observed on the Medium Phone run: Guest, Buyer and Seller shells loaded; Hindi sample text rendered; bottom tabs were visible above the system gesture area. Seller `Purchase orders` wrapped onto two lines in the bottom tab. That wrap, 48dp measurement, 360dp layout, font scale and TalkBack still need dedicated checks.

The later 2026-12-24 run re-checked those items. See `docs/milestones/M7_NATIVE_DEVICE_ACCEPTANCE_REPORT.md`. TalkBack remains incomplete, so this checklist is still not fully passed.

## Later TalkBack blocker-closure update (2026-12-24)

The historical status text above is retained. A later TalkBack session enabled TalkBack, moved accessibility focus to `थोक खरीद — Hindi shaping sample`, and captured TalkBack Display speech output showing that same string. Evidence is under `docs/milestones/m7-native-evidence/talkback/session-blocker-closure/`.

The acoustic Hindi announcement was not heard in that session. Manual listen steps are in `SESSION_NOTES.md`. M7 remains **not locally accepted**.

## Later manual TalkBack confirmation (24 December 2026)

The historical status text above is retained. A later manual listen confirmed that TalkBack spoke `थोक खरीद — Hindi shaping sample` audibly and understandably. Listener: User (manual physical listening verification). Exact clock time and an audio recording were not recorded. Details are in `docs/milestones/M7_NATIVE_DEVICE_ACCEPTANCE_REPORT.md` §19 and `docs/milestones/m7-native-evidence/talkback/session-listen-prep-2026-12-24/MANUAL_CONFIRMATION.md`.

That confirmation is separate from screenshots, accessibility-tree inspection, and TTS configuration. iOS device verification remains a documented Windows platform limitation and is not claimed as passed. Local M7 acceptance is recorded in the M7 report. This is not production readiness.
