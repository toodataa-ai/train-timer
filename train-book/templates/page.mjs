// こども鉄道図鑑 共通テンプレート
// 車両別データ（data/trains/*.json）から A4横・2ページの HTML を組み立てる。
// ふりがなは本文中で [漢字|かんじ] と書く（例: [山手線|やまのてせん]）。

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// [漢字|よみ] → <ruby>、**強調** → <b>、改行 \n → <br>
export function rb(s) {
  if (s == null) return '';
  let out = esc(s);
  out = out.replace(/\[([^\[\]|]+)\|([^\[\]|]+)\]/g, '<ruby>$1<rt>$2</rt></ruby>');
  out = out.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  out = out.replace(/~~(.+?)~~/g, '<small>$1</small>');
  out = out.replace(/\n/g, '<br>');
  return out;
}

const PAGE_W = 281; // 有効幅 mm（297 - 左右余白 8mm×2）

function credit(photos, id) {
  const p = photos[id];
  if (!p) throw new Error(`写真の出典がありません: ${id}`);
  return `写真：${esc(p.author)}／${esc(p.license)}`;
}

// ---------- 路線図 ----------
function loopMap(m, h) {
  // 横長の角の丸い楕円（山手線用）。top: 上の段（左→右）、bottom: 下の段（左→右）
  const W = PAGE_W, x0 = 4, x1 = W - 4;
  const yT = m.trackTop ?? 13, yB = m.trackBottom ?? h - 15;
  const r = (yB - yT) / 2;
  const sx0 = x0 + r + (m.inset ?? 6), sx1 = x1 - r - (m.inset ?? 6);
  const pos = (i, n) => sx0 + (sx1 - sx0) * (n === 1 ? 0.5 : i / (n - 1));
  let svg = `<svg width="${W}mm" height="${h}mm" viewBox="0 0 ${W} ${h}" style="position:absolute;left:0;top:0">`;
  svg += `<rect x="${x0}" y="${yT}" width="${x1 - x0}" height="${yB - yT}" rx="${r}" ry="${r}" fill="none" stroke="var(--line)" stroke-width="1.6"/>`;
  let html = '';
  const dot = (x, y, big) => `<circle cx="${x}" cy="${y}" r="${big ? 1.25 : 0.95}" fill="#fff" stroke="var(--line-dark)" stroke-width="${big ? 0.55 : 0.45}"/>` + (big ? `<circle cx="${x}" cy="${y}" r="0.5" fill="var(--line-dark)"/>` : '');
  m.top.forEach((s, i) => {
    const x = pos(i, m.top.length);
    svg += dot(x, yT, s.big);
    html += `<div class="st${s.big ? ' big' : ''}" style="left:${x}mm;bottom:${h - yT + 1.4}mm"><span class="nm">${rb(s.n)}</span><span class="cd">${esc(s.c)}</span></div>`;
  });
  m.bottom.forEach((s, i) => {
    const x = pos(i, m.bottom.length);
    svg += dot(x, yB, s.big);
    html += `<div class="st${s.big ? ' big' : ''}" style="left:${x}mm;top:${yB + 1.4}mm"><span class="cd">${esc(s.c)}</span><span class="nm">${rb(s.n)}</span></div>`;
  });
  // 進行方向の矢印（外回り＝時計回り）
  (m.arrows || []).forEach((a) => {
    const y = a.row === 'top' ? yT : yB;
    const x = pos(a.at, a.row === 'top' ? m.top.length : m.bottom.length);
    const d = a.dir === 'right' ? 1 : -1;
    svg += `<path d="M${x - d * 1.6} ${y - 1.3} L${x + d * 1.2} ${y} L${x - d * 1.6} ${y + 1.3}" fill="none" stroke="${a.color || 'var(--line-deep)'}" stroke-width="0.6"/>`;
  });
  svg += '</svg>';
  (m.notes || []).forEach((n) => {
    html += `<div class="mapnote" style="left:${n.x}mm;top:${n.y}mm;${n.style || ''}">${rb(n.t)}</div>`;
  });
  return `<div class="map" style="height:${h}mm">${svg}${html}</div>`;
}

