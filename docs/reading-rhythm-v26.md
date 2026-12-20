# V26 Rhythm Guide — normal Copeak integration
Rhythm is an optional aid, not a fifth mode. Default off on a new load; one session setting for the normal reader and fullscreen practice. Existing local guide color preference retained. No changes to targets, recognition, WPM, Accuracy or score calculation. The original dictionary and stress engine are unchanged.
- Read and Paced: visible before reading and in the recording layout.
- Vanish: only visible words receive curves, with gaps across concealed words.
- Shadow: available when the target is shown (including rehearsal); native audio-only recording continues to hide the target.
- Fullscreen: new toolbar on each overlay recreation, shared on/off and color state; no listener accumulation.
- English only. Preserve native line breaks, sentence translation, paragraph sections and pronunciation taps.
- Browser fixture: `node tests/rhythm-integration.browser.cjs` with Playwright/Chromium installed; optional CHROME_BIN.
- Local test with existing app markup and native layout transitions passed (no actual microphone/recording or network backend exercised; local UI test used an empty dictionary stub and unchanged V25 engine). Production preview uses the full V25 bundled lexicon.
