// Файл «js/06_preps.js»: заготовки и техкарты: список, редактор, окошки «сколько/дата/наклейка», варка задним числом
// Открыть техкарту. prep — заготовка из приложения (может не быть), amount — сколько сварить
// plan — сколько сварить по действующему плану (показываем отдельно; рецепт сразу открывается на этот объём)
function openTk(c, prep, amount, plan) {
  closeSheet();
  if (c.err && c.err.length) return openTkErr(c);   // несовместимые единицы — пересчёт не выдаём
  // выход берём из строки «Выход» в техкарте (размер S или первый заполненный)
  const yi = c.yields ? c.yields.findIndex(y => y && y.n > 0) : -1;
  let yU = yi >= 0 ? (c.yields[yi].u || (prep && prep.unit) || '') : '';
  let yieldS = yi >= 0 ? c.yields[yi].n / (yi === 0 ? 1 : ((c.ings.find(i => i.amounts[0] && i.amounts[yi]) || { amounts: [1, 1] }).amounts[yi] / (c.ings.find(i => i.amounts[0] && i.amounts[yi]) || { amounts: [1, 1] }).amounts[0])) : 0;
  // бот приводит выход к мл/г — показываем в единице заготовки (л, кг), если она того же рода
  if (yieldS && prep && prep.unit && conv(1, yU, prep.unit) != null) { yieldS = conv(yieldS, yU, prep.unit); yU = prep.unit; }
  const unitP = yU;
  // «сварить +1,6 л» из вкладки «Сегодня» переводим в единицы выхода
  if (amount != null && amount !== '' && yieldS && prep) { const cv = conv(Number(amount), prep.unit, yU); amount = cv != null ? Math.round(cv * 100) / 100 : (UNIT(prep.unit)[0] === UNIT(yU)[0] ? amount : null); }
  // база для пересчёта — количество в размере S (или первом заполненном)
  const base = c.ings.map(i => { const k = i.amounts.findIndex(x => x != null && x > 0); return k < 0 ? null : { k: k, v: i.amounts[k] / (k === 0 ? 1 : (c.ings.find(j => j.amounts[0] && j.amounts[k]) ? (c.ings.find(j => j.amounts[0] && j.amounts[k]).amounts[k] / c.ings.find(j => j.amounts[0] && j.amounts[k]).amounts[0]) : 1)) }; });
  let mode = yieldS ? 'amount' : 'base', size = 0, amt = amount != null && amount !== '' ? amount : (yieldS || ''), have = {};
  const wrap = document.createElement('div');
  wrap.className = 'sheet-bg'; wrap.id = 'sheet';

  // «сколько есть»: пустое поле — остаток неизвестен; явный 0 у ингредиента — сейчас приготовить нельзя
  const calc = () => {   // → { vals: [...], factor, limit, zero: [k], unknown: [k] }
    if (mode === 'base') return { vals: c.ings.map((i, k) => base[k] ? base[k].v : null), factor: 1 };
    let factor = null, limit = null, zero = [], unknown = [];
    if (mode === 'amount') factor = yieldS && Number(amt) > 0 ? Number(amt) / yieldS : null;
    if (mode === 'have') {
      zero = Object.keys(have).filter(k => base[k] && have[k] === 0).map(Number);
      unknown = c.ings.map((i, k) => k).filter(k => base[k] && have[k] == null);
      if (zero.length) factor = 0;
      else Object.keys(have).forEach(k => { const b = base[k]; if (!b || !(have[k] > 0)) return; const f = have[k] / b.v; if (factor == null || f < factor) { factor = f; limit = +k; } });
    }
    return { vals: c.ings.map((i, k) => factor == null || !base[k] ? null : base[k].v * factor), factor: factor, limit: limit, zero: zero, unknown: unknown };
  };
  const info = r => {
    if (mode === 'have') {
      if (r.zero.length) return '⛔ <b>Сейчас приготовить нельзя</b> — нет: ' + r.zero.map(k => '<b>' + esc(c.ings[k].name) + '</b>').join(', ');
      if (r.factor == null) return 'Впиши, сколько есть хотя бы одного ингредиента';
      const lim = Object.keys(have).length > 1 && r.limit != null ? 'Ограничивает: <b>' + esc(c.ings[r.limit].name) + '</b><br>' : '';
      const res = yieldS ? '≈ <b>' + q(r.factor * yieldS) + ' ' + esc(unitP) + '</b> (' + q(r.factor) + ' × техкарта)' : '≈ ' + q(r.factor) + ' × техкарта';
      if (r.unknown.length) return lim + '⚠️ <b>Предварительно</b>: получится ' + res + ' — если остальных ингредиентов хватит. Остаток неизвестен: ' + r.unknown.map(k => esc(c.ings[k].name)).join(', ');
      return lim + 'Получится ' + res;
    }
    if (mode === 'amount') return r.factor ? '≈ ' + q(r.factor) + ' × техкарта' : 'Впиши, сколько нужно';
    return 'Количество по техкарте';
  };
  const update = (skip) => {
    const r = calc();
    wrap.querySelectorAll('[data-ing]').forEach(inp => {
      const k = +inp.dataset.ing;
      const own = mode === 'have' && have[k] != null;
      inp.closest('.ing').classList.toggle('own', own);
      inp.closest('.ing').classList.toggle('limit', mode === 'have' && r.limit === k && Object.keys(have).length > 1);
      inp.closest('.ing').classList.toggle('zero', mode === 'have' && (r.zero || []).indexOf(k) >= 0);
      if (inp === skip || own) return;
      inp.value = r.vals[k] == null ? '' : q(r.vals[k]).replace(',', '.');
    });
    const el = wrap.querySelector('#tkinfo'); if (el) el.innerHTML = info(r);
    const ai = wrap.querySelector('#amt'); if (ai && mode === 'have' && ai !== skip) ai.value = r.factor != null ? q(r.factor * yieldS).replace(',', '.') : '';
    const reset = wrap.querySelector('#tkreset'); if (reset) reset.style.display = mode === 'have' ? '' : 'none';
  };

  const planHtml = plan != null && plan !== '' && prep ? `<div class="tkplan"><span>📋 По плану</span><b>${esc(fmt(plan))} ${esc(prep.unit || '')}</b></div>` : '';
  const top = planHtml + (yieldS
    ? `<div class="amount"><span>Сколько сварить</span><input id="amt" inputmode="decimal" value="${esc(amt)}"><b>${esc(unitP)}</b></div>`
    : `<div class="amount" style="background:var(--olive-soft);color:var(--forest)"><span>Пересчёт по объёму появится, когда в техкарте будет указан выход</span></div>`);
  const rows = c.ings.map((i, k) => `<div class="ing"><span>${esc(i.name)}</span>
      <label class="field"><input data-ing="${k}" inputmode="decimal" ${base[k] ? '' : 'disabled'}><small>${esc(i.unit)}</small></label></div>`).join('');
  wrap.innerHTML = `<div class="sheet"><div class="grab"></div>
    <h2>${esc(c.title)}</h2>
    <p class="sub" style="margin-top:4px">📦 Выход: ${yieldS ? '<b>' + q(yieldS) + ' ' + esc(unitP) + '</b>' : 'не указан'}${c.shelf ? ' · 🕒 хранится ' + esc(c.shelf) : ''}</p>
    ${top}
    <p class="sub" id="tkinfo" style="margin:0 0 8px"></p>
    <div class="card" style="padding:6px 14px">
      <p class="sub" style="margin:8px 0 4px">💡 Есть ингредиент? Впиши, сколько его, — остальное пересчитается</p>${rows}
      <button class="btn soft" id="tkreset" style="display:none;margin:10px 0 8px;padding:11px">Сбросить</button>
    </div>
    ${c.method ? `<h3>Приготовление</h3><div class="card method">${esc(c.method)}</div>` : ''}
    <button class="btn soft" id="closeSheet">Закрыть</button></div>`;

  wrap.querySelector('#closeSheet').onclick = closeSheet;
  wrap.onclick = e => { if (e.target === wrap) closeSheet(); };
  const amtIn = wrap.querySelector('#amt');
  if (amtIn) amtIn.oninput = () => { mode = 'amount'; have = {}; amt = toNum(amtIn.value); update(amtIn); };
  wrap.querySelectorAll('[data-ing]').forEach(inp => {
    inp.oninput = () => {
      const k = +inp.dataset.ing, v = toNum(inp.value);
      if (mode !== 'have') { mode = 'have'; have = {}; }
      if (v === '' || isNaN(v)) delete have[k]; else have[k] = v;
      if (!Object.keys(have).length) { mode = yieldS ? 'amount' : 'base'; }
      update(inp);
    };
    inp.onfocus = () => { if (!(mode === 'have' && have[+inp.dataset.ing] != null)) inp.select(); };
  });
  wrap.querySelector('#tkreset').onclick = () => { have = {}; mode = yieldS ? 'amount' : 'base'; update(); };
  document.body.appendChild(wrap);
  update();
}

