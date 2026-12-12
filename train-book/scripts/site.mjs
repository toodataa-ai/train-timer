// 図鑑サイト（index.html と viewer.html）を data/trains.json から作る。
// 使い方: node scripts/site.mjs   （PDF とプレビュー画像は先に scripts/build.mjs で作っておく）
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rb } from '../templates/page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(ROOT, 'data/trains.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 形式名の漢字にふりがなをつける
const officialRuby = (s) =>
  rb(String(s).replace(/系/g, '[系|けい]').replace(/番台/g, '[番台|ばんだい]').replace(/形/g, '[形|がた]').replace(/編成/g, '[編成|へんせい]'));

for (const t of data.trains) {
  for (const f of [`pdf/${t.pdf}`, `images/${t.slug}/card.jpg`, `previews/${t.slug}-1.jpg`, `previews/${t.slug}-2.jpg`]) {
    if (!existsSync(join(ROOT, f))) throw new Error(`見つからない: ${f}`);
  }
}

const COMMON_CSS = `
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:#f3f6f2;color:#1b2b22;font-family:system-ui,-apple-system,"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif}
ruby{ruby-align:center}rt{font-size:.5em;font-weight:700}
a:focus-visible,button:focus-visible{outline:4px solid #0a84ff;outline-offset:3px}
.top{background:#21382a;color:#f0ffe7;padding:14px 16px 18px}
.top .in{max-width:1080px;margin:auto}
.nav{display:flex;flex-wrap:wrap;gap:10px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:52px;padding:10px 18px;border-radius:14px;border:2px solid currentColor;color:inherit;font-weight:900;font-size:18px;text-decoration:none;background:transparent}
.top h1{margin:14px 0 4px;font-size:clamp(28px,6vw,44px);line-height:1.5}
.top p{margin:0;font-size:18px}
footer{max-width:1080px;margin:auto;padding:18px 16px 40px;font-size:12px;color:#4c5d52;line-height:1.7}
footer a{color:inherit}
`;

const card = (t) => `
<a class="card" href="viewer.html?t=${esc(t.slug)}" style="--c:${t.color.line};--d:${t.color.dark}" aria-label="${esc(t.kana)}（${esc(t.official)}）の ずかんを みる">
  <span class="no">No.${esc(t.no)}</span>
  <img src="images/${esc(t.slug)}/card.jpg" alt="${esc(t.name)}の写真" width="800" height="533" loading="lazy">
  <span class="txt">
    <strong>${esc(t.kana)}</strong>
    <small>${officialRuby(t.official)}</small>
    <span class="go">ずかんを みる →</span>
  </span>
</a>`;

