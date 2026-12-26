// ODDS_SECTION_EMPTY_FIX_V2
// ODDS_SECTION_EMPTY_FIX_V1
// ODDS_SECTION_KW_V1

function sectionKwHit(title, keywords) {
  const t = String(title || '').toLowerCase();
  // ODDS_SECTION_EMPTY_FIX_V1 — бить по токенам (nan madol → nan|madol), не только целой фразой
  const raw = [];
  for (const k0 of (keywords || [])) {
    const k = String(k0 || '').toLowerCase().trim();
    if (!k || k.length < 3) continue;
    raw.push(k);
    for (const part of k.split(/[^a-zа-яё0-9]+/i)) {
      if (part.length >= 3) raw.push(part);
    }
  }
  const kws = [...new Set(raw)];
  if (!kws.length) return false;
  let hits = 0;
  for (const k of kws) {
    if (t.includes(k)) { hits++; continue; }
    const pref = k.slice(0, Math.min(6, k.length));
    if (pref.length >= 4 && t.includes(pref)) hits++;
  }
  return hits >= 1;
}
function sectionStrongKeys(keywords) {
  const STOP = /^(среди|город|наука|официальная|утверждает|построили|местные|переместили|миллионы|радиусе|сотен|километров|такого|сопоставить|гигантские|тяжелейших|historical|photograph|archive)$/i;
  const out = [];
  for (const k0 of (keywords || [])) {
    for (const part of String(k0||'').toLowerCase().split(/[^a-zа-яё0-9]+/i)) {
      if (part.length >= 4 && !STOP.test(part)) out.push(part);
    }
  }
  return [...new Set(out)];
}
function allowReuseOldOrigin(title, keywords) {
  // старьё только при прямом пересечении keywords секции
  return sectionKwHit(title, keywords);
}
// ODDS_JOBID_HARD_V1
function temaMustTokens(temaStr, scriptStr) {
  const STOP = /^(the|and|for|with|from|this|that|shorts|short|история|когда|если|очень|только|после|перед|который|которая|которые|можно|нужно|зачем|почему|around|about|into|over)$/i;
  const blob = String(temaStr || '') + ' ' + String(scriptStr || '');
  const out = [];
  for (const t of blob.toLowerCase().split(/[^a-zа-яё0-9]+/i)) {
    if (t.length >= 4 && !STOP.test(t)) out.push(t);
  }
  return [...new Set(out)].slice(0, 10);
}
// ODDS_LONGYOU_ISOLATE_V1

// ODDS_BIGFRAME_V1
function bigFrameScore(cand) {
  let s = 0;
  const w = Number(cand.width || cand.w || cand.imageWidth || 0) || 0;
  const h = Number(cand.height || cand.h || cand.imageHeight || 0) || 0;
  if (w >= 1200 || h >= 1200) s += 8;
  else if (w >= 800 || h >= 800) s += 5;
  else if (w > 0 && w < 500 && h > 0 && h < 500) s -= 6;
  if (h > 0 && w > 0) {
    const ar0 = h / w;
    if (ar0 >= 1.2) s += 10;
    else if (ar0 >= 0.9) s += 4;
    else if (ar0 < 0.55) s -= 5;
  }
  const title = String(cand.title || cand.label || '').toLowerCase();
  if (/furnace|bloomery|bellows|forge|barrel|converter|damascus|blade|sword|wootz|печь|бочк/.test(title)) s += 6;
  if (/diagram|schematic|thumb|evening post/.test(title)) s -= 3;
  return s;
}

// ODDS_ASSET_PIPELINE_V10 — V9 + LOC/Polona/OV-video/Commons paint-map + battle scoring
// ODDS_ASSET_PIPELINE_V9 — V8.3 + 10–15 free sources + historical maps first
// Жёстко: subject match, не голое слово (Bessemer≠город, Damascus≠панорама, Han≠айдол)
const UA = 'OddsHistoryBot/1.0 (n8n; Odds History; +https://n8n.yad26ai.uk)';
const MIN_IMAGES = 12 // ODDS_STEEL_DYNAMIC_V1;
const MAX_SUBJECTS = 14 // ODDS_STEEL_DYNAMIC_V1;

function asArr(x){ return Array.isArray(x) ? x : []; }
function slugLabel(label) {
  return String(label || 'кадр').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'кадр';
}
function evidenceBlob(c) {
  return [c && c.title, c && c.url, c && c.src, c && c.alt, c && c.full].filter(Boolean).join(' ').toLowerCase();
}

const scenesPack = (() => { try { return $('Сцены из сценария').first().json || {}; } catch(e) { return {}; } })();
const scenes = asArr(scenesPack.scenes);
if (!scenes.length) throw new Error('Asset Resolve: нет сцен из сценария');
const script = String(scenesPack.script || '');
const tema = String(scenesPack.tema || '');
let topic = String(scenesPack.topic || scenes[0].topic || 'generic');
if (!script || script.length < 40) throw new Error('Asset Resolve: сценарий пустой');

// ODDS_RUNKEY_SCOPE_FIX_V1 — runKey/job_id снаружи try (иначе ReferenceError в out.push)
let job_id = String((typeof scenesPack !== 'undefined' && scenesPack.job_id) || '').trim();
let runKey = [String(topic || 'odds'), String(tema || '').slice(0, 100), String(Date.now()), String($execution.id || '')].join('::');
try {
  const sd = $getWorkflowStaticData('global');
  // ODDS_RUN_ISOLATE_V2 — каждый exec свой ключ (тема + timestamp); без пула прошлых сборок
  // ODDS_LONGYOU_ISOLATE_V1 — runKey + жёсткая чистка хвостов при смене темы
  job_id = String((typeof scenesPack !== 'undefined' && scenesPack.job_id) || '').trim();
  const prevMeta = sd._oddsRunMeta || {};
  if ((prevMeta.tema && String(prevMeta.tema) !== String(tema)) || (prevMeta.topic && String(prevMeta.topic) !== String(topic)) || (job_id && prevMeta.job_id && prevMeta.job_id !== job_id)) {
    sd._oddsRunClips = [];
    sd._oddsQueue = [];
  }
  runKey = [String(topic || 'odds'), String(tema || '').slice(0, 100), String(Date.now()), String($execution.id || '')].join('::');
  sd._oddsPrevTopic = prevMeta.topic;
  sd._oddsPrevTema = prevMeta.tema;
  sd._oddsPrevRunKey = sd._oddsRunKey;
  sd._oddsRunKey = runKey;
  sd._oddsBatchToken = runKey;
  sd._oddsRunClips = [];
  sd._oddsQueue = [];
  sd._oddsQueueTotal = 0;
  sd._oddsRunMeta = { script, tema, topic, voiceLen: scenesPack.voiceLen, runKey, runTema: tema, runTopic: topic, job_id: (scenesPack && scenesPack.job_id) || job_id || runKey };
} catch (e) {}

// ODDS_AUTO_REPAIR_APPLY_V1
try {
  const sdR = $getWorkflowStaticData('global');
  const h = sdR._oddsRepairHints || {};
  if (h.forceTopic) {
    // override local topic variable if present
    try { if (typeof topic !== 'undefined') topic = h.forceTopic; } catch(e) {}
  }
  if (h.banSteel) {
    try { if (typeof topic !== 'undefined' && topic === 'steel') topic = h.forceTopic || 'generic'; } catch(e) {}
  }
} catch (e) {}

async function http(opts){
  return await this.helpers.httpRequest({
    method: opts.method || 'GET',
    url: opts.url,
    headers: Object.assign({ 'User-Agent': UA, Accept: 'application/json' }, opts.headers || {}),
    qs: opts.qs,
    json: opts.json !== false,
    timeout: opts.timeout || 25000,
  });
}

// Контекстные запросы + must/ban для известных id; иначе — из сцены (универсально)

// ODDS_ASSET_ANYTOPIC_V1 — запросы из сценария/темы для неизвестных топиков

