# ADR-M7-003 — Native mobile application host

**Status:** Accepted  
**Date:** 24 December 2026

## Context

M7 delivered Guest, Buyer and Seller React Native shells in `apps/mobile`, but that package was a TypeScript UI library. It had no Android or iOS host, Metro bundler, native entry point or bundled fonts. Native device verification therefore could not run.

LLD §1.2, §2.1 and §20.9 require one React Native + TypeScript Buyer/Seller application. LLD §3 and §20 also require later native capabilities: Android Keystore / iOS Keychain session storage, Play Integrity and App Attest. The LLD does not name Expo or the React Native Community CLI as the host strategy.

The existing package already depends on `react-native@0.89.1` and `react@19.3.1`. ADR-M7-001 kept React Navigation and UI kits out of M7.

## Options considered

1. **Expo managed / Expo Router.** Fast scaffolding, but it adds a second application framework the LLD does not select. Later Play Integrity, App Attest and Keystore/Keychain work would still need native projects or config plugins.
2. **Expo development build / prebuild.** Produces native projects, but still introduces Expo as the host and upgrade path.
3. **React Native Community CLI bare host.** Generates the official Android and iOS projects for the already selected React Native version, keeps Metro as the bundler, and leaves native modules available for later LLD security work.
4. **Hand-written Android/iOS projects without the Community template.** Higher drift risk against React Native 0.89 Gradle, CocoaPods and New Architecture defaults.

## Decision

1. Use the React Native Community CLI bare host for `apps/mobile`.
2. Keep React Native `0.89.1` and React `19.3.1`. Do not introduce Expo, React Navigation or a UI kit.
3. Register the existing `MobileApp` shells from a native `index.js` entry point.
4. Resolve `@sabkuch/design-tokens` through the pnpm workspace and Metro monorepo config.
5. Bundle Inter and Noto Sans Devanagari as native font assets under the SIL Open Font License. React Native cannot use the CSS `font-family` stack from the token contract.
6. Keep the development role-switch fixture clearly marked. It remains presentation-only and is not authentication or authorization.
7. Do not treat a successful native compile as M7 device acceptance.

## Reasons for selection

- Matches the LLD React Native requirement without adding Expo.
- Exposes the Android and iOS projects needed for later Keystore, Keychain, Play Integrity and App Attest work.
- Reuses the React Native version already installed by M7.
- Avoids a navigation or component library that ADR-M7-001 excluded.

## Dependency implications

Runtime:

- `react-native@0.89.1`
- `react@19.3.1`
- `@sabkuch/design-tokens`

Native host tooling:

- `@react-native-community/cli`
- `@react-native-community/cli-platform-android`
- `@react-native-community/cli-platform-ios`
- `@react-native/metro-config`
- `@react-native/babel-preset`
- `@react-native/community-cli-plugin` (required explicitly by React Native 0.89)
- `@react-native/gradle-plugin` and `@react-native/codegen` as direct mobile dependencies so pnpm can expose the Android Gradle paths
- `react-native-safe-area-context`, already part of the React Native 0.89 template, for system-bar insets
- `@babel/runtime`

No new backend, navigation or design-token package is added.

## Android build requirements

- JDK 17
- Android Studio / Android SDK
- `compileSdk` / `targetSdk` 37
- Build-Tools 37.0.0
- NDK 28.2.13676358
- minSdk 24
- Gradle wrapper from the React Native 0.89 template
- `ANDROID_HOME` and platform-tools / emulator on `PATH`

## iOS build requirements

- macOS with Xcode 26.0 or later
- iOS 15.1 or later
- The generated React Native 0.89.1 Community CLI iOS host in this repository uses CocoaPods (`apps/mobile/ios/Podfile`)
- Bundle identifier is `com.sabkuchwholesaler`, matching the Android application ID

This Windows workspace cannot compile or run the iOS host.

## Impact on the existing monorepo

- `apps/mobile` becomes a runnable React Native application while remaining a pnpm workspace package.
- Existing Jest shell tests stay in place and remain mock-based. They are not native evidence.
- Root `pnpm build` continues to typecheck/emit TypeScript. Native APK/IPA builds are separate Android/iOS commands and require the platform toolchains.
- Metro must watch the workspace root so `@sabkuch/design-tokens` resolves.
- Admin, backend, migrations and M8 scope are unchanged.

## Consequences

- Device verification can start once JDK 17, the Android SDK and an emulator or device are available.
- iOS verification remains blocked on this Windows machine.
- Font rendering, TalkBack, safe area and touch-target measurements still need a real device or emulator run.