function lineMap(m, h) {
  // 横一直線の路線図（駅名は縦書き）。stations は左から右の順。
  const W = PAGE_W, x0 = m.x0 ?? 6, x1 = W - (m.x1 ?? 6);
  const y = m.y ?? 9;
  const n = m.stations.length;
  const xs = m.stations.map((s, i) => (s.x != null ? s.x : x0 + (x1 - x0) * (i / (n - 1))));
  let svg = `<svg width="${W}mm" height="${h}mm" viewBox="0 0 ${W} ${h}" style="position:absolute;left:0;top:0">`;
  // 区間ごとの線の色
  const segs = m.segments || [{ from: 0, to: n - 1, color: 'var(--line)' }];
  segs.forEach((g) => {
    svg += `<line x1="${xs[g.from]}" y1="${y}" x2="${xs[g.to]}" y2="${y}" stroke="${g.color}" stroke-width="${g.width ?? 1.7}" ${g.dash ? `stroke-dasharray="${g.dash}"` : ''} stroke-linecap="round"/>`;
  });
  if (m.extend) {
    m.extend.forEach((e) => {
      const xa = e.side === 'left' ? xs[0] : xs[n - 1];
      const xb = e.side === 'left' ? xa - e.len : xa + e.len;
      svg += `<line x1="${xa}" y1="${y}" x2="${xb}" y2="${y}" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="1 0.8"/>`;
    });
  }
  let html = '';
  m.stations.forEach((s, i) => {
    const x = xs[i];
    const big = !!s.big;
    if (s.mark === 'pass') {
      svg += `<circle cx="${x}" cy="${y}" r="0.95" fill="#fff" stroke="#9aa39c" stroke-width="0.45"/>`;
    } else {
      svg += `<circle cx="${x}" cy="${y}" r="${big ? 1.3 : 0.95}" fill="#fff" stroke="var(--line-dark)" stroke-width="${big ? 0.55 : 0.45}"/>`;
      if (big) svg += `<circle cx="${x}" cy="${y}" r="0.52" fill="var(--line-dark)"/>`;
    }
    let top = y + 1.9;
    if (s.c) {
      html += `<div class="vcode" style="left:${x}mm;top:${top}mm">${esc(s.c)}</div>`;
      top += 2.6;
    }
    html += `<div class="vst${big ? ' big' : ''}${s.mark === 'pass' ? ' dim' : ''}" style="left:${x}mm;top:${top}mm;${s.style || ''}">${rb(s.n)}</div>`;
  });
  (m.bands || []).forEach((b) => {
    const xa = xs[b.from], xb = xs[b.to];
    html += `<div class="band" style="left:${xa + 0.4}mm;width:${xb - xa - 0.8}mm;top:${b.y ?? y - 6.6}mm;background:${b.color}">${rb(b.t)}</div>`;
  });
  svg += '</svg>';
  (m.notes || []).forEach((t) => {
    html += `<div class="mapnote" style="left:${t.x}mm;top:${t.y}mm;${t.style || ''}">${rb(t.t)}</div>`;
  });
  (m.legend || []).forEach((t) => {
    html += `<div class="legend" style="left:${t.x}mm;top:${t.y}mm;${t.style || ''}">${rb(t.t)}</div>`;
  });
  return `<div class="map" style="height:${h}mm">${svg}${html}</div>`;
}

// ---------- 編成図 ----------
function formation(f) {
  const cars = f.cars.map((c, i) => {
    if (c.gap) return '<div class="car-gap"></div>';
    const cls = ['car'];
    if (c.mt && c.mt.startsWith('M')) cls.push('m');
    if (c.kind) cls.push(c.kind);
    if (c.nose) cls.push(c.nose === 'left' ? 'first-l' : c.nose === 'both' ? 'first-b' : 'first-r');
    const style = c.color ? ` style="background:${esc(c.color)}33;border-color:${esc(c.color)};border-top:2.2mm solid ${esc(c.color)}"` : '';
    const panta = c.panta ? `<div class="panta">${esc(c.panta)}</div>` : '';
    return `<div class="${cls.join(' ')}"${style}>${panta}<div class="no">${rb(c.no)}</div><div class="ty">${esc(c.type || '')}</div><div class="mt">${esc(c.mt || '')}</div><div class="ex">${rb(c.ex || '')}</div></div>`;
  }).join('');
  return `<div class="formation">
    <h3><span><span class="n">04</span>${rb(f.title)}</span><span class="mt">${rb(f.mt || '')}</span></h3>
    <div class="carsbox"><div class="cars">${cars}</div></div>
    <div class="dir"><span>${rb(f.left)}</span><span class="mid">${rb(f.legend)}</span><span>${rb(f.right)}</span></div>
  </div>`;
}

