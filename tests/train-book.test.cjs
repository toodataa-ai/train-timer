'use strict';
// こども鉄道図鑑（train-book/）の公開物チェック。PDF・サイト・タイマーとの行き来を確かめる。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const book = path.join(root, 'train-book');
const data = JSON.parse(fs.readFileSync(path.join(book, 'data/trains.json'), 'utf8'));
const read = (p) => fs.readFileSync(path.join(book, p), 'utf8');

test('図鑑は24車種', () => {
  assert.equal(data.trains.length, 24);
  assert.deepEqual(data.trains.map((t) => t.no), ['001', '002', '003', '004', '005', '006', '007', '008', '009', '010', '011', '012', '013', '014', '015', '016', '017', '018', '019', '020', '021', '022', '023', '024']);
});

for (const t of data.trains) {
  test(`${t.no} ${t.slug}: PDFはA4横・2ページ`, () => {
    const buf = fs.readFileSync(path.join(book, 'pdf', t.pdf));
    const s = buf.toString('latin1');
    assert.equal(s.slice(0, 5), '%PDF-');
    assert.match(s, /\/Type\s*\/Pages\s*\/Count 2\b/);
    const boxes = [...s.matchAll(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)\s*\]/g)];
    assert.equal(boxes.length, 2);
    for (const [, w, h] of boxes) {
      assert.ok(Math.abs(Number(w) - 841.89) < 1, `幅 ${w}pt`);
      assert.ok(Math.abs(Number(h) - 595.28) < 1, `高さ ${h}pt`);
    }
  });

  test(`${t.no} ${t.slug}: 写真・ページ画像・データがそろっている`, () => {
    for (const f of [`images/${t.slug}/card.jpg`, `images/${t.slug}/main.jpg`, `previews/${t.slug}-1.jpg`, `previews/${t.slug}-2.jpg`, `data/trains/${t.slug}.json`]) {
      assert.ok(fs.existsSync(path.join(book, f)), f);
    }
  });
}

test('写真はすべてライセンスと作者の記録がある', () => {
  const photos = JSON.parse(read('sources/photos.json'));
  assert.ok(photos.length >= 5);
  for (const p of photos) {
    for (const k of ['id', 'file', 'page', 'author', 'license']) assert.ok(p[k], `${p.id} ${k}`);
    assert.match(p.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.ok(fs.existsSync(path.join(book, 'images', p.id)), p.id);
  }
});

test('一覧の各カードから閲覧ページへ、閲覧ページから実物のPDFへ行ける', () => {
  const index = read('index.html');
  const viewer = read('viewer.html');
  for (const t of data.trains) {
    assert.ok(index.includes(`href="viewer.html?t=${t.slug}"`), `card ${t.slug}`);
    assert.ok(index.includes(`images/${t.slug}/card.jpg`), `photo ${t.slug}`);
    assert.ok(index.includes('ずかんを みる'));
    assert.ok(viewer.includes(`"pdf":"pdf/${t.pdf}"`), `pdf ${t.slug}`);
  }
});

test('タイマーと図鑑を行き来できる', () => {
  const timer = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(timer, /id="trainBookLink" href="\.\/train-book\/"/);
  assert.match(timer, /てつどうずかん を みる/);
  assert.ok(read('index.html').includes('href="../"'));
  assert.ok(read('viewer.html').includes('href="../"'));
  assert.ok(read('viewer.html').includes('href="./"'));
});

test('写真の出典ページに全写真の元ページがあり、一覧と閲覧ページから行ける', () => {
  const credits = read('credits.html');
  for (const p of JSON.parse(read('sources/photos.json'))) assert.ok(credits.includes(`href="${p.page.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`), p.id);
  assert.ok(read('index.html').includes('href="credits.html"'));
  assert.ok(read('viewer.html').includes('href="credits.html#'));
});
