#!/bin/sh
set -e
for f in reading-entrance.js prosody-lab.js copeak-prosody-*.js;do node --check "$f"||exit 1;done && node tests/prosody-engine.test.cjs && node tests/english-patterns.test.cjs && node --check realtalk.js && node --check realtalk-engine.js && node tests/realtalk.test.cjs && node tests/realtalk-engine.test.cjs && node --check realtalk-native.js && node tests/realtalk-native.test.cjs && node tests/realtalk-mission.test.cjs && node scripts/prepare-reading-release.js
