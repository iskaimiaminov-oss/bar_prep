// Файл «js/02_layout.js»: шапка, вкладки (и перетаскивание), render — отрисовка экрана, предзагрузка; объявление views/binds
const LOOP = `<svg class="loop" viewBox="0 0 200 200" fill="none" stroke="#F2F5CF" stroke-width="5" stroke-linecap="round"><path d="M20 150c30-10 50-40 60-70s5-55 25-60 30 20 15 45-40 30-35 10 30-25 55-10 10 45-20 50-25-20 5-30 45 0 40 30"/></svg>`;

function header() {
  const first = String(me.name || '').split(' ')[0];
  // справа сверху: кружок с буквой — профиль, инструкция — внутри него (у точек Яндекс/Узум профиля нет)
  const acts = me.orderer && !me.isAdmin ? '' : `<div class="hero-acts">
      <button class="hbtn me ${tab === 'profile' ? 'on' : ''}" id="meBtn" aria-label="Профиль" style="${AVATARS[me.name] ? `background:url('${AVATARS[me.name]}') center/cover;color:transparent` : ''}">${esc(String(me.name || '?')[0])}</button></div>`;
  return `<div class="hero">${LOOP}${acts}
    <div class="brand"><img class="logo" src="${LOGO}" alt=""><div><h1>Рассвет</h1><p>Твоя любимая кофейня🫶</p></div></div>
    <div class="hello">Привет, ${esc(first)} 👋</div></div>`;
}
// «🎄 Штоллен» и «🥗 Салаты» (с 18.12) — всегда первые и закреплены у всех, кроме точек Яндекс/Узум (личный порядок их не двигает)
const TAB_PINS = [['sht', '🎄 Штоллен'], ['sal', '🥗 Салаты']];
const isPin = k => TAB_PINS.some(x => x[0] === k);
function tabPinned() { return !!me && !(me.orderer && !me.isAdmin); }   // выключили в «Управление» → «Вкладки» — остаются первыми, но с замком
function tabsList() { return (tabPinned() ? TAB_PINS : []).concat(sortTabs(tabsBase())); }   // все вкладки панели, и с замком тоже
function tabsOpen() { return tabsList().filter(x => !tabLock(x[0])); }   // куда можно зайти
// замок (с 01.12): '' — открыта, 'acc' — закрыли человеку в «Управление» → «Сотрудники», 'off' — выключена у всех в «Управление» → «Вкладки» (на админов и управляющих не действует — me.toFree, бот шлёт им пустой tabsOff).
// Какие вкладки показывать с замком, решает бот (me.lock, acLocked в 19b_access.gs): только те, что человеку положены, а не совсем чужие
function canStaff() { return !!me && !(me.orderer && !me.isAdmin) && (Array.isArray(me.acc) ? me.acc.indexOf('staff') >= 0 : !!me.isAdmin); }   // бывшая вкладка «Команда»
function tabLock(k) {
  if (!me || (me.orderer && !me.isAdmin)) return '';
  const off = (me.tabsOff || []).indexOf(k) >= 0;
  if (isPin(k)) return off ? 'off' : '';
  if (k === 'mgmt') {   // с 25.12 внутри «Управления» — и бывшая «Команда» (ключ staff): открыта, если есть хоть один из двух доступов
    if (me.mgmt || canStaff()) return '';
    if ((me.lock || []).indexOf('staff') >= 0) return (me.tabsOff || []).indexOf('staff') >= 0 ? 'off' : 'acc';
  }
  if ((me.lock || []).indexOf(k) < 0) return '';
  return off ? 'off' : 'acc';
}
const tabName = k => k === 'sht' ? 'Штоллен' : k === 'sal' ? 'Салаты' : (TAB_ALL.find(x => x[0] === k) || [k, k])[1];
function tabLocked(b) {   // нажали на вкладку с замком — не открываем, объясняем и «трясём» её
  const k = b.dataset.tab, why = tabLock(k);
  haptic('error');
  b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
  toast(why === 'off' ? `🔒 Вкладка «${tabName(k)}» сейчас выключена для всех` + (me.mgmt ? '. Включить: Управление → Вкладки' : '')
    : `🔒 У тебя нет доступа к вкладке «${tabName(k)}». Попроси администратора`);
}
const TAB_ALL = [['today', 'Сегодня'], ['count', 'Закрытие'], ['cash', 'Наличные'], ['tasks', 'Задачи'], ['events', 'События'], ['grafik', 'График'], ['fridge', 'Холодильник'], ['tk', 'Техкарты'], ['regs', 'Регламент'],
  ['preps', 'Заготовки'], ['history', 'История'], ['cifry', 'Цифры'], ['mgmt', 'Управление']];
