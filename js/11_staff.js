// Файл «js/11_staff.js»: команда и профиль: статусы, аватарки, выбор адресатов
const ST_LIST = ['стажер', 'бариста', 'про бариста', 'старший бариста', 'управляющий', 'владелец'];
const ST_LABEL = { 'стажер': 'Стажёр', 'бариста': 'Бариста', 'про бариста': 'Про бариста', 'старший бариста': 'Старший бариста', 'управляющий': 'Управляющий', 'владелец': 'Владелец' };

function avaHtml(name, extraStyle) {   // фото сотрудника или кружок с буквой, если фото нет
  const src = AVATARS[name];
  const st = extraStyle || '';
  if (src) return `<img class="ava" src="${src}" style="object-fit:cover${st ? ';' + st : ''}">`;
  return `<div class="ava"${st ? ` style="${st}"` : ''}>${esc(String(name || '?')[0] || '?')}</div>`;
}
let stOpen = null;   // у кого сейчас раскрыт выбор статуса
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
    <p class="sub">Поменять время может только админ: «Управление» → «График». Если нужно другое — нажми «Написать админу» в профиле</p>`);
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

Object.assign(views, {
  async staff() {
    await getCfg();
    const off = cfg.off || [];
    const chips = (cfg.schedule || []).map(n => `<button class="chip ${off.indexOf(n) < 0 ? 'on' : ''}" data-name="${esc(n)}">${esc(n)}</button>`).join('') || '<p class="sub">В графике этого месяца никого не нашёл</p>';
    const extra = (cfg.extra || []).map((n, k) => `<div class="user">${avaHtml(n)}<div class="pname"><b>${esc(n)}</b><span>добавлен вручную</span></div><button class="x" data-xdel="${k}">×</button></div>`).join('');
    const users = cfg.users.length
      ? cfg.users.map(u => { const v = (cfg.viewers || []).indexOf(u.id) >= 0;
          return `<div class="user">${avaHtml(u.name)}<div class="pname"><b>${esc(u.name)}</b><span>${v ? '🛡 админ: отчёты, задачи, события' : 'сотрудник'}${(cfg.schedule || []).length && !(cfg.schedule || []).some(n => n.toLowerCase().trim() === String(u.name).toLowerCase().trim()) ? ' · ⚠️ имя не как в графике — бот не нашёл однозначную строку, поправь вручную' : ''}</span></div>
          <button class="tkbtn" data-view="${esc(u.id)}" data-on="${v ? 0 : 1}" style="${v ? 'background:var(--forest);color:var(--cream)' : ''}">🛡 Админ</button><button class="x" data-rm="${esc(u.id)}">×</button></div>`; }).join('')
      : '<p class="sub">Пока никто не зарегистрировался. Скинь команде ссылку на бота.</p>';
    const badges = list => list && list.length ? list.map(n => `<span class="badge">${esc(n)}</span>`).join('') : '<span class="sub">никого</span>';
    const whoHtml = who ? `<h3>Заготовки 14:00–15:30</h3>${badges(who.prep)}<h3>Подсчёт в ${esc(who.countAt)}</h3>${badges(who.count)}` : '';
    const sts = cfg.statuses || {};
    const nk = n => String(n).toLowerCase().trim(), userOf = n => (cfg.users || []).find(u => nk(u.name) === nk(n));
    const stNames0 = (cfg.schedule || []).filter(n => (cfg.off || []).indexOf(n) < 0).concat(cfg.extra || []);
    const stNames = stNames0.concat((cfg.users || []).map(u => u.name).filter(n => !stNames0.some(x => nk(x) === nk(n))));
    // 🛡 админ и «отключить от бота» — в строке сотрудника, под статусами (с @131 вместо отдельной карточки)
    const admRow = n => { const u = userOf(n); if (!u) return '<p class="sub" style="margin:6px 0 0">Не подключён к боту — админом сделать нельзя</p>';
      const v = (cfg.viewers || []).indexOf(u.id) >= 0;
      return `<div class="stadm"><button class="tkbtn ${v ? 'on' : ''}" data-view="${esc(u.id)}" data-on="${v ? 0 : 1}">🛡 ${v ? 'Админ — убрать' : 'Сделать админом'}</button><button class="tkbtn soft" data-rm="${esc(u.id)}">Отключить от бота</button></div>`; };
    const admMark = n => { const u = userOf(n); return u && (cfg.viewers || []).indexOf(u.id) >= 0 ? ' <span class="stadmb">🛡 админ</span>' : ''; };
    const statusCard = card(`<h2>Статусы</h2><p class="sub">Нажми «Статус ▾» и выбери — сохраняется сразу. От статуса зависит, какие вкладки человек видит: «Управление» → «Персонал». Цвет видно на главном экране. Там же — «🛡 Сделать админом»: видит историю закрытий и фото, ставит задачи и создаёт события; заготовки и команду менять не может</p>` +
      stNames.map(n => `<div class="strow"><b>${esc(n)}</b> ${stBadge(sts[n])}${admMark(n)}<label style="float:right;font-size:13px;color:var(--muted)">🎂 <input class="bdin" data-bd="${esc(n)}" placeholder="дд.мм" inputmode="numeric" maxlength="5" value="${(cfg.bdays || {})[n] ? cfg.bdays[n].slice(3) + '.' + cfg.bdays[n].slice(0, 2) : ''}"></label><button class="stpick" data-stopen="${esc(n)}">${sts[n] ? 'Статус: ' + (ST_LABEL[sts[n]] || esc(sts[n])) : 'Выбрать статус'} ${stOpen === n ? '▴' : '▾'}</button>${stOpen === n ? `<div class="seg">${ST_LIST.map((st, k) => `<button data-stname="${esc(n)}" data-st="${st}" class="${sts[n] === st ? 'on st' + k : ''}">${ST_LABEL[st]}</button>`).join('')}</div>${admRow(n)}` : ''}</div>`).join(''));
    const usersCard = card(`<h2>Подключены к боту</h2><p class="sub">«🛡 Админ» — работает как обычный сотрудник (отмечает заготовки, закрывает смену по графику, берёт замены), плюс видит историю закрытий и фото, ставит задачи и создаёт события. Список заготовок и команду менять не может</p>${users}`);
    return card(`<h2>Команда бара</h2><p class="sub">Все из графика этого месяца попадают сюда сами. Новый человек в графике — появится тут, убрали из графика — пропадёт. Нажми на имя, чтобы выключить того, кто не работает в баре.</p><div class="chips">${chips}</div>
        <h3>Добавить вручную</h3><p class="sub">Если человека нет в графике</p>${extra}
        <div class="cl-row" style="margin-top:8px"><input id="newName" placeholder="Имя" style="min-width:0;flex:1;border:1.5px solid transparent;background:var(--cream);border-radius:10px;padding:10px 12px;outline:none"><button class="tkbtn" id="addName" style="padding:10px 14px;flex:0 0 auto">Добавить</button></div>
        <h3>Статусы «не в баре»</h3><textarea id="exclude" rows="3">${esc(cfg.exclude.join(', '))}</textarea>
        <button class="btn" id="saveStaff">Сохранить</button>`) +
      statusCard +
      card(`<h2>Проверка графика</h2><p class="sub">Кого бот отметит сегодня. Поменял график — нажми «Обновить график» на вкладке «Сегодня»</p>${whoHtml}<button class="btn soft" id="who">Проверить сегодня</button>`);
  },

});

Object.assign(binds, {
  profile() {
    const s = document.getElementById('cardWho');
    if (s) s.onchange = () => { cardName = s.value === me.name ? null : s.value; cardData = null; render(); };
    const go = { hrs: pfHours, own: pfOwn, ach: pfAch, thm: pfTheme, tabs: pfTabs, msg: pfMsg, vid: openHelp, vac: pfVac };
    document.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { try { tg.HapticFeedback.selectionChanged(); } catch (e) {} (go[b.dataset.pf] || (() => {}))(); });
  },
});

Object.assign(binds, {
  staff() {
    document.querySelectorAll('.chip').forEach(c => c.onclick = () => c.classList.toggle('on'));
    const readOff = () => { cfg.off = [...document.querySelectorAll('.chip:not(.on)')].map(c => c.dataset.name); };
    document.getElementById('addName').onclick = () => {
      const v = document.getElementById('newName').value.trim(); if (!v) return;
      readOff(); cfg.extra = (cfg.extra || []).concat([v]); render();
    };
    document.querySelectorAll('[data-xdel]').forEach(b => b.onclick = () => { readOff(); cfg.extra.splice(+b.dataset.xdel, 1); render(); });
    document.getElementById('saveStaff').onclick = async e => {
      readOff();
      const exclude = document.getElementById('exclude').value.split(',').map(s => s.trim()).filter(Boolean);
      e.target.disabled = true;
      try { const r = await call('saveStaff', { off: cfg.off, extra: cfg.extra || [], exclude }); cfg.exclude = exclude; if (r && r.schedule) { cfg.schedule = r.schedule; cfg.extra = r.extra || []; render(); } toast('Сохранено ✅'); haptic('success'); }
      catch (err) { toast(err.message); }
      e.target.disabled = false;
    };
    // дата ДР: можно набирать только цифры — точка ставится сама (2210 → 22.10)
    document.querySelectorAll('[data-bd]').forEach(inp => inp.oninput = () => {
      const dg = inp.value.replace(/\D/g, '').slice(0, 4);
      inp.value = dg.length > 2 ? dg.slice(0, 2) + '.' + dg.slice(2) : dg;
    });
    document.querySelectorAll('[data-bd]').forEach(inp => inp.onchange = async () => {
      const dg = inp.value.replace(/\D/g, '');
      let dd = 0, mm = 0;
      if (dg.length === 4) { dd = +dg.slice(0, 2); mm = +dg.slice(2); }
      else if (dg.length === 3) { dd = +dg.slice(0, 1); mm = +dg.slice(1); }
      if (dg && !(dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12)) return toast('Введи день и месяц, например 2210 → 22.10');
      if (dg) inp.value = String(dd).padStart(2, '0') + '.' + String(mm).padStart(2, '0');
      const date = dg ? String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0') : '';
      try { const r = await call('setBirthday', { name: inp.dataset.bd, date }); cfg.bdays = r.bdays; if (homeData) homeData.bdays = r.bdays; toast(date ? 'День рождения сохранён 🎂' : 'Удалено'); } catch (e) { toast(e.message); }
    });
    document.querySelectorAll('[data-stopen]').forEach(b => b.onclick = () => { stOpen = stOpen === b.dataset.stopen ? null : b.dataset.stopen; render(); });
    document.querySelectorAll('[data-stname]').forEach(b => b.onclick = async () => {
      const name = b.dataset.stname, st = (cfg.statuses || {})[name] === b.dataset.st ? '' : b.dataset.st;
      try { const r = await call('setStatus', { name, status: st }); cfg.statuses = r.statuses; me.statuses = r.statuses; stOpen = null; try { tg.HapticFeedback.selectionChanged(); } catch (e) {} render(); } catch (e) { toast(e.message); }
    });
    document.querySelectorAll('[data-view]').forEach(b => b.onclick = async () => {
      const on = b.dataset.on === '1';
      if (on && !(await confirmBox('Сделать админом? Он увидит отчёты закрытий, сможет ставить задачи и создавать события. Менять заготовки и закрывать смену не сможет.'))) return;
      b.disabled = true;
      try { const r = await call('setViewer', { id: b.dataset.view, on }); cfg.viewers = r.viewers; haptic('success'); render(); } catch (e) { toast(e.message); b.disabled = false; }
    });
    document.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => {
      if (!(await confirmBox('Отключить сотрудника от бота?'))) return;
      try { await call('removeUser', { id: b.dataset.rm }); cfg = await call('config'); cfgP = null; render(); } catch (e) { toast(e.message); }
    });
    document.getElementById('who').onclick = async e => {
      e.target.disabled = true; e.target.textContent = 'Смотрю график…';
      try { who = await call('whoToday'); render(); } catch (err) { toast(err.message); e.target.disabled = false; }
    };
  },
});
