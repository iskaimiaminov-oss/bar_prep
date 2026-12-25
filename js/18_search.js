// Файл «js/18_search.js»: поиск по всему мини-аппу (с 23.12) — «таблетка» под шапкой, как в Телеграме, на всех вкладках, кроме «Закрытия».
// Экран поиска #srch живёт ВНЕ #app: render() под ним может идти сколько угодно — поле не теряет фокус. Вкладка под ним не меняется, «Отмена» возвращает туда же.
// Ищем только в том, что человеку и так открыто (srCan → tabsOpen): вкладки с замком и их данные не показываем. Точкам Яндекс/Узум поиска нет.
// Сотрудники — только тем, кому бот отдаёт чужую карточку (me.canCreate = isCreator в боте, действие card).
// НЕ ищем нарочно: заказы штолленов и салатов, брони, наличные, историю закрытий (данные гостей и деньги).
let srD = null;      // открытый поиск: { el, q, all: {группа: true — показать все}, wait, fail, tasks, events }
const SR_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5"/></svg>';
const SR_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
const SR_TOP = 5;    // сколько строк в группе видно сразу
const srCan = k => tabsOpen().some(x => x[0] === k);
const srOff = () => !me || (me.orderer && !me.isAdmin);

// ---- строка под шапкой ----
function srPill() { return srOff() || tab === 'count' ? '' : `<div class="srwrap"><button class="srpill" id="srBtn">${SR_IC}<span>Поиск</span></button></div>`; }
function srBind() { const b = document.getElementById('srBtn'); if (b) b.onclick = srOpen; }

// ---- совпадения: ё = е, начало слова, середина слова, мелкие опечатки ----
const srToks = q => [...new Set(norm2(q).split(' ').filter(Boolean))];
function srDist(a, b, max) {   // сколько букв надо поправить (замена, лишняя, пропущенная, две соседние местами); больше max — дальше не считаем
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      if (c[j] < lo) lo = c[j];
    }
    if (lo > max) return max + 1;
    p2 = p; p = c;
  }
  return p[b.length];
}
function srWord(w, t, fz) {   // слово против куска запроса: 4 — точно, 3 — начало, 2 — середина, 1 — с опечаткой, 0 — нет
  if (w === t) return 4;
  if (w.startsWith(t)) return 3;
  if (t.length >= 3 && w.indexOf(t) > 0) return 2;
  if (!fz || t.length < 4 || w.length < 3 || /\d/.test(t)) return 0;
  const max = t.length >= 7 ? 2 : 1;
  if (t.length < 6 && w[0] !== t[0]) return 0;   // короткие слова: первая буква должна совпасть, иначе много случайного
  for (let n = t.length - 1; n <= t.length + 1; n++) if (n <= w.length && srDist(t, w.slice(0, n), max) <= max) return 1;
  return srDist(t, w, max) <= max ? 1 : 0;
}
function srScore(words, toks, fz) {   // все куски запроса должны найтись; 0 — не подходит
  let s = 0;
  for (const t of toks) {
    let b = 0;
    for (const w of words) { const x = srWord(w, t, fz); if (x > b) { b = x; if (b === 4) break; } }
    if (!b) return 0;
    s += b;
  }
  return s / toks.length;
}
function srMark(s, toks, fz) {   // подсветить найденное (norm2 буквы не сдвигает — длина слова та же)
  return String(s || '').split(/([a-zа-яё0-9]+)/i).map((p, i) => {
    if (i % 2 === 0) return esc(p);
    const w = norm2(p); let best = null;
    toks.forEach(t => { const x = srWord(w, t, fz); if (x && (!best || x > best.x)) best = { x, t }; });
    if (!best) return esc(p);
    if (best.x === 1) return `<mark>${esc(p)}</mark>`;
    const a = w.indexOf(best.t), z = a + best.t.length;
    return esc(p.slice(0, a)) + `<mark>${esc(p.slice(a, z))}</mark>` + esc(p.slice(z));
  }).join('');
}
function srSnip(s, toks, fz) {   // кусочек строки вокруг первого совпадения
  s = String(s).replace(/^[*•\-☐\s]+/, '');
  const re = /[a-zа-яё0-9]+/gi; let m, at = 0;
  while ((m = re.exec(s))) if (toks.some(t => srWord(norm2(m[0]), t, fz))) { at = m.index; break; }
  let a = at > 45 ? s.indexOf(' ', at - 40) + 1 : 0, z = Math.min(s.length, a + 120);
  if (a > at) a = at;
  if (z < s.length) { const c = s.lastIndexOf(' ', z); if (c > at + 10) z = c; }
  return (a > 0 ? '…' : '') + srMark(s.slice(a, z), toks, fz) + (z < s.length ? '…' : '');
}

