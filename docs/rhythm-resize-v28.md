# V28: exact Rhythm geometry on font changes
Reproduced the V27 stale curve on a fixed-height reading area: a font-size transition continued after the style observer's initial measurement, so later line wrapping and glyph positions were not reflected.
While Rhythm is active, its text hosts now change typography atomically; visual color/opacity transitions remain. Relevant ancestor geometry transitions trigger remeasurement during and after animation. Audio Sync paint-only updates remain excluded.
Browser geometry test checks both ends of each rendered line against actual text rectangles for several font sizes (22–48px), scrolling, mobile width and fullscreen (28–40px). In the real app locally, the A+ and A− controls were tested from 24 to 38 and back to 24px. Audio Sync and prior Rhythm regressions passed. No change to audio, grading, or the stress dictionary.
Run: CHROME_BIN=/path/to/chromium node tests/rhythm-resize.browser.cjs (Playwright installed).