const index = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>こども てつどうずかん</title>
<style>${COMMON_CSS}
main{max-width:1080px;margin:auto;padding:20px 14px 10px}
h2{font-size:24px;margin:4px 0 14px}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}
.card{position:relative;display:flex;flex-direction:column;background:#fff;color:inherit;text-decoration:none;border:4px solid var(--c);border-radius:22px;overflow:hidden;box-shadow:0 5px 0 var(--d);transition:transform .1s}
.card:active{transform:translateY(3px);box-shadow:0 2px 0 var(--d)}
.card img{display:block;width:100%;aspect-ratio:3/2;height:auto;object-fit:cover;background:#dde5df}
.card .no{position:absolute;top:10px;left:10px;background:var(--d);color:#fff;font-weight:900;font-size:14px;padding:4px 10px;border-radius:999px}
.card .txt{display:flex;flex-direction:column;padding:12px 16px 16px;border-top:8px solid var(--c)}
.card strong{font-size:30px;line-height:1.3}
.card small{font-size:15px;color:#4c5d52;margin-top:4px}
.go{display:block;margin-top:12px;padding:14px;border-radius:14px;background:var(--d);color:#fff;text-align:center;font-weight:900;font-size:21px}
</style></head>
<body>
<header class="top"><div class="in">
  <nav class="nav"><a class="btn" href="../">← あそびタイマー に もどる</a></nav>
  <h1>🚆 こども てつどうずかん</h1>
  <p>みたい でんしゃを タッチしてね！</p>
</div></header>
<main>
<h2>でんしゃを えらぼう（${data.trains.length}さつ）</h2>
<div class="cards">${data.trains.map(card).join('')}
</div>
</main>
<footer>
こども鉄道図鑑（A4横・各2ページのPDF）。調べた日：${esc(data.checkedAt)}。各PDFの裏面に資料と写真の出典を載せています。
写真はWikimedia Commonsの自由ライセンス写真（作者・ライセンスは各PDFと <a href="credits.html">しゃしんの しゅってん（写真の出典）</a> に記載）。広告はありません。
</footer>
</body></html>
`;

const viewerData = data.trains.map((t) => ({
  no: t.no, slug: t.slug, kana: t.kana, name: t.name, official: t.official,
  officialRuby: officialRuby(t.official), pdf: `pdf/${t.pdf}`, line: t.color.line, dark: t.color.dark,
}));

const viewer = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>こども てつどうずかん</title>
<style>${COMMON_CSS}
.top{background:var(--d,#21382a)}
.top .kana{font-size:clamp(30px,7vw,48px);font-weight:900;margin:12px 0 0;line-height:1.3}
.top .off{font-size:17px;opacity:.95}
main{max-width:1080px;margin:auto;padding:16px 12px}
.acts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin:0 0 8px}
.act{display:flex;align-items:center;justify-content:center;gap:8px;min-height:64px;padding:12px;border-radius:16px;background:var(--d);color:#fff;font-size:21px;font-weight:900;text-decoration:none;border:0;box-shadow:0 4px 0 rgba(0,0,0,.25)}
.act.sub{background:#fff;color:var(--d);border:3px solid var(--d)}
.hint{font-size:13px;color:#4c5d52;margin:6px 2px 16px;line-height:1.7}
.page{margin:0 0 22px;background:#fff;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.12);overflow:hidden}
.page h2{margin:0;padding:8px 14px;font-size:18px;background:var(--c);color:#1b2b22}
.page a{display:block}
.page img{display:block;width:100%;height:auto}
.pager{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.pager .btn{color:var(--d);background:#fff}
.err{padding:30px;font-size:20px}
</style></head>
<body>
<header class="top"><div class="in">
  <nav class="nav"><a class="btn" href="./">← ずかんの いちらん</a><a class="btn" href="../">あそびタイマー</a></nav>
  <div class="kana" id="kana"></div>
  <div class="off" id="off"></div>
</div></header>
<main id="main">
  <noscript><p class="err">ずかんの いちらん から PDF を ひらいてね。</p></noscript>
</main>
<footer id="foot"></footer>
<script>
const TRAINS = ${JSON.stringify(viewerData)};
const q = new URLSearchParams(location.search).get('t') || location.hash.slice(1);
const i = TRAINS.findIndex((t) => t.slug === q);
const main = document.getElementById('main');
if (i < 0) {
  main.innerHTML = '<p class="err">でんしゃが みつかりません。<a href="./">いちらん に もどる</a></p>';
} else {
  const t = TRAINS[i];
  document.title = t.kana + '（' + t.official + '）｜こども てつどうずかん';
  document.body.style.setProperty('--c', t.line);
  document.body.style.setProperty('--d', t.dark);
  document.getElementById('kana').textContent = 'No.' + t.no + '　' + t.kana;
  document.getElementById('off').innerHTML = t.officialRuby;
  const prev = TRAINS[(i + TRAINS.length - 1) % TRAINS.length], next = TRAINS[(i + 1) % TRAINS.length];
  main.innerHTML =
    '<div class="acts">' +
      '<a class="act" id="openPdf" href="' + t.pdf + '" target="_blank" rel="noopener">📖 PDFで ひらく</a>' +
    '</div>' +
    '<p class="hint">おうちの方へ：PDFは A4よこ・2ページです。ひらいたPDFは指で拡大できます。</p>' +
    '<section class="page"><h2>1ページめ（おもて）</h2><a href="previews/' + t.slug + '-1.jpg" target="_blank" rel="noopener"><img src="previews/' + t.slug + '-1.jpg" width="1754" height="1240" alt="' + t.name + ' 図鑑 1ページめ"></a></section>' +
    '<section class="page"><h2>2ページめ（うら）</h2><a href="previews/' + t.slug + '-2.jpg" target="_blank" rel="noopener"><img src="previews/' + t.slug + '-2.jpg" width="1754" height="1240" alt="' + t.name + ' 図鑑 2ページめ" loading="lazy"></a></section>' +
    '<nav class="pager"><a class="btn" href="viewer.html?t=' + prev.slug + '">← ' + prev.kana + '</a><a class="btn" href="./">いちらん</a><a class="btn" href="viewer.html?t=' + next.slug + '">' + next.kana + ' →</a></nav>';
  document.getElementById('foot').innerHTML = 'ページの画像は完成したPDFから作ったものです。出典と写真のクレジットは2ページめの下にあります。<br><a href="credits.html#' + t.slug + '">写真の出典（ライセンスへのリンク）</a>';
}
</script>
</body></html>
`;

const photos = JSON.parse(readFileSync(join(ROOT, 'sources/photos.json'), 'utf8'));
const photoItem = (p) => `<li><a href="${esc(p.page)}">${esc(p.file)}</a><br>作者：${esc(p.author)}／ライセンス：${p.licenseUrl ? `<a href="${esc(p.licenseUrl)}">${esc(p.license)}</a>` : esc(p.license)}<br>加工：${esc(p.modification)}</li>`;
const credits = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>写真の出典｜こども てつどうずかん</title>
<style>${COMMON_CSS}
main{max-width:800px;margin:auto;padding:16px}
li{margin:0 0 14px;line-height:1.7;overflow-wrap:anywhere}
</style></head>
<body>
<header class="top"><div class="in"><nav class="nav"><a class="btn" href="./">← ずかんの いちらん</a></nav><h1>写真の出典</h1></div></header>
<main>
<p>写真は Wikimedia Commons で公開されているものを、下の加工をして使っています。</p>
${data.trains.map((t) => `<h2 id="${esc(t.slug)}">No.${esc(t.no)}　${esc(t.name)}</h2>
<ul>${photos.filter((p) => p.train === t.slug).map(photoItem).join('\n')}</ul>`).join('\n')}
</main>
</body></html>
`;

writeFileSync(join(ROOT, 'credits.html'), credits);
writeFileSync(join(ROOT, 'index.html'), index);
writeFileSync(join(ROOT, 'viewer.html'), viewer);
console.log('✓ index.html / viewer.html / credits.html');