// ---- вкладки и разделы: [название, где это, другие слова, вкладка (доступ), что сделать перед переходом, к какому заголовку прокрутить] ----
const SR_TABW = { sht: 'предзаказ рождество', sal: 'предзаказ', today: 'смена кто на смене замена проблема чек-лист склад генуборка дни рождения варить', count: 'закрыть смену чек-лист фото остатки',
  cash: 'касса конверт деньги расход внесение', tasks: 'поручения', events: 'брони бронь стол собрание', grafik: 'смены выходные расписание', fridge: 'партии сроки просрочка морозилка остатки', tk: 'рецепты рецепт состав',
  regs: 'правила', preps: 'нормы минимум', history: 'закрытия', cifry: 'отчеты выручка iiko', mgmt: 'настройки' };
const SR_MGW = { attn: 'проблемы', msgs: 'рассылки напоминания тексты', ppl: 'команда персонал люди статус доступы доступ админ день рождения', tabs: 'выключить включить', gr: 'настройки графика правила', close: 'чек-лист', flow: 'заготовок сколько уходит', log: 'кто менял' };
function srSections() {
  const L = [], add = (t, sub, w, k, pre, h) => L.push({ t, sub, w, k, pre, h });
  tabsOpen().forEach(([k]) => { if (k !== 'order') add(tabName(k), 'Вкладка', SR_TABW[k] || '', k); });
  if (srCan('cash')) add('Касса и конверт', 'Наличные', 'деньги', 'cash');
  if (srCan('events')) add('Брони столов', 'События', 'бронь гости', 'events', null, /брон/i);
  if (srCan('grafik')) add('Запрос на отпуск', 'Профиль', 'больничный отдых', 'profile', () => { cardName = null; cardData = null; }, pfVac);
  if (srCan('fridge')) add('Морозилка', 'Холодильник', 'заморозка замороженное', 'fridge', null, /мороз/i);
  if (srCan('cifry')) {
    add('Продажи', 'Цифры', 'выручка чеки средний чек оплаты', 'cifry', () => { cifRep = 'sales'; });
    add('Прогноз', 'Цифры', 'сколько людей гостей завтра неделя погода', 'cifry', () => { cifPt = 'rassvet'; cifRep = 'fc'; });
    add('Закуп', 'Цифры', 'поставщики заказать продукты склад', 'cifry', () => { cifRep = 'order'; });
  }
  if (srCan('mgmt')) mgSubs().forEach(([k, l]) => add(l.replace(/^\S+\s/, ''), 'Управление', SR_MGW[k] || '', 'mgmt', () => mgGo(k)));
  add('Инструкция и видео', 'Профиль', 'обучение помощь как пользоваться', 'profile', () => { cardName = null; cardData = null; }, openHelp);
  add('Профиль', 'Мои смены, часы и достижения', 'мой я тема темная светлая написать админу значки', 'profile', () => { cardName = null; cardData = null; });
  return L.map(x => ({ g: 'sec', ico: tabIco(x.k), t: x.t, sub: x.sub, tw: srW(x.t), xw: srW(x.w), go: () => srGo(x.k, x.pre, x.h) }));
}
TAB_ICO.profile = TAB_ICO.profile || '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>';
const srW = s => { const n = norm2(s); return n ? [...new Set(n.split(' '))] : []; };