// ODDS_QUERY_EN_PLACE_V1 — EN place/object, без «historical»
function enPlaceQueries(temaStr, scriptStr, topicStr) {
  const tema = String(temaStr || '');
  const script = String(scriptStr || '');
  const topic = String(topicStr || '');
  const blob = (tema + ' ' + script + ' ' + topic).replace(/\s+/g, ' ').trim();
  const out = [];
  const push = (x) => { if (x && !out.includes(x)) out.push(String(x).trim()); };
  if (/антикитер|antikythera|шестерн|бронзов\w*\s+шестер|дифференциал\w*\s+передач/i.test(blob)) {
    push('Antikythera mechanism bronze gears');
    push('Antikythera mechanism fragment museum');
    push('Antikythera mechanism reconstructed gears Greece');
  }
  if (/пантеон|pantheon/i.test(blob)) {
    push('Pantheon Rome exterior dome columns');
    push('Pantheon Rome oculus interior');
    push('Pantheon Rome portico pediment');
  }
  if (/ковчег|ноев|арарат|noah.?s?\s*ark|\bark\b|ararat|потоп|flood of noah|библейск\w*\s+судн/i.test(blob)) {
    push("Noah's Ark Mount Ararat");
    push('Mount Ararat Turkey snow covered summit');
    push("Noah ark biblical ship historical illustration");
    push('Ararat mountain aerial snow ice');
  }
  if (/стоунхендж|stonehenge/i.test(blob)) {
    push('Stonehenge England prehistoric stone circle');
    push('Stonehenge Wiltshire aerial view');
    push('Stonehenge trilithon stones');
  }
  if (/исход|exodus|синай|sinai|красн(ое|ом) мор/i.test(blob)) {
    push('Sinai desert mountains Egypt');
    push('Red Sea coast rocky shore Egypt');
    push('ancient Egypt Nile river landscape');
  }
  if (/пирамид|giza|гиза|сфинкс|sphinx|египет|egypt/i.test(blob)) {
    push('Great Pyramid of Giza Egypt');
    push('Giza pyramids plateau Egypt');
    push('Great Sphinx of Giza Egypt');
  }
  if (/колизей|colosseum|coliseum/i.test(blob)) {
    push('Colosseum Rome exterior amphitheatre');
    push('Colosseum Rome arena interior');
  }
  if (/акропол|parthenon|парфенон|афин/i.test(blob)) {
    push('Parthenon Athens Acropolis');
    push('Acropolis Athens temple columns');
  }
  if (/machu|мачу.?пикчу|инк/i.test(blob)) {
    push('Machu Picchu Peru Inca citadel');
    push('Machu Picchu terraces mountains');
  }
  if (/наска|nazca/i.test(blob)) {
    push('Nazca Lines Peru aerial geoglyph');
    push('Nazca desert geoglyph Peru');
  }
  if (/пасхи|easter island|моаи|moai/i.test(blob)) {
    push('Easter Island moai statues');
    push('Rapa Nui moai stone heads');
  }
  if (/наскальн|petroglyph|петроглиф|наскальн(ые|ых) рисун/i.test(blob)) {
    push('ancient petroglyph rock art');
    push('prehistoric rock carving petroglyph');
  }
  if (/лунъю|лунью|longyou/i.test(blob) || topic === 'longyou') {
    push('Longyou Caves China underground rock caverns');
    push('Longyou Grottoes Zhejiang China');
  }
  if (/ангкор|angkor/i.test(blob) || topic === 'angkor') {
    push('Angkor Wat Cambodia temple towers');
    push('Angkor Thom Bayon temple Cambodia');
  }
  if (/баальбек|baalbek/i.test(blob)) push('Baalbek trilithon Temple of Jupiter');
  if (/нотр.?дам|notre.?dame/i.test(blob)) push('Notre Dame cathedral Paris exterior');
  if (/перл.?харбор|pearl harbor/i.test(blob)) push('Pearl Harbor attack 1941 photograph');
  if (/наполеон|бородин|1812/i.test(blob)) push('Napoleon 1812 Borodino historical painting');
  if (/куликов|kulikov|мамай|донск/i.test(blob) || topic === 'kulikovo') {
    push('Battle of Kulikovo 1380 historical painting');
    push('Kulikovo Field battle map 1380');
  }
  if (/ссср|1991|беловеж|ельцин|горбач/i.test(blob) || topic === 'ussr_1991') {
    push('dissolution of the Soviet Union 1991 photograph');
    push('August 1991 coup Moscow White House');
    push('Boris Yeltsin 1991');
  }
  if (/washington|1814|белый дом|white house burn/i.test(blob)) push('Burning of Washington 1814 historical painting');
  if (/глисон|gleason/i.test(blob)) push('Gleason new standard map of the world 1892');
  return out;
}

function hasCyrillic(s) {
  return /[\u0400-\u04FF]/.test(String(s || ''));
}
function cleanEnSearchQuery(raw, temaStr, scriptStr) {
  let q = String(raw || '').replace(/\s+/g, ' ').trim();
  q = q.replace(/\bhistorical\s+photograph\s+archive\b/ig, '')
       .replace(/\bphotograph\s+archive\b/ig, '')
       .replace(/\bhistorical\s+photograph\b/ig, '')
       .replace(/\s+/g, ' ').trim();
  // ODDS_EN_QUERY_V2 — кириллица в запросе запрещена (ломает стоки)
  if (hasCyrillic(q)) {
    const places = enPlaceQueries(temaStr, scriptStr, '');
    if (places.length) return places[0];
    const latinOnly = q.replace(/[\u0400-\u04FF]+/g, ' ').replace(/\s+/g, ' ').trim();
    if ((latinOnly.match(/[A-Za-z]{3,}/g) || []).join(' ').length >= 6) return latinOnly.slice(0, 120);
    return '';
  }
  const latin = (q.match(/[A-Za-z]{3,}/g) || []).join(' ');
  if (latin.length < 6) {
    const places = enPlaceQueries(temaStr, scriptStr, '');
    if (places.length) return places[0];
  }
  if (!q) {
    const places = enPlaceQueries(temaStr, scriptStr, '');
    return places[0] || '';
  }
  return q.slice(0, 120);
}

function loadTrCacheFromSheet() {
  const map = new Map();
  for (const name of ['Читать кэш переводов', 'Кэш переводов']) {
    try {
      for (const item of $(name).all()) {
        const j = item.json || {};
        const ru = String(j['русский оригинал'] || j.ru || '').trim();
        const en = String(j['английский перевод'] || j.en || '').trim();
        if (!ru || !en) continue;
        if (/заголовок|^\(header\)/i.test(ru) || /^\(header\)$/i.test(en)) continue;
        map.set(ru.toLowerCase(), en);
      }
    } catch (e) {}
  }
  return map;
}
const TR_CACHE = loadTrCacheFromSheet();
const TR_NEW = [];
function trCacheGet(ru) {
  const k = String(ru || '').trim().toLowerCase();
  if (!k) return '';
  if (TR_CACHE.has(k)) return TR_CACHE.get(k);
  for (const [rk, en] of TR_CACHE.entries()) {
    if (k.length > 12 && (k.includes(rk) || rk.includes(k.slice(0, 48)))) return en;
  }
  return '';
}
function trCachePut(ru, en) {
  const r = String(ru || '').trim();
  const e = String(en || '').trim();
  if (!r || !e || hasCyrillic(e)) return;
  TR_CACHE.set(r.toLowerCase(), e);
  TR_NEW.push([r.slice(0, 300), e.slice(0, 200)]);
}

