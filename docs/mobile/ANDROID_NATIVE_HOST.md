# Android native host

This runbook prepares `apps/mobile` for a React Native Community CLI Android build. A successful emulator launch is recorded in the current machine status below.

Architecture: `docs/decisions/ADR-M7-003-native-mobile-host.md`.

## Required toolchain

| Tool | Required version |
|---|---|
| Node | `>=22 <25` from the monorepo engines; React Native 0.89 also accepts 22.13+ / 24.3+ |
| JDK | 17 |
| Android Studio | Current stable with SDK Manager |
| compileSdk / targetSdk | 37 |
| Build-Tools | 37.0.0 |
| NDK | 28.2.13676358 |
| CMake | 3.31.6 |
| minSdk | 24 |
| Gradle | Wrapper 9.4.1 from `apps/mobile/android` |

## Environment variables

```powershell
$env:JAVA_HOME = "$env:LOCALAPPDATA\Programs\Eclipse Adoptium\jdk-17.0.21.10002-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\emulator;$env:ANDROID_HOME\cmdline-tools\latest\bin;$env:PATH"
```

Install SDK packages:

- Android SDK Platform 37
- Android SDK Build-Tools 37.0.0
- NDK 28.2.13676358
- Android SDK Platform-Tools
- Android Emulator
- CMake 3.31.6, which ships Ninja 1.12.1 and avoids Windows 260-character native build failures
- A Google APIs or Google Play system image for a small phone, plus a second narrow-phone image

## Emulator

Create at least:

1. A profile near 360dp width
2. A second narrow-phone profile

Start the emulator, then confirm:

```powershell
adb version
adb devices -l
emulator -list-avds
```

## Exact workspace commands

From the repository root:

```powershell
pnpm install
pnpm --filter @sabkuch/design-tokens build
pnpm --filter @sabkuch/mobile start
```

In a second terminal, with an emulator or device connected:

```powershell
adb devices -l
pnpm --filter @sabkuch/mobile android
```

Equivalent install/launch commands after a debug APK exists:

```powershell
cd apps\mobile\android
.\gradlew.bat assembleDebug
adb reverse tcp:8081 tcp:8081
adb install -r app\build\outputs\apk\debug\app-debug.apk
adb shell am start -n com.sabkuchwholesaler/.MainActivity
```

On Android 17 / API 37, grant `ACCESS_LOCAL_NETWORK` when the debug build asks to reach Metro on `10.0.2.2:8081`. Loopback through `adb reverse` is a fallback if the packager host is set to `localhost:8081`.

Record device model, Android version, `adb shell wm size` and `adb shell wm density` during a real run.

## Maven Central access

If `repo.maven.apache.org` returns HTTP 403, Gradle cannot resolve Kotlin or React Native artifacts. This Android host lists Google's public Maven Central mirror ahead of Maven Central:

```
https://maven-central.storage-download.googleapis.com/maven2/
```

The same mirror is also configured in the user Gradle init script so the included React Native Gradle plugin can resolve its own dependencies. Keep `google()` and `mavenCentral()` in the repository list. The mirror is a network workaround, not a change to the approved native host architecture.

## Current machine status

JDK 17, Android SDK, ADB, CMake 3.31.6 and the `Medium_Phone_API_37.0` emulator are installed. A debug APK was assembled and launched on that emulator. Native M7 layout, TalkBack, font-scale and Maestro checks remain separate from a successful launch.