// ---- из чего ищем: собираем заново, когда догрузились данные ----
const SR_G = [['sec', 'Разделы'], ['tk', 'Техкарты'], ['fr', 'Холодильник'], ['job', 'Задачи и события'], ['ppl', 'Сотрудники'], ['reg', 'Регламент'], ['help', 'Инструкция']];
function srIndex() {
  const L = srSections(), dm = s => s ? s.slice(8, 10) + '.' + s.slice(5, 7) : '';
  if (srCan('tk')) (tkCards || []).filter(c => !c.hidden).forEach(c => L.push({ g: 'tk', ico: tabIco('tk'), t: c.title, sub: 'Техкарта', tw: srW(c.title), ings: (c.ings || []).map(i => i.name).filter(Boolean), xw: srW((c.ings || []).map(i => i.name).join(' ')),
    go: () => openTk(c, (me.preps || []).find(x => x.tk && (x.tk === c.id || x.tk === c.key)), null) }));
  if (srCan('fridge')) {
    const by = {};   // одна заготовка — одна строка, даже если партий несколько
    ((fridgeData || {}).batches || []).forEach(b => (by[b.name] = by[b.name] || []).push(b));
    Object.keys(by).forEach(n => {
      const b = by[n], ex = b.map(x => x.exp).filter(Boolean).sort((x, y) => x - y)[0], sum = b.reduce((s, x) => s + (Number(x.q) || 0), 0), fz = b.every(x => x.state === 'f');
      const till = ex ? (ex < Date.now() ? ' · срок истёк' : ' · до ' + new Date(ex).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })) : '';
      L.push({ g: 'fr', ico: tabIco('fridge'), t: n, sub: (fz ? 'В морозилке: ' : 'Есть: ') + q(sum) + ' ' + (b[0].unit || '') + till, tw: srW(n), xw: [], go: () => srGo('fridge', null, n) });
    });
  }
  if (srCan('tasks')) {
    const d = taskData || srD.tasks || {}, seen = {};
    (d.mine || []).concat(d.created || []).forEach(t => { if (seen[t.id]) return; seen[t.id] = 1;
      L.push({ g: 'job', ico: tabIco('tasks'), t: t.text, long: true, sub: 'Задача' + (t.dueDate ? ' · до ' + dm(t.dueDate) : '') + (t.doneMe ? ' · выполнена' : ''), tw: srW(t.text), xw: [], go: () => srGo('tasks', null, t.text) }); });
  }
  if (srCan('events')) ((evData || srD.events || {}).events || []).forEach(e => L.push({ g: 'job', ico: tabIco('events'), t: e.title, sub: 'Событие · ' + dm(e.date) + (e.time ? ' в ' + e.time : ''), tw: srW(e.title), xw: srW(e.note), go: () => srGo('events', null, e.title) }));
  if (me.canCreate) {
    const st = me.statuses || {}, d = taskData || srD.tasks || {};
    [...new Set((d.people || []).map(p => p.name).concat(Object.keys(st)))].filter(Boolean).sort().forEach(n => L.push({ g: 'ppl', ava: n, t: n, sub: st[n] || 'Сотрудник', tw: srW(n), xw: srW(st[n]),
      go: () => me.mgmt || canStaff() ? srGo('mgmt', () => { mgGo('ppl'); plN = n; }) : srGo('profile', () => { cardName = n === me.name ? null : n; cardData = null; }) }));
  }
  const text = (g, ico, t, lines, go) => L.push({ g, ico, t, tw: srW(t), lines: lines.map(s => ({ s, w: srW(s) })).filter(x => x.w.length), xw: [], go });
  if (srCan('regs')) (regsData || []).filter(x => !x.err).forEach(x => text('reg', tabIco('regs'), x.title, String(x.text || '').split('\n'), () => srReg(x)));
  HELP.forEach(([ic, t, items], i) => text('help', `<span>${ic}</span>`, t, items, () => srHelp(i)));
  srD.idx = L;
}
function srFind(q) {
  const toks = srToks(q); if (!toks.length) return null;
  const big = toks.join('').length >= 3;   // в длинных текстах — с трёх букв, иначе найдётся всё подряд
  const run = (fz, txt) => {
    const out = [];
    srD.idx.forEach(x => {
      if (!!x.lines !== txt) return;
      const s1 = srScore(x.tw, toks, fz); let r = s1 ? { x, s: s1 + 10, fz } : null;
      if (!r && x.xw.length) { const s2 = srScore(x.tw.concat(x.xw), toks, fz); if (s2) r = { x, s: s2, fz, extra: true }; }
      if (txt && big) {   // лучшая строка документа — её и покажем кусочком
        let bl = null; x.lines.forEach(l => { const s = srScore(l.w, toks, fz); if (s && (!bl || s > bl.s)) bl = { s, l: l.s }; });
        if (bl) r = r ? Object.assign(r, { line: bl.l }) : { x, s: bl.s, fz, line: bl.l };
      }
      if (r) out.push(r);
    });
    return out;
  };
  let a = run(false, false), b = run(false, true);
  if (!a.some(r => !r.extra)) { const have = new Set(a.map(r => r.x)); a = a.concat(run(true, false).filter(r => !have.has(r.x))); }   // точного названия нет — прощаем опечатки
  if (!a.length && !b.length) b = run(true, true);
  return { toks, list: a.concat(b).sort((x, y) => y.s - x.s) };
}

