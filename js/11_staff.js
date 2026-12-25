// Файл «js/11_staff.js»: команда и профиль: статусы, аватарки, выбор адресатов
const ST_LIST = ['стажер', 'бариста', 'про бариста', 'старший бариста', 'управляющий', 'владелец'];
const ST_LABEL = { 'стажер': 'Стажёр', 'бариста': 'Бариста', 'про бариста': 'Про бариста', 'старший бариста': 'Старший бариста', 'управляющий': 'Управляющий', 'владелец': 'Владелец' };

function avaHtml(name, extraStyle) {   // фото сотрудника или кружок с буквой, если фото нет
  const src = AVATARS[name];
  const st = extraStyle || '';
  if (src) return `<img class="ava" src="${src}" style="object-fit:cover${st ? ';' + st : ''}">`;
  return `<div class="ava"${st ? ` style="${st}"` : ''}>${esc(String(name || '?')[0] || '?')}</div>`;
}
const stBadge = st => st ? `<span class="stb st${ST_LIST.indexOf(st)}">${ST_LABEL[st] || esc(st)}</span>` : '';
const statusOf = name => (me.statuses || {})[name] || '';
// Выбор адресатов: всем / по статусу / админам / выбрать людей
function audiencePicker(f, d, p, withAdmins) {
  const modes = [['all', 'Всем'], ['status', 'По статусу']].concat(withAdmins ? [['admins', 'Админам']] : []).concat([['people', 'Выбрать людей']]);
  let html = `<div class="sgm">${modes.map(([m, l]) => `<button data-${p}mode="${m}" class="${f.mode === m ? 'on st3' : ''}">${l}</button>`).join('')}</div>`;
  if (f.mode === 'status') html += `<div class="seg" style="margin-top:10px">${(d.statuses || ST_LIST).map(st => `<button data-${p}st="${esc(st)}" class="${f.statuses.indexOf(st) >= 0 ? 'on st' + ST_LIST.indexOf(st) : ''}">${ST_LABEL[st]}</button>`).join('')}</div>`;
  if (f.mode === 'people') html += `<div class="chips" style="margin-top:10px">${(d.people || []).map(x => `<button class="chip ${f.ids.indexOf(x.id) >= 0 ? 'on' : ''}" data-${p}pid="${esc(x.id)}">${esc(x.name)}</button>`).join('') || '<p class="sub">Никто не подключён к боту</p>'}</div>`;
  return html;
}
function bindAudience(f, p) {
  document.querySelectorAll(`[data-${p}mode]`).forEach(b => b.onclick = () => { keepForm(p); f.mode = b.dataset[p + 'mode']; render(); });
  document.querySelectorAll(`[data-${p}st]`).forEach(b => b.onclick = () => { keepForm(p); const v = b.dataset[p + 'st'], i = f.statuses.indexOf(v); if (i >= 0) f.statuses.splice(i, 1); else f.statuses.push(v); render(); });
  document.querySelectorAll(`[data-${p}pid]`).forEach(b => b.onclick = () => { keepForm(p); const v = b.dataset[p + 'pid'], i = f.ids.indexOf(v); if (i >= 0) f.ids.splice(i, 1); else f.ids.push(v); render(); });
}
const formKeep = {};
function keepForm(p) { document.querySelectorAll(`[id^="${p}"]`).forEach(el => { if ('value' in el) formKeep[el.id] = el.value; }); }
function restoreForm(p) { Object.keys(formKeep).filter(k => k[0] === p).forEach(k => { const el = document.getElementById(k); if (el) el.value = formKeep[k]; }); }


