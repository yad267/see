const cfg = $('Config').first().json;
const strip = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const safe = s => strip(s).replace(/^[=+\-@]+/, '');

const fileFromUrl = (u) => {
  u = String(u || '').trim();
  if (!u) return '';
  const clean = u.split('#')[0].split('?')[0];
  let name = clean.split('/').pop() || '';
  try { name = decodeURIComponent(name); } catch (e) {}
  name = name.replace(/^(lossy-|lossless-)?(page\d+-)?\d+px-/i, '');
  name = name.replace(/^File:/i, '');
  return name.trim();
};
const origTitleOf = (c) => {
  const t = safe(c.title || (Array.isArray(c.text) ? c.text[0] : '') || '');
  const fn = fileFromUrl(c.image_url);
  const fnBase = fn.replace(/\.(jpe?g|png|webp|gif|tif|svg)$/i, '');
  return t || fnBase || fn || 'untitled';
};
const driveFileName = (title, url) => {
  let base = safe(title).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  base = base.replace(/\.+$/, '').slice(0, 120) || 'untitled';
  const ext = (String(url || '').split('?')[0].match(/\.(jpe?g|png|webp)$/i)?.[1] || 'jpg').toLowerCase();
  if (/\.(jpe?g|png|webp)$/i.test(base)) return base;
  return `${base}.${ext}`;
};