function tabsBase() {
  if (me.orderer && !me.isAdmin) return me.grWe && me.grTab ? [['order', 'Заказ'], ['grafik', 'График']] : [['order', 'Заказ']];   // Азиз: сб/вс в Рассвете
  const tasksLbl = 'Задачи' + (me.openTasks ? `<span class="tabcount">${me.openTasks}</span>` : '');
  if (Array.isArray(me.acc)) return TAB_ALL.filter(x => me.acc.indexOf(x[0]) >= 0 || (me.lock || []).indexOf(x[0]) >= 0 || (x[0] === 'mgmt' && (canStaff() || (me.lock || []).indexOf('staff') >= 0)))   // «Управление» → «Сотрудники» (бот считает сам); закрытые — на своём месте, с замком
    .map(x => x[0] === 'tasks' && me.acc.indexOf('tasks') >= 0 ? ['tasks', tasksLbl] : x);
  const t = [['today', 'Сегодня'], ['count', 'Закрытие'], ['cash', 'Наличные'], ['tasks', tasksLbl], ['events', 'События'], ['fridge', 'Холодильник'], ['tk', 'Техкарты'], ['regs', 'Регламент']];
  if (me.isAdmin || (me.grTab && !me.isOwner && (me.statuses || {})[me.name] !== 'управляющий')) t.splice(5, 0, ['grafik', 'График']);   // владельцам и управляющим не нужна
  if (me.isAdmin) t.push(['preps', 'Заготовки'], ['history', 'История']);
  else if (me.isViewer) t.push(['history', 'История']);   // админ-наблюдатель: всё как у сотрудника + история закрытий
  if (me.mgmt || canStaff()) t.push(['mgmt', 'Управление']);   // админ и те, кому он выдал доступ (js/14_mgmt.js)
  return t;
}
// ---- свой порядок вкладок: зажал ~0,4 с → тащи → отпустил (хранится в боте, TABS_<id>) ----
function sortTabs(t) {
  let ord = String((me && me.tabOrder) || '').split(',');
  if (ord.indexOf('mgmt') < 0) ord = ord.map(k => k === 'staff' ? 'mgmt' : k);   // «Команда» переехала в «Управление» — место в панели то же
  ord = ord.filter((k, i, a) => k && a.indexOf(k) === i);
  if (!ord.length) return t;
  const by = {}; t.forEach(x => by[x[0]] = x);
  const out = ord.filter(k => by[k]).map(k => by[k]);
  t.forEach((x, i) => { if (out.indexOf(x) < 0) out.splice(Math.min(i, out.length), 0, x); });   // новые вкладки — на своё обычное место
  return out;
}
let tabSt = null, tabDragOn = false, tabDragEnd = 0;
function tabNat(el) { return el.offsetLeft - el.parentNode.scrollLeft; }
function tabPlace() {
  const s = tabSt, bar = s.bar, el = s.el, w = el.offsetWidth, vis = s.px - s.grab;
  const others = [...bar.querySelectorAll('.tab')].filter(t => t !== el);
  let idx = 0; others.forEach(t => { if (tabNat(t) + t.offsetWidth / 2 < vis + w / 2) idx++; });
  if ([...bar.querySelectorAll('.tab')].indexOf(el) !== idx) {
    const before = new Map(others.map(t => [t, tabNat(t)]));
    bar.insertBefore(el, others[idx] || null);
    others.forEach(t => {
      const dx = before.get(t) - tabNat(t); if (!dx) return;
      t.style.transition = 'none'; t.style.transform = `translateX(${dx}px)`; t.offsetWidth;
      t.style.transition = 'transform .18s ease'; t.style.transform = '';
    });
    try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
  }
  el.style.transform = `translateX(${vis - tabNat(el)}px) scale(1.06)`;
}
function tabTick() {   // у края полосы — сама прокручивается, чтобы дотащить до начала или конца
  const s = tabSt; if (!s || !s.on) return;
  const bar = s.bar, edge = 44, W = bar.clientWidth;
  const v = s.px < edge ? -Math.ceil((edge - s.px) / 4) : s.px > W - edge ? Math.ceil((s.px - W + edge) / 4) : 0;
  if (v) { const x0 = bar.scrollLeft; bar.scrollLeft += v; if (bar.scrollLeft !== x0) tabPlace(); }
  s.raf = setTimeout(tabTick, 16);
}
function tabStart() {
  const s = tabSt; if (!s) return;
  s.on = tabDragOn = true;
  s.grab = s.px - tabNat(s.el);
  s.bar.classList.add('drag'); s.el.classList.add('lift');
  try { tg.HapticFeedback.impactOccurred('medium'); } catch (e) {}
  tabPlace(); s.raf = setTimeout(tabTick, 16);
}
function tabFinish() {
  const s = tabSt; if (!s) return; tabSt = null; clearTimeout(s.timer);
  if (!s.on) return;
  clearTimeout(s.raf); tabDragEnd = Date.now(); tabDragOn = false;
  const bar = s.bar, el = s.el;
  bar.classList.remove('drag'); el.classList.remove('lift'); el.style.transform = '';
  setTimeout(() => moveInd(true), 0);   // плашка активной — на новое место вкладки
  const all = [...bar.querySelectorAll('.tab')].map(t => t.dataset.tab), ord = all.filter(k => !isPin(k));
  if (all.join() === tabsList().map(x => x[0]).join()) return;
  if (tabPinned() && all.slice(0, TAB_PINS.length).join() !== TAB_PINS.map(x => x[0]).join()) setTimeout(render, 0);   // перетащили что-то перед закреплёнными — вернём их первыми
  me.tabOrder = ord.join(','); render.tabScroll = bar.scrollLeft;
  haptic('success');
  call('tabOrder', { o: ord }).catch(e => toast('Порядок не сохранился: ' + e.message));
}
function initTabDrag(bar) {
  bar.addEventListener('pointerdown', e => {
    const el = e.target.closest('.tab'); if (!el || isPin(el.dataset.tab) || tabSt || (e.pointerType === 'mouse' && e.button !== 0)) return;
    tabSt = { bar, el, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, px: e.clientX - bar.getBoundingClientRect().left };
    tabSt.timer = setTimeout(tabStart, 400);
  });
  bar.addEventListener('contextmenu', e => e.preventDefault());
  if (initTabDrag.done) return; initTabDrag.done = true;
  window.addEventListener('pointermove', e => {
    const s = tabSt; if (!s || e.pointerId !== s.id) return;
    s.px = e.clientX - s.bar.getBoundingClientRect().left;
    if (!s.on) { if (Math.abs(e.clientX - s.x0) > 8 || Math.abs(e.clientY - s.y0) > 8) { clearTimeout(s.timer); tabSt = null; } return; }   // палец поехал раньше — это прокрутка
    tabPlace();
  });
  window.addEventListener('pointerup', e => { if (tabSt && e.pointerId === tabSt.id) tabFinish(); });
  window.addEventListener('pointercancel', e => { if (tabSt && e.pointerId === tabSt.id) tabFinish(); });
  window.addEventListener('touchmove', e => { if (tabDragOn) e.preventDefault(); }, { passive: false });
}
// ---- нижняя панель вкладок (с 30.11): плавающая «таблетка» снизу, иконка + название, плашка активной переезжает ----
// Панель живёт вне #app и не пересоздаётся при каждой отрисовке — поэтому плашка едет плавно, а не прыгает
const TAB_ICO = {
  sht: '<path d="M12 2.5l4.5 6h-2.2l3.7 5h-2.5l3.5 5H5l3.5-5H6l3.7-5H7.5z"/><path d="M12 18.5V22"/>',
  sal: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M9 20.5h6"/><path d="M8 11c-.6-2.4.7-4.6 3-5 .3 2.3-.9 4.2-3 5zM13 11c.2-2.6 2.3-4.3 5-4-.4 2.4-2.4 3.9-5 4z"/>',
  today: '<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 4.5v3M5.3 10.3l1.6 1.4M18.7 10.3l-1.6 1.4M8.5 21.5h7"/>',
  count: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
  tasks: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/>',
  events: '<path d="M12 3l2.3 5.4 5.7.5-4.3 3.8 1.3 5.6L12 15.3l-5 3 1.3-5.6L4 8.9l5.7-.5z"/>',
  grafik: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  fridge: '<rect x="5.5" y="2.5" width="13" height="19" rx="3"/><path d="M5.5 10h13M9 6v1.5M9 13v3"/>',
  tk: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v18H6.5A1.5 1.5 0 0 1 5 19.5z"/><path d="M5 17.5A1.5 1.5 0 0 1 6.5 16H19M9 7.5h6"/>',
  regs: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.8h6V4M8.5 10h7M8.5 13.5h7M8.5 17h4"/>',
  preps: '<path d="M8 3h8M8.5 3v2.5L6.5 8v10.5A2.5 2.5 0 0 0 9 21h6a2.5 2.5 0 0 0 2.5-2.5V8l-2-2.5V3"/><path d="M6.5 12.5h11"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4.5h4.5"/><path d="M12 7.5V12l3 2"/>',
  cifry: '<path d="M3.5 20.5h17"/><path d="M5 16.5l4.5-5 3.5 3 6-7"/><path d="M15 7.5h4v4"/>',
  mgmt: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  order: '<path d="M5 8h14l-1 12.5H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'
};
const tabIco = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TAB_ICO[k] || TAB_ICO.today}</svg>`;
const TAB_LK = '<i class="lk" aria-label="закрыта"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg></i>';   // замок на иконке
const tabLbl = (k, l) => isPin(k) ? tabName(k) : l;   // у закреплённых эмодзи уже в иконке (ёлка, миска)
function tabbar() {
  let nav = document.getElementById('tabbar');
  if (nav) return nav;
  nav = document.createElement('nav'); nav.id = 'tabbar';
  nav.innerHTML = '<div class="tabs" role="tablist"></div>';
  document.body.appendChild(nav);
  const bar = nav.firstChild;
  initTabDrag(bar);
  bar.addEventListener('click', async e => {
    const b = e.target.closest('.tab'); if (!b || Date.now() - tabDragEnd < 400) return;
    if (b.dataset.tab === tab) {   // повторное нажатие на «Управление» внутри раздела — к списку разделов, как в iPhone
      if (tab === 'mgmt') mgHome();
      return;
    }
    if (b.classList.contains('lock')) return tabLocked(b);
    if (!(await mgAsk())) return;   // несохранённая правка в «Управлении»
    try { tg.HapticFeedback.selectionChanged(); } catch (er) {}
    tab = b.dataset.tab; lastResult = null; render(); window.scrollTo(0, 0);
  });
  bar.addEventListener('scroll', () => { render.tabScroll = bar.scrollLeft; tabEdges(bar); }, { passive: true });
  // клавиатура открыта — панель уезжает вниз, чтобы не висеть над полем
  const isField = el => !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/^(checkbox|radio|file|button|submit)$/.test(el.type);
  document.addEventListener('focusin', e => { if (isField(e.target)) document.body.classList.add('kb'); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!isField(document.activeElement)) document.body.classList.remove('kb'); }, 80));
  // листаешь вниз — панель уезжает (кнопка .dock опускается к низу), чуть вверх или у самого верха — возвращается
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = Math.max(0, window.scrollY), dy = y - lastY, B = document.body;
    if (y < 48 || (window.innerHeight + y >= document.documentElement.scrollHeight - 4 && dy < 0)) { B.classList.remove('bardown'); lastY = y; return; }
    if (tabDragOn || document.getElementById('sheet')) { lastY = y; return; }
    if (dy > 8) { B.classList.add('bardown'); lastY = y; }
    else if (dy < -8) { B.classList.remove('bardown'); lastY = y; }
  }, { passive: true });
  return nav;
}
function tabEdges(bar) {   // мягкое затухание у края — видно, что вкладок больше и панель листается
  const max = bar.scrollWidth - bar.clientWidth;
  bar.classList.toggle('fl', bar.scrollLeft > 4); bar.classList.toggle('fr', bar.scrollLeft < max - 4);
}
function moveInd(anim) {
  const bar = document.querySelector('#tabbar .tabs'); if (!bar) return;
  const ind = bar.querySelector('.tab-ind'), on = bar.querySelector('.tab.on'); if (!ind) return;
  if (!on) { ind.style.opacity = '0'; return; }   // «Профиль» — его нет в панели
  if (!anim) ind.style.transition = 'none';
  ind.style.opacity = '1';
  ind.style.width = on.offsetWidth + 'px';
  ind.style.transform = `translateX(${on.offsetLeft}px)`;
  render.indX = on.offsetLeft; render.indW = on.offsetWidth;
  if (!anim) { void ind.offsetWidth; ind.style.transition = ''; }
}
function drawTabbar(tl) {
  const nav = tabbar(), bar = nav.firstChild;
  document.body.classList.toggle('hasbar', tl.length > 1);   // одна вкладка (точки Яндекс/Узум) — панель не нужна
  const html = tl.map(([k, l]) => { const lk = tabLock(k);
    return `<button class="tab${lk ? ' lock' : ''}" role="tab" data-tab="${k}"${lk ? ' aria-disabled="true"' : ''}>${tabIco(k)}${lk ? TAB_LK : ''}<span class="tl">${tabLbl(k, l)}</span></button>`; }).join('');
  if (bar.dataset.sig !== html) {   // поменялся набор, порядок или число задач — пересобрать, плашку поставить на прошлое место
    bar.dataset.sig = html;
    const oldN = {}; bar.querySelectorAll('.tab').forEach(b => { const c = b.querySelector('.tabcount'); oldN[b.dataset.tab] = c ? c.textContent : ''; });   // цифры до пересборки — чтобы подпрыгнула изменившаяся
    const hadTabs = !!bar.querySelector('.tab');
    bar.innerHTML = '<i class="tab-ind" style="transition:none;opacity:0"></i>' + html;
    const ind = bar.firstChild;
    if (render.indW) { ind.style.opacity = '1'; ind.style.width = render.indW + 'px'; ind.style.transform = `translateX(${render.indX}px)`; }
    void ind.offsetWidth; ind.style.transition = '';
    if (hadTabs) bar.querySelectorAll('.tab').forEach(b => { const c = b.querySelector('.tabcount'); if (c && oldN[b.dataset.tab] !== undefined && oldN[b.dataset.tab] !== c.textContent) { c.classList.add('bump'); setTimeout(() => c.classList.remove('bump'), 400); } });
  }
  bar.querySelectorAll('.tab').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  moveInd(!!render.indW);
  const on = bar.querySelector('.tab.on');
  if (on) {
    // первый раз — активную в центр; дальше листаем, только если вкладка у края или не видна (иначе едет сама плашка)
    const target = Math.max(0, on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2), pad = 40;
    const seen = on.offsetLeft - bar.scrollLeft >= pad && on.offsetLeft + on.offsetWidth - bar.scrollLeft <= bar.clientWidth - pad;
    if (render.tabScroll == null) { bar.scrollLeft = target; render.tabScroll = target; }
    else if (!seen) { bar.scrollTo({ left: target, behavior: 'smooth' }); render.tabScroll = target; }
  }
  tabEdges(bar);
}
function tabsRepaint() {   // iOS в Телеграме иногда не рисует закреплённую панель до касания — «шевелим»
  const b = document.querySelector('#tabbar .tabs'); if (!b) return;
  b.style.opacity = '0.99'; void b.offsetHeight;
  requestAnimationFrame(() => { b.style.opacity = ''; moveInd(false); });
}
if (!window.__tabsRp) {
  window.__tabsRp = true;
  try { tg.onEvent('viewportChanged', () => setTimeout(tabsRepaint, 30)); } catch (e) {}
  window.addEventListener('resize', () => setTimeout(tabsRepaint, 30));
  window.addEventListener('pageshow', () => setTimeout(tabsRepaint, 30));
}

// ---- загрузка: скелетоны вместо пустоты, «медленный интернет», «нет связи — повторить» ----
const netErr = e => !navigator.onLine || /failed to fetch|load failed|networkerror|network request|internet connection|json|unexpected token|<!doctype/i.test(String(e && e.message));   // только когда запрос не дошёл (или бот ответил не тем), а не любая ошибка
const WIFI = '<svg class="wifi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path class="w3" d="M2.5 9a14 14 0 0 1 19 0"/><path class="w2" d="M5.5 12.5a9.5 9.5 0 0 1 13 0"/><path class="w1" d="M8.6 15.8a5 5 0 0 1 6.8 0"/><circle class="w0" cx="12" cy="19" r="1.2" fill="currentColor" stroke="none"/></svg>';
function skel() {   // с 22.12: вместо скелетонов — «дышащая» птица Рассвета по центру; через 2 с тихая подпись, через 6 с — про медленный интернет
  return `<div class="ldbird" aria-busy="true" aria-label="Загружаю"><i class="bird"></i><div class="slow"><span>Загружаю…</span></div></div>`;
}
function netCard(e) {
  const off = netErr(e);
  return `<div class="card netc">${off ? WIFI.replace('class="wifi"', 'class="wifi off"') : '<div class="netic">⚠️</div>'}
    <b>${off ? 'Нет связи' : 'Не получилось загрузить'}</b>
    <p class="sub">${off ? 'Проверь интернет — и попробуй ещё раз' : esc(e && e.message || 'Что-то пошло не так')}</p>
    <button class="btn soft" data-retry>Повторить</button></div>`;
}
function netBanner() {   // пропал интернет — плашка сверху; вернулся — сама исчезает
  if (netBanner.done) return; netBanner.done = true;
  const b = document.createElement('div'); b.id = 'offline'; b.innerHTML = WIFI + '<span>Нет интернета</span>'; document.body.appendChild(b);
  const set = () => b.classList.toggle('show', !navigator.onLine);
  window.addEventListener('offline', set);
  window.addEventListener('online', () => { set(); toast('Снова онлайн ✨'); });
  set();
}

render.seq = 0;
async function render() {
  frzBar();   // бот на паузе — полоска сверху (14_mgmt.js)
  const tl0 = tabsList(), op = tabsOpen();   // вкладку закрыли (замок или её нет) — на первую доступную
  if (op.length && (isPin(tab) || TAB_ALL.some(x => x[0] === tab)) && !op.some(x => x[0] === tab)) tab = op[0][0];
  const my = ++render.seq;
  // та же вкладка — после перерисовки остаёмся на том же месте экрана (иначе прыгает наверх)
  const keep = tab === render.lastTab && !render.toTop, y = window.scrollY;
  // куда «въезжает» новый экран: правее в панели — справа, левее — слева, профиль — снизу
  const ids = tl0.map(x => x[0]), i0 = ids.indexOf(render.lastTab), i1 = ids.indexOf(tab);
  const dir = keep ? '' : tab === 'profile' || i0 < 0 || i1 < 0 ? 'in-up' : i1 > i0 ? 'in-r' : 'in-l';
  render.lastTab = tab; render.toTop = false;
  if (keep) app.style.minHeight = app.offsetHeight + 'px';
  app.innerHTML = header() + srPill() + `<main id="main"></main>`;
  drawTabbar(tl0); netBanner(); srBind();   // srPill, srBind — строка поиска (18_search.js)
  const mb = document.getElementById('meBtn'); if (mb) mb.onclick = async () => { if (tab === 'profile' || !(await mgAsk())) return; tab = 'profile'; render(); window.scrollTo(0, 0); };
  const main = document.getElementById('main');
  let slow2 = 0;
  const slow = setTimeout(() => {
    if (my !== render.seq) return;
    main.innerHTML = skel();
    slow2 = setTimeout(() => {
      const s = main.querySelector('.slow'); if (!s || my !== render.seq) return; s.classList.add('show');
      slow2 = setTimeout(() => { if (my === render.seq && s.isConnected) s.innerHTML = WIFI + '<span>Медленный интернет — ещё грузится…</span>'; }, 4000);
    }, 2000);
  }, 120);
  let body = '';
  try { body = await views[tab](); } catch (e) { body = netCard(e); }
  clearTimeout(slow); clearTimeout(slow2);
  if (my !== render.seq) return;           // пока грузилось, переключили вкладку
  main.innerHTML = body;
  const rb = main.querySelector('[data-retry]'); if (rb) rb.onclick = () => { try { tg.HapticFeedback.impactOccurred('light'); } catch (er) {} render(); };
  if (dir) { main.classList.add(dir); setTimeout(() => main.classList.remove(dir), 400); stagger(main); }
  (binds[tab] || (() => {}))();
  app.style.minHeight = '';
  if (keep) window.scrollTo(0, y);
}

let tkP = null, cfgP = null, namesP = null;
async function getTk() { if (tkCards) return tkCards; tkP = tkP || call('tk').then(r => tkCards = r.cards).catch(e => { tkP = null; throw e; }); return tkP; }
async function getCfg() { if (cfg) return cfg; cfgP = cfgP || call('config').then(r => cfg = r).catch(e => { cfgP = null; throw e; }); return cfgP; }
async function getNames() { if (names) return names; namesP = namesP || call('names').then(r => names = r.names).catch(e => { namesP = null; throw e; }); return namesP; }
// после первой вкладки — в фоне то, куда чаще всего переходят: техкарты, холодильник (и настройки админу)
function prefetch() {
  setTimeout(() => {
    getTk().catch(() => {});
    if (!fridgeData && !(me.orderer && !me.isAdmin)) call('fridge').then(r => { if (!fridgeData) fridgeData = r; }).catch(() => {});
    if (me.isAdmin) getCfg().catch(() => {});
  }, 800);
}

const views = {
};

const binds = {
};
