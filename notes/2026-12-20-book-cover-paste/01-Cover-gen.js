// ZAVOD_BOOK_COVER_HOOK_V1 — обложка без букв: OpenRouter Recraft free → иначе флаг на Fal
// Credentials на ноде: OpenRouter Header (httpHeaderAuth) + Google Drive account
const j = $input.first().json || {};
if (j.none) return [{ json: { ...j, cover_ok: true, cover_skip: 'none' } }];

const channel = String(j.img_channel || $('Config').first().json.img_channel || 'history').toLowerCase();
if (!['history', 'hist', 'хистори'].includes(channel)) {
  return [{ json: { ...j, cover_ok: true, cover_skip: 'not_history' } }];
}

const row = Number(j.script_row || 0) || 0;
const tema = String(j.tema || '').trim();
const hook = String(j.hook || j['хук'] || '').replace(/\s+/g, ' ').trim();
const script = String(j.script_ru || j.script || j['сценарий русский'] || '').replace(/\s+/g, ' ').trim();
const en = String(j.en_script || j['английский сценарий'] || '').replace(/\s+/g, ' ').trim();
const triggers = String(j.image_triggers || j['триггер картинки'] || '').replace(/\s+/g, ' ').trim();

const hash = s => [2166136261, 3335557771].map(h => { for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); }).join('');

const reused = (() => {
  try {
    for (const it of $('Read bank').all()) {
      const b = it.json || {};
      if (String(b.tema || '').trim() !== tema) continue;
      const bch = String(b.img_channel || b.channel || 'history').toLowerCase();
      if (bch !== channel) continue;
      const isCover = String(b.role || '') === 'cover' || String(b.type || '') === 'generated' || /^cover$/i.test(String(b.orig_title || ''));
      if (!isCover) continue;
      if (String(b.chosen || '').toUpperCase() === 'TRUE' && String(b.image_url || '').trim()) return b;
    }
  } catch (e) {}
  return null;
})();

const image_prompt = [
  'Vertical 9:16 book cover illustration for a historical documentary short.',
  'Style: antique chronicle, dramatic oil painting, dark atmospheric background, cinematic light.',
  'Show the actual subject of THIS story only, large and clear, like a chapter opening.',
  'Leave a darker empty band at the top for a title overlay.',
  'NO letters, NO words, NO captions, NO title, NO watermark, NO logo, NO signature.',
  'Topic: ' + tema + '.',
  hook ? ('Hook meaning, do not write the words: ' + hook + '.') : '',
  triggers ? ('Must show: ' + triggers.slice(0, 220) + '.') : '',
  en ? ('Story: ' + en.slice(0, 500)) : ('Story: ' + script.slice(0, 500)),
].filter(Boolean).join(' ');

if (reused) {
  const pick_id = String(reused.pick_id || ('p' + hash(tema + '|cover|' + reused.image_url)));
  return [{ json: {
    ...j,
    image_prompt,
    cover_ok: true,
    cover_reused: true,
    cover: {
      script_row: row, tema, img_channel: channel, scene_i: 0, scene_text: 'Обложка книги',
      plot_label: j.plot_label || tema, match_type: 'exact', query: hook || tema, type: 'generated',
      source: reused.source || 'reuse', role: 'cover', image_url: reused.image_url, page_url: reused.page_url || reused.image_url,
      author: reused.author || 'generated', license: reused.license || 'generated',
      credit: reused.credit || 'generated cover', orig_title: 'cover', orig_file: 'cover.jpg', fileName: 'cover.jpg',
      vision_score: reused.vision_score || 8, vision_note: 'авто; обложка уже одобрена',
      chosen: 'FALSE', pick_id, bank_run_id: $execution.id, ts: new Date().toISOString(),
    },
  } }];
}