// Техкарта с несовместимыми единицами: показываем, что не так, и количества как в таблице — без пересчёта
function openTkErr(c) {
  const wrap = document.createElement('div'); wrap.className = 'sheet-bg'; wrap.id = 'sheet';
  wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h2>${esc(c.title)}</h2>
    <div class="tkerr">⚠️ <b>Ошибка в техкарте — пересчёт выключен</b><br>${c.err.map(esc).join('<br>')}<br><span style="color:var(--forest)">Исправь единицы в таблице техкарт (например, везде «мл» или везде «л»), потом «🔄 Обновить из таблицы».</span></div>
    <div class="card" style="padding:6px 14px">${c.ings.map(i => `<div class="hrow"><span>${esc(i.name)}</span><b>${i.raw ? esc(i.raw.filter(Boolean).join(' / ')) : (i.amounts || []).filter(x => x != null).map(x => esc(fmt(x)) + ' ' + esc(i.unit)).join(' / ')}</b></div>`).join('')}</div>
    ${c.method ? `<h3>Приготовление</h3><div class="card method">${esc(c.method)}</div>` : ''}
    <button class="btn soft" id="closeSheet">Закрыть</button></div>`;
  wrap.querySelector('#closeSheet').onclick = closeSheet;
  wrap.onclick = e => { if (e.target === wrap) closeSheet(); };
  document.body.appendChild(wrap);
}
async function openTkForPrep(pid, amount, plan) {
  const p = me.preps.find(x => x.id === pid);
  if (!p || !p.tk) return toast('Для этой заготовки техкарта не привязана');
  try { const c = tkOf(await getTk(), p.tk); if (!c) return toast('Техкарта не найдена в таблице — админ выберет её в «Заготовках»'); openTk(c, p, amount, plan); }
  catch (e) { toast(e.message); }
}

// ---- черновик закрытия (переживает закрытие приложения) ----

// Окошко «сколько?» снизу экрана. Возвращает число или null, если закрыли
function askDate(title, sub, max, okText) {
  return new Promise(res => {
    closeSheet();
    const wrap = document.createElement('div'); wrap.className = 'sheet-bg'; wrap.id = 'sheet';
    wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h2>${esc(title)}</h2>${sub ? `<p class="sub" style="margin-top:4px">${sub}</p>` : ''}
      <div class="form"><label>Дата на наклейке<input id="askd" type="date" max="${esc(max)}"></label></div>
      <button class="btn" id="askOk">${esc(okText || 'Готово')}</button><button class="btn soft" id="askNo">Отмена</button></div>`;
    document.body.appendChild(wrap);
    const done = v => { closeSheet(); res(v); };
    const inp = wrap.querySelector('#askd');
    wrap.querySelector('#askNo').onclick = () => done(null);
    wrap.onclick = e => { if (e.target === wrap) done(null); };
    wrap.querySelector('#askOk').onclick = () => { if (!inp.value) { toast('Выбери дату с наклейки'); return; } if (inp.value > max) { toast('Дата не может быть из будущего'); return; } done(inp.value); };
  });
}
// Текст наклейки (с 26.11): действие (Сварено / Заморожено / Разморожено), дата, время — если известно, № партии и срок — из сохранённых данных
function labelTxt(x) {
  const d = ts => new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }), t = ts => new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const act = x.state === 'f' ? 'Заморожено' : x.thaw ? 'Разморожено' : 'Сварено';
  return `${act}: ${esc(d(x.made))}${x.late ? '' : ' в ' + esc(t(x.made))} · партия № ${esc(String(x.id).toUpperCase())}${x.exp ? ' · годна до ' + esc(d(x.exp)) : ' · срок не указан'}`;
}
// Только что сварили / разморозили / убрали в морозилку: что написать на наклейке и кнопка «Промаркировал(а)»
function askLabel(list) {
  if (!list || !list.length) return Promise.resolve();
  const dd = ts => new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
  return new Promise(res => {
    closeSheet();
    const wrap = document.createElement('div'); wrap.className = 'sheet-bg'; wrap.id = 'sheet';
    wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h2>🏷 Промаркируй заготовку</h2><p class="sub" style="margin-top:4px">Напиши на наклейке и приклей на тару:</p>
      ${list.map(x => `<div class="batch"><div class="pname"><b>${esc(x.name)}${x.state === 'f' ? ' ❄️' : ''}</b><span>${labelTxt(x)}</span></div></div>`).join('')}
      <button class="btn" id="lbOk">✅ Промаркировал(а)</button><button class="btn soft" id="lbNo">Позже</button></div>`;
    document.body.appendChild(wrap);
    const done = () => { closeSheet(); res(); };
    wrap.querySelector('#lbNo').onclick = () => { toast('Через 30 минут бот напомнит 🏷'); done(); };
    wrap.onclick = e => { if (e.target === wrap) done(); };
    wrap.querySelector('#lbOk').onclick = async () => {
      try { await call('batchMark', { ids: list.map(x => x.id) }); fridgeData = null; haptic('success'); toast('Промаркировано 🏷'); } catch (e) { toast(e.message); }
      done(); if (tab === 'fridge') render();
    };
  });
}
// На закрытии посчитали больше, чем в партиях: спрашиваем дату с наклейки и заводим партию. «Отмена» — пропустить заготовку
async function askExtras(list) {
  const today = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
  for (const x of list || []) {
    if (x.back && await confirmBox(`${x.name}: посчитали больше, чем в партиях. Бот списал партию от ${new Date(x.back.made).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}, а она, похоже, на месте. Вернуть её?`)) {
      try { await call('batchReturn', { id: x.back.id }); fridgeData = null; toast('Партия возвращена ↩️'); } catch (e) { toast(e.message); }
      continue;
    }
    const date = await askDate('🏷 ' + x.name + ': лишние ' + fmt(x.q) + ' ' + x.unit, 'Посчитали больше, чем отмечено в партиях. Какая дата на наклейке?', today, 'Завести партию');
    if (!date) continue;
    try { await call('batchExtra', { pid: x.pid, date }); fridgeData = null; toast('Партия заведена ✅'); }
    catch (e) { toast(e.message); }
  }
}
function askQty(title, sub, def, unit, okText) {
  return new Promise(res => {
    closeSheet();
    const wrap = document.createElement('div'); wrap.className = 'sheet-bg'; wrap.id = 'sheet';
    wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h2>${esc(title)}</h2>${sub ? `<p class="sub" style="margin-top:4px">${sub}</p>` : ''}
      <div class="amount"><span>Количество</span><input id="askq" inputmode="decimal" value="${esc(def != null && def !== '' ? fmt(def) : '')}" placeholder="0"><b>${esc(unit || '')}</b></div>
      <button class="btn" id="askOk">${esc(okText || 'Готово')}</button><button class="btn soft" id="askNo">Отмена</button></div>`;
    document.body.appendChild(wrap);
    const done = v => { closeSheet(); res(v); };
    const inp = wrap.querySelector('#askq');
    setTimeout(() => { inp.focus(); inp.select(); }, 60);
    wrap.querySelector('#askNo').onclick = () => done(null);
    wrap.onclick = e => { if (e.target === wrap) done(null); };
    wrap.querySelector('#askOk').onclick = async () => { const v = toNum(inp.value); if (v === '' || !(v > 0)) { toast('Впиши количество'); inp.focus(); return; } const it = { v, unit, inp }; if (!(await fixBig([it]))) return; done(it.v); };
  });
}
// Забыли отметить варку: заготовка, любой прошлый день (до года назад), выход. Партия получит дату варки, срок — от неё
function askLate() {
  const n = 2, today = (me.today && me.today.date) || new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
  const dAdd = (d, k) => new Date(new Date(d + 'T12:00:00Z').getTime() + k * 864e5).toISOString().slice(0, 10);
  const days = []; for (let i = 1; i <= n; i++) days.push(new Date(new Date(today + 'T12:00:00Z').getTime() - i * 864e5).toISOString().slice(0, 10));
  const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const lbl = (d, i) => (i === 0 ? 'Вчера' : i === 1 ? 'Позавчера' : WD[new Date(d + 'T12:00:00Z').getUTCDay()]) + ', ' + d.slice(8, 10) + '.' + d.slice(5, 7);
  let day = days[0];
  closeSheet();
  const wrap = document.createElement('div'); wrap.className = 'sheet-bg'; wrap.id = 'sheet';
  wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h2>📅 Варка задним числом</h2>
    <p class="sub" style="margin-top:4px">Забыл(а) отметить, что сварил(а)? Выбери заготовку, день и сколько вышло. Срок годности посчитается от этого дня. Можно за любой прошлый день</p>
    <label class="sub" style="display:block;margin-top:10px">Что сварил(а)<select id="lp" style="margin-top:6px"><option value="">— выбери заготовку —</option>${me.preps.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>
    <p class="sub" style="margin:12px 0 0">Когда сварил(а)</p><div class="seg" id="ld">${days.map((d, i) => `<button data-d="${d}" class="${i === 0 ? 'on st0' : ''}">${esc(lbl(d, i))}</button>`).join('')}<button data-d="pick">Другой день</button></div>
    <label class="sub" id="ldw" style="display:none;margin-top:8px">Дата варки<input type="date" id="ldi" max="${dAdd(today, -1)}" min="${dAdd(today, -365)}" value="${dAdd(today, -3)}" style="margin-top:6px;max-width:100%;box-sizing:border-box"></label>
    <p class="sub" id="lwarn" style="display:none;margin-top:8px;color:var(--warm)"></p>
    <div class="amount"><span>Итоговый выход</span><input id="lq" inputmode="decimal" placeholder="0"><b id="lu"></b></div>
    <div class="amount" id="lfw" style="display:none"><span>❄️ Из них в морозилку</span><input id="lf" inputmode="decimal" placeholder="0"><b id="lu2"></b></div>
    <button class="btn" id="lOk">✅ Внести</button><button class="btn soft" id="lNo">Отмена</button></div>`;
  document.body.appendChild(wrap);
  const $ = q => wrap.querySelector(q), prep = () => me.preps.find(p => p.id === $('#lp').value);
  // срок уже вышел (если срок задан у заготовки) — предупреждаем: в журнал внесём, в холодильник не положим
  const warn = () => { const p = prep(), sd = p && Number(p.shelf) > 0 ? Number(p.shelf) : 0, w = $('#lwarn');
    const gone = sd && dAdd(day, sd) <= today; w.style.display = gone ? '' : 'none';
    if (gone) w.textContent = '⚠️ Срок годности (' + sd + ' дн.) уже вышел — варку запишу в журнал и отчёты, но в холодильник не положу'; };
  $('#ldi').onchange = () => { if ($('#ldi').value && $('#ldi').value < today) day = $('#ldi').value; warn(); };
  $('#lp').onchange = () => { warn(); const p = prep(); $('#lu').textContent = $('#lu2').textContent = p ? p.unit || '' : ''; $('#lfw').style.display = p && p.frz ? '' : 'none'; if (p) setTimeout(() => $('#lq').focus(), 60); };
  wrap.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const pk = b.dataset.d === 'pick'; $('#ldw').style.display = pk ? '' : 'none'; day = pk ? ($('#ldi').value || dAdd(today, -3)) : b.dataset.d; wrap.querySelectorAll('[data-d]').forEach(x => x.className = x === b ? 'on st0' : ''); warn(); });
  $('#lNo').onclick = () => closeSheet();
  wrap.onclick = e => { if (e.target === wrap) closeSheet(); };
  $('#lOk').onclick = async () => {
    const p = prep(); if (!p) { toast('Выбери заготовку'); return; }
    if (!day || day >= today) { toast('Выбери прошлый день'); return; }
    const it = { v: toNum($('#lq').value), unit: p.unit, inp: $('#lq') };
    if (it.v === '' || !(it.v > 0)) { toast('Впиши итоговый выход'); $('#lq').focus(); return; }
    const fv = p.frz ? toNum($('#lf').value) : '', ft = { v: fv === '' ? 0 : fv, unit: p.unit, inp: fv === '' ? null : $('#lf') };
    if (!(await fixBig([it, ft]))) return;
    if (isNaN(ft.v) || ft.v < 0 || ft.v > it.v) { toast('В морозилку — не больше, чем сварено'); return; }
    const b = $('#lOk'); b.disabled = true; b.textContent = 'Вношу…';
    try { const r = await call('madeLate', { pid: p.id, day, q: it.v, f: ft.v, _back: ['me', 'fridge'] }); closeSheet(); fridgeData = r._fridge || null; haptic('success'); toast(r && r.expired ? 'Внесено за ' + day.slice(8, 10) + '.' + day.slice(5, 7) + ' — срок уже вышел, в холодильник не кладу' : 'Внесено за ' + day.slice(8, 10) + '.' + day.slice(5, 7) + ' ✅'); me = r._me || await call('me'); render(); askLabel(r && r.label); }
    catch (e) { toast(e.message); b.disabled = false; b.textContent = '✅ Внести'; }
  };
}


// Срок хранения из техкарты в днях («7 суток» → 7) — подсказка в редакторе заготовок
function tkShelf(cards, tk) { const c = tkOf(cards, tk), m = c && String(c.shelf || '').match(/(\d+)\s*(сут|дн|день|дней)/i); return m ? m[1] : ''; }

function needRow(i) {
  return `<div class="need"><div class="dot">${esc(String(i.name).trim()[0] || '•').toUpperCase()}</div>
    <div class="pname"><b>${esc(i.name)}</b><span>${i.frz ? '❄️ в морозилке ' + fmt(i.frozen) + ' ' + esc(i.unit) + ' · держим минимум ' + fmt(i.norm) : `осталось ${i.left > 0 ? fmt(i.left) + ' ' + esc(i.unit) + ' — почти пусто' : fmt(i.have) + ' ' + esc(i.unit)} · норма ${fmt(i.norm)}${i.res ? ' с запасом' : ''}`}</span></div>
    <div class="pill">+${fmt(i.need)} ${esc(i.unit)}</div></div>`;
}



Object.assign(views, {
  async tk() {
    const all = await getTk();
    const cards = all.filter(c => !c.hidden), hidden = all.filter(c => c.hidden);
    if (!all.length) return empty('📖', 'Техкарт не найдено', 'Бот читает лист «Заготовки» в таблице техкарт.');
    const row = (c, isHidden) => `<div class="tkrow" ${isHidden ? '' : `data-card="${esc(c.id)}"`} style="${isHidden ? 'opacity:.6;cursor:default' : ''}">
      <div style="width:40px;height:40px;border-radius:50%;background:var(--olive);color:var(--cream);display:grid;place-items:center;font-weight:600;flex:0 0 auto">${esc(c.title[0] || '•').toUpperCase()}</div>
      <div class="pname"><b>${esc(c.title)}${c.err ? ' <span class="tag-late">⚠️ единицы</span>' : ''}</b><span>${c.yields && c.yields.find(y => y && y.n) ? 'выход ' + q(c.yields.find(y => y && y.n).n) + ' ' + esc(c.yields.find(y => y && y.n).u) : 'выход не указан'}${c.shelf ? ' · хранится ' + esc(c.shelf) : ''}</span></div>
      ${me.isAdmin ? `<button class="tkbtn" data-hide="${esc(c.id)}" data-val="${isHidden ? 0 : 1}">${isHidden ? 'Вернуть' : 'Убрать'}</button>` : `<span style="color:var(--muted);font-size:20px">›</span>`}</div>`;
    let out = card(`<h2>Техкарты заготовок</h2><p class="sub">Нажми, чтобы открыть рецепт и пересчитать количество${me.isAdmin ? '. «Убрать» — скрыть у команды, таблица не меняется' : ''}</p>` +
      (me.isAdmin ? `<button class="btn soft" id="tkRefresh" style="margin:0 0 6px;padding:11px">🔄 Обновить из таблицы</button>` : '') +
      (cards.length ? cards.map(c => row(c, false)).join('') : '<p class="sub">Все техкарты скрыты</p>'));
    if (me.isAdmin && hidden.length) out += card(`<h2>Убранные</h2><p class="sub">Команда их не видит</p>` + hidden.map(c => row(c, true)).join(''));
    return out;
  },

});

// «Заготовки» (с 26.11): поиск и фильтры, единица из списка, минимум ≤ норма, предпросмотр на дату, архив вместо удаления.
// Чек-лист закрытия переехал в «Управление» → «🌙 Закрытие»
const PREP_UNITS = ['л', 'мл', 'кг', 'г', 'шт', 'порц'];
let prQ = '', prF = '', prPv = {};   // поиск, фильтр (notk | noshelf | arch), предпросмотр по заготовке { date, have, t }
const unitCompat = (a, b) => { const x = UNIT(a), y = UNIT(b); return x[0] === y[0] && /^(v|m)$/.test(x[0]) ? x[1] / y[1] : null; };
Object.assign(views, {
  async preps() {
    await getCfg();
    let cards = [];
    try { cards = await getTk(); } catch (e) {}
    const stem = w => norm2(w).slice(0, 4);
    const guess = name => { const ws = norm2(name).split(' ').filter(w => w.length > 3).map(stem); const c = cards.filter(c => !c.hidden).find(c => norm2(c.title).split(' ').some(w => ws.indexOf(stem(w)) >= 0)); return c ? c.id : ''; };
    cfg.preps.forEach(p => { if (p.tk == null || p.tk === undefined) p.tk = guess(p.name); if (p._u0 == null) p._u0 = p.unit || ''; });
    const noTk = p => !p.tk || !tkOf(cards, p.tk), noShelf = p => !(Number(p.shelf) > 0) && !tkShelf(cards, p.tk);
    const match = p => (!prQ || norm2(p.name).indexOf(norm2(prQ)) >= 0) && (prF === 'arch' ? p.arch : !p.arch) && (prF !== 'notk' || noTk(p)) && (prF !== 'noshelf' || noShelf(p));
    const cnt = { notk: cfg.preps.filter(p => !p.arch && noTk(p)).length, noshelf: cfg.preps.filter(p => !p.arch && noShelf(p)).length, arch: cfg.preps.filter(p => p.arch).length };
    const today = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
    const rows = cfg.preps.map((p, i) => !match(p) ? '' : p.arch ? `
      <div class="edit" data-i="${i}" style="opacity:.75"><div class="top"><b style="flex:1">${esc(p.name)}</b><span class="tag-chk">архив · ${esc(p.unit || '')}</span><button class="tkbtn" data-unarch="${i}">↩️ Вернуть</button></div>
        <p class="sub" style="margin:4px 0 0">Не попадает в план, заказы и закрытие (если нет партий). В истории и у партий — с этим названием</p></div>` : `
      <div class="edit" data-i="${i}">
        <div class="top"><input data-f="name" value="${esc(p.name)}" placeholder="Название, например «Сироп ваниль»"><button class="tkbtn" data-arch="${i}" title="В архив">🗄 В архив</button></div>
        <div class="grid3">
          <label>Единица<select data-f="unit">${PREP_UNITS.concat(p.unit && PREP_UNITS.indexOf(p.unit) < 0 ? [p.unit] : []).map(u => `<option ${u === p.unit ? 'selected' : ''}>${esc(u)}</option>`).join('')}${p.unit ? '' : '<option value="" selected>—</option>'}</select></label>
          <label>Минимум<input data-f="min" inputmode="decimal" value="${esc(p.min)}" placeholder="0"></label>
          <label>Норма<input data-f="norm" inputmode="decimal" value="${esc(p.norm)}" placeholder="0"></label>
        </div>
        ${Number(String(p.norm).replace(',', '.')) > 0 && Number(String(p.min).replace(',', '.')) > Number(String(p.norm).replace(',', '.')) ? '<div class="tkerr" style="margin:6px 0 0">⚠️ Минимум больше нормы — так сохранить нельзя</div>' : ''}
        ${p._u0 && p.unit !== p._u0 ? `<div class="pvbox">⚠️ Единица меняется «${esc(p._u0)}» → «${esc(p.unit)}». ${unitCompat(p._u0, p.unit) != null ? 'При сохранении бот пересчитает остатки, партии и историю, числа выше уже пересчитаны' : 'Это другая мера — бот не даст сохранить, пока у заготовки есть остаток'}</div>` : ''}
        <details class="nd" ${p.nd && Object.keys(p.nd).filter(w => p.nd[w] !== '' && p.nd[w] != null).length ? 'open' : ''}><summary>Норма по дням${p.nd && Object.keys(p.nd).filter(w => p.nd[w] !== '' && p.nd[w] != null).length ? ' · ' + Object.keys(p.nd).filter(w => p.nd[w] !== '' && p.nd[w] != null).map(w => ND_WD[w] + ' ' + p.nd[w]).join(', ') : ''}</summary>
          <p class="sub" style="margin:4px 0 0">Пусто — обычная норма. День — это день, когда варят.</p>
          <div class="grid3 nd7">${[1, 2, 3, 4, 5, 6, 7].map(w => `<label>${ND_WD[w]}<input data-nd="${w}" inputmode="decimal" value="${esc(p.nd && p.nd[w] != null ? p.nd[w] : '')}" placeholder="${esc(p.norm || '')}"></label>`).join('')}</div>
        </details>
        <div class="grid3" style="grid-template-columns:1fr">
          ${(() => { const is = (cfg.tkIssues || []).find(x => x.pid === p.id && p.tk === x.tk0); return is ? `<div class="tkerr" style="margin:0 0 6px">⚠️ Техкарта «${esc(is.was)}» не найдена в таблице — её удалили или переименовали вместе с составом. Выбери нужную вручную и сохрани</div>` : ''; })()}
          <label>Техкарта<select data-f="tk"><option value="">— нет —</option>${(() => { const cur = tkOf(cards, p.tk), lost = p.tk && !cur && cards.length ? `<option value="${esc(p.tk)}" selected>⚠️ не найдена — выбери</option>` : ''; return lost + cards.filter(c => !c.hidden || c === cur).map(c => `<option value="${esc(c.id)}" ${c === cur ? 'selected' : ''}>${esc(c.title)}${c.err ? ' ⚠️' : ''}</option>`).join(''); })()}</select></label>
        </div>
        <div class="grid3" style="grid-template-columns:1fr 1fr">
          <label>${p.frz ? 'Хранится после разморозки, дней' : 'Срок хранения, дней'}<input data-f="shelf" inputmode="numeric" value="${esc(p.shelf || '')}" placeholder="${esc(tkShelf(cards, p.tk) || '—')}"></label>
          ${p.frz ? `<label>В морозилке, дней<input data-f="frzDays" inputmode="numeric" value="${esc(p.frzDays || '')}" placeholder="30"></label>` : '<span></span>'}
        </div>
        ${p.frz ? `<div class="grid3" style="grid-template-columns:1fr"><label>Держать в морозилке минимум (${esc(p.unit || 'ед.')}) — меньше, и бот пишет «сварить»<input data-f="frzMin" inputmode="decimal" value="${esc(p.frzMin ? String(p.frzMin).replace('.', ',') : '')}" placeholder="${/^(мл|ml|г|гр|g)/i.test(p.unit || '') ? '1000' : '1'}"></label></div>` : ''}
        <label class="switch"><input type="checkbox" data-f="frz" ${p.frz ? 'checked' : ''}> ❄️ Замораживаем (часть кладут в морозилку)</label>
        <details class="nd" ${prPv[p.id] ? 'open' : ''}><summary>🔮 Проверить: сколько бот предложит сварить</summary>
          <div class="grid3" style="grid-template-columns:1fr 1fr;margin-top:6px"><label>Дата<input type="date" data-pvd="${i}" value="${esc((prPv[p.id] || {}).date || today)}"></label>
            <label>${p.frz ? 'В морозилке' : 'Остаток'} (${esc(p.unit || '')})<input data-pvh="${i}" inputmode="decimal" value="${esc((prPv[p.id] || {}).have || '')}" placeholder="0"></label></div>
          <button class="btn soft" data-pv="${i}" style="padding:10px;margin-top:6px">Посчитать</button>${(prPv[p.id] || {}).t ? `<div class="pvbox">${esc(prPv[p.id].t)}</div>` : ''}
        </details>
      </div>`).join('');
    const lowSw = card(`<label class="switch" style="margin:0"><input type="checkbox" id="lowOn" ${cfg.lowOn !== false ? 'checked' : ''}> Почти пусто — меньше 0,15 кг/л (150 г/мл, но не больше 15% нормы): считать как пусто, варить с нуля и в 14:20 убрать остатки</label>`);
    const flt = `<div class="flt"><input id="prQ" type="search" placeholder="🔎 Найти заготовку" value="${esc(prQ)}"></div>
      <div class="chips" style="margin-bottom:10px">${[['', 'Все'], ['notk', 'Без техкарты · ' + cnt.notk], ['noshelf', 'Без срока · ' + cnt.noshelf], ['arch', 'Архив · ' + cnt.arch]].map(([k, l]) => `<button class="chip ${prF === k ? 'on' : ''}" data-prf="${k}">${esc(l)}</button>`).join('')}</div>`;
    return lowSw + card(`<h2>Список заготовок</h2><p class="sub">Минимум — ниже этого нужно варить. Норма — до скольки варить (минимум не больше нормы). «Без срока» — нет срока ни в карточке, ни в техкарте. Удалять нельзя — только в архив: в истории и у партий название останется. Чек-лист закрытия — в «Управлении» → «🌙 Закрытие»</p>
      ${flt}${rows.trim() || emptyMini('Ничего не нашлось')}${prF === 'arch' ? '' : '<button class="btn soft" id="add">+ Добавить заготовку</button>'}`) +
      `<div class="dock"><button class="btn" id="save">Сохранить заготовки</button></div>`;
  },
});

Object.assign(binds, {
  preps() {
    const collect = () => document.querySelectorAll('.edit[data-i]').forEach(row => {
      const p = cfg.preps[row.dataset.i];
      row.querySelectorAll('input[data-f],select[data-f],input[data-nd]').forEach(inp => {
        if (inp.dataset.nd) { p.nd = p.nd || {}; p.nd[inp.dataset.nd] = inp.value; return; }
        p[inp.dataset.f] = inp.type === 'checkbox' ? inp.checked : inp.value;
      });
    });
    const keepY = () => { const y = window.scrollY; render().then(() => window.scrollTo(0, y)); };
    document.querySelectorAll('.edit input[data-f="frz"]').forEach(cb => cb.onchange = () => { collect(); keepY(); });
    document.querySelectorAll('.edit input[data-f="min"], .edit input[data-f="norm"]').forEach(i => i.onchange = () => { collect(); keepY(); });
    // единица: л↔мл, кг↔г — числа пересчитываем сразу (бот при сохранении пересчитает остатки и историю)
    document.querySelectorAll('.edit select[data-f="unit"]').forEach(sel => sel.onchange = () => {
      const p = cfg.preps[sel.closest('.edit').dataset.i], from = p.unit; collect();
      const k = unitCompat(from, p.unit);
      if (k != null && k !== 1) { const sc = v => { const n = toNum(v); return n === '' || isNaN(n) ? v : fmt(Math.round(n * k * 1000) / 1000); }; ['min', 'norm', 'frzMin'].forEach(f => { if (p[f] !== '' && p[f] != null) p[f] = sc(p[f]); }); if (p.nd) Object.keys(p.nd).forEach(w => p.nd[w] = sc(p.nd[w])); toast('Минимум и норма пересчитаны в ' + p.unit); }
      keepY();
    });
    const q = document.getElementById('prQ'); if (q) q.oninput = () => { collect(); prQ = q.value; clearTimeout(q._t); q._t = setTimeout(() => render().then(() => { const n = document.getElementById('prQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }), 250); };
    document.querySelectorAll('[data-prf]').forEach(b => b.onclick = () => { collect(); prF = b.dataset.prf; render(); });
    const add = document.getElementById('add'); if (add) add.onclick = () => {
      collect(); prF = ''; prQ = ''; cfg.preps.push({ name: '', unit: 'л', min: '', norm: '', tk: '', yield: '', _u0: '' }); render();
      setTimeout(() => { const l = document.querySelectorAll('.edit input[data-f="name"]'); if (l.length) { l[l.length - 1].focus(); l[l.length - 1].scrollIntoView({ block: 'center' }); } }, 50);
    };
    document.querySelectorAll('[data-arch]').forEach(b => b.onclick = async () => { collect(); const p = cfg.preps[+b.dataset.arch];
      if (!(await confirmBox(`«${p.name}» — в архив? Пропадёт из плана, заказов и закрытия. В истории и у партий название останется. Вернуть можно в фильтре «Архив». Не забудь «Сохранить»`))) return;
      p.arch = 1; p.archAt = Date.now(); keepY(); });
    document.querySelectorAll('[data-unarch]').forEach(b => b.onclick = () => { collect(); const p = cfg.preps[+b.dataset.unarch]; delete p.arch; delete p.archAt; toast('Вернули — не забудь «Сохранить»'); keepY(); });
    document.querySelectorAll('[data-pv]').forEach(b => b.onclick = async () => {
      collect(); const i = +b.dataset.pv, p = cfg.preps[i], date = document.querySelector(`[data-pvd="${i}"]`).value, have = document.querySelector(`[data-pvh="${i}"]`).value;
      const pid = p.id || ('new' + i); prPv[pid] = { date, have, t: '' };
      b.disabled = true; b.textContent = 'Считаю…';
      try { const r = await call('prepPreview', { p: Object.assign({}, p, { id: pid }), date, have }); prPv[pid].t = r.t; } catch (e) { prPv[pid].t = '⚠️ ' + e.message; }
      keepY();
    });
    const lo = document.getElementById('lowOn');
    if (lo) lo.onchange = async () => { const on = lo.checked; lo.disabled = true; try { const r = await call('setLowOn', { on }); cfg.lowOn = r.lowOn; toast(r.lowOn ? '«Почти пусто» включено ✅' : '«Почти пусто» выключено'); haptic('success'); } catch (e) { toast(e.message); lo.checked = !on; } lo.disabled = false; };
    document.getElementById('save').onclick = async e => {
      collect();
      const bad = cfg.preps.find(p => !p.arch && String(p.name || '').trim() && Number(String(p.norm).replace(',', '.')) > 0 && Number(String(p.min).replace(',', '.')) > Number(String(p.norm).replace(',', '.')));
      if (bad) { toast(bad.name + ': минимум больше нормы'); haptic('error'); return; }
      e.target.disabled = true;
      try { const r = await call('savePreps', { preps: cfg.preps.map(p => { const o = Object.assign({}, p); delete o._u0; return o; }) }); cfg.preps = r.preps; me = await call('me'); toast('Сохранено ✅'); haptic('success'); render(); }
      catch (err) { toast(err.message); e.target.disabled = false; }
    };
  },
});

Object.assign(binds, {
  tk() {
    const rf = document.getElementById('tkRefresh');
    if (rf) rf.onclick = async () => {
      rf.disabled = true; rf.textContent = 'Читаю таблицу…';
      try { tkCards = (await call('tk', { refresh: true })).cards; tkP = null; toast('Техкарты обновлены ✅'); render(); }
      catch (e) { toast(e.message); rf.disabled = false; rf.textContent = '🔄 Обновить из таблицы'; }
    };
    document.querySelectorAll('[data-hide]').forEach(b => b.onclick = async e => {
      e.stopPropagation();
      const hide = b.dataset.val === '1', c = tkCards.find(x => x.id === b.dataset.hide);
      if (hide && !(await confirmBox(`Убрать «${c ? c.title : ''}» из приложения? В таблице техкарта останется.`))) return;
      b.disabled = true;
      try { await call('tkHide', { id: b.dataset.hide, hidden: hide }); if (c) c.hidden = hide; haptic('success'); render(); }
      catch (err) { toast(err.message); b.disabled = false; }
    });
    document.querySelectorAll('[data-card]').forEach(el => el.onclick = () => {
      const c = tkCards.find(x => x.id === el.dataset.card); if (!c) return;
      const p = me.preps.find(x => x.tk && (x.tk === c.id || x.tk === c.key));
      openTk(c, p, null);
    });
  }
});
