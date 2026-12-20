// ZAVOD_BOOK_COVER_HOOK_V1 — забрать URL Fal и собрать кандидата обложки
const prep = $('Cover gen').first().json || {};
if (prep.none) return [{ json: prep }];
const api = $input.first().json || {};

let url = '';
try {
  const imgs = api.images || (api.data && api.data.images) || [];
  if (Array.isArray(imgs) && imgs[0]) url = String(imgs[0].url || (imgs[0].file && imgs[0].file.url) || '');
} catch (e) {}
if (!url && api.image && api.image.url) url = String(api.image.url);
if (!url && api.fal_url) url = String(api.fal_url);

const hash = s => [2166136261, 3335557771].map(h => { for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); }).join('');
const row = Number(prep.script_row || 0) || 0;
const tema = String(prep.tema || '').trim();
const channel = String(prep.img_channel || 'history').toLowerCase();

if (!url) {
  return [{ json: { ...prep, cover_ok: false, cover: null, cover_err: (prep.cover_err || '') + ' | fal_empty' } }];
}

const pick_id = 'p' + hash(tema + '|cover|fal|' + url);
const cover = {
  script_row: row, tema, img_channel: channel, scene_i: 0, scene_text: 'Обложка книги',
  plot_label: tema, match_type: 'exact', query: prep.hook || tema, type: 'generated',
  source: 'fal-flux-schnell', role: 'cover', image_url: url, page_url: url,
  author: 'generated', license: 'generated', credit: 'fal-flux-schnell',
  orig_title: 'cover', orig_file: 'cover.jpg', fileName: 'cover.jpg',
  preview_formula: '=IMAGE("' + url.replace(/"/g, '%22') + '")',
  drive_id: '', chosen: 'FALSE', manual_ok: 'FALSE', reject_reason: '',
  vision_score: '', vision_note: '', bank_run_id: $execution.id, pick_id,
  ts: new Date().toISOString(),
};

return [{ json: { ...prep, cover_ok: true, cover, cover_err: '' } }];