async function orHeaders() {
  const cred = await this.getCredentials('httpHeaderAuth');
  const headers = {
    'Content-Type': 'application/json',
    'HTTP-Referer': 'https://n8n.yad26ai.uk',
    'X-Title': 'Vera Bank Cover',
  };
  if (cred && cred.name && cred.value) headers[String(cred.name)] = String(cred.value);
  return headers;
}

async function genOpenRouterFree() {
  const headers = await orHeaders.call(this);
  const data = await this.helpers.httpRequest({
    method: 'POST',
    url: 'https://openrouter.ai/api/v1/images',
    headers,
    body: {
      model: 'recraft/recraft-v4.1-flash-v2:free',
      prompt: image_prompt,
      aspect_ratio: '9:16',
      n: 1,
    },
    json: true,
    timeout: 120000,
  });
  const item = (((data || {}).data) || [])[0] || {};
  const b64 = String(item.b64_json || '').trim();
  const media = String(item.media_type || 'image/png');
  if (!b64) throw new Error('openrouter_empty');
  return { b64, media, engine: 'openrouter-recraft-free' };
}

async function driveUpload(b64, media) {
  const FOLDER = '1Jougu0d4kudE6ubXO-GVUqhJ0Cu0GSmB';
  const ext = /png/i.test(media) ? 'png' : (/webp/i.test(media) ? 'webp' : 'jpg');
  const mime = ext === 'png' ? 'image/png' : (ext === 'webp' ? 'image/webp' : 'image/jpeg');
  const name = 'cover_preview_r' + row + '_' + String($execution.id).slice(-6) + '.' + ext;
  const buf = Buffer.from(b64, 'base64');
  const meta = await this.helpers.httpRequest({
    method: 'POST',
    url: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true',
    authentication: 'predefinedCredentialType',
    nodeCredentialType: 'googleDriveOAuth2Api',
    headers: { 'Content-Type': 'multipart/related; boundary=coverbound' },
    body: Buffer.concat([
      Buffer.from('--coverbound\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ name, parents: [FOLDER] }) + '\r\n--coverbound\r\nContent-Type: ' + mime + '\r\n\r\n'),
      buf,
      Buffer.from('\r\n--coverbound--'),
    ]),
    json: true,
    timeout: 60000,
  });
  const id = meta && meta.id;
  if (!id) throw new Error('drive_upload_empty');
  try {
    await this.helpers.httpRequest({
      method: 'POST',
      url: 'https://www.googleapis.com/drive/v3/files/' + id + '/permissions',
      authentication: 'predefinedCredentialType',
      nodeCredentialType: 'googleDriveOAuth2Api',
      body: { role: 'reader', type: 'anyone' },
      json: true,
      timeout: 20000,
    });
  } catch (e) {}
  return { id, url: 'https://drive.google.com/uc?export=download&id=' + id, name };
}

let cover = null;
let cover_err = '';
try {
  const gen = await genOpenRouterFree.call(this);
  const up = await driveUpload.call(this, gen.b64, gen.media);
  const pick_id = 'p' + hash(tema + '|cover|' + up.id + '|' + $execution.id);
  cover = {
    script_row: row, tema, img_channel: channel, scene_i: 0, scene_text: 'Обложка книги',
    plot_label: tema, match_type: 'exact', query: hook || tema, type: 'generated',
    source: gen.engine, role: 'cover', image_url: up.url, page_url: up.url,
    author: 'generated', license: 'generated', credit: gen.engine,
    orig_title: 'cover', orig_file: up.name, fileName: up.name,
    preview_formula: '=IMAGE("' + up.url + '")',
    drive_id: '', chosen: 'FALSE', manual_ok: 'FALSE', reject_reason: '',
    vision_score: '', vision_note: '', bank_run_id: $execution.id, pick_id,
    ts: new Date().toISOString(),
  };
} catch (e) {
  cover_err = String(e.message || e).slice(0, 180);
}

return [{ json: {
  ...j,
  image_prompt,
  cover_ok: !!cover,
  cover_err,
  cover: cover || null,
} }];