async function translateOpenRouter(ruText) {
  const ru = String(ruText || '').replace(/\s+/g, ' ').trim().slice(0, 280);
  if (!ru) return '';
  const hit = trCacheGet(ru);
  if (hit) return hit;
  try {
    const cred = await this.getCredentials('httpHeaderAuth');
    const headers = {
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://n8n.yad26ai.uk',
      'X-Title': 'Odds Asset Resolve EN',
    };
    if (cred && cred.name && cred.value) headers[String(cred.name)] = String(cred.value);
    const data = await this.helpers.httpRequest({
      method: 'POST',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      headers,
      body: {
        model: 'openrouter/free',
        messages: [
          { role: 'system', content: 'Translate Russian to an English image-search query for historical/documentary photos. Reply ONLY with the English query. Keep proper names (Ararat, Noah, Baalbek). No quotes, no explanation.' },
          { role: 'user', content: ru },
        ],
        max_tokens: 60,
        temperature: 0.1,
      },
      json: true,
      timeout: 40000,
    });
    let text = ((((data || {}).choices || [])[0] || {}).message || {}).content || '';
    text = String(text).replace(/["«»]/g, '').replace(/[\u0400-\u04FF]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (text) trCachePut(ru, text);
    return text;
  } catch (e) {
    return '';
  }
}

async function ensureEnQuery(raw) {
  const rawS = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!rawS) return '';
  const cached = trCacheGet(rawS);
  if (cached) return cached;
  let q = cleanEnSearchQuery(rawS, tema, script);
  if (!q || hasCyrillic(q) || hasCyrillic(rawS)) {
    const places = enPlaceQueries(tema, script, topic);
    if (places.length) q = places[0];
  }
  if (!q || hasCyrillic(rawS) && (!q || q.length < 8)) {
    const orq = await translateOpenRouter.call(this, rawS);
    if (orq) q = orq;
  }
  q = String(q || '').replace(/[\u0400-\u04FF]+/g, ' ').replace(/\s+/g, ' ').trim();
  return q.slice(0, 120);
}

async function flushTrCacheToSheet() {
  if (!TR_NEW.length) return;
  try {
    const spreadsheetId = '1SEwFoB90DK0EuAfVKAnihazk5732GWMg7EzO58pRxps';
    const range = encodeURIComponent('Кэш переводов!A:C');
    const values = TR_NEW.map(([ru, en]) => [ru, en, new Date().toISOString().slice(0, 10)]);
    await this.helpers.httpRequestWithAuthentication.call(this, 'googleApi', {
      method: 'POST',
      url: 'https://sheets.googleapis.com/v4/spreadsheets/' + spreadsheetId + '/values/' + range + ':append',
      qs: { valueInputOption: 'USER_ENTERED', insertDataOption: 'INSERT_ROWS' },
      body: { majorDimension: 'ROWS', values },
      json: true,
      timeout: 30000,
    });
  } catch (e) {}
}

function queryFromSectionKeywords(kws, temaStr, scriptStr) {
  const places = enPlaceQueries(temaStr, scriptStr, '');
  if (places.length) return places[0];
  const STOP = /^(среди|город|наука|официальная|утверждает|построили|местные|переместили|миллионы|радиусе|сотен|километров|такого|сопоставить|гигантские|тяжелейших|historical|photograph|archive|когда|если|очень|только|после|перед|который|которая|которые|можно|нужно|зачем|почему|история|shorts|short|the|and|for|with|from|this|that)$/i;
  const parts = [];
  for (const k0 of (kws || [])) {
    for (const part of String(k0 || '').split(/[^a-zA-Zа-яёА-ЯЁ0-9]+/)) {
      if (part.length >= 4 && !STOP.test(part) && /^[A-Za-z]/.test(part)) parts.push(part);
    }
  }
  const uniq = [...new Set(parts)];
  if (uniq.length) return uniq.slice(0, 5).join(' ');
  // RU keywords без латиницы — не клеим «archive», берём place/tema EN
  return places[0] || (uniq.length ? uniq.slice(0,5).join(' ') : '');
}


function scriptSearchQueries(temaStr, scriptStr, topicStr) {
  // ODDS_QUERY_EN_PLACE_V1
  const tema = String(temaStr || '');
  const script = String(scriptStr || '');
  const topic = String(topicStr || '');
  const blob = (tema + ' ' + script).replace(/\s+/g, ' ').trim();
  const out = [];
  const push = (x) => {
    const q = cleanEnSearchQuery(x, tema, script);
    if (q && !out.includes(q)) out.push(q);
  };
  for (const q of enPlaceQueries(tema, script, topic)) push(q);
  if (topic === 'battle_density' || /войск.{0,20}км|солдат.{0,30}тысяч|плотност/i.test(blob)) {
    push('medieval battlefield army formation painting');
    push('historical battle map troop positions');
  }
  // только латинские токены места/объекта — без «historical photograph» и без RU-темы
  const latin = blob.match(/\b[A-Z][a-zA-Z\-]{3,}\b/g) || [];
  if (latin.length) push(latin.slice(0, 4).join(' '));
  // tema только если уже латиница
  if (tema && /[A-Za-z]{4,}/.test(tema) && !/[А-Яа-яЁё]{3,}/.test(tema)) push(tema);
  return out.filter(Boolean).slice(0, 8);
}

const SUBJECT_PACKS = {
  longyou: {
    labelRu: 'Пещеры Лунъю',
    queries: [
      'Longyou Caves China underground rock caverns',
      'Longyou Grottoes Zhejiang China',
      'Longyou caves carved stone pillars China',
      'ancient underground rock quarry China',
    ],
    must: ['longyou', 'grottoes', 'caves', 'zhejiang', 'china', 'cavern', 'quarry'],
    ban: [
      'roman', 'rome', 'colosseum', 'vatican', 'santos', 'gusaling',
      'napoleon', 'baalbek', 'gobekli', 'göbekli', 'angkor', 'pyramid',
      'wedding', 'selfie', 'stock photo couple'
    ],
    evidence: 'longyou|grottoes|zhejiang|cavern|underground.*cave|rock.*cut.*cave|лунъю|чжэцзян',
  },
  kulikovo: {
    labelRu: 'Куликово поле',
    queries: [
      'Battle of Kulikovo 1380 historical painting',
      'Kulikovo Field battle map 1380',
      'Dmitry Donskoy historical painting',
      'Mamai Golden Horde 1380 painting',
      'medieval Rus army formation historical painting',
      'Kulikovo Field Don river landscape',
    ],
    must: ['kulikov', 'donskoy', 'mamai', '1380', 'rus', 'horde', 'battlefield', 'куликов'],
    ban: ['museum spearhead', 'stylet', 'sword display', 'wedding', 'selfie', 'damascus steel museum'],
    evidence: 'kulikov|donskoy|mamai|1380|battlefield|донск|куликов|мамай',
  },
  battle_density: {
    labelRu: 'плотность войска',
    queries: [
      'medieval battlefield army formation historical painting',
      'historical battle map troop positions',
      'medieval army soldiers dense formation painting',
      'cavalry infantry battlefield historical painting',
    ],
    must: ['battle', 'army', 'formation', 'battlefield', 'map', 'troops'],
    ban: ['museum spearhead', 'stylet', 'sword display case', 'wedding'],
    evidence: 'battle|army|formation|battlefield|troops|cavalry|войск|битв',
  },
  ussr_1991: {
    labelRu: 'СССР 1991',
    queries: [
      'dissolution of the Soviet Union 1991 photograph',
      'Belavezha Accords signing 1991',
      'Boris Yeltsin 1991 photograph',
      'Mikhail Gorbachev 1991 photograph',
      'Soviet Union flag 1991 historical photograph',
      'August Coup 1991 Moscow White House',
    ],
    must: ['soviet', 'ussr', '1991', 'yeltsin', 'gorbachev', 'belavezha', 'coup', 'moscow'],
    ban: ['stock photo couple', 'wedding', 'meme', 'lego'],
    evidence: 'soviet|ussr|1991|yeltsin|gorbachev|belavezha|putsch|coup|перестрой|ссср',
  },
  soviet_leaders: {
    labelRu: 'лидеры СССР',
    queries: ['Mikhail Gorbachev portrait photograph', 'Boris Yeltsin 1991 photograph', 'Belavezha Accords 1991 leaders'],
    must: ['gorbachev', 'yeltsin', 'soviet', '1991'],
    ban: ['cartoon', 'meme'],
    evidence: 'gorbachev|yeltsin|soviet|1991|ссср',
  },
  damascus_wootz: {
    labelRu: 'дамасский клинок',
    queries: [
      'Damascus steel',
      'Damascus steel blade',
      'wootz steel',
      'Figure 4 - Damascus steel blade',
    ],
    must: ['damascus', 'wootz', 'blade', 'sword', 'steel', 'pattern', 'клинок'],
    ban: ['panorama', 'skyline', 'city of damascus', 'damascus city', 'syria city', 'mosque', 'souk', 'downtown'],
    evidence: 'damascus.?steel|wootz|pattern.?weld|blade|sword|клинок|булат',
  },
  han_sword: {
    labelRu: 'китайский меч Хань',
    queries: [
      'Han Dynasty long sword',
      'Chinese sword Han dynasty',
      'jian sword',
      'Eastern Han Jade Sword',
    ],
    must: ['sword', 'blade', 'jian', 'dao', 'weapon', 'dynasty', 'han dynasty', 'меч'],
    ban: ['stray kids', 'k-pop', 'kpop', 'idol', 'ji sung', 'singer', 'boy group', 'han ji', 'celebrity', 'actor'],
    evidence: 'han.?dynasty|chinese.?sword|jian|dao|blade|weapon|артефакт|меч',
  },
  bessemer: {
    labelRu: 'конвертер Бессемера',
    queries: [
      'Bessemer converter',
      'Bessemer converter steel',
      'Bessemer process',
      'A Bessemer steel converter',
    ],
    must: ['converter', 'furnace', 'bessemer process', 'steel mill', 'pig iron', 'blast', 'конвертер'],
    ban: ['downtown', 'depot', 'railway station', 'alabama avenue', 'city hall', 'skyline', 'street', 'jefferson county'],
    evidence: 'bessemer.?converter|bessemer.?process|steel.?furnace|converter|конвертер',
  },
  industrial_steel: {
    labelRu: 'промышленная сталь',
    queries: ['industrial steel mill furnace historical', 'steelworks rolling mill nineteenth century'],
    must: ['steel', 'mill', 'furnace', 'foundry', 'smelter'],
    ban: ['fashion', 'guitar', 'city skyline'],
    evidence: 'steel.?mill|furnace|foundry|smelter|промышленн',
  },
  sword: {
    labelRu: 'исторический меч',
    queries: ['historical steel sword museum artifact', 'medieval steel sword museum'],
    must: ['sword', 'blade', 'weapon'],
    ban: ['video game', 'anime', 'cosplay', 'toy'],
    evidence: 'sword|blade|weapon|меч|клинок',
  },
};

function collectSubjects(scenesArr) {
  const map = new Map();
  // ODDS_DESC_PRIMARY_V1 — description/alt/query сцены = главный ключ поиска
function sceneDesc(s) {
  return String((s && (s.description || s.alt || s.query)) || '').trim();
}
function addFromScene(s) {
    const id = String(s.id || '').trim();
    if (!id) return;
    const pack = SUBJECT_PACKS[id] || {};
    const label = pack.labelRu || slugLabel(s.query || id);
    const desc = sceneDesc(s);
  // description первым; pack/topic — только фолбэк
  const queries = [cleanEnSearchQuery(desc, tema, script), cleanEnSearchQuery(s.query, tema, script), ...asArr(pack.queries), ...asArr(s.must).map(m => String(m))].filter(Boolean).filter(q => q && !hasCyrillic(q));
    const must = [...asArr(pack.must), ...asArr(s.must)].map(x => String(x).toLowerCase());
    const ban = [...asArr(pack.ban), ...asArr(s.ban)].map(x => String(x).toLowerCase());
    const evidence = pack.evidence || s.evidence || must.slice(0, 4).join('|');
    if (!map.has(id)) {
      map.set(id, { id, labelRu: label, queries: [...new Set(queries)], must: [...new Set(must)], ban: [...new Set(ban)], evidence });
    } else {
      const cur = map.get(id);
      cur.queries = [...new Set(cur.queries.concat(queries))];
      cur.must = [...new Set(cur.must.concat(must))];
      cur.ban = [...new Set(cur.ban.concat(ban))];
    }
  }
  for (const sc of scenesArr) {
    for (const s of asArr(sc.subjects)) addFromScene(s);
    // кадр: description сцены — отдельный subject (главный ключ)
    if (sc.description || sc.alt || sc.query) {
      addFromScene({
        id: 'scene_' + String(sc.i != null ? sc.i : Math.random()).slice(0, 12),
        query: sceneDesc(sc),
        description: sceneDesc(sc),
        alt: sceneDesc(sc),
        must: asArr(sc.must),
        ban: asArr(sc.ban),
        evidence: sceneDesc(sc),
      });
    }
  }
  // если subjects пусты — вытащить из текста сцен через packs по эвристике (универсальный fallback)
  if (!map.size) {
    for (const sc of scenesArr) {
      const low = String(sc.text || '').toLowerCase();
      if (/вутц|wootz|дамасск/.test(low)) addFromScene({ id: 'damascus_wootz', query: SUBJECT_PACKS.damascus_wootz.queries[0], must: SUBJECT_PACKS.damascus_wootz.must, evidence: SUBJECT_PACKS.damascus_wootz.evidence });
      if (/бессемер|bessemer/.test(low)) addFromScene({ id: 'bessemer', query: SUBJECT_PACKS.bessemer.queries[0], must: SUBJECT_PACKS.bessemer.must, evidence: SUBJECT_PACKS.bessemer.evidence });
      if (/хань|китайск.*меч|меч.*китай/.test(low)) addFromScene({ id: 'han_sword', query: SUBJECT_PACKS.han_sword.queries[0], must: SUBJECT_PACKS.han_sword.must, evidence: SUBJECT_PACKS.han_sword.evidence });
      if (/меч|клинок|sword|blade/.test(low)) addFromScene({ id: 'sword', query: SUBJECT_PACKS.sword.queries[0], must: SUBJECT_PACKS.sword.must, evidence: SUBJECT_PACKS.sword.evidence });
    }
  }
  if (!map.size) {
    // совсем общий: тема/якоря из query сцен
    const q = (scenesArr.find(s => s.query) || {}).query || tema || topic;
    const sq = scriptSearchQueries(tema, script, topic);
    map.set('tema', {
      id: 'tema',
      labelRu: slugLabel(tema || topic || 'тема'),
      queries: [...new Set([q, tema, ...sq, (topic && topic !== 'steel' ? topic.replace(/_/g,' ') + ' historical photograph' : ''), topic === 'steel' ? 'steel historical museum' : ''].filter(Boolean))],
      // must только латиница/годы — кириллица ломает score на EN-метаданных
      must: String(q || tema || '').toLowerCase().split(/\s+/).filter(w => w.length > 3 && /[a-z0-9]/i.test(w)).slice(0, 6),
      ban: ['stock photo couple', 'relationship', 'wedding'],
      evidence: '',
    });
    // доп. subject из сценария
    if (sq.length) {
      map.set('script_any', {
        id: 'script_any',
        labelRu: slugLabel(tema || 'сценарий'),
        queries: sq,
        must: temaMustTokens(tema, script),
        ban: ['stock photo couple', 'wedding', 'selfie'],
        evidence: '',
      });
    }
  }
  return [...map.values()].slice(0, MAX_SUBJECTS);
}

async function searchCommons(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://commons.wikimedia.org/w/api.php',
      qs: { action:'query', format:'json', generator:'search', gsrsearch: String(q) + ' filetype:bitmap|drawing', gsrlimit:limit||10, gsrnamespace:6, prop:'imageinfo', iiprop:'url|mime|size', iiurlwidth:1280, origin:'*' },
    });
    const pages = (data && data.query && data.query.pages) || {};
    const out = [];
    for (const p of Object.values(pages)) {
      const ii = (p.imageinfo && p.imageinfo[0]) || null;
      if (!ii || !ii.url) continue;
      const mime = String(ii.mime || '');
      if (!/^image\/(jpeg|png|webp|gif)/.test(mime) && !/\.(jpe?g|png|webp)$/i.test(ii.url)) continue; // не pdf/svg
      out.push({ src: ii.thumburl || ii.url, full: ii.url, title: p.title || q, source: 'commons', mime });
    }
    return out;
  } catch (e) { return []; }
}
async function searchOpenverse(q, limit) {
  try {
    const data = await http.call(this, { url: 'https://api.openverse.org/v1/images/', qs: { q, page_size: Math.min(10, limit||8) } });
    return asArr(data && data.results).map(r => ({
      src: r.thumbnail || r.url, full: r.url, title: r.title || q, source: 'openverse', mime: 'image/jpeg', alt: r.id || '',
    })).filter(x => x.src);
  } catch (e) { return []; }
}
async function searchMet(q, limit) {
  // Met v1 search retired 2026-10 → v1.1
  try {
    const search = await http.call(this, {
      url: 'https://collectionapi.metmuseum.org/public/collection/v1.1/search',
      qs: { q, hasImages: true },
    });
    const ids = asArr(search && search.objectIDs).slice(0, Math.min(6, limit || 6));
    const out = [];
    for (const id of ids) {
      try {
        const o = await http.call(this, { url: 'https://collectionapi.metmuseum.org/public/collection/v1/objects/' + id });
        const src = o.primaryImageSmall || o.primaryImage;
        if (!src) continue;
        out.push({ src, full: o.primaryImage || src, title: o.title || q, source: 'met', mime: 'image/jpeg', alt: o.objectName || '' });
      } catch (e) {}
    }
    return out;
  } catch (e) { return []; }
}


