# こども鉄道図鑑（train-book）

あそびタイマーの「📚 てつどうずかん を みる」から開く図鑑です。
**図鑑の中身はPDF**（A4横・各2ページ・カラー・両面印刷は短辺とじ）。
サイトはPDFを開くための入口です。

| No. | 車両 | PDF |
|---|---|---|
| 001 | 山手線 E235系0番台 | `pdf/001-yamanote-e235.pdf` |
| 002 | はやぶさ E5系 | `pdf/002-hayabusa-e5.pdf` |
| 003 | ドクターイエロー 923形 T4・T5編成 | `pdf/003-doctor-yellow-923.pdf` |
| 004 | 総武線（中央・総武線各駅停車）E231系500番台 | `pdf/004-sobu-e231.pdf` |
| 005 | 中央線快速 E233系0番台 | `pdf/005-chuo-e233.pdf` |
| 006 | 常磐線快速 E231系0番台 | `pdf/006-joban-e231.pdf` |
| 007 | 東京さくらトラム（都電荒川線） 8900形 | `pdf/007-toden-8900.pdf` |
| 008 | 湘南新宿ライン E233系3000番台 | `pdf/008-shonan-e233.pdf` |
| 009 | 小田急線 5000形（2代） | `pdf/009-oda-5000.pdf` |
| 010 | 京王線 5000系（2代） | `pdf/010-keio-5000.pdf` |
| 011 | 京王井の頭線 1000系（2代） | `pdf/011-ino-1000.pdf` |
| 012 | 多摩モノレール（多摩都市モノレール） 1000系 | `pdf/012-tama-1000.pdf` |
| 013 | 丸ノ内線 2000系 | `pdf/013-maru-2000.pdf` |
| 014 | 銀座線 1000系 | `pdf/014-gin-1000.pdf` |
| 015 | 上野東京ライン E231系1000番台 | `pdf/015-ut-e231.pdf` |
| 016 | りんかい線 71-000形 | `pdf/016-rk-71000.pdf` |
| 017 | 西武池袋線 40000系 | `pdf/017-sei-40000.pdf` |
| 018 | 西武新宿線 30000系 | `pdf/018-seis-30000.pdf` |
| 019 | 東西線 15000系 | `pdf/019-tozai-15000.pdf` |
| 020 | 東急東横線 5050系 | `pdf/020-toyoko-5050.pdf` |
| 021 | 東急田園都市線 2020系 | `pdf/021-dento-2020.pdf` |
| 022 | のぞみ N700S | `pdf/022-nozomi-n700s.pdf` |
| 023 | ひかり N700A | `pdf/023-hikari-n700a.pdf` |
| 024 | こだま N700S | `pdf/024-kodama-n700s.pdf` |
| 025 | こまち E6系 | `pdf/025-komachi-e6.pdf` |
| 026 | かがやき E7系・W7系 | `pdf/026-kagayaki-e7.pdf` |
| 027 | つばさ E8系 | `pdf/027-tsubasa-e8.pdf` |

## フォルダ

```
index.html        一覧（カード。写真・ひらがな名・形式・「ずかんを みる」）※ scripts/site.mjs が生成
viewer.html       1冊ずつの閲覧ページ（PDFで開く、ページ画像）※ scripts/site.mjs が生成
data/trains.json  図鑑の目録（番号・名前・PDFファイル名・ラインカラー）
data/trains/*.json 各PDFの原稿（ふりがなは [漢字|よみ] で書く）
templates/        PDFのHTMLテンプレート（page.mjs）とCSS（style.css）
scripts/build.mjs PDFとページ画像を作る（Playwright Chromium・pdfinfo・pdftoppm を使用）
scripts/site.mjs  index.html と viewer.html を作る
pdf/              完成PDF
previews/         完成PDFから作ったページ画像（150dpi）とサムネイル
images/           実車写真（Wikimedia Commons。縮小済み。card.jpg は main.jpg を一覧用に縮小したもの）
sources/photos.json 写真ごとの出典（ファイル名・URL・作者・ライセンス・撮影日・加工内容）
```

## 作り直しかた

```
cd train-book
node scripts/build.mjs            # 全冊（1冊だけなら: node scripts/build.mjs yamanote）
node scripts/site.mjs
cd .. && node --test tests/*.test.cjs
```

`build.mjs` は次を自動チェックし、問題があると止まります。
- ふりがなのない漢字
- 文字のはみ出し・ページ外への飛び出し
- 路線図の駅名の重なり
- 画像の読み込み失敗
- PDFが2ページでない

必要なもの：Node.js、Playwright（Chromium）、poppler-utils（pdfinfo / pdftoppm）、Noto Sans CJK JP フォント。

## 内容のきまり

- 路線図・編成図・文字はすべてプログラムで組版します（AI画像は使いません）。
- 事実は公式発表・メーカー資料・Wikipediaとその出典で確かめ、各PDFの裏面に資料を記載しています。調査基準日は `data/trains.json` の `checkedAt` です。
- 車両の最高速度（設計）と、路線での最高運転速度は分けて書きます。
- 写真はライセンスを確認した実車写真だけを使い、PDFにクレジットを入れます。
