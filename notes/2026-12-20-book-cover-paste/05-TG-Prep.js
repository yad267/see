// ZAVOD_BOOK_COVER_HOOK_V1 — обложка первой в TG
const cfg = $('Config').first().json;
const limit = Number(cfg.tg_limit || 8);
const imgKey2 = (u) => {
  u = String(u || '').trim();
  if (!u) return '';
  const clean = u.split('#')[0].split('?')[0];
  let name = clean.split('/').pop() || clean;
  try { name = decodeURIComponent(name); } catch (e) {}
  name = name.replace(/^(lossy-|lossless-)?(page\d+-)?\d+px-/i, '').toLowerCase();
  return 'file:' + name.replace(/^file:/i, '');
};
const isCover = (r) => String(r.role || '') === 'cover' || String(r.type || '') === 'generated';
const raw = $('Vision apply').all().map(i => i.json).filter(r => !r.empty && r.image_url);
const seenTg = new Set();
const rows = [];
for (const r of raw) {
  const k = imgKey2(r.image_url) || String(r.image_url);
  if (seenTg.has(k)) continue;
  seenTg.add(k);
  rows.push(r);
}
const tierOf = r => String(r.vision_note || '').startsWith('авто') ? 0 : String(r.vision_note || '').startsWith('спорный') ? 1 : 2;
const rank = (r) => tierOf(r) * 100 + (r.match_type === 'exact' ? 0 : r.match_type === 'similar' ? 10 : 20) + (r.type === 'photo' ? 0 : 1) - Number(r.vision_score || 0) / 20;
rows.sort((a, b) => rank(a) - rank(b));
const firstPerScene = [], rest = [], seenScene = new Set();
for (const r of rows) { if (!seenScene.has(String(r.scene_i))) { seenScene.add(String(r.scene_i)); firstPerScene.push(r); } else rest.push(r); }
firstPerScene.sort((a, b) => Number(a.scene_i) - Number(b.scene_i));
rows.length = 0; rows.push(...firstPerScene, ...rest);
const covers = rows.filter(isCover);
const others = rows.filter(r => !isCover(r));
rows.length = 0; rows.push(...covers, ...others);
const out = rows.slice(0, limit).map((r, idx) => {
  const pick = String(r.pick_id || `x${idx}_${String($execution.id).slice(-6)}`);
  const orig = String(r.orig_title || r.orig_file || r.fileName || '').trim();
  const cap = [
    isCover(r) ? 'ОБЛОЖКА · первый кадр шорта' : '',
    orig ? `📎 ${orig}` : '',
    `${String(r.vision_note || '').startsWith('авто') ? '🟢' : String(r.vision_note || '').startsWith('спорный') ? '🟡' : '⚪'} #${idx + 1} · сцена ${r.scene_i} · ${r.match_type} · ${r.type}`,
    r.scene_text ? `🎬 ${String(r.scene_text).slice(0, 90)}` : '',
    r.plot_label || '',
    `query: ${r.query || ''}`,
    `src: ${r.source} · ${r.license || ''}`,
    r.vision_note ? `Gemini: ${r.vision_score === '' ? '' : r.vision_score + '/10 · '}${r.vision_note}` : '',
    r.fileName ? `файл: ${r.fileName}` : '',
    r.tema || '',
  ].filter(Boolean).join('\n').slice(0, 900);
  return { json: {
    chat_id: cfg.chat_id,
    image_url: r.image_url,
    pick_id: pick,
    caption: cap,
    orig_title: orig,
    fileName: r.fileName || '',
    cb_yes: `VB|1|${pick}`,
    cb_no: `VB|0|${pick}`,
  } };
});
return out;