// ---- экран поиска ----
function srOpen() {
  const btn = document.getElementById('srBtn'); if (!btn || srD) return;
  waitArm = null;   // загрузка данных — в фоне, точки ожидания на строке не нужны
  const r = btn.getBoundingClientRect(), el = document.createElement('div');
  el.id = 'srch'; el.className = 'set'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Поиск');
  el.innerHTML = `<div class="srbg"></div><div class="srbar"><div class="srf"><span class="srhint">${SR_IC}<span>Поиск</span></span>
      <input id="srQ" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="60" aria-label="Поиск">
      <button class="srclr" id="srClr" aria-label="Стереть" hidden>✕</button></div><button class="srcancel" id="srCancel">Отмена</button></div>
    <div class="srbody" id="srBody"></div>`;
  document.body.appendChild(el);
  srD = { el, q: '', all: {}, wait: 0, fail: false };
  srIndex(); srDraw(); srPlace(r);
  document.body.classList.add('srchon'); app.inert = true;
  const inp = el.querySelector('#srQ'), body = el.querySelector('#srBody');
  void el.offsetWidth; el.className = 'on';   // set — встать на место «таблетки» без анимации, on — поехать
  try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }   // сразу в нажатии — иначе iPhone не откроет клавиатуру
  try { tg.HapticFeedback.impactOccurred('light'); } catch (e) {}
  inp.oninput = () => { srD.q = inp.value; srD.all = {}; srDraw(); body.scrollTop = 0; };
  el.querySelector('#srClr').onclick = () => { inp.value = ''; srD.q = ''; srD.all = {}; srDraw(); inp.focus(); };
  el.querySelector('#srCancel').onclick = () => srClose(true);
  el.onkeydown = e => { if (e.key === 'Escape') srClose(true); else if (e.key === 'Enter' && e.target === inp && srD.found) srKeep(inp.value); };
  body.addEventListener('touchmove', () => { if (document.activeElement === inp) inp.blur(); }, { passive: true });   // листают результаты — клавиатура не мешает
  body.onclick = srClick;
  srLoad();
}
function srPlace(r) {   // откуда строка выезжает и куда возвращается: место «таблетки» под шапкой
  const el = srD.el, bar = el.querySelector('.srbar'), hint = el.querySelector('.srhint'), c = el.querySelector('.srcancel');
  el.style.setProperty('--cw', c.offsetWidth + 'px');
  el.style.setProperty('--dy', Math.max(-60, r.top - bar.offsetTop - parseFloat(getComputedStyle(bar).paddingTop)) + 'px');
  el.style.setProperty('--dx', Math.max(0, (r.width - hint.offsetWidth) / 2 - hint.offsetLeft) + 'px');
}
function srClose(back) {   // back — «Отмена»: строка едет обратно; иначе — переход, экран просто гаснет
  if (!srD) return;
  const el = srD.el, inp = el.querySelector('#srQ'), b = document.getElementById('srBtn');
  inp.blur(); app.inert = false; el.removeAttribute('id'); el.classList.add('srch'); el.inert = true;
  const done = () => { el.remove(); if (!srD) document.body.classList.remove('srchon'); };
  if (back && b) { inp.value = ''; el.classList.remove('typed'); srPlace(b.getBoundingClientRect()); }
  srD = null;
  if (calm()) return done();
  if (!back) { document.body.classList.remove('srchon'); el.classList.add('gone'); }
  el.classList.remove('on'); setTimeout(done, back ? 240 : 190);
}
async function srLoad() {   // чего ещё нет — догружаем в фоне; результаты дополняются сами, поле не трогаем
  const D = srD, jobs = [];
  const add = p => { D.wait++; jobs.push(p.catch(() => { D.fail = true; }).then(() => { D.wait--; if (srD === D) { srIndex(); if (D.q.trim()) srDraw(); } })); };
  if (srCan('tk') && !tkCards) add(getTk());
  if (srCan('fridge') && !fridgeData) add(call('fridge').then(r => { if (!fridgeData) fridgeData = r; }));
  if (srCan('regs') && !regsData) add(call('regs').then(r => { regsData = r.docs; }));
  if ((srCan('tasks') || me.canCreate) && !taskData) add(call('tasks').then(r => { D.tasks = r; }));
  if (srCan('events') && !evData) add(call('events').then(r => { D.events = r; }));
}
const srKey = () => 'rassvet_srq_' + (me.id || me.name);
function srLast() { try { const a = JSON.parse(localStorage.getItem(srKey()) || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(0, 6) : []; } catch (e) { return []; } }
function srKeep(s) { s = String(s).trim(); if (s.length < 2) return; try { localStorage.setItem(srKey(), JSON.stringify([s].concat(srLast().filter(x => norm2(x) !== norm2(s))).slice(0, 6))); } catch (e) {} }
function srRow(r, i, toks) {
  const x = r.x; let sub = x.sub ? esc(x.sub) : '';
  if (r.extra && x.ings) sub = 'В составе: ' + srMark([...new Set(x.ings)].filter(n => srW(n).some(w => toks.some(t => srWord(w, t, r.fz)))).slice(0, 3).join(', '), toks, r.fz);
  if (r.line) sub = srSnip(r.line, toks, r.fz);
  const ic = x.ava ? `<span class="pfic srava"${AVATARS[x.ava] ? ` style="background:url('${AVATARS[x.ava]}') center/cover;color:transparent"` : ''}>${esc(x.ava[0])}</span>` : `<span class="pfic">${x.ico}</span>`;
  return `<button class="pfrow" data-sr="${i}">${ic}<span class="pft"><span class="srt">${x.long ? srSnip(x.t, toks, r.fz) : srMark(x.t, toks, r.fz)}</span>${sub ? `<span class="srs${r.line ? ' two' : ''}">${sub}</span>` : ''}</span><span class="pfch">›</span></button>`;
}
function srDraw() {
  const D = srD, box = D.el.querySelector('#srBody'), res = srFind(D.q);
  D.el.classList.toggle('typed', !!D.q); D.el.querySelector('#srClr').hidden = !D.q;
  D.found = res ? res.list : null; if (D.found && !D.found.length) D.found = null;
  if (!res) {
    const last = srLast();
    box.innerHTML = last.length ? `<div class="srhd"><span class="pfh">Недавние</span><button class="srwipe" data-srwipe>Очистить</button></div>
        <div class="card pflist">${last.map(s => `<button class="pfrow" data-srlast="${esc(s)}"><span class="pfic">${SR_CLOCK}</span><span class="pft">${esc(s)}</span></button>`).join('')}</div>`
      : `<p class="srnote">${[srCan('tk') && 'техкарты и продукты в них', srCan('fridge') && 'холодильник', srCan('regs') && 'регламент', me.canCreate && 'сотрудники', 'разделы приложения'].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase())} — всё ищется отсюда</p>`;
    return;
  }
  const more = D.wait ? '<p class="srnote" role="status">Догружаю остальное…</p>' : D.fail ? '<p class="srnote">Часть данных не загрузилась. Проверь интернет и открой поиск ещё раз</p>' : '';
  if (!D.found) { box.innerHTML = more || `<div class="srnone"><b>Ничего не нашёл</b><p class="sub">Попробуй другое слово или только его начало</p></div>`; return; }
  box.innerHTML = SR_G.map(([g, name]) => {
    const l = D.found.map((r, i) => [r, i]).filter(x => x[0].x.g === g); if (!l.length) return '';
    const cut = D.all[g] || l.length <= SR_TOP + 1 ? l : l.slice(0, SR_TOP);
    return `<h3 class="pfh">${name}</h3><div class="card pflist">${cut.map(([r, i]) => srRow(r, i, res.toks)).join('')}${cut.length < l.length ? `<button class="srmore" data-srall="${g}">Показать ещё ${l.length - cut.length}</button>` : ''}</div>`;
  }).join('') + more;
}
function srClick(e) {
  const b = e.target.closest('button'); if (!b || !srD) return;
  waitArm = null;
  const inp = srD.el.querySelector('#srQ');
  if (b.dataset.srlast != null) { inp.value = srD.q = b.dataset.srlast; srDraw(); return; }
  if (b.dataset.srwipe != null) { try { localStorage.removeItem(srKey()); } catch (er) {} return srDraw(); }
  if (b.dataset.srall) { srD.all[b.dataset.srall] = true; return srDraw(); }
  const r = srD.found && srD.found[+b.dataset.sr]; if (!r) return;
  inp.blur(); srKeep(srD.q); srD.toks = srToks(srD.q);
  try { tg.HapticFeedback.selectionChanged(); } catch (er) {}
  r.x.go();   // техкарта, регламент, инструкция — окно поверх поиска (закрыл — снова результаты); остальное — переход на вкладку
}

// ---- переходы ----
async function srGo(k, pre, to) {   // to — к чему прокрутить: заголовок (regexp) или название строки; функция — открыть окно (отпуск, инструкция)
  if (k !== 'profile' && !srCan(k)) return;
  if (!(await mgAsk())) return;   // несохранённая правка в «Управлении»
  if (pre) pre();
  tab = k; lastResult = null; render.toTop = true;
  srClose(false); window.scrollTo(0, 0);
  await render();
  if (!to || tab !== k) return;
  if (typeof to === 'function') return to();
  const main = document.getElementById('main'); if (!main) return;
  const n = typeof to === 'string' ? norm2(to) : '';
  const all = [...main.querySelectorAll(n ? '*' : 'h2,h3,summary')].filter(x => n ? norm2(x.textContent).indexOf(n) >= 0 : to.test(x.textContent));
  const t = n ? all.find(x => ![...x.children].some(c => all.includes(c))) : all[0]; if (!t) return;   // первый сверху «внутренний»: у холодильника это партия, что истекает раньше
  for (let d = t.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
  t.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' });
  if (n) { t.classList.add('srhit'); setTimeout(() => t.classList.remove('srhit'), 1800); }
}
function srReg(x) {   // регламент — в нижнем окне, сразу на найденном месте
  const toks = srD ? srD.toks : [];
  closeSheet();
  const w = document.createElement('div'); w.className = 'sheet-bg'; w.id = 'sheet';
  w.innerHTML = `<div class="sheet"><div class="grab"></div><h2>${esc(x.title)}</h2><div class="reg"><div class="rt">${regHtml(x.text, '')}</div></div><button class="btn soft" id="closeSheet">Закрыть</button></div>`;
  w.querySelector('#closeSheet').onclick = closeSheet;
  w.onclick = e => { if (e.target === w) closeSheet(); };
  document.body.appendChild(w);
  srShow(w.querySelector('.sheet'), [...w.querySelectorAll('.rt > *')], toks);
}
function srHelp(i) {
  const toks = srD ? srD.toks : [];
  openHelp();
  const d = document.querySelectorAll('#sheet .help details')[i]; if (!d) return;
  d.open = true;
  srShow(document.querySelector('#sheet .sheet'), [...d.querySelectorAll('li')], toks, d);
}
function srShow(sheet, els, toks, def) {   // подсветить найденное в тексте и прокрутить окно к лучшей строке
  const best = fz => { let b = null; els.forEach(e => { const s = srScore(srW(e.textContent), toks, fz); if (s && (!b || s > b.s)) b = { e, s }; }); return b; };
  let fz = false, b = toks.length ? best(false) : null; if (!b && toks.length) { b = best(true); fz = !!b; }
  if (b) els.forEach(e => { e.innerHTML = srMark(e.textContent, toks, fz); });
  const t = (b && b.e) || def; if (!t) return;
  sheet.scrollTop += t.getBoundingClientRect().top - sheet.getBoundingClientRect().top - 90;
}
