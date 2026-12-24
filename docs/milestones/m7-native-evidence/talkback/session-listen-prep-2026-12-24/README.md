# Hindi TalkBack manual listening session

Date: 2026-12-24  
Device: `emulator-5554` / `Medium_Phone_API_37.0`  
App: `com.sabkuchwholesaler`  
Status: manual listening confirmation recorded on 24 December 2026. See section 7.

This folder began as preparation evidence. Screenshots, accessibility-tree text, TTS settings, and logcat remain non-acoustic evidence. The spoken-output result comes only from the later manual listen in section 7.

## 1. Current emulator state

- SabKuch is in the foreground on the Guest shell.
- TalkBack is enabled: `accessibility_enabled=1`, `touch_exploration_enabled=1`.
- The Hindi sample is visible: `थोक खरीद — Hindi shaping sample`.
- TalkBack Display speech output is on.
- Metro is running on port 8081, with `adb reverse tcp:8081 tcp:8081`.
- Screenshot of the prepared screen: `ready-for-listen.png`.

The Guest shell is a development fixture, not production authentication.

## 2. Audio configuration

Observed before preparation:

- Media stream 3 volume was 0 and muted.
- TTS stream 9 volume was 0. On this emulator, stream 9 is aliased to stream 3.
- Accessibility stream 10 volume was 1, the minimum.
- TTS language was unset (`tts_default_locale=null`).
- System language was `en-US`.
- Only English (United States) voice data was installed.

Prepared levels:

| Stream | Volume | Muted |
|---|---|---|
| 3 media | 12 / 15 | no |
| 9 TTS | 12 / 15 | no |
| 10 accessibility | 12 / 15 | no |

Android output device: `BUILTIN_SPEAKER`.  
The emulator was started without `-no-audio`. AVD audio input is enabled.  
Windows default playback was not muted. Host playback devices present include Realtek speakers and a Plantronics headset.

These settings make audio possible. They do not prove that speech was heard.

## 3. Selected TTS engine and Hindi voice

- Installed engine: Speech Recognition and Synthesis from Google (`com.google.android.tts`).
- Preferred engine: Google TTS.
- System TTS language is now **Hindi (India)**.
- `tts_default_locale=com.google.android.tts:hi_IN`.
- Hindi voice pack was downloaded, about 22 MB.
- Selected Hindi voice: **Voice I**.
- TalkBack Text-to-speech opens the same Google TTS settings, which show Language `Hindi (India)`.
- Device system language remains `en-US`. TalkBack is using the selected Hindi TTS language rather than the system language.

A Hindi voice being installed and selected is not acoustic verification.

## 4. Exact steps to hear the announcement

1. Sit at this machine and use the speakers or headset that Windows is currently playing through.
2. Confirm Windows playback is not muted and the volume is audible.
3. Look at the Android emulator window for `Medium_Phone_API_37.0`. SabKuch should be in front, with TalkBack on and the Hindi sample visible.
4. If TalkBack is silent, press the emulator volume-up key once and confirm the accessibility volume is not at minimum.
5. Move TalkBack focus to `थोक खरीद — Hindi shaping sample`:
   - swipe right with one finger to move to the next item, or
   - explore by touch by moving a finger onto that line.
6. Listen to the spoken announcement. Do not treat the on-screen TalkBack caption as the result.
7. If the first utterance is only the surrounding English fixture text, keep moving focus until the Hindi sample itself is spoken.

## 5. How to report whether the Hindi words are understandable

Reply with all of the following:

- Your name, or another identifier you want recorded.
- The time of the listen.
- Whether you heard any speech at all.
- Whether the Hindi words `थोक खरीद` were understandable.
- Whether the English suffix `Hindi shaping sample` was spoken correctly.
- Any problem: silence, English-only speech, garbled Hindi, wrong language, or volume too low.

A pass requires that you actually heard the announcement and that the Hindi words were understandable.

## 6. Evidence to record after confirmation

After you confirm, the acceptance record should include:

- Listener identifier and timestamp.
- The spoken-result statement from section 5.
- Confirmation that TalkBack was on and the Hindi sample was focused.
- The TTS engine and language in use at listen time: Google TTS, Hindi (India), Voice I.
- The emulator and host volume state.
- An explicit statement that screenshots and captions were not used as acoustic proof.

The preparation notes above remain the pre-listen record.

## 7. Manual listening confirmation (24 December 2026)

Listener: User (manual physical listening verification)  
Date: 24 December 2026  
Exact clock time: not recorded  
Audio recording or audio file: none

The user physically listened after swiping right to focus TalkBack on `थोक खरीद — Hindi shaping sample`.

| Check | Manual result |
|---|---|
| Audio heard | PASS |
| Hindi text understandable | PASS |
| English phrase spoken correctly | PASS |
| Audio clear | PASS |

This confirmation is the acoustic evidence. It is separate from:

- screenshots in this folder, including `ready-for-listen.png`
- accessibility-tree inspection
- TTS engine, language, and voice configuration
- emulator and host volume settings

Those items show that the emulator was prepared. They do not replace the listen.

No exact verification time, recording, or audio file is claimed.
