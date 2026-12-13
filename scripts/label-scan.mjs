#!/usr/bin/env node
// scripts/label-scan.mjs — P46.11-F shared scanner. Flags the legacy price label "Est." in user-facing text.
// Same file in every CardOS repo (mobile, web, Exchange, legal site). Code comments, tests and build output are skipped.
// Market values read "Market value" (or "CardOS price" where space allows). Null stays "N/A".
//
// Usage: node scripts/label-scan.mjs [dir ...]   (default: repo root)
//        node scripts/label-scan.mjs --self-test
// A line carrying `label-scan:allow` is skipped (machine API contract values that need a versioned tool to change).
// Exit 1 on any finding. Per-repo skips: optional `label-scan.ignore.json` at the repo root, an array of path prefixes.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.html', '.json']);
const SKIP_DIRS = new Set(['node_modules', '.git', '.expo', 'dist', 'build', '.next', '.wrangler', 'android', 'ios',
  '__tests__', 'tests', 'test', 'coverage', 'docs', 'research', 'drafts', 'strategy', 'specs', 'seeds', 'manifests']);
const SKIP_FILE = /(\.test\.|\.spec\.|\.d\.ts$|label-scan\.mjs$|package-lock\.json$|deno\.lock$|\.min\.js$)/;
// "Est." as a word: not "Est.Value" identifiers, not "Estimated", not "EST" timezones.
const LABEL = /(^|[^A-Za-z0-9_.])(?:Est|EST)\.(?![A-Za-z0-9_])/;

/** True when the match at `idx` sits inside a comment on this line (or the line is a comment line). */
export function inComment(line, idx, state) {
  const t = line.trimStart();
  if (state.block) return true;
  if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('<!--') || t.startsWith('#')) return true;
  const before = line.slice(0, idx);
  const sl = before.search(/(^|[^:"'`\\])\/\//);
  if (sl !== -1 && !/['"`][^'"`]*$/.test(before.slice(0, sl + 1))) return true;
  if (before.includes('/*') && !before.includes('*/')) return true;
  if (before.includes('<!--') && !before.includes('-->')) return true;
  return false;
}

export function scanText(text) {
  const out = [];
  const state = { block: false, html: false };
  text.split('\n').forEach((line, i) => {
    const m = LABEL.exec(line);
    const startsBlock = /\/\*(?!.*\*\/)/.test(line) && !state.block;
    const startsHtml = /<!--(?!.*-->)/.test(line) && !state.html;
    if (m && !line.includes('label-scan:allow') && !state.html && !inComment(line, m.index + m[1].length, state)) out.push({ line: i + 1, text: line.trim().slice(0, 160) });
    if (state.block && line.includes('*/')) state.block = false; else if (startsBlock) state.block = true;
    if (state.html && line.includes('-->')) state.html = false; else if (startsHtml) state.html = true;
  });
  return out;
}

function walk(dir, root, ignore, acc) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const rel = relative(root, p).split('\\').join('/');
    if (ignore.some((g) => rel === g || rel.startsWith(g.endsWith('/') ? g : g + '/'))) continue;
    const st = statSync(p);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name) && !name.startsWith('.')) walk(p, root, ignore, acc); continue; }
    if (!EXT.has(extname(name)) || SKIP_FILE.test(name) || st.size > 2_000_000) continue;
    for (const f of scanText(readFileSync(p, 'utf8'))) acc.push({ file: rel, ...f });
  }
  return acc;
}

function selfTest() {
  const cases = [
    ["const a = `Est. ${v}`;", 1], ["<Text>Est. value</Text>", 1], ["label: 'Paid vs Est.',", 1],
    ["// Est. value comment", 0], [" * Est. market value", 0], ["x = 1; // the Est. total", 0],
    ["const EstValue = 1;", 0], ["Estimated market values", 0], ["<p>Tagged Est.</p>", 1],
    ["/* Est. */ const b = 2;", 0], ["<!-- Est. -->", 0], ["'EST. RAW VAULT VALUE'", 1], ["'此卡暂无 Est.。'", 1], ["x.Est.y", 0], ["label: 'Est.', // label-scan:allow API contract", 0], ["{ est: 'Est.' }", 1], ["a = 'https://x.com'; b = 'Est. $1'", 1],
  ];
  let bad = 0;
  for (const [src, n] of cases) { const got = scanText(src).length; if (got !== n) { bad++; console.error(`self-test FAIL (${got} != ${n}): ${src}`); } }
  if (scanText('/*\n Est. inside\n*/\nconst ok = 1;').length !== 0) { bad++; console.error('self-test FAIL: block comment'); }
  if (bad) process.exit(1);
  console.log(`label-scan self-test: ${cases.length + 1}/${cases.length + 1} pass`);
}

if (process.argv.includes('--self-test')) selfTest();
else {
  const root = process.cwd();
  const ignFile = join(root, 'label-scan.ignore.json');
  const ignore = existsSync(ignFile) ? JSON.parse(readFileSync(ignFile, 'utf8')) : [];
  const dirs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const found = (dirs.length ? dirs : ['.']).flatMap((d) => walk(join(root, d), root, ignore, []));
  for (const f of found) console.log(`${f.file}:${f.line}: ${f.text}`);
  console.log(`label-scan: ${found.length} user-facing "Est." label${found.length === 1 ? '' : 's'}`);
  process.exit(found.length ? 1 : 0);
}
