'use strict';
// 図鑑は kodomo-zukan に移した。古いURLからの転送と、タイマーからの入口を確かめる。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('古い図鑑のページは新しいURLへ移る', () => {
  for (const [f, p] of [['index.html', ''], ['viewer.html', 'viewer.html'], ['credits.html', 'credits.html']]) {
    assert.ok(read('train-book/' + f).includes("location.replace('https://toodataa-ai.github.io/kodomo-zukan/" + p + "' + location.search + location.hash)"), f);
  }
  assert.ok(read('404.html').includes('https://toodataa-ai.github.io/kodomo-zukan/'));
});

test('タイマーから図鑑への入口がある', () => {
  assert.match(read('index.html'), /id="trainBookLink" href="https:\/\/toodataa-ai\.github\.io\/kodomo-zukan\/"/);
});