// ODDS_SOURCES_V9 — бесплатные источники без платной подписки (проверено)
async function searchWikipediaImage(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://en.wikipedia.org/w/api.php',
      qs: {
        action: 'query', format: 'json', generator: 'search', gsrsearch: String(q),
        gsrlimit: Math.min(8, limit || 6), prop: 'pageimages|pageterms',
        piprop: 'thumbnail|original', pithumbsize: 1280, origin: '*',
      },
    });
    const pages = (data && data.query && data.query.pages) || {};
    const out = [];
    for (const p of Object.values(pages)) {
      const src = (p.original && p.original.source) || (p.thumbnail && p.thumbnail.source);
      if (!src) continue;
      out.push({
        src, full: src, title: p.title || q, source: 'wikipedia', mime: 'image/jpeg',
        alt: ((p.terms && p.terms.description) || []).join(' '),
        width: (p.thumbnail && p.thumbnail.width) || 0,
        height: (p.thumbnail && p.thumbnail.height) || 0,
      });
    }
    return out;
  } catch (e) { return []; }
}

async function searchNasa(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://images-api.nasa.gov/search',
      qs: { q: String(q), media_type: 'image', page_size: Math.min(10, limit || 6) },
    });
    const items = (((data || {}).collection || {}).items) || [];
    const out = [];
    for (const it of items) {
      const links = asArr(it.links).filter((l) => l && l.render === 'image' && l.href);
      const href = links[0] && links[0].href;
      if (!href) continue;
      const meta = (asArr(it.data)[0]) || {};
      out.push({
        src: href, full: href, title: meta.title || q, source: 'nasa', mime: 'image/jpeg',
        alt: meta.description || '',
        width: Number(links[0].width) || 0,
        height: Number(links[0].height) || 0,
      });
    }
    return out;
  } catch (e) { return []; }
}

async function searchArtInstitute(q, limit) {
  // Art Institute of Chicago — публичный API без ключа
  try {
    const data = await http.call(this, {
      url: 'https://api.artic.edu/api/v1/artworks/search',
      qs: { q: String(q), limit: Math.min(8, limit || 6), fields: 'id,title,image_id,thumbnail' },
    });
    const out = [];
    for (const r of asArr(data && data.data)) {
      if (!r.image_id) continue;
      const src = 'https://www.artic.edu/iiif/2/' + r.image_id + '/full/843,/0/default.jpg';
      const thumb = (r.thumbnail && r.thumbnail.lqip) ? null : null;
      out.push({
        src, full: src, title: r.title || q, source: 'artic', mime: 'image/jpeg',
        alt: String(r.id || ''),
      });
    }
    return out;
  } catch (e) { return []; }
}

async function searchCleveland(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://openaccess-api.clevelandart.org/api/artworks/',
      qs: { q: String(q), limit: Math.min(8, limit || 6), has_image: 1 },
    });
    const out = [];
    for (const r of asArr(data && data.data)) {
      const imgs = r.images || {};
      const web = (imgs.web && imgs.web.url) || (imgs.print && imgs.print.url);
      if (!web) continue;
      out.push({
        src: web,
        full: (imgs.print && imgs.print.url) || web,
        title: r.title || q,
        source: 'cleveland',
        mime: 'image/jpeg',
        width: Number((imgs.web && imgs.web.width) || 0) || 0,
        height: Number((imgs.web && imgs.web.height) || 0) || 0,
      });
    }
    return out;
  } catch (e) { return []; }
}

async function searchWellcome(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://api.wellcomecollection.org/catalogue/v2/images',
      qs: { query: String(q), pageSize: Math.min(8, limit || 6) },
    });
    const out = [];
    for (const r of asArr(data && data.results)) {
      const locs = asArr(r.locations);
      let src = '';
      for (const loc of locs) {
        const u = String((loc && loc.url) || '');
        // IIIF info.json → default.jpg
        if (/\/info\.json$/i.test(u)) {
          src = u.replace(/\/info\.json$/i, '/full/800,/0/default.jpg');
          break;
        }
        if (/^https?:\/\//i.test(u) && !/info\.json/i.test(u)) { src = u; break; }
      }
      if (!src) continue;
      out.push({
        src, full: src, title: r.title || q, source: 'wellcome', mime: 'image/jpeg',
        alt: (r.credit || ''),
      });
    }
    return out;
  } catch (e) { return []; }
}

async function searchInternetArchive(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://archive.org/advancedsearch.php',
      qs: {
        q: 'mediatype:(image OR movies) AND (' + String(q).replace(/[()]/g, ' ') + ')',
        rows: Math.min(8, limit || 6),
        page: 1,
        output: 'json',
      },
    });
    const docs = (((data || {}).response || {}).docs) || [];
    const out = [];
    for (const d of docs) {
      const id = d.identifier;
      if (!id) continue;
      const src = 'https://archive.org/services/img/' + id;
      out.push({
        src, full: 'https://archive.org/details/' + id,
        title: d.title || id, source: 'archive', mime: 'image/jpeg', alt: id,
      });
    }
    return out;
  } catch (e) { return []; }
}

function wantsMap(q, subject) {
  const blob = [q, subject && subject.labelRu, subject && subject.id, ...(asArr(subject && subject.queries))]
    .filter(Boolean).join(' ').toLowerCase();
  return /(map|карта|cartograph|atlas|маршрут|route|регион|region|country|страна|навигац|aviation|авиац|самолёт|airplane|flight)/i.test(blob);
}

async function searchMapsHistorical(place, limit) {
  // ПРИОРИТЕТ: старинные карты. Источники без платной подписки.
  const q = String(place || '').trim();
  if (!q) return [];
  const out = [];
  // 1) Commons historical map
  try {
    const commonsQ = 'historical map ' + q + ' filetype:bitmap|drawing';
    const more = await searchCommons.call(this, commonsQ, limit || 8);
    for (const c of more) out.push(Object.assign({}, c, { source: 'commons_map_hist', query: commonsQ }));
  } catch (e) {}
  // 2) Internet Archive maps
  try {
    const data = await http.call(this, {
      url: 'https://archive.org/advancedsearch.php',
      qs: {
        q: '(collection:(maps_usgs OR davidrumsey OR stamen_maps OR map) OR subject:map) AND (' + q + ') AND mediatype:image',
        rows: Math.min(8, limit || 6),
        page: 1,
        output: 'json',
      },
    });
    for (const d of ((((data || {}).response) || {}).docs) || []) {
      if (!d.identifier) continue;
      out.push({
        src: 'https://archive.org/services/img/' + d.identifier,
        full: 'https://archive.org/details/' + d.identifier,
        title: d.title || d.identifier,
        source: 'archive_map_hist',
        mime: 'image/jpeg',
      });
    }
  } catch (e) {}
  // 3) Wellcome historical maps / diagrams
  try {
    const w = await searchWellcome.call(this, 'historical map ' + q, 4);
    for (const c of w) out.push(Object.assign({}, c, { source: 'wellcome_map' }));
  } catch (e) {}
  return out;
}

async function searchMapsModernFallback(place, limit) {
  // Запас: современные / NASA Earth — только если старинных мало
  const q = String(place || '').trim();
  if (!q) return [];
  const out = [];
  try {
    const nasa = await searchNasa.call(this, q + ' earth map satellite', limit || 4);
    for (const c of nasa) out.push(Object.assign({}, c, { source: 'nasa_map_fallback' }));
  } catch (e) {}
  try {
    const ov = await searchOpenverse.call(this, 'map of ' + q, 4);
    for (const c of ov) out.push(Object.assign({}, c, { source: 'openverse_map_fallback' }));
  } catch (e) {}
  return out;
}


