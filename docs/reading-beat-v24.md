# Copeak Read Beat mode (V24)
- Integrated as a toggle in the normal Read Target Text header, not a fifth scoring mode.
- Lazily loads the offline V23 stress lexicon and engine on first activation; does not send the lesson or audio to an API.
- Preserves original .pace-word nodes and target text, and paints a separate pointer-events:none SVG over actual text range positions. Reflows with word size and screen width; sentence breaks are visually collapsed only while Beat is enabled.
- Content/function words, primary/secondary stress, estimated spelling anchors (dashed) and punctuation boundaries use V23 rules.
- `beat-preview.html` is a 101-word standalone visual test using the same overlay and supports text edits, font changes, and Beat on/off. It intentionally does not simulate scores or recording.
- Existing microphone and scoring code are untouched. Full live microphone regression and device validation are required before production.