// ---- Профиль (с 22.12, сессия 46): карточка сверху + сгруппированный список «Моя работа» / «Настройки» / «Помощь», как настройки iPhone ----
// Строка: иконка, название, подпись значения справа и ›. Подробности — в нижних окнах (sheet-bg / closeSheet).
const PF_ICO = {
  hrs: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  vac: '<path d="M4 20.5h16"/><path d="M12 20.5V9"/><path d="M12 9c-3.5-3-7-2-8 1 3-1 5.5-.5 8-1zM12 9c3.5-3 7-2 8 1-3-1-5.5-.5-8-1zM12 9c-1-3.5 1-6 4-6.5-1 2.5-2 4.5-4 6.5z"/>',
  own: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13h3M9.5 2.5h5M12 2.5v3"/>',
  ach: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
  thm: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
  tabs: '<rect x="3" y="14" width="18" height="6.5" rx="3.2"/><path d="M7 4h10M7 8h10"/>',
  vid: '<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M10.5 9.5v5l4.2-2.5z" fill="currentColor"/>',
  msg: '<path d="M4 5.5h16v10.5H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'
};
const pfIco = k => `<i class="pfic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PF_ICO[k]}</svg></i>`;
const pfRow = (k, title, val, id) => `<button class="pfrow" data-pf="${id}">${pfIco(k)}<span class="pft">${title}</span>${val ? `<span class="pfv">${val}</span>` : ''}<span class="pfch" aria-hidden="true">›</span></button>`;
const pfSec = (title, rows) => rows.length ? `<h3 class="pfh">${title}</h3><div class="card pflist">${rows.join('')}</div>` : '';
const PF_WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'], PF_MO = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
const pfDay = s => { const d = new Date(s + 'T12:00:00'), t = new Date(); t.setHours(12, 0, 0, 0); const n = Math.round((d - t) / 864e5);
  return n === 0 ? 'сегодня' : n === 1 ? 'завтра' : PF_WD[d.getDay()] + ', ' + d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0'); };
const pfH = h => String(h).replace('.', ',') + ' ч';
const pfShifts = n => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'смена' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'смены' : 'смен');
// тема: как в Телеграме (по умолчанию) / всегда светлая / всегда тёмная — хранится в телефоне
const THEME_KEY = 'rassvet_theme';
const themePref = () => { try { return localStorage.getItem(THEME_KEY) || 'auto'; } catch (e) { return 'auto'; } };
const THEME_LBL = { auto: 'Как в Телеграме', light: 'Светлая', dark: 'Тёмная' };