async function searchVandA(q, limit) {
  // Victoria and Albert Museum — публичный API без ключа
  try {
    const data = await http.call(this, {
      url: 'https://api.vam.ac.uk/v2/objects/search',
      qs: { q: String(q), page_size: Math.min(8, limit || 6), images_exist: true },
    });
    const out = [];
    for (const r of asArr(data && data.records)) {
      const imgs = r._images || {};
      const base = imgs._iiif_image_base_url || '';
      const src = base
        ? (base.replace(/\/?$/, '/') + 'full/800,/0/default.jpg')
        : (imgs._primary_thumbnail || '');
      if (!src) continue;
      out.push({
        src,
        full: src,
        title: r._primaryTitle || r.objectType || q,
        source: 'vam',
        mime: 'image/jpeg',
        alt: r.systemNumber || '',
      });
    }
    return out;
  } catch (e) { return []; }
}

async function searchDigitalNZ(q, limit) {
  // DigitalNZ — Oceania/NZ (Te Papa и партнёры), публичный search без ключа
  try {
    const data = await http.call(this, {
      url: 'https://api.digitalnz.org/v3/records.json',
      qs: { text: String(q), per_page: Math.min(8, limit || 6) },
    });
    const out = [];
    for (const r of asArr(((data || {}).search || {}).results)) {
      const src = r.large_thumbnail_url || r.thumbnail_url || r.image_url || r.object_url || '';
      if (!src || !/^https?:\/\//i.test(String(src))) continue;
      out.push({
        src: String(src),
        full: String(r.landing_url || r.source_url || src),
        title: r.title || q,
        source: 'digitalnz',
        mime: 'image/jpeg',
        alt: r.display_content_partner || '',
      });
    }
    return out;
  } catch (e) { return []; }
}


// ODDS_SOURCES_RU_PLUS_V1 — PastVu + Wikipedia RU + Wikidata + Getty (без ключа)
async function searchWikipediaRu(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://ru.wikipedia.org/w/api.php',
      qs: {
        action: 'query', format: 'json', generator: 'search', gsrsearch: String(q),
        gsrlimit: Math.min(8, limit || 6), prop: 'pageimages|pageterms',
        piprop: 'thumbnail|original', pithumbsize: 1280, origin: '*',
      },
    });
    const pages = (data && data.query && data.query.pages) || {};
    const out = [];
    for (const p of Object.values(pages)) {
      const src = (p.original && p.original.source) || (p.thumbnail && p.thumbnail.source);
      if (!src) continue;
      out.push({
        src, full: src, title: p.title || q, source: 'wikipedia_ru', mime: 'image/jpeg',
        alt: ((p.terms && p.terms.description) || []).join(' '),
        width: (p.thumbnail && p.thumbnail.width) || 0,
        height: (p.thumbnail && p.thumbnail.height) || 0,
      });
    }
    return out;
  } catch (e) { return []; }
}

async function searchWikidata(q, limit) {
  try {
    const qq = String(q || '').replace(/["\\\n\r]/g, ' ').trim().slice(0, 80);
    if (!qq) return [];
    const sparql =
      'SELECT ?item ?itemLabel ?pic WHERE { ?item wdt:P18 ?pic . ' +
      'SERVICE wikibase:label { bd:serviceParam wikibase:language "ru,en". } ' +
      'FILTER(CONTAINS(LCASE(?itemLabel), LCASE("' + qq + '"))) } LIMIT ' + Math.min(8, limit || 6);
    const data = await http.call(this, {
      url: 'https://query.wikidata.org/sparql',
      qs: { format: 'json', query: sparql },
      headers: { Accept: 'application/sparql-results+json' },
      timeout: 20000,
    });
    const bindings = (((data || {}).results) || {}).bindings || [];
    const out = [];
    for (const b of bindings) {
      const src = b.pic && b.pic.value;
      if (!src) continue;
      out.push({
        src, full: src, title: (b.itemLabel && b.itemLabel.value) || q,
        source: 'wikidata', mime: 'image/jpeg', alt: (b.item && b.item.value) || '',
      });
    }
    return out;
  } catch (e) { return []; }
}

async function searchPastVu(q, limit) {
  try {
    const low = String(q || '').toLowerCase();
    const places = [
      { re: /беловеж|belovezh|вяскул|viskuli/i, geo: [52.63, 23.84] },
      { re: /москв|moscow|кремл|kreml|ельцин|yeltsin|белый дом/i, geo: [55.75, 37.62] },
      { re: /ленинград|петербург|petersburg|leningrad/i, geo: [59.93, 30.33] },
      { re: /киев|kyiv|kiev/i, geo: [50.45, 30.52] },
      { re: /минск|minsk/i, geo: [53.9, 27.57] },
      { re: /алма.?ат|almaty|алматы/i, geo: [43.24, 76.91] },
      { re: /риж|riga/i, geo: [56.95, 24.11] },
      { re: /ссср|ussr|совет|soviet|1991|перестрой|gorbachev|горбач|союз/i, geo: [55.75, 37.62] },
    ];
    let geo = [55.75, 37.62];
    for (const p of places) { if (p.re.test(String(q || ''))) { geo = p.geo; break; } }
    let year = null, year2 = null;
    const ym = String(q || '').match(/\b(19\d{2}|20\d{2})\b/);
    if (ym) { year = Math.max(1800, parseInt(ym[1], 10) - 3); year2 = parseInt(ym[1], 10) + 3; }
    if (/1991|распад.?ссср|ussr/i.test(low)) { year = year || 1988; year2 = year2 || 1993; }
    const params = { geo: geo, limit: Math.min(30, Math.max(3, limit || 8)) };
    if (year) params.year = year;
    if (year2) params.year2 = year2;
    const data = await http.call(this, {
      url: 'https://api.pastvu.com/api2',
      qs: { method: 'photo.giveNearestPhotos', params: JSON.stringify(params) },
      timeout: 20000,
    });
    const photos = ((data && data.result) || {}).photos || [];
    return photos.map(p => {
      const file = p.file || '';
      const src = file ? ('https://img.pastvu.com/a/' + file) : '';
      return {
        src: src, full: src, title: p.title || q, source: 'pastvu', mime: 'image/jpeg',
        alt: 'pastvu ' + (p.year || ''), width: 0, height: 0, year: p.year,
      };
    }).filter(x => x.src);
  } catch (e) { return []; }
}

async function searchGetty(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://www.getty.edu/art/collection/api/search',
      qs: { q: String(q || ''), size: Math.min(8, limit || 6) },
      timeout: 20000,
    });
    const rows = asArr(data && data.data);
    const out = [];
    for (const item of rows) {
      const m = item.manifest || {};
      const uuid = m.thumbUuid || '';
      const thumb = m.thumb || '';
      const src = uuid
        ? ('https://media.getty.edu/iiif/image/' + uuid + '/full/!1600,1600/0/default.jpg')
        : thumb;
      if (!src) continue;
      out.push({
        src: src, full: src, title: item.primary_name || q, source: 'getty', mime: 'image/jpeg',
        alt: (m.altText || m.attribution || ''),
      });
    }
    return out;
  } catch (e) { return []; }
}



// ODDS_SOURCES_V10 — LOC + Polona + Openverse video thumbs + Commons painting/map pass
async function searchLoc(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://www.loc.gov/search/',
      qs: { q: String(q || ''), fo: 'json', c: Math.min(24, Math.max(8, (limit || 8) * 2)), fa: 'online-format:image' },
      timeout: 22000,
    });
    const rows = asArr(data && data.results);
    const out = [];
    for (const r of rows) {
      const urls = asArr(r.image_url || r.image_urls || []);
      let src = urls[0] || '';
      if (!src && Array.isArray(r.url)) {
        const u = r.url.find(x => /image|tif|jpg|jpeg|png/i.test(String(x))) || r.url[0];
        src = String(u || '');
      }
      if (!src && r.resources && r.resources[0]) src = r.resources[0].url || r.resources[0]['image-url'] || '';
      if (!src) continue;
      out.push({
        src, full: src, title: r.title || q, source: 'loc', mime: 'image/jpeg',
        alt: String(r.description || r.subject || '').slice(0, 200),
      });
      if (out.length >= (limit || 8)) break;
    }
    return out;
  } catch (e) { return []; }
}

async function searchPolona(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://api.polona.pl/api/search',
      qs: {
        query: String(q || ''),
        size: Math.min(12, limit || 8),
        sort: 'RELEVANCE',
      },
      timeout: 22000,
    });
    const hits = asArr((data && data.hits) || (data && data.list) || data);
    const out = [];
    for (const h of hits) {
      const b = h.basicInfo || h || {};
      const id = b.id || h.id || '';
      const title = b.title || b.originalTitle || q;
      // Polona IIIF / digobj
      let src = '';
      if (id) src = 'https://polona.pl/archive?uid=' + id;
      const thumbs = asArr(b.thumbnailUrl || b.thumbnail || h.thumbnail);
      if (thumbs[0]) src = String(thumbs[0]);
      if (!src && b.iiif) src = String(b.iiif).replace(/\/info\.json.*/, '/full/!1200,1200/0/default.jpg');
      if (!src && id) src = 'https://polona.pl/item/' + id + '/';
      // prefer direct image if present
      const resources = asArr(b.resources || h.resources);
      for (const r of resources) {
        if (r && (r.url || r.href) && /jpg|jpeg|png|tif/i.test(String(r.url || r.href))) {
          src = r.url || r.href; break;
        }
      }
      if (!src || src.includes('polona.pl/item/') || src.includes('polona.pl/archive')) continue;
      out.push({ src, full: src, title: String(title), source: 'polona', mime: 'image/jpeg' });
      if (out.length >= (limit || 8)) break;
    }
    return out;
  } catch (e) { return []; }
}

async function searchOpenverseVideoThumbs(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://api.openverse.org/v1/videos/',
      qs: { q: String(q || ''), page_size: Math.min(10, limit || 6) },
      timeout: 20000,
    });
    return asArr(data && data.results).map(r => ({
      src: r.thumbnail || r.url, full: r.url, title: r.title || q,
      source: 'openverse_video', mime: 'image/jpeg', alt: r.id || '',
    })).filter(x => x.src);
  } catch (e) { return []; }
}

