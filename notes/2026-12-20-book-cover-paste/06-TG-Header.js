// ZAVOD_BOOK_COVER_HOOK_V1
const cfg = $('Config').first().json;
const rows = $('Vision apply').all().map(i => i.json).filter(r => !r.empty && r.image_url);
const tema = rows[0]?.tema || $('Pick row').first().json.tema || '';
const ch = String($('Config').first().json.img_channel || rows[0]?.img_channel || 'history');
const script_row = rows[0]?.script_row || '';
const limit = Number(cfg.tg_limit || 8);
const hasCover = rows.some(r => String(r.role || '') === 'cover' || String(r.type || '') === 'generated');
return [{ json: {
  chat_id: cfg.chat_id,
  telegram_text: `🖼 <b>Картинки на проверку</b>\nКанал: <b>${ch}</b>\nТема: <b>${tema}</b>\nСтрока: ${script_row}\nКандидатов в TG: до ${limit} (из ${rows.length})\n${hasCover ? 'Первой идёт <b>обложка</b> — первый кадр шорта. Хук на неё ляжет потом жёлтым с чёрной обводкой.\n' : ''}🟢 = Gemini уверен, 🟡 = спорный. Первыми идут по одному кадру на сцену. Для шорта нужно не меньше 6 «Да» на разные сцены.\nПод каждым фото: <b>Да</b> / <b>Нет</b>.\nМало годных → кнопка <b>ЕЩЁ</b> под итогом (эта же тема).\nСледующая тема → снова <b>Картинка</b> в меню.`,
} }];