Object.assign(views, {
  async profile() {
    const want = cardName || me.name;
    if (!cardData || cardData.name !== want) cardData = await call('card', cardName ? { name: cardName } : null);
    const c = cardData, w = c.work, mine = c.name === me.name;
    const got = c.badges.filter(b => b.got).length;
    const who = c.people && c.people.length ? `<label class="sub" style="display:block;margin:0 0 12px">Чья карточка<select id="cardWho" style="margin-top:6px">${[me.name].concat(c.people.filter(n => n !== me.name)).map(n => `<option ${n === want ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : '';
    const nx = w && w.next ? `Следующая смена: <b>${pfDay(w.next.date)}, ${esc(w.next.from)}–${esc(w.next.to)}</b>` : w ? 'Следующей смены в графике пока нет' : '';
    const top = card(`${who}<div class="pftop">${avaHtml(c.name, 'width:64px;height:64px;font-size:26px')}
      <div class="pname"><b style="font-size:20px">${esc(c.name)}</b>${stBadge(c.status)}${nx ? `<span class="pfnext">${nx}</span>` : ''}</div></div>`);
    const hasGr = tabsOpen().some(x => x[0] === 'grafik');
    const work = [];
    if (w) work.push(pfRow('hrs', 'Смены за месяц', w.shifts ? `${pfShifts(w.shifts)} · ${pfH(w.hours)}` : 'нет', 'hrs'));
    if (mine && hasGr) work.push(pfRow('vac', 'Запрос на отпуск', pfVacVal(), 'vac'));
    if (w) work.push(pfRow('own', 'Моё время смен', w.own ? 'своё' : 'как у всех', 'own'));
    work.push(pfRow('ach', 'Достижения', `${got} из ${c.badges.length}`, 'ach'));
    const set = mine ? [pfRow('thm', 'Тема', THEME_LBL[themePref()], 'thm')].concat(tabsList().length > 1 ? [pfRow('tabs', 'Порядок вкладок', me.tabOrder ? 'свой' : 'обычный', 'tabs')] : []) : [];
    const help = mine ? [pfRow('vid', 'Инструкция и видео', '', 'vid'), pfRow('msg', 'Написать админу', '', 'msg')] : [];
    return top + pfSec(mine ? 'Моя работа' : 'Работа', work) + pfSec('Настройки', set) + pfSec('Помощь', help);
  },

});
function pfSheet(html) {   // нижнее окно профиля
  closeSheet();
  const wrap = document.createElement('div'); wrap.className = 'sheet-bg'; wrap.id = 'sheet';
  wrap.innerHTML = `<div class="sheet"><div class="grab"></div>${html}<button class="btn soft" id="closeSheet">Закрыть</button></div>`;
  document.body.appendChild(wrap);
  wrap.querySelector('#closeSheet').onclick = closeSheet;
  wrap.onclick = e => { if (e.target === wrap) closeSheet(); };
  return wrap;
}
function pfHours() {
  const w = cardData.work, m = Number(w.mo.slice(5, 7)) - 1;
  const rows = w.days.map(x => `<div class="pfday${x.done ? ' done' : ''}"><span>${pfDay(x.date)}</span><span>${esc(x.from)}–${esc(x.to)}${x.role ? ` · ${esc(x.role)}` : ''}</span><b>${pfH(x.h)}</b></div>`).join('');
  pfSheet(`<h2>Смены в ${PF_MO[m]}</h2><p class="sub" style="margin-top:4px">По листу графика. Обмен сменами и замены уже учтены, если их вписали в график</p>
    <div class="stats"><div class="stat"><b>${w.shifts}</b><span>смен в месяце</span></div><div class="stat"><b>${pfH(w.hours)}</b><span>часов в месяце</span></div><div class="stat"><b>${pfH(w.doneHours)}</b><span>уже отработано</span></div></div>
    ${rows ? `<div class="pfdays">${rows}</div>` : emptyMini('В графике этого месяца смен нет')}`);
}
function pfOwn() {
  const w = cardData.work;
  pfSheet(`<h2>Моё время смен</h2><p class="sub" style="margin-top:4px">${w.own ? 'У тебя своё время — бот ставит его, когда составляет график' : 'У тебя обычное время смен, как у всех'}</p>
    ${w.own ? `<div class="mgnote">${esc(w.own[0].toUpperCase() + w.own.slice(1))}</div>` : ''}${w.we ? '<div class="mgnote">В Рассвете — только по сб/вс</div>' : ''}
    <p class="sub">Поменять время может только админ: «Управление» → «Сотрудники». Если нужно другое — нажми «Написать админу» в профиле</p>`);
}
function pfAch() {
  const c = cardData, s = c.stats, mo = c.month, got = c.badges.filter(b => b.got).length;
  const tile = (v, l, g) => `<div class="stat"><b>${cu('st:' + c.name + ':' + (g || '') + l, v, 'int')}</b><span>${l}</span></div>`;
  const badges = c.badges.slice().sort((a, b) => b.got - a.got).map(b => `<div class="badge2 ${b.got ? '' : 'off'}"><div class="ic">${b.icon}</div><b>${esc(b.title)}</b><small>${esc(b.desc)}</small>
    ${b.got ? '' : `<div class="bar"><i style="width:${Math.round(b.have / b.goal * 100)}%"></i></div><small>${b.have} из ${b.goal}</small>`}</div>`).join('');
  pfSheet(`<h2>Достижения</h2><p class="sub" style="margin-top:4px">${c.rank ? '🏅 ' + c.rank.pos + '-е место по заготовкам за 2 недели (из ' + c.rank.of + ')' : 'Сваришь заготовку — попадёшь в рейтинг'}</p>
    <h3>За 30 дней</h3><div class="stats">${tile(mo.m, 'заготовок', '30:')}${tile(mo.c, 'закрытий', '30:')}${tile(mo.pf, 'идеальных', '30:')}</div>
    <h3>За всё время</h3><div class="stats">${tile(s.m, 'заготовок')}${tile(s.c, 'закрытий')}${tile(s.pf, 'идеальных')}${tile(s.t, 'задач')}${tile(s.sw, 'замен')}${tile(s.pr, 'проблем найдено')}</div>
    <h3>Открыто ${got} из ${c.badges.length}</h3><div class="badges">${badges}</div>`);
}
function pfTheme() {
  const cur = themePref();
  const wrap = pfSheet(`<h2>Тема</h2><p class="sub" style="margin-top:4px">Запоминается на этом телефоне</p>
    <div class="sgm" style="margin-top:12px">${Object.keys(THEME_LBL).map(k => `<button data-thm="${k}" class="${cur === k ? 'on st3' : ''}">${THEME_LBL[k]}</button>`).join('')}</div>`);
  wrap.querySelectorAll('[data-thm]').forEach(b => b.onclick = () => {
    try { localStorage.setItem(THEME_KEY, b.dataset.thm); } catch (e) {}
    applyTheme(); try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
    wrap.querySelectorAll('[data-thm]').forEach(x => x.className = x === b ? 'on st3' : '');
    const v = document.querySelector('[data-pf="thm"] .pfv'); if (v) v.textContent = THEME_LBL[b.dataset.thm];
  });
}
function pfTabs() {
  const wrap = pfSheet(`<h2>Порядок вкладок</h2><p class="sub" style="margin-top:4px">Зажми вкладку в нижней панели на полсекунды и перетащи, куда удобно. Порядок запомнится на всех телефонах</p>
    ${me.tabOrder ? '<button class="btn" id="pfTabReset">Вернуть обычный порядок</button>' : ''}`);
  const r = wrap.querySelector('#pfTabReset'); if (r) r.onclick = async () => {
    try { await call('tabOrder', { o: [] }); me.tabOrder = ''; haptic('success'); toast('Порядок как обычно ✅'); closeSheet(); render(); } catch (e) { toast(e.message); }
  };
}
function pfMsg() {
  const wrap = pfSheet(`<h2>Написать админу</h2><p class="sub" style="margin-top:4px">Сообщение придёт админу и Роману в Телеграм от бота, с твоим именем</p>
    <div class="form"><textarea id="pfMsgT" rows="4" maxlength="1500" placeholder="Например: можно поменять время смены в субботу?"></textarea></div>
    <button class="btn" id="pfMsgSend">Отправить</button>`);
  wrap.querySelector('#pfMsgSend').onclick = async ev => {
    const text = wrap.querySelector('#pfMsgT').value.trim(); if (text.length < 2) return toast('Напиши, что хочешь передать');
    ev.target.disabled = true;
    try { await call('msgAdmin', { text }); haptic('success'); toast('Отправлено ✉️'); closeSheet(); } catch (e) { toast(e.message); ev.target.disabled = false; }
  };
}

// «🏖 Запрос на отпуск» (с 23.12 — здесь, раньше карточка в «Графике»). Решает главный админ или Роман — кто первый, их кнопки остались в «Графике»
const pfVacVal = () => ((grD || {}).vacs || []).some(x => x.st === 'wait') ? 'ждёт решения' : '';
async function pfVac() {
  const V = grVac || (grVac = { t: 'o', from: '', to: '', c: '' }), today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
  const dmS = s => s.slice(8, 10) + '.' + s.slice(5, 7);
  const wrap = pfSheet(`<h2>Запрос на отпуск</h2><p class="sub" style="margin-top:4px">Выбери даты и напиши, по какому поводу. Подтвердит админ или Роман — бот впишет отпуск в график и не поставит тебя на смены</p>
    <div class="sgm">${[['o', '🏖 Отпуск'], ['b', '🤒 Больничный']].map(([k, l]) => `<button data-grvt="${k}" class="${V.t === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="form two"><label>С<input type="date" id="grVFrom" min="${today}" value="${esc(V.from)}"></label><label>По<input type="date" id="grVTo" min="${today}" value="${esc(V.to)}"></label></div>
    <div class="form"><label>Комментарий<textarea id="grVC" rows="2" maxlength="200" placeholder="Например: свадьба брата, еду домой">${esc(V.c)}</textarea></label></div>
    <button class="btn" id="grVSend">Отправить на подтверждение</button><div id="grVMine"></div>`);
  const $ = s => wrap.querySelector(s);
  // черновик держим в grVac: закрыл окно, не отправив, — набранное останется
  [['from', '#grVFrom'], ['to', '#grVTo'], ['c', '#grVC']].forEach(([k, s]) => { $(s).oninput = $(s).onchange = e => { V[k] = e.target.value; }; });
  wrap.querySelectorAll('[data-grvt]').forEach(b => b.onclick = () => { V.t = b.dataset.grvt; wrap.querySelectorAll('[data-grvt]').forEach(x => x.className = x === b ? 'on' : ''); });
  const ST = x => x.st === 'ok' ? '✅ Одобрено' + (x.by ? ' · ' + esc(x.by) : '') : x.st === 'no' ? '❌ Отказано' + (x.by ? ' · ' + esc(x.by) : '') : '⏳ Ждёт решения';
  const mine = () => {
    const l = (grD || {}).vacs || [];
    $('#grVMine').innerHTML = l.length ? '<h3>Мои заявки</h3>' + l.map(x => `<div class="revrow${x.st === 'wait' ? ' attn' : ''}"><div class="grow"><b>${x.t === 'b' ? '🤒 Больничный' : '🏖 Отпуск'} · ${esc(x.from === x.to ? dmS(x.from) : dmS(x.from) + '–' + dmS(x.to))}</b>
      ${x.c ? `<div class="olog">💬 «${esc(x.c)}»</div>` : ''}<div>${ST(x)}</div></div></div>`).join('') : '';
    const r = document.querySelector('[data-pf="vac"]'); if (r) { const v = r.querySelector('.pfv'); if (v) v.remove(); if (pfVacVal()) r.querySelector('.pft').insertAdjacentHTML('afterend', `<span class="pfv">${pfVacVal()}</span>`); }
  };
  $('#grVSend').onclick = async e => {
    if (!V.from) return toast('Выбери, с какого числа');
    if (V.to && V.to < V.from) return toast('Конец раньше начала');
    if (!V.c.trim()) return toast('Напиши, по какому поводу');
    const b = e.target; b.disabled = true;
    try {
      grD = await call('grVac', { t: V.t || 'o', from: V.from, to: V.to || V.from, c: V.c.trim(), needC: 1 });
      grVac = null; haptic('success'); toast(grD.msg || 'Отправил на подтверждение 📨');
      if (wrap.isConnected) pfVac(); else if (tab === 'profile') render();   // пустая форма, новая заявка — в «Моих заявках»
    } catch (er) { toast(er.message); b.disabled = false; }
  };
  mine();
  // свежий статус заявок: пока человек не заходил, их могли решить
  try { const r = await call('grafik'); if (grVac !== V) return; grD = r; mine(); }
  catch (e) { if (!grD) $('#grVMine').innerHTML = '<p class="sub">Не удалось загрузить твои заявки — проверь интернет</p>'; }
}

Object.assign(binds, {
  profile() {
    const s = document.getElementById('cardWho');
    if (s) s.onchange = () => { cardName = s.value === me.name ? null : s.value; cardData = null; render(); };
    const go = { hrs: pfHours, own: pfOwn, ach: pfAch, thm: pfTheme, tabs: pfTabs, msg: pfMsg, vid: openHelp, vac: pfVac };
    document.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { try { tg.HapticFeedback.selectionChanged(); } catch (e) {} (go[b.dataset.pf] || (() => {}))(); });
  },
});