const imgKey = u => {
  // ZAVOD_IMG_DEDUP_V2 — один ключ на файл (thumb/size/query не плодят дубли)
  u = String(u || '').trim();
  if (!u) return '';
  const clean = u.split('#')[0].split('?')[0];
  let name = clean.split('/').pop() || clean;
  try { name = decodeURIComponent(name); } catch (e) {}
  name = name.replace(/^(lossy-|lossless-)?(page\d+-)?\d+px-/i, '').toLowerCase();
  if (/upload\.wikimedia\.org/i.test(clean) || /^File:/i.test(name) || /\.(jpe?g|png|webp|gif|tif|svg)$/i.test(name)) {
    return 'file:' + name.replace(/^file:/i, '');
  }
  return clean.toLowerCase();
};
const hash = s => [2166136261, 3335557771].map(h => { for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); }).join('');
const pick0 = $('Pick row').first().json;
const tema = pick0.tema;
const channel = String(pick0.img_channel || $('Config').first().json.img_channel || 'history').toLowerCase();
const seen = new Set(), count = {}, out = [];
for (const { json: b } of $('Read bank').all()) {
  if (String(b.tema || '').trim() !== tema) continue;
  const bch = String(b.img_channel || b.channel || 'history').toLowerCase();
  if (bch !== channel) continue;
  // уже в банке (в т.ч. после «Да») — не предлагать снова
  if (b.image_url) seen.add(imgKey(b.image_url));
  if (b.page_url) {
    seen.add(String(b.page_url).split('?')[0]);
    seen.add(imgKey(b.page_url));
  }
  if (b.fileName) seen.add('fn:' + String(b.fileName).toLowerCase());
  if (b.pick_id) seen.add('pick:' + String(b.pick_id));
}
$input.all().forEach((item, i) => {
  const t = $('Scenes').itemMatching(i).json;
  const r = item.json;
  const found = [];
  if (t.source === 'commons' || t.source === 'wikipedia') Object.values(r.query?.pages || {}).forEach(p => {
    const f = p.imageinfo?.[0]; const m = f?.extmetadata || {};
    const license = strip(m.LicenseShortName?.value);
    if (!/^(public domain|cc0|pd\b|cc by(-sa)?( |$))/i.test(license)) return;
    if (t.source === 'wikipedia' && (!/\.(jpe?g|png|webp|tiff?)$/i.test(String(f.url || '').split('?')[0]) || /(logo|icon|flag of|wikimedia|commons-|disambig|ambox|question mark|edit-clear|symbol|padlock)/i.test(String(p.title || '')))) return;
    found.push({ thumb: String(f.thumburl || f.url).replace(/\/\d+px-/, '/640px-'), image_url: f.thumburl || f.url, page_url: f.descriptionurl, author: m.Artist?.value, license, title: p.title || m.ObjectName?.value || f.title || "", text: [p.title, m.ObjectName?.value, m.ImageDescription?.value, m.Categories?.value] });
  });
  if (t.source === 'openverse') (r.results || []).forEach(p => found.push({ thumb: p.thumbnail || '', image_url: p.url, page_url: p.foreign_landing_url, author: p.creator, license: `${p.license} ${p.license_version || ''}`.trim(), title: p.title || '', text: [p.title, ...(p.tags || []).map(x => x.name)] }));
  if (t.source === 'loc') (r.results || []).forEach(p => found.push({ image_url: p.image_url?.slice(-1)[0], page_url: p.url, author: '', license: 'CHECK RIGHTS', title: p.title || '', text: [p.title, ...[].concat(p.description || [])] }));
  for (const c of found) {
    const ik = imgKey(c.image_url); const pk = imgKey(c.page_url) || String(c.page_url||'').split('?')[0];
    if (!c.image_url || !ik || seen.has(ik) || (pk && seen.has(pk)) || seen.has(String(c.page_url||''))) continue;
    const text = strip(c.text.join(' ')).toLowerCase();
    if (/white background|high.key|isolated on white/.test(text) || t.ban.some(b => text.includes(b))) continue;
    const isMap = t.type === 'old_map' || t.type === 'new_map';
    const must = t.must || [];
    const msHit = must.some(p => { const tk = p.split(/\s+/).filter(x => x.length >= 4); if (!tk.length) return !!p && text.includes(p); return tk.every(x => text.includes(x)); });
    if ((t.must_not || []).some(p => p && text.includes(p))) continue;
    const hero = t.source === 'wikipedia' || t.need.some(k => text.includes(k)) || msHit || (isMap && (t.map_kw || []).some(k => text.includes(k)));
    const scene = msHit || t.scene_kw.some(k => text.includes(k));
    if (!hero) continue;
    const match_type = hero && scene ? 'exact' : 'similar';
    const key = `${t.scene_i}|${t.type === 'photo' ? match_type : t.type}`;
    if ((count[key] || 0) >= (t.type === 'photo' ? cfg.per_type : 2)) continue;
    count[key] = (count[key] || 0) + 1;
    seen.add(ik); if (pk) seen.add(pk); if (c.page_url) seen.add(String(c.page_url).split('?')[0]);
    const pick_id = 'p' + hash(`${t.tema}|${imgKey(c.image_url)}`);
    const author = safe(c.author) || 'unknown';
    const orig_title = origTitleOf(c);
    const orig_file = fileFromUrl(c.image_url);
    const fileName = driveFileName(orig_title || orig_file, c.image_url);
    out.push({ json: {
      script_row: t.script_row, tema: t.tema, img_channel: channel, scene_i: t.scene_i, scene_text: t.scene_text, plot_label: t.plot_label, match_type, query: t.query, type: t.type, source: t.source,
      image_url: c.image_url, page_url: c.page_url, author, license: c.license, credit: `${author} / ${t.source} / ${c.license}`,
      preview_formula: `=IMAGE("${c.image_url.replace(/"/g, '%22')}")`, need_keywords: t.need.join(', '), ban_keywords: t.ban.join(', '),
      orig_title, orig_file, fileName, thumb_url: c.thumb || '', _must: (t.must || []).join('; '), _must_not: (t.must_not || []).join('; '), _role: t.role || '', _gen: t.gen_prompt || '',
      drive_id: '',
      chosen: 'FALSE', manual_ok: 'FALSE', reject_reason: '', bank_run_id: $execution.id, pick_id, ts: new Date().toISOString()
    } });
  }
});
// ZAVOD_BOOK_COVER_HOOK_V1 — обложка первой, даже если архив пустой
(() => {
  let cover = null;
  try {
    const a = $('Cover after Fal').first().json || {};
    if (a.cover && a.cover.image_url) cover = a.cover;
  } catch (e) {}
  if (!cover) {
    try {
      const g = $('Cover gen').first().json || {};
      if (g.cover && g.cover.image_url) cover = g.cover;
    } catch (e2) {}
  }
  if (!cover || !cover.image_url) return;
  if (seen.has('pick:' + String(cover.pick_id || ''))) return;
  out.unshift({ json: { ...cover, img_channel: channel, tema, role: 'cover', type: 'generated', scene_i: 0 } });
})();
return out.length ? out : [{ json: { empty: true } }];