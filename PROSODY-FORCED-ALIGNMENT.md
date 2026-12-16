# Copeak Prosody v22 · Reference-based forced alignment (experimental)
 
The worker compares decoded local PCM with three precomputed synthetic references for each of the 20 standard short sentences. The references use Flite SLT, RMS, and AWB voices; the word time labels come from the synthesizer's actual Segment/SylStructure relations. The MFCC representation (12 cepstral coefficients plus relative energy, 20 ms hop, quantized) is small and does not require shipping audio or a runtime TTS/model service.

Constrained DTW transfers the word boundaries to the learner's recording, considering global time deformation, two-reference agreement, absolute cost, and a competing-exercise gate. A relaxed acoustic candidate may be displayed **only** if the separately acquired transcript matches the full sentence without extra words. If strict acoustics pass but the transcript is absent, estimates are explicitly labelled unverified. A mismatching completed transcript always withholds word timing. These gates are empirical, not calibrated confidence probabilities.

The UI shows estimated word intervals, duration, relative median voiced F0 and level, within-word pitch movement when sufficient reliable F0 exists, and selective replay. Blue plot segments represent measured pitch; gaps are not interpolated. Orange shows suggested focus, not an error/correctness decision. The expression card may report measured focus/nonfocus level contrast only with full transcript confirmation. The previous whole-utterance metrics remain independent. No audio or features are uploaded by this component. Existing browser recognition consent behaviour is unchanged.

Limits: 20 standard texts and recordings up to 20 seconds, no custom/long passage forced alignment, no phone-level recognition or lexical stress grade. Synthetic validation is not evidence of equivalent human speech accuracy; test with diverse learner utterances before using for assessment. The thresholds deliberately favour withholding uncertain word timings over falsely assigning them.

## Rebuild / test (Linux with libflite, numpy not required; Node 18+)
```sh
node -e "console.log(JSON.stringify(require('./copeak-prosody-flow').templates.map(t=>t.words)))" > words.json
python3 generate-prosody-forced-model.py words.json forced-fixtures
node build-prosody-forced-model.js forced-fixtures/metadata.json
node test-prosody-forced.js
```
The KAL16 voice is a held-out synthetic test voice, not included in runtime reference data. The test also exercises competing prompts, shifted onset, invalid inputs, the live worker result shape, and the unchanged compare worker path. Generated PCM fixtures are intentionally not deployed.

Attribution: reference features derived from CMU Flite speech synthesis, Carnegie Mellon University, SLT/RMS/AWB voices. No Flite code or voice model is bundled. For upstream copyright and licence see the Flite distribution (https://github.com/festvox/flite). Copeak's feature extraction, boundary transfer and UI code are new.
