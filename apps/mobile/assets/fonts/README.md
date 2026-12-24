# Native font assets

The design-token contract names Inter and Noto Sans Devanagari. React Native cannot apply the CSS `font-family` stack, so the native host bundles:

| File | Family name used by `AppText` | License |
|---|---|---|
| `Inter-Regular.ttf` | `Inter-Regular` | SIL Open Font License 1.1 (`Inter-LICENSE.txt`) |
| `NotoSansDevanagari-Regular.ttf` | `NotoSansDevanagari-Regular` | SIL Open Font License 1.1 (`NotoSansDevanagari-OFL.txt`) |

Latin text uses Inter. Text containing Devanagari uses Noto Sans Devanagari. The token contract values are unchanged.

Android copies live in `android/app/src/main/assets/fonts`. iOS stores the files in `ios/SabKuchWholesaler/Fonts`, lists them in `Info.plist` `UIAppFonts`, and includes them in the Xcode Copy Bundle Resources phase. Device rendering is unverified until a native run.
