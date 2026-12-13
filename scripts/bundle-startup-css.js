#!/usr/bin/env node
'use strict';
// Copeak performance phase 1: join only explicitly reviewed adjacent root CSS.
// Never rewrite scripts, audio, scoring, recognition or private requests.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const index = path.join(root, 'index.html');
const groups = [
  ['copeak-home.css','copeak-prosody-entry.css','copeak-pages.css','copeak-warp.css','copeak-home-record.css','copeak-info-menu.css'],
  ['score-gauges.css','review-comparison.css','copeak-premium.css','copeak-voice-horizon.css','copeak-voice-fx.css','copeak-luminous-cards.css','copeak-responsive-progress.css','copeak-reader-workspace.css','copeak-thumbnail.css']
];
let html = fs.readFileSync(index, 'utf8');
const scriptTags = s => [...s.matchAll(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi)].map(m => m[0]);
const originalScripts = scriptTags(html);
let saved = 0;
for (const [i, group] of groups.entries()) {
  const tags = group.map(file => {
    const escaped = file.replace(/\./g, '\\.');
    return '<link\\s+rel="stylesheet"\\s+href="' + escaped + '(?:\\?[^"<>]*)?"\\s*\\/?\\s*>';
  });
  const pattern = new RegExp(tags.join('\\s*'), 'g');
  const matches = [...html.matchAll(pattern)];
  if (matches.length !== 1) throw Error('CSS group changed; review before bundling: ' + group.join(', '));
  const parts = group.map(file => {
    const css = fs.readFileSync(path.join(root, file), 'utf8');
    // Rules requiring stylesheet boundaries cannot safely be concatenated.
    if (/@(?:import|charset|namespace|layer)\b/i.test(css) || /<\/style/i.test(css)) {
      throw Error('Unsafe stylesheet rule in ' + file);
    }
    return css;
  });
  const content = parts.join('\n\n');
  const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 20);
  const filename = 'copeak-perf-' + (i + 1) + '-' + hash + '.css';
  // Keep bundles at the root so relative url() resolution is unchanged.
  fs.writeFileSync(path.join(root, filename), content);
  html = html.replace(pattern, '<link rel="stylesheet" href="' + filename + '">');
  saved += group.length - 1;
}
if (JSON.stringify(originalScripts) !== JSON.stringify(scriptTags(html))) throw Error('Script tag regression');
if (saved !== 13) throw Error('Unexpected stylesheet request reduction');
fs.writeFileSync(index, html);
console.log('COPEAK_PERF: ' + saved + ' fewer initial CSS requests; scripts unchanged.');
