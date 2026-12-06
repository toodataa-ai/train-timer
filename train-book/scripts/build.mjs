#!/usr/bin/env node
// こども鉄道図鑑 PDF ビルド
//   node train-book/scripts/build.mjs            … 全車両
//   node train-book/scripts/build.mjs yamanote   … 指定した車両だけ
// 1) data/trains/<slug>.json を共通テンプレートで HTML にする
// 2) Chromium（Playwright）で文字のはみ出し・重なり・画像の読み込みを検査する
// 3) A4横・2ページの PDF を pdf/ に書き出す
// 4) PDF から閲覧用の画像（previews/）を作る（pdftoppm を使用）
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { renderTrain } from '../templates/page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = JSON.parse(readFileSync(join(ROOT, 'data/trains.json'), 'utf8'));
const photos = Object.fromEntries(JSON.parse(readFileSync(join(ROOT, 'sources/photos.json'), 'utf8')).map((p) => [p.id, p]));
const only = process.argv.slice(2);

// ふりがなの付け忘れ検査：子ども向けの文に、[漢字|よみ] の外の漢字が残っていないか
const SKIP_KEYS = new Set(['sources', 'note', 'type', 'id', 'pos', 'color', 'file', 'slug', 'name', 'official', 'style', 'kind', 'nose', 'mt', 'panta', 'c']);
function checkRuby(obj, path, errors) {
  if (typeof obj === 'string') {
    const stripped = obj.replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g, '');
    const m = stripped.match(/\p{Script=Han}+/gu);
    if (m) errors.push(`${path}: ふりがなのない漢字「${m.join('・')}」`);
    for (const r of obj.matchAll(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g)) {
      if (/\p{Script=Han}/u.test(r[2])) errors.push(`${path}: 読みに漢字「${r[2]}」`);
    }
    return;
  }
  if (Array.isArray(obj)) return obj.forEach((v, i) => checkRuby(v, `${path}[${i}]`, errors));
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) if (!SKIP_KEYS.has(k)) checkRuby(v, `${path}.${k}`, errors);
  }
}

const { chromium } = createRequire(import.meta.url)('playwright'); // グローバルに入っている Playwright も使えるように
const browser = await chromium.launch();
const tmp = join(ROOT, '.build');
mkdirSync(tmp, { recursive: true });
mkdirSync(join(ROOT, 'pdf'), { recursive: true });
mkdirSync(join(ROOT, 'previews'), { recursive: true });
let failed = false;

for (const entry of index.trains) {
  if (only.length && !only.includes(entry.slug)) continue;
  const data = JSON.parse(readFileSync(join(ROOT, 'data/trains', `${entry.slug}.json`), 'utf8'));
  const t = { ...entry, ...data };
  const errors = [];
  checkRuby(data.front, 'front', errors);
  checkRuby(data.back, 'back', errors);

  const html = renderTrain(t, photos, '../');
  const htmlPath = join(tmp, `${entry.slug}.html`);
  writeFileSync(htmlPath, html);
  const page = await browser.newPage({ viewport: { width: 1123, height: 794 } });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready);

  const layout = await page.evaluate(() => {
    const out = [];
    const px = (v) => (v / 96 * 25.4).toFixed(1) + 'mm';
    document.querySelectorAll('img').forEach((img) => { if (!img.complete || !img.naturalWidth) out.push('画像が読み込めない: ' + img.src); });
    document.querySelectorAll('.col .body').forEach((el, i) => {
      if (el.scrollHeight > el.clientHeight + 1) out.push(`裏面の欄${i + 1}の本文がはみ出し（${px(el.scrollHeight - el.clientHeight)}）`);
    });
    document.querySelectorAll('.col').forEach((el, i) => {
      if (el.scrollHeight > el.clientHeight + 1) out.push(`裏面の欄${i + 1}全体がはみ出し（${px(el.scrollHeight - el.clientHeight)}）`);
    });
    document.querySelectorAll('.fact .v, .stat .v, .car .ty, .badge, .title').forEach((el) => {
      if (el.scrollWidth > el.clientWidth + 1) out.push('横にはみ出し: ' + el.textContent.trim().slice(0, 30));
    });
    document.querySelectorAll('.page').forEach((pg, pi) => {
      const pr = pg.getBoundingClientRect();
      const bottomLimit = pr.bottom - 2; // 余白 2mm 以上
      pg.querySelectorAll('.foot, .bfoot, .formation, .map').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom > pr.bottom - 1) out.push(`${pi + 1}ページ目: ${el.className} がページ下端をこえる（${px(r.bottom - pr.bottom)}）`);
      });
      // 中身がページの外に出ていないか
      pg.querySelectorAll('.st, .vst, .vcode, .mapnote, .band, .legend, .car, .pic, .fact').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.left < pr.left + 2 || r.right > pr.right - 2 || r.bottom > bottomLimit || r.top < pr.top) out.push(`${pi + 1}ページ目: 枠外にはみ出す要素「${el.textContent.trim().slice(0, 12)}」`);
      });
      // 路線図の文字どうしの重なり
      const labels = [...pg.querySelectorAll('.map .st .nm, .map .st .cd, .map .vst, .map .vcode, .map .mapnote, .map .band, .map .legend')];
      const rects = labels.map((el) => el.getBoundingClientRect());
      for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
        const a = rects[i], b = rects[j];
        const ov = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oh = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ov > 0.8 && oh > 0.8) out.push(`${pi + 1}ページ目: 路線図の文字が重なる「${labels[i].textContent.trim().slice(0, 10)}」と「${labels[j].textContent.trim().slice(0, 10)}」`);
      }
    });
    return out;
  });
  errors.push(...layout);

  const pdfPath = join(ROOT, 'pdf', entry.pdf);
  await page.pdf({ path: pdfPath, width: '297mm', height: '210mm', printBackground: true, preferCSSPageSize: true });
  await page.close();

  const pages = Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [pdfPath], { encoding: 'utf8' }))[1]);
  if (pages !== 2) errors.push(`PDF のページ数が ${pages}（2ページのはず）`);

  // 閲覧用画像は完成版 PDF から作る
  for (const [res, suffix] of [[150, ''], [40, '-thumb']]) {
    const prefix = join(tmp, `${entry.slug}${suffix}`);
    execFileSync('pdftoppm', ['-jpeg', '-jpegopt', 'quality=82', '-r', String(res), pdfPath, prefix]);
    for (const n of [1, 2]) {
      const src = `${prefix}-${n}.jpg`;
      writeFileSync(join(ROOT, 'previews', `${entry.slug}-${n}${suffix}.jpg`), readFileSync(src));
      rmSync(src);
    }
  }

  if (errors.length) {
    failed = true;
    console.log(`✗ ${entry.no} ${entry.slug}`);
    errors.forEach((e) => console.log('   - ' + e));
  } else {
    console.log(`✓ ${entry.no} ${entry.slug} → pdf/${entry.pdf}`);
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