// ---------- 裏面のブロック ----------
function block(b, photos, base) {
  if (b.h) return `<h4>${rb(b.h)}</h4>`;
  if (b.p) return `<p>${rb(b.p)}</p>`;
  if (b.spec) return `<table class="spec">${b.spec.map(([k, v]) => `<tr><th>${rb(k)}</th><td>${rb(v)}</td></tr>`).join('')}</table>`;
  if (b.tl) return `<div class="tl">${b.tl.map(([d, t]) => `<div><span class="d">${esc(d)}</span><span>${rb(t)}</span></div>`).join('')}</div>`;
  throw new Error('不明なブロック: ' + JSON.stringify(b));
}

function pics(list, photos, base, h) {
  if (!list || !list.length) return '';
  return `<div class="pics">${list.map((p) => `<div class="pic"><img src="${base}images/${p.id}" style="height:${p.h || h || 22}mm;object-position:${p.pos || '50% 50%'}"><div class="cap">${rb(p.cap)}</div><div class="cr">${credit(photos, p.id)}</div></div>`).join('')}</div>`;
}

export function renderTrain(t, photos, base = '../') {
  const f = t.front, b = t.back;
  const style = `--line:${t.color.line};--line-dark:${t.color.dark};--line-deep:${t.color.deep};--tint:${t.color.tint};--tint2:${t.color.tint2};`;
  const head = (title, badge) => `<div class="head"><div><div class="series">${rb('こども [鉄道図鑑|てつどうずかん]')}<span class="no">No.${esc(t.no)}</span>${f.seriesSub ? ' / ' + rb(f.seriesSub) : ''}</div><div class="title">${title}</div></div><div class="badge">${badge}</div></div>`;
  const titleFront = f.title.map(rb).join('<span class="sp"></span>');
  const hp = photos[f.photo.id];
  const front = `<section class="page front" style="${style}">
    ${head(titleFront, rb(f.badge) + (f.badgeSmall ? `<small>${rb(f.badgeSmall)}</small>` : ''))}
    <div class="hero" style="height:${f.photo.h}mm"><img src="${base}images/${f.photo.id}" style="object-position:${f.photo.pos || '50% 50%'}">${f.photo.tag ? `<div class="tag">${rb(f.photo.tag)}</div>` : ''}</div>
    <div class="capline"><span>${rb(f.photo.cap)}　${credit(photos, f.photo.id)}（Wikimedia Commons「${esc(hp.file)}」）</span><span class="lc">${rb(f.lineColorNote)}</span></div>
    <div class="facts">${f.facts.map((x) => `<div class="fact"><div class="k">${rb(x.k)}</div><div class="v">${rb(x.v)}</div></div>`).join('')}</div>
    <div class="maphead"><h2>${rb(f.mapTitle)}</h2><div class="sub">${rb(f.mapSub || '')}</div></div>
    ${f.map.type === 'loop' ? loopMap(f.map, f.map.h) : lineMap(f.map, f.map.h)}
    <div class="foot"><span>${rb(f.footLeft)}</span><span>${rb(f.footRight)}</span></div>
  </section>`;

  const cols = b.cols.map((c) => `<div class="col"><h3><span class="n">${esc(c.n)}</span>${rb(c.title)}</h3><div class="body">${c.blocks.map((x) => block(x, photos, base)).join('')}</div>${pics(c.pics, photos, base, c.picH)}</div>`).join('');

  const usedIds = [f.photo.id, ...b.cols.flatMap((c) => (c.pics || []).map((p) => p.id))];
  const photoCredits = usedIds.map((id) => {
    const p = photos[id];
    return `「${esc(p.file)}」${esc(p.author)}（${esc(p.license)}）`;
  }).join('、');

  const back = `<section class="page back" style="${style}">
    ${head(rb(b.title), rb(b.badge))}
    <div class="stats">${b.stats.map((x) => `<div class="stat"><div class="k">${rb(x.k)}</div><div class="v">${rb(x.v)}</div></div>`).join('')}</div>
    <div class="cols">${cols}</div>
    ${formation(b.formation)}
    <div class="bfoot"><b>資料：</b>${esc(b.sources.join('／'))}<br><b>写真：</b>Wikimedia Commons より（縮小・トリミングして使用。ライセンスは各写真の表示のとおり）${photoCredits}<br>${esc(b.note)}</div>
  </section>`;

  return `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><title>こども鉄道図鑑 No.${esc(t.no)} ${esc(t.name)}</title><link rel="stylesheet" href="${base}templates/style.css"></head><body>${front}${back}</body></html>`;
}
