// ZAVOD_IMG_YES_DRIVE_V1 — Да → папка «Хистори media», имя prep_r{row}__NN__orig
// ZAVOD_BOOK_COVER_HOOK_V1 — обложка всегда prep_r{row}__00__cover
const j = $input.first().json || {};
if (String(j.drive_id || '').trim()) return [{ json: { pick_id: j.pick_id, chosen: 'TRUE', reject_reason: '', drive_id: j.drive_id, _skip_drive: true } }];
const ch = String(j.img_channel || j.channel || 'history').toLowerCase();
if (ch && !['history','hist','хистори'].includes(ch)) {
  return [{ json: { pick_id: j.pick_id, chosen: j.chosen || 'TRUE', reject_reason: '', drive_id: j.drive_id || '', _skip_drive: true } }];
}
const FOLDER_NAME = "Хистори media";
const PARENT = "1eFPuhUwGyu5qh5VQ2GrVe8jvPjEhtg-E";
const FALLBACK = "1Jougu0d4kudE6ubXO-GVUqhJ0Cu0GSmB";

async function driveGet(qs) {
  return this.helpers.httpRequest({
    method: 'GET',
    url: 'https://www.googleapis.com/drive/v3/files',
    qs: Object.assign({ supportsAllDrives: 'true', includeItemsFromAllDrives: 'true' }, qs),
    authentication: 'predefinedCredentialType',
    nodeCredentialType: 'googleDriveOAuth2Api',
    json: true,
    timeout: 30000,
  });
}

async function ensureFolder() {
  const sd = $getWorkflowStaticData('global');
  if (sd.hist_media_folder_id) return String(sd.hist_media_folder_id);
  const q = "name='" + FOLDER_NAME.replace(/'/g, "\\'") + "' and mimeType='application/vnd.google-apps.folder' and trashed=false";
  try {
    const data = await driveGet.call(this, { q, fields: 'files(id,name)', pageSize: 5 });
    const hit = (data.files || [])[0];
    if (hit && hit.id) {
      sd.hist_media_folder_id = hit.id;
      return hit.id;
    }
  } catch (e) {}
  try {
    const created = await this.helpers.httpRequest({
      method: 'POST',
      url: 'https://www.googleapis.com/drive/v3/files',
      qs: { supportsAllDrives: 'true' },
      authentication: 'predefinedCredentialType',
      nodeCredentialType: 'googleDriveOAuth2Api',
      body: {
        name: FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [PARENT],
      },
      json: true,
      timeout: 30000,
    });
    if (created && created.id) {
      sd.hist_media_folder_id = created.id;
      return created.id;
    }
  } catch (e2) {}
  sd.hist_media_folder_id = FALLBACK;
  return FALLBACK; // ZAVOD_HIST_FOLDER_RESOLVE_V2
}

const folder_id = await ensureFolder.call(this);
const row = Number(j.script_row || j.row_number || 0) || 0;
const isCover = String(j.role || '') === 'cover' || String(j.type || '') === 'generated' || /^cover$/i.test(String(j.orig_title || j.fileName || ''));

let existingCover = '';
if (row && isCover) {
  try {
    const data = await driveGet.call(this, {
      q: "'" + folder_id + "' in parents and name contains 'prep_r" + row + "__00__cover' and trashed=false",
      fields: 'files(id,name)',
      pageSize: 5,
    });
    existingCover = ((data.files || [])[0] || {}).id || '';
  } catch (e0) {}
}
if (existingCover) {
  return [{ json: { ...j, folder_id, fileName: 'prep_r' + row + '__00__cover.jpg', imageUrl: String(j.image_url || '').trim(), drive_id: existingCover, _skip_drive: true, _drive_folder: FOLDER_NAME } }];
}

let seq = 1;
if (row && !isCover) {
  try {
    const data = await driveGet.call(this, {
      q: "'" + folder_id + "' in parents and name contains 'prep_r" + row + "__' and trashed=false",
      fields: 'files(name)',
      pageSize: 40,
      orderBy: 'name',
    });
    seq = ((data.files || []).length || 0) + 1;
  } catch (e3) { seq = 1; }
}
const nn = isCover ? '00' : String(seq).padStart(2, '0');
const orig = isCover
  ? 'cover'
  : (String(j.orig_title || j.orig_file || j.fileName || 'image')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60) || 'image');
const ext = (String(j.image_url || j.fileName || '').split('?')[0].match(/\.(jpe?g|png|webp)$/i) || [, 'jpg'])[1].toLowerCase();
const fileName = row
  ? ('prep_r' + row + '__' + nn + '__' + orig + '.' + ext)
  : (orig + '.' + ext);

return [{ json: {
  ...j,
  folder_id,
  fileName,
  imageUrl: String(j.image_url || '').trim(),
  _drive_folder: FOLDER_NAME,
} }];
