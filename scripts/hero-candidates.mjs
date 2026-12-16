#!/usr/bin/env node
// scripts/hero-candidates.mjs · replacement suggestions for withheld hero cards.
//
//   node scripts/hero-candidates.mjs OP11-118,SFD-227             live: hero.candidates() via HERO_PRICES_DB_URL
//   node scripts/hero-candidates.mjs OP11-118 --fixture rows.json  no network: rows come from the file
//
// Prints Markdown for the "Hero cards withheld" issue: per withheld card, up to three
// replacements in the same game that pass the swap rule in hero.candidates() (fresh,
// not stale, catalog price matches, at least 4 different prices in 30 days, over $1,000),
// each with the cards.json price_key block to paste. Never fails the workflow: on any error
// it prints one line saying the suggestions could not be loaded.

import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GAME_CODE = { 'one-piece': 'OP', riftbound: 'RB', palworld: 'PW' };
const money = (v) => '$' + Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function catalogImageId(game, key) {
  return game === 'OP' ? key.id : `${key.id}_${key.variant}`;
}

function liveCandidates(game, exclude) {
  const url = process.env.HERO_PRICES_DB_URL;
  if (!url) throw new Error('HERO_PRICES_DB_URL is not set');
  const u = new URL(url);
  const env = {
    PATH: process.env.PATH,
    PGHOST: u.hostname,
    PGPORT: u.port || '5432',
    PGUSER: decodeURIComponent(u.username),
    PGPASSWORD: decodeURIComponent(u.password),
    PGDATABASE: decodeURIComponent(u.pathname.replace(/^\//, '')) || 'postgres',
    PGSSLMODE: u.searchParams.get('sslmode') || 'require',
    PGCONNECT_TIMEOUT: '15',
    PGAPPNAME: 'hero-candidates',
  };
  const sql = `select coalesce(json_agg(t), '[]'::json) from hero.candidates(:'game', 1000, :'excl'::jsonb, 3) t;`;
  const out = execFileSync('psql', ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-v', `game=${game}`, '-v', `excl=${JSON.stringify(exclude)}`, '-f', '-'], {
    env, input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 60000,
  });
  return JSON.parse(out.trim() || '[]');
}

export function render(withheld, cards, rowsByGame) {
  const lines = ['', '### Suggested replacements', ''];
  for (const id of withheld) {
    const card = cards.find((c) => String(c.card_id) === id);
    if (!card) continue;
    const game = GAME_CODE[card.game];
    const rows = rowsByGame[game] || [];
    lines.push(`**${id}** (${card.name}), same game:`);
    if (!rows.length) { lines.push('- No card passes the swap rule right now.', ''); continue; }
    for (const r of rows) {
      const move = r.move_30d == null ? 'no 30 day move yet' : `${r.move_30d > 0 ? '+' : ''}${r.move_30d}% in 30 days`;
      lines.push(`- \`${r.catalog_image_id}\` ${r.card_name} (${r.set_code}): ${money(r.price)}, ${move}, ${r.distinct_30} different prices in 30 days`);
      lines.push(`  \`"price_key": { "id": "${r.price_key}", "variant": "${r.variant}", "source": "${r.source}", "guard_price": ${Number(r.price)}, "guard_as_of": "${r.as_of}" }\``);
    }
    lines.push('');
  }
  lines.push('A swap is one PR: the card entry and its price_key in hero/cards.json, plus a 320px hero/ and a 400px binder/ WebP. No migration.');
  return lines.join('\n');
}

function main() {
  const argv = process.argv.slice(2);
  const fx = argv.indexOf('--fixture');
  const withheld = String(argv[0] || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!withheld.length) return;
  const cards = JSON.parse(readFileSync(resolve(ROOT, 'hero/cards.json'), 'utf8')).cards || [];
  const exclude = cards.map((c) => catalogImageId(GAME_CODE[c.game], c.price_key || {}));
  const games = [...new Set(withheld.map((id) => GAME_CODE[(cards.find((c) => String(c.card_id) === id) || {}).game]).filter(Boolean))];
  const rowsByGame = {};
  if (fx > -1) {
    const rows = JSON.parse(readFileSync(resolve(process.cwd(), argv[fx + 1]), 'utf8'));
    for (const g of games) rowsByGame[g] = rows.filter((r) => r.game === g && !exclude.includes(r.catalog_image_id));
  } else {
    for (const g of games) rowsByGame[g] = liveCandidates(g, exclude);
  }
  console.log(render(withheld, cards, rowsByGame));
}

try {
  main();
} catch (e) {
  const msg = String(e.stderr || e.message || e).split('\n')[0].replace(/postgres(ql)?:\/\/\S+/g, '<url>');
  console.log(`\n_Replacement suggestions could not be loaded: ${msg}_`);
}
