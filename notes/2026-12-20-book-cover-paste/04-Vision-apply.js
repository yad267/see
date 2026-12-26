// ZAVOD_BOOK_COVER_HOOK_V1 — обложку не выкидывать: Дима смотрит её сам
const cands = $('Collect').all().map(i => i.json).filter(r => !r.empty);
const res = $input.all();
const pack = $('Vision pack').all();
const verdict = new Map();
res.forEach((it, i) => {
  const keys = pack[i]?.json?.keys || [];
  if (!keys.length) return;
  try {
    const raw = (it.json.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    JSON.parse(raw.slice(raw.indexOf('['), raw.lastIndexOf(']') + 1)).forEach(v => { const k = keys[Number(v.i)]; if (k) verdict.set(k, v); });
  } catch (e) {}
});
const isCover = (c) => String(c.role || '') === 'cover' || String(c.type || '') === 'generated' || Number(c.scene_i) === 0 && /^cover$/i.test(String(c.orig_title || ''));
const out = [];
for (const c of cands) {
  const { thumb_url, _must, _must_not, _role, _gen, ...row } = c;
  const v = verdict.get(c.pick_id);
  if (isCover(c)) {
    if (!v) { out.push({ json: { ...row, role: 'cover', vision_score: '', vision_note: 'спорный; обложка, не проверено' } }); continue; }
    const score = Number(v.score);
    const letters = /letter|text|watermark|logo|надпис|букв|текст/i.test(String(v.note || '')) || v.watermark_or_logo === true;
    const tier = (!letters && score >= 7) ? 'авто' : 'спорный';
    out.push({ json: { ...row, role: 'cover', vision_score: score, vision_note: `${tier}; обложка; ${v.dark_tones ? 'тёмный' : 'светлый'}; ${String(v.note || '').slice(0, 80)}` } });
    continue;
  }
  if (!v) { out.push({ json: { ...row, vision_score: '', vision_note: 'не проверено' } }); continue; }
  const score = Number(v.score);
  if (v.relevant === false || v.forbidden_present === true || v.watermark_or_logo === true || !(score >= 5)) continue;
  const tier = score >= 8 && v.shows_must === true ? 'авто' : 'спорный';
  out.push({ json: { ...row, vision_score: score, vision_note: `${tier}; ${v.dark_tones ? 'тёмный' : 'светлый'}; ${String(v.note || '').slice(0, 80)}` } });
}
return out.length ? out : [{ json: { empty: true } }];