async function searchCommonsPaintMap(q, limit) {
  // второй проход Commons: painting / engraving / map — лучше для битв/эпох
  const q2 = String(q || '') + ' (painting OR engraving OR lithograph OR map OR diagram)';
  try {
    return (await searchCommons.call(this, q2, limit || 8)).map(c => Object.assign({}, c, { source: 'commons_paintmap' }));
  } catch (e) { return []; }
}

async function searchInternetArchiveWide(q, limit) {
  try {
    const data = await http.call(this, {
      url: 'https://archive.org/advancedsearch.php',
      qs: {
        q: '(' + String(q || '').replace(/"/g, '') + ') AND (mediatype:image OR mediatype:movies OR mediatype:texts)',
        fl: 'identifier,title,mediatype',
        rows: Math.min(12, limit || 8),
        output: 'json',
      },
      timeout: 22000,
    });
    const docs = asArr(data && data.response && data.response.docs);
    const out = [];
    for (const d of docs) {
      const id = d.identifier;
      if (!id) continue;
      out.push({
        src: 'https://archive.org/services/img/' + id,
        full: 'https://archive.org/details/' + id,
        title: d.title || q, source: 'ia_wide', mime: 'image/jpeg',
        alt: d.mediatype || '',
      });
    }
    return out;
  } catch (e) { return []; }
}



function pexelsPhotoCandidates() {
  const out = [];
  for (const name of ['Pexels Photos A', 'Pexels Photos B']) {
    try {
      const j = $(name).first().json || {};
      for (const p of asArr(j.photos)) {
        const src = (p.src && (p.src.large2x || p.src.large || p.src.original || p.src.medium)) || '';
        if (!src) continue;
        out.push({
          src, full: (p.src && p.src.original) || src,
          title: p.alt || p.photographer || name,
          source: 'pexels_photo', mime: 'image/jpeg',
          alt: String(p.alt || ''),
          width: p.width, height: p.height,
        });
      }
    } catch (e) {}
  }
  return out;
}


// ODDS_PASTVU_GEO_GATE_V1 — PastVu только для РФ/СССР сюжетов; Египет/Исход/Библия → off
function pastVuAllowed(q, subject) {
  const blob = [q,
    subject && subject.id,
    subject && subject.labelRu,
    subject && subject.label,
    subject && subject.query,
    subject && subject.evidence,
    subject && (subject.section_keywords || []).join(' ')
  ].join(' ').toLowerCase();
  if (/исход|синай|египет|egypt|sinai|exodus|пирамид|pyramid|giza|гиз|сфинкс|sphinx|ниль|nile|фараон|pharaoh|пустын|desert|библ|bible|ковчег|потоп|гильгамеш|месопотам|вавилон|иерихон|кумран|эдем|атлант|стоунхендж|stonehenge|ольмек|антикитер|пантеон|боробудур|ангкор|клеопатр|damascus|вутц|wootz/.test(blob)) return false;
  if (/москв|кремл|ссср|soviet|росси|ельцин|петербург|ленинград|киев|минск|беловеж|1812|наполеон|куликов|тартари|нэп|сталин|ленин\b/.test(blob)) return true;
  return false;
}

async function searchAllSources(q, subject, limit) {
  const lim = limit || 8;
  const batches = await Promise.all([
    searchOpenverse.call(this, q, lim),
    searchCommons.call(this, q, lim),
    searchCommonsPaintMap.call(this, q, lim),
    searchMet.call(this, q, 6),
    searchWikipediaImage.call(this, q, 6),
    searchArtInstitute.call(this, q, 6),
    searchCleveland.call(this, q, 6),
    searchWellcome.call(this, q, 6),
    searchInternetArchive.call(this, q, 6),
    searchInternetArchiveWide.call(this, q, 6),
    searchNasa.call(this, q, 4),
    searchVandA.call(this, q, 6),
    searchDigitalNZ.call(this, q, 6),
    searchWikipediaRu.call(this, q, 6),
    searchWikidata.call(this, q, 6),
    pastVuAllowed(q, subject) ? searchPastVu.call(this, q, 8) : Promise.resolve([]),
    searchGetty.call(this, q, 6),
    searchLoc.call(this, q, lim),
    searchPolona.call(this, q, 6),
    searchOpenverseVideoThumbs.call(this, q, 6),
  ]);
  let bag = [];
  for (const list of batches) bag = bag.concat(list || []);
  bag = bag.concat(pexelsPhotoCandidates());
  // карты: сначала старинные, потом современные
  if (wantsMap(q, subject)) {
    const hist = await searchMapsHistorical.call(this, q, 8);
    bag = hist.concat(bag);
    if (hist.length < 2) {
      const modern = await searchMapsModernFallback.call(this, q, 4);
      bag = bag.concat(modern);
    }
  }
  return bag;
}

function scoreCandidate(c, subject) {
  const blob = evidenceBlob(c);
  const title = String(c.title || '').toLowerCase();
  let s = 0;

  // ODDS_CROSS_SITE_SCORE_V1 — чужой мегалит-сайт = жёсткий отказ
  (function crossSiteHard(){
    const subjBlob = [subject.id, subject.evidence, subject.labelRu, subject.query].join(' ').toLowerCase();
    const pairs = [
      { want: /longyou|zhejiang|лунъю|лунью/, bad: /\b(roman|rome|colosseum|vatican|baalbek|gobekli|göbekli|angkor|pumapunku|tiwanaku)\b/ },
      { want: /angkor|khmer|cambodia|ангкор|кхмер/, bad: /gobekli|göbekli|gobeklitepe|baalbek|tiwanaku|puma\s*punku|stonehenge|trilithon/ },
      { want: /baalbek|trilithon|баальбек/, bad: /gobekli|göbekli|angkor|tiwanaku|puma\s*punku|cambodia/ },
      { want: /puma|tiwanaku|тиуанак/, bad: /gobekli|göbekli|angkor|baalbek|cambodia/ },
    ];
    for (const p of pairs) {
      if (p.want.test(subjBlob) && p.bad.test(blob + ' ' + title)) { s -= 80; return; }
    }
    // Рим без Лонгью/Китая на longyou/не-римских темах
    const isLongyou = /longyou|zhejiang|лунъю/.test(subjBlob);
    const isRomeSubj = /\b(rome|roman|colosseum|vatican)\b/.test(subjBlob);
    if ((isLongyou || !isRomeSubj) && /\b(roman|rome|colosseum|vatican)\b/.test(blob + ' ' + title) && !/longyou|zhejiang|china|cavern|grotto/.test(blob + ' ' + title)) {
      s -= 60;
    }
  })();
  // BAN — жёсткий отсев ложных друзей
  for (const b of asArr(subject.ban)) {
    if (b && blob.includes(b)) s -= 18;
  }
  // must: хотя бы часть контекстных слов
  const must = asArr(subject.must).filter(Boolean);
  let mustHits = 0;
  for (const m of must) {
    if (m && (blob.includes(m) || title.includes(m))) mustHits++;
  }
    if (must.length) {
    if (mustHits === 0) {
      // ODDS_SECTION_EMPTY_FIX_V1 — русские must не обязаны быть в EN title; достаточно strong key
      const sk = sectionStrongKeys(subject.section_keywords || subject.keywords || must);
      if (sk.length && sectionKwHit(title + ' ' + blob, sk)) s += 6;
      else if (sectionKwHit(title + ' ' + blob, must)) s += 4;
      else s -= 10; // ODDS_SECTION_EMPTY_FIX_V2 — мягкий штраф RU-must без EN title (Боробудур)
    } else s += mustHits * 8;
  } else {
    const kws = subject.section_keywords || subject.keywords || [];
    if (kws.length) {
      const sk = sectionStrongKeys(kws);
      if (sk.length && sectionKwHit(title + ' ' + blob, sk)) s += 12;
      else if (sectionKwHit(title + ' ' + blob, kws)) s += 8;
      else s -= 25;
    } else {
      s -= 45;
      const toks = temaMustTokens(subject.query || subject.labelRu || '', '');
      let th = 0;
      for (const t of toks) { if (t && (blob.includes(t) || title.includes(t))) th++; }
      if (th === 0) s -= 40;
      else s += th * 4;
    }
  }
  // cross-run старьё: если origin уже был — только при ∩ keywords
  try {
    const sdU = $getWorkflowStaticData('global');
    const used = sdU._oddsUsedOrigins || {};
    const ot = String(c.title || '').toLowerCase().slice(0, 160);
    if (ot && used[ot]) {
      const kws = subject.section_keywords || subject.keywords || must || [];
      if (!allowReuseOldOrigin(ot, kws)) return -999;
      s += 2; // явный reuse по пересечению
    }
  } catch (eU) {}

  const ev = String(subject.evidence || '').trim();
  if (ev) {
    try {
      if (new RegExp(ev, 'i').test(blob + ' ' + title)) s += 25;
      else s -= 8;
    } catch (e) {}
  }

  // бонусы: музей/артефакт — только для стали/клинка; для битв — штраф железякам
  const sid = String(subject.id || '') + ' ' + String(subject.evidence || '') + ' ' + String(subject.labelRu || '');
  const battleish = /kulikov|battle|army|density|войск|битв|поле|formation|donskoy|mamai/i.test(sid);
  const steelish = /steel|blade|damascus|wootz|bessemer|sword|furnace|converter|шамшир|вутц/i.test(sid);
  if (steelish && /museum|artifact|artefact|archaeolog|converter|furnace|blade|sword|wootz|steel/.test(blob)) s += 6;
  else if (battleish && /museum artifact|spearhead|arrowhead|stylet|probe|display case|sword museum/.test(blob)) s -= 16;
  else if (battleish && /painting|battlefield|army formation|battle map|engraving|lithograph/.test(blob)) s += 10;
  else if (/historical|archaeolog/.test(blob) && !battleish) s += 3;
  if (/panorama|skyline|downtown|street view|portrait of|selfie|wedding/.test(blob)) s -= 12;
  // openverse чуть мягче по 429 commons
  if (c.source === 'openverse') s += 1;
  if (c.source === 'openverse_video') s += 1;
  if (c.source === 'met') s += 3;
  if (c.source === 'loc') s += 4;
  if (c.source === 'commons_paintmap') s += 3;
  if (c.source === 'polona') s += 2;
  if (c.source === 'pexels_photo') s += 1;
  if (/bessemer/.test(subject.id||'') && /bessemer/.test(title) && /converter|process|furnace/.test(title+blob)) s += 20;
  if (/han_sword/.test(subject.id||'') && /(han dynasty|jian|sword|меч)/.test(title)) s += 15;
  if (/damascus/.test(subject.id||'') && /damascus/.test(title) && /steel|blade|knife|wootz/.test(title)) s += 15;
  return s;
}


const subjects = collectSubjects(scenes);
// ODDS_SECTION_KW_V1 — прокинуть keywords секции в subjects; убрать левый ussr/script_any без ∩
try {
  for (const sc of scenes) {
    const kws = asArr(sc.section_keywords);
    if (!kws.length) continue;
    for (const s of subjects) {
      if (!s.section_keywords) s.section_keywords = [];
      // subject привязан к секции через scene subjects ids
      const ids = asArr(sc.subjects).map(x => x.id);
      if (ids.includes(s.id) || String(s.id||'').startsWith('section_') || s.id === 'script_any') {
        s.section_keywords = [...new Set(asArr(s.section_keywords).concat(kws))];
        s.keywords = s.section_keywords;
        if (!asArr(s.must).length) s.must = kws.map(k => String(k).toLowerCase()).slice(0, 4);
        // query приоритет — keywords секции
        // ODDS_QUERY_EN_PLACE_V1
        const q0 = queryFromSectionKeywords(kws, tema, script);
        const placeQ = enPlaceQueries(tema, script, topic);
        s.queries = [...new Set([q0].concat(placeQ).concat(asArr(s.queries).map(q => cleanEnSearchQuery(q, tema, script)).filter(q => sectionKwHit(q, kws) || placeQ.length)))].filter(Boolean).slice(0, 5);
      }
    }
  }
} catch (eEn) {}

// ODDS_ASSET_ANYTOPIC_APPEND
try {
  const sq = scriptSearchQueries(tema, script, topic);
  if (sq.length && !subjects.some(s => s.id === 'script_any')) {
    subjects.push({ id: 'script_any', labelRu: slugLabel(tema || 'сценарий'), queries: sq, must: temaMustTokens(tema, script), ban: ['wedding', 'selfie', 'historical marker', 'mansion', 'house museum', 'parlor'], evidence: '' });
  }
  if ((topic === 'ussr_1991' || /ссср|1991|беловеж/i.test(tema + ' ' + script)) && !subjects.some(s => s.id === 'ussr_1991')) {
    // ODDS_SECTION_KW_V1 — СССР-pack только если ключи секций реально про СССР
    const allKw = scenes.flatMap(sc => asArr(sc.section_keywords)).join(' ');
    if (/ссср|soviet|1991|ельцин|yeltsin|беловеж/i.test(allKw + ' ' + tema)) {
    const pack = SUBJECT_PACKS.ussr_1991;
    subjects.unshift({ id: 'ussr_1991', labelRu: pack.labelRu, queries: pack.queries.slice(), must: pack.must.slice(), ban: pack.ban.slice(), evidence: pack.evidence, section_keywords: ['Soviet','1991','Yeltsin'] });
    }
// ODDS_LONGYOU_ISOLATE_V1 — форс-субъект
if ((topic === 'longyou' || /лунъю|лунью|longyou|чжэцзян|zhejiang/i.test(tema + ' ' + script)) && !subjects.some(s => s.id === 'longyou')) {
  const pack = SUBJECT_PACKS.longyou;
  if (pack) subjects.unshift({ id: 'longyou', labelRu: pack.labelRu, queries: pack.queries.slice(), must: pack.must.slice(), ban: pack.ban.slice(), evidence: pack.evidence });

// ODDS_SECTION_EMPTY_FIX_V1 — форс-субъект Nan Madol как longyou
if ((topic === 'nan_madol' || /нан.?мадол|nan.?madol/i.test(tema + ' ' + script)) && !subjects.some(s => /nan|madol|section_/i.test(s.id))) {
  subjects.unshift({
    id: 'nan_madol',
    labelRu: 'Нан Мадол',
    queries: ['Nan Madol basalt columns Micronesia', 'Nan Madol megalithic islets', 'Nan Madol aerial photograph'],
    must: ['nan', 'madol'],
    ban: ['wedding', 'selfie', 'roman', 'rome'],
    evidence: 'nan|madol|basalt|micronesia',
    section_keywords: ['Nan Madol', 'basalt', 'madol'],
  });
}

}

  }
} catch (e) {}


// V8.3 — до 3 РАЗНЫХ картинок на каждый subject (не одна фотка на весь ролик)
const bySubject = new Map(); // id -> {subject, cands: [{cand,score},...]}
const CANDS_PER_SUBJECT = 6; // ODDS_SHORT_VARIETY_V1

for (const subject of subjects) {
  const queriesRaw = subject.queries.slice(0, 5);
  const queries = [];
  for (const qr of queriesRaw) {
    const eq = await ensureEnQuery.call(this, qr);
    if (eq && !queries.includes(eq)) queries.push(eq);
  }
  if (!queries.length) {
    const fb = await ensureEnQuery.call(this, tema || script.slice(0, 160));
    if (fb) queries.push(fb);
  }
  const scored = [];
  const seenUrl = new Set();
  for (const q of queries) {
        const bag = await searchAllSources.call(this, q, subject, 10);
    for (const c of bag) {
      const key = c.src || c.full;
      if (!key || seenUrl.has(key)) continue;
      const sc = scoreCandidate(c, subject);
      // ODDS_SECTION_EMPTY_FIX_V2 — при section keywords не режем cand на sc<4 (RU must ≠ EN title)
      const minSc = (asArr(subject.section_keywords).length || asArr(subject.keywords).length) ? 0 : 4;
      if (sc < minSc) continue;
      seenUrl.add(key);
      scored.push({ cand: Object.assign({}, c, { query: q, score: sc }), score: sc });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  const cands = scored.slice(0, CANDS_PER_SUBJECT);
  if (cands.length) bySubject.set(subject.id, { subject, cands });
}

// V8.1/8.2 retry soft for missing subjects
for (const subject of subjects) {
  if (bySubject.has(subject.id)) continue;
  const scored = [];
  const seenUrl = new Set();
  const retryQs = [];
  for (const qr of subject.queries.slice(0, 5)) {
    const eq = await ensureEnQuery.call(this, qr);
    if (eq && !retryQs.includes(eq)) retryQs.push(eq);
  }
  for (const q of retryQs) {
        const bag = await searchAllSources.call(this, q, subject, 10);
    for (const c of bag) {
      const key = c.src || c.full;
      if (!key || seenUrl.has(key)) continue;
      let sc = scoreCandidate(c, subject);
      if (sc < 0) sc = Math.floor(sc / 2);
      // ODDS_SECTION_EMPTY_FIX_V2 — soft retry тоже мягче для section keywords
      const minSc2 = (asArr(subject.section_keywords).length || asArr(subject.keywords).length) ? -8 : 3;
      if (sc < minSc2) continue;
      seenUrl.add(key);
      scored.push({ cand: Object.assign({}, c, { query: q, score: sc }), score: sc });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  if (scored.length) bySubject.set(subject.id, { subject, cands: scored.slice(0, CANDS_PER_SUBJECT) });
}

// ODDS_ASSET_LASTCHANCE_V1 — неизвестный топик: добрать кадры по сценарию без жёсткого must
if (!bySubject.size) {
  // ODDS_SECTION_KW_V1 — lastchance только по keywords секций, без generic historical
  const kwQ = [];
  for (const sc of scenes) {
    const kws = asArr(sc.section_keywords);
    if (kws.length) kwQ.push(queryFromSectionKeywords(kws, tema, script));
    for (const pq of enPlaceQueries(tema, script, topic).slice(0, 3)) kwQ.push(pq);
  }
  const sq = kwQ.length ? kwQ : scriptSearchQueries(tema, script, topic);
  const qlist = sq.length ? sq : (enPlaceQueries(tema, script, topic).slice(0, 3).concat([cleanEnSearchQuery(asArr((scenes[0]||{}).section_keywords).slice(0,5).join(' '), tema, script)]).filter(Boolean));
  const scored = [];
  const seenUrl = new Set();
  for (const q of qlist.slice(0, 5)) {
    const bag = await searchAllSources.call(this, q, { id: 'lastchance', queries: [q], must: temaMustTokens(tema, script), ban: ['wedding','selfie','roman','rome','historical marker','mansion','house museum','parlor','courthouse'] }, 10);
    for (const c of bag) {
      const key = c.src || c.full;
      if (!key || seenUrl.has(key)) continue;
      seenUrl.add(key);
      let sc = 2 + bigFrameScore(c);
      if (/historical|photograph|archive|museum|soviet|1991|map/i.test(String(c.title||'')+' '+key)) sc += 3;
      scored.push({ cand: Object.assign({}, c, { query: q, score: sc }), score: sc });
    }
  }
  scored.sort((a,b)=>b.score-a.score);
  if (scored.length) {
    bySubject.set('lastchance', { subject: { id: 'lastchance', labelRu: slugLabel(tema||'кадр'), queries: qlist, must: temaMustTokens(tema, script), ban: ['wedding','selfie','roman','rome','colosseum'] }, cands: scored.slice(0, CANDS_PER_SUBJECT) });
  }
}

if (!bySubject.size) {
  return [{ json: {
  _asset_fail: true,
  проверка: 'Asset Resolve / IMAGES REQUIRED: ни один предмет не нашёл релевантный кадр',
  clips: [],
  tema: (typeof tema !== 'undefined' ? tema : ''),
  topic: (typeof topic !== 'undefined' ? topic : ''),
  script: (typeof script !== 'undefined' ? script : '')
} }];
}

// Раскладка: свой subject + РОТАЦИЯ + УНИКАЛЬНЫЕ URL (шорт не должен липнуть к 2–3 фоткам)
const out = [];
const batchToken = String($execution.id || Date.now());
let lastOkSubjId = null;
const rot = {}; // subject_id -> next cand index
const usedUrlGlobal = new Set();
let runRot = 0;
try {
  const sdR = $getWorkflowStaticData('global');
  sdR._shortVisRot = (Number(sdR._shortVisRot) || 0) + 1;
  runRot = sdR._shortVisRot;
} catch (e) {
  runRot = Number(String($execution.id || '').replace(/\D/g, '').slice(-3)) || 1;
}
for (const sc of scenes) {
  const subIds = asArr(sc.subjects).map(s => s.id).filter(Boolean);
  let sid = null;
  for (const id of subIds) {
    if (bySubject.has(id)) { sid = id; break; }
  }
  // ODDS_SHORT_VARIETY_V1 — не липнуть к lastOkSubjId на пустых сценах: ротация по всем subjects
  if (!sid && !subIds.length) {
    const keys = [...bySubject.keys()];
    if (keys.length) sid = keys[(sc.i + runRot) % keys.length];
  }
  if (!sid && subIds.length) continue; // не подменять чужим
  if (!sid) sid = [...bySubject.keys()][0];
  if (!bySubject.has(sid)) continue;
  lastOkSubjId = sid;

  const pack = bySubject.get(sid);
  const cands = pack.cands || [];
  if (!cands.length) continue;
  const ri0 = (rot[sid] || 0) + (runRot % Math.max(1, cands.length));
  let pick = null;
  for (let k = 0; k < cands.length; k++) {
    const cand = cands[(ri0 + k) % cands.length];
    const url = cand.cand.src || cand.cand.full;
    if (url && !usedUrlGlobal.has(url)) { pick = cand; break; }
  }
  if (!pick) {
    // ODDS_SECTION_KW_V1 — чужой subject только если origin ∩ keywords ЭТОЙ секции
    const skw = asArr(sc.section_keywords);
    for (const [oid, opack] of bySubject.entries()) {
      for (const cand of (opack.cands || [])) {
        const url = cand.cand.src || cand.cand.full;
        const title = (cand.cand && cand.cand.title) || '';
        if (!url || usedUrlGlobal.has(url)) continue;
        if (skw.length && !sectionKwHit(title, skw)) continue;
        pick = cand; sid = oid; break;
      }
      if (pick) break;
    }
  }
  if (!pick) {
    pick = cands[ri0 % cands.length];
  }
  // ODDS_SECTION_KW_V1 + ODDS_SECTION_EMPTY_FIX_V1 — gate по strong keys; не обнулять всю раскладку
  const skwFinal = asArr(sc.section_keywords);
  const skStrong = sectionStrongKeys(skwFinal);
  if (pick && (skStrong.length || skwFinal.length)) {
    const tit = (pick.cand && pick.cand.title) || '';
    const keysTry = skStrong.length ? skStrong : skwFinal;
    if (!sectionKwHit(tit, keysTry)) {
      let alt = null;
      for (const cand of cands) {
        const tit2 = (cand.cand && cand.cand.title) || '';
        const url2 = cand.cand.src || cand.cand.full;
        if (url2 && !usedUrlGlobal.has(url2) && sectionKwHit(tit2, keysTry)) { alt = cand; break; }
      }
      if (alt) pick = alt;
      else {
        // last resort: любой cand с hit по nan/madol/basalt-like из keysTry; иначе оставляем pick (лучше кадр, чем 0)
        for (const cand of cands) {
          const tit2 = (cand.cand && cand.cand.title) || '';
          if (sectionKwHit(tit2, keysTry)) { alt = cand; break; }
        }
        if (alt) pick = alt;
        // не continue — пустая раскладка хуже soft-match
      }
    }
  }
  rot[sid] = (rot[sid] || 0) + 1;

  const key = pick.cand.src || pick.cand.full;
  if (key) usedUrlGlobal.add(key);
  try {
    const sdR2 = $getWorkflowStaticData('global');
    if (!sdR2._oddsUsedOrigins) sdR2._oddsUsedOrigins = {};
    const ot = String(pick.cand.title || '').toLowerCase().slice(0, 160);
    if (ot) sdR2._oddsUsedOrigins[ot] = { at: Date.now(), keywords: asArr(sc.section_keywords), job_id: (typeof job_id !== 'undefined' && job_id) || '' };
    // не раздувать бесконечно
    const keys = Object.keys(sdR2._oddsUsedOrigins);
    if (keys.length > 400) {
      keys.slice(0, keys.length - 300).forEach(k => { delete sdR2._oddsUsedOrigins[k]; });
    }
  } catch (eMem) {}
  const label = (bySubject.get(sid) && bySubject.get(sid).subject && bySubject.get(sid).subject.labelRu) || pack.subject.labelRu;
  const fileName = String((typeof job_id !== 'undefined' && job_id) || (scenesPack && scenesPack.job_id) || 'job').slice(0,48) + '__' + slugLabel(label) + '_s' + String(sc.i) + '_r' + String(runRot) + '.jpg';
  out.push({ json: {
    label,
    fileName,
    filePath: '',
    imageUrl: key,
    subject_id: sid,
    scene_i: sc.i,
    start: sc.start,
    duration: sc.duration,
    text: sc.text,
    query: pick.cand.query || sc.query,
    beat: sc.beat,
    topic, script, tema,
    voiceLen: scenesPack.voiceLen,
    origin: pick.cand.source,
    origin_title: pick.cand.title,
    match_score: pick.score,
    runKey,
    runTema: tema,
    runTopic: topic,
    job_id: (typeof job_id !== "undefined" && job_id) || (scenesPack && scenesPack.job_id) || runKey,
    section_id: sc.section_id || ('sec_' + sc.i),
    section_i: (sc.section_i != null ? sc.section_i : sc.i),
    section_keywords: asArr(sc.section_keywords),
    kind: 'image',
    _odds_asset_v7: true,
    _odds_short_variety_v1: true,
    _odds_batch_token: batchToken,
    images_planned: 0,
  }});
}

if (out.length < 1) throw new Error('Asset Resolve / IMAGES REQUIRED: пустая раскладка по сценам');
if (out.length < MIN_IMAGES) {
  // soft: работаем с тем что нашли (steel/Damascus источники иногда бедны)
  for (const it of out) it.json._odds_soft_min = true;
}
// контроль разнообразия URL + добор уникальных (шорт)
{
  const urls = out.map(it => it.json.imageUrl);
  let uniq = new Set(urls);
  const need = Math.min(8, Math.max(4, out.length));
  if (uniq.size < need) {
    const used = new Set(uniq);
    const extras = [];
    for (const [, pack] of bySubject.entries()) {
      for (const cand of (pack.cands || [])) {
        const url = (cand.cand && (cand.cand.src || cand.cand.full)) || cand.src || cand.full;
        if (!url || used.has(url)) continue;
        used.add(url);
        const last = out[out.length - 1] && out[out.length - 1].json || {};
        const slot = out.length + extras.length;
        extras.push({ json: Object.assign({}, last, {
          imageUrl: url,
          src: url,
          origin_title: (cand.cand && cand.cand.title) || cand.title || '',
          origin: (cand.cand && cand.cand.source) || cand.source || pack.subject.id,
          subject_id: pack.subject.id,
          query: pack.subject.query || last.query,
          label: pack.subject.labelRu || pack.subject.id,
          duration: 3,
          start: slot * 3,
          scene_i: slot,
          match_score: cand.score || 0,
          _odds_short_extra: true,
          fileName: slugLabel(pack.subject.labelRu || pack.subject.id) + '_x' + slot + '.jpg',
        })});
        if (out.length + extras.length >= need) break;
      }
      if (out.length + extras.length >= need) break;
    }
    for (const e of extras) out.push(e);
    uniq = new Set(out.map(it => it.json.imageUrl));
  }
  if (uniq.size < Math.min(4, out.length)) {
    for (const it of out) it.json._odds_low_variety = true;
  }
}

// ODDS_STEEL_DYNAMIC_V1 — добрать уникальные кадры до 12+
try {
  const temaLow = String(tema || topic || '').toLowerCase();
  const isSteel = /steel|стал|damascus|дамас|bessemer|бессемер|wootz/.test(temaLow)
    || scenes.some(s => /steel|damascus|bessemer|sword|blade/.test(String(s.topic||s.beat||s.query||'').toLowerCase()));
  if (isSteel) {
    const usedUrl = new Set(out.map(it => it.json.imageUrl || it.json.src));
    const usedTitle = new Set(out.map(it => String(it.json.origin_title || '').toLowerCase()));
    const extras = [];
    for (const [, pack] of bySubject.entries()) {
      for (const cand of (pack.cands || [])) {
        const url = cand.url || cand.src || cand.full;
        const title = String(cand.title || '').toLowerCase();
        if (!url || usedUrl.has(url)) continue;
        if (title && usedTitle.has(title)) continue;
        // бан generic / evening post
        if (/evening post|evenlne|lantern|selfie|ruins temple/.test(title)) continue;
        usedUrl.add(url);
        if (title) usedTitle.add(title);
        const last = out[out.length - 1] && out[out.length - 1].json || {};
        extras.push({ json: Object.assign({}, last, {
          imageUrl: url,
          src: url,
          origin_title: cand.title || '',
          origin: cand.source || pack.subject.id,
          subject_id: pack.subject.id,
          query: pack.subject.query,
          label: pack.subject.id,
          duration: 3,
          start: (out.length + extras.length) * 3,
          match_score: cand.score || 0,
          _odds_steel_extra: true,
        })});
        if (out.length + extras.length >= 14) break;
      }
      if (out.length + extras.length >= 14) break;
    }
    for (const e of extras) out.push(e);
  }
} catch (e) {}

await flushTrCacheToSheet.call(this);
for (const it of out) it.json.images_planned = out.length;
// ODDS_RUNKEY_TAG_V1 — штамп runKey на каждый кадр этого exec
try {
  const rk = ($getWorkflowStaticData('global')._oddsRunKey) || '';
  for (const it of out) {
    if (it && it.json) { it.json.runKey = rk; it.json._oddsRunKey = rk; }
    else if (it) { it.runKey = rk; it._oddsRunKey = rk; }
  }
} catch (e) {}
return out;
