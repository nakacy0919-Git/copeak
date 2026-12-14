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

// Phase 3: cache public static assets by exact content, with no changes to
// execution order. Combine only adjacent, reviewed Writing Cycle data files.
const { execFileSync } = require('node:child_process');
const dataFiles = ['writing-cycle-articles.js','writing-cycle-curriculum-1.js','writing-cycle-curriculum-2.js','writing-cycle-lexicon.js','writing-cycle-lexicon-enriched.js'];
const standalone = ['writing-models.js','copeak-home.js','copeak-pages.js','copeak-warp.js','copeak-lesson-taxonomy.js','copeak-image-workspace.js','journey-hub.js'];
const cssFiles = ['copeak-image-workspace.css','writing-theater.css','journey-hub.css','writing-cycle-native.css'];
function assetPattern(file, kind) {
  const escaped = file.replace(/\./g, '\\.');
  return kind === 'js'
    ? '<script\\s+src="' + escaped + '(?:\\?[^"<>]*)?"\\s*>\\s*</script>'
    : '<link\\s+rel="stylesheet"\\s+href="' + escaped + '(?:\\?[^"<>]*)?"\\s*\\/?\\s*>';
}
function exactReplace(pattern, replacement) {
  const re = new RegExp(pattern, 'g');
  if ([...html.matchAll(re)].length !== 1) throw Error('Unexpected startup asset tag: ' + pattern);
  html = html.replace(re, replacement);
}
function fingerprint(label, kind, content) {
  const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 20);
  const name = 'copeak-perf-' + label + '-' + hash + '.' + kind;
  fs.writeFileSync(path.join(root, name), content);
  if (kind === 'js') execFileSync(process.execPath, ['--check', path.join(root, name)], {stdio:'inherit'});
  return kind === 'js' ? '<script src="' + name + '"></script>' : '<link rel="stylesheet" href="' + name + '">';
}
function reviewedJs(file) {
  const content = fs.readFileSync(path.join(root, file), 'utf8');
  if (/currentScript|import\.meta|sourceMappingURL|document\.scripts|document\.write\s*\(/.test(content)) {
    throw Error('Script relies on source identity or parser state: ' + file);
  }
  return content;
}
const unmodifiedScriptTags = scriptTags(html).filter(tag => ![...dataFiles,...standalone].some(file => new RegExp('^'+assetPattern(file,'js')+'$').test(tag)));
const dataParts = dataFiles.map(reviewedJs);
const data = dataParts.join('\n;\n');
// The reviewed data scripts only populate window. Prove that the merged file
// produces the same article and vocabulary globals as the original sequence.
const vm = require('node:vm');
function writingSnapshot(parts) {
  const context = vm.createContext({window:{}});
  for (const part of parts) vm.runInContext(part,context,{timeout:5000});
  return JSON.stringify(context.window);
}
if (writingSnapshot(dataParts)!==writingSnapshot([data])) throw Error('Writing data regression');
exactReplace(dataFiles.map(f=>assetPattern(f,'js')).join('\\s*'), fingerprint('writing-data','js',data));
for (const file of standalone) {
  exactReplace(assetPattern(file,'js'), fingerprint(file.slice(0,-3),'js',reviewedJs(file)));
}
for (const file of cssFiles) {
  const content = fs.readFileSync(path.join(root,file),'utf8');
  // Output stays at root: relative asset URLs retain the same base.
  exactReplace(assetPattern(file,'css'), fingerprint(file.slice(0,-4),'css',content));
}
const unchangedAfter = scriptTags(html).filter(tag => !/^<script src="copeak-perf-[^"]+\.js"><\/script>$/.test(tag));
if (JSON.stringify(unmodifiedScriptTags)!==JSON.stringify(unchangedAfter)) throw Error('Protected script tag regression');
fs.writeFileSync(index, html);
console.log('COPEAK_PERF_PHASE3: 4 additional startup requests removed; 8 JS and 4 CSS content-hashed assets; protected script tags unchanged.');
