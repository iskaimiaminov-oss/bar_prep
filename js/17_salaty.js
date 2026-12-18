// Файл «js/17_salaty.js»: вкладка «🥗 Салаты» — предзаказ салатов (бот: 25_salaty.gs), устроена как штоллены (js/15_shtollen.js)
// Закреплена второй, сразу после «🎄 Штоллен» (TAB_PINS в 02_layout.js). Салаты — из листа «Цены» таблицы салатов (salData.menu), только с ценой за 1 кг.
// С 18.12 фасовка одна — «1 кг»: выбора фасовки нет, в строке «салат → сколько кг». Старая фасовка у старых заказов сохраняется при правке.
// Обязательно: дата, время, имя, телефон, хотя бы один салат целиком, как получит, предоплата; адрес — при доставке; способ и сумма — как у штолленов.
let salData = null, salOpen = false;
let salF = null;   // форма: новый заказ или правка (id)
const salQ = q => String(Math.round(Number(q) * 100) / 100).replace('.', ',');
const salNum = x => Number(String(x == null ? '' : x).replace(',', '.').replace(/\s/g, ''));
const SAL_PACK = '1 кг';
const salItText = it => it.f === SAL_PACK ? it.s + ' ' + salQ(it.q) + ' кг' : it.s + ' ' + it.f + ' × ' + salQ(it.q);
const salItemsText = o => (o.items || []).map(salItText).join(', ');
const salCookQ = c => c.u ? salQ(c.q) + ' ' + c.u : '× ' + salQ(c.q);
function salNew() { return { id: '', name: '', phone: '', date: '', time: '', items: [{ s: '', f: SAL_PACK, q: '1' }], how: '', addr: '', pay: '', pm: '', pa: {}, paid: '', noteO: '', note: '' }; }
function salPrice(s, f) { const m = ((salData && salData.menu) || []).find(x => x.s === s); return m && m.p[f] > 0 ? m.p[f] : 0; }
function salFormSum() { return salF.items.reduce((a, it) => a + salPrice(it.s, it.f) * (salNum(it.q) || 0), 0); }
// строки салатов: салат (с ценой за кг) → сколько кг; «✕» — убрать строку. Фасовка всегда 1 кг
function salItemsHtml() {
  const menu = salData.menu || [], max = salData.max || 5, rows = salF.items;
  const opt = (v, l, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(l)}</option>`;
  return rows.map((it, i) => {
    const kg = s => { const p = salPrice(s, SAL_PACK); return p ? s + ' · ' + shtMoney(p) + ' за кг' : s; };
    const known = !it.s || menu.some(x => x.s === it.s);
    const old = it.s && it.f && it.f !== SAL_PACK ? `<p class="sub" style="grid-column:1 / -1;margin:0">Старый заказ: фасовка «${esc(it.f)}», количество — штук. Поменяешь салат — станет 1 кг</p>` : '';
    return `<div class="sal-it" style="display:grid;grid-template-columns:minmax(0,1fr) 84px${rows.length > 1 ? ' auto' : ''};gap:6px;align-items:end;margin-top:${i ? 10 : 0}px">
      <label style="margin:0;min-width:0">Салат ${rows.length > 1 ? i + 1 : ''}<select data-sas="${i}">${opt('', 'Выбери салат', !it.s)}${known ? '' : opt(it.s, it.s, true)}${menu.map(x => opt(x.s, kg(x.s), x.s === it.s)).join('')}</select></label>
      <label style="margin:0">${it.f && it.f !== SAL_PACK ? 'Сколько' : 'Сколько, кг'}<input data-saq="${i}" inputmode="decimal" value="${esc(it.q)}" placeholder="1"></label>
      ${rows.length > 1 ? `<button class="btn soft" data-sadel="${i}" aria-label="Убрать салат" style="width:auto;min-height:0;padding:10px 12px;color:var(--danger)">✕</button>` : ''}${old}</div>`;
  }).join('') + (rows.length < max ? `<button class="btn soft" id="saMore" style="margin-top:10px">＋ ещё салат</button>` : `<p class="sub" style="margin:8px 0 0">В одном заказе — до ${max} салатов. Остальное внеси вторым заказом</p>`) +
    `<p class="sub" id="saSum" style="margin:8px 0 0">${salFormSum() ? 'Сумма заказа: <b>' + shtMoney(salFormSum()) + '</b>' : ''}</p>`;
}
// «Как оплатили» — как у штолленов, свои data-атрибуты
function salPmHtml() {
  const f = salF, on = shtPms(f.pm), many = on.length > 1;
  const sum = on.reduce((a, k) => a + (toNum(f.pa[k]) || 0), 0);
  return `<label>Как оплатили <span style="font-weight:400;opacity:.7">· можно несколько</span></label>
    <div class="chips">${Object.keys(SHT_PM_B).map(k => `<button class="chip ${on.includes(k) ? 'on' : ''}" data-sam="${k}">${SHT_PM_B[k]}</button>`).join('')}</div>
    ${many ? on.map(k => `<label>${SHT_PM_B[k]} — сколько<input data-saa="${k}" inputmode="numeric" value="${esc(f.pa[k] || '')}" placeholder="50 000"></label>`).join('') +
      (f.pay === 'part' ? `<p class="sub" id="saPaSum" style="margin-top:0">Предоплата всего: <b>${shtMoney(sum)}</b></p>` : '') : ''}`;
}
function salForm() {
  const f = salF, t = shtToday(), chip = (k, v, l) => `<button class="chip ${f[k] === v ? 'on' : ''}" data-sac="${k}" data-v="${v}">${l}</button>`;
  if (!(salData.menu || []).length) return `<p class="sub">Салатов пока нет: в листе «Цены» таблицы салатов нет ни одного салата с ценой. Добавь их в таблицу — и они появятся здесь.</p>`;
  return `<div class="form">
    <div class="two"><label>На какое число<input id="saDate" type="date" min="${t}" value="${esc(f.date)}"></label>
      <label>Во сколько<input id="saTime" type="time" value="${esc(f.time)}"></label></div>
    <label>Имя клиента<input id="saName" value="${esc(f.name)}" placeholder="Анастасия"></label>
    <label>Телефон<input id="saPhone" inputmode="tel" value="${esc(f.phone)}" placeholder="+998 90 123 45 67"></label>
    <div id="saItems">${salItemsHtml()}</div>
    <label>Как получит</label><div class="chips">${chip('how', 'pickup', '🏃 Самовывоз')}${chip('how', 'delivery', '🚗 Доставка')}</div>
    <label id="saAddrL" style="${f.how === 'delivery' ? '' : 'display:none'}">Адрес доставки<input id="saAddr" value="${esc(f.addr)}" placeholder="Улица, дом, квартира, ориентир"></label>
    <label>Предоплата</label><div class="chips">${chip('pay', 'none', 'Нет')}${chip('pay', 'part', 'Частично')}${chip('pay', 'full', 'Полностью')}</div>
    <label id="saPaidL" style="${f.pay === 'part' && shtPms(f.pm).length < 2 ? '' : 'display:none'}">Сколько внесли<input id="saPaid" inputmode="numeric" value="${esc(f.paid)}" placeholder="100 000"></label>
    <div id="saPmL" style="${f.pay && f.pay !== 'none' ? '' : 'display:none'}">${salPmHtml()}</div>
    <label>Комментарий к заказу<textarea id="saNoteO" rows="2" placeholder="Без лука, заправку отдельно…">${esc(f.noteO)}</textarea></label>
    <label>Комментарий<textarea id="saNote" rows="2" placeholder="Позвонить за 30 минут…">${esc(f.note)}</textarea></label>
    <button class="btn" id="saSave">${f.id ? 'Сохранить изменения' : 'Добавить заказ'}</button>
    ${f.id ? '<button class="btn soft" id="saCancelEd">Не менять</button>' : ''}</div>`;
}
// проверка до отправки — те же слова, что у бота (salCheck в 25_salaty.gs); '' — всё на месте
function salCheckForm(f) {
  if (!f.date || !f.time) return 'Укажи дату и время';
  if (!f.name.trim()) return 'Напиши имя клиента';
  if (f.phone.replace(/\D/g, '').length < 7) return 'Впиши телефон клиента';
  let n = 0;
  for (let i = 0; i < f.items.length; i++) {
    const it = f.items[i], qs = String(it.q || '').trim();
    if (!it.s && !qs) continue;
    if (!it.s || !qs) return 'Салат ' + (i + 1) + ': выбери салат и сколько кг';
    if (!(salNum(qs) > 0)) return 'Салат ' + (i + 1) + ': сколько? (больше нуля)';
    n++;
  }
  if (!n) return 'Добавь хотя бы один салат';
  if (f.how !== 'pickup' && f.how !== 'delivery') return 'Как получит: самовывоз или доставка?';
  if (f.how === 'delivery' && !f.addr.trim()) return 'Напиши адрес доставки';
  if (!SHT_PAY_L[f.pay]) return 'Выбери предоплату: нет, частично или полностью';
  const on = f.pay === 'none' ? [] : shtPms(f.pm), many = on.length > 1;
  if (f.pay !== 'none' && !on.length) return 'Как оплатили: наличка, терминал или перевод на карту?';
  const miss = many && on.find(k => !(toNum(f.pa[k]) > 0)); if (miss) return 'Сколько оплатили: ' + SHT_PM_L[miss] + '?';
  if (f.pay === 'part' && !many && !(toNum(f.paid) > 0)) return 'Сколько внесли предоплаты?';
  return '';
}
function salRow(o) {
  const how = o.pay !== 'none' && shtPms(o.pm).length ? ' (' + shtPmText(o) + ')' : '';
  const pay = (o.pay === 'part' ? 'предоплата ' + shtMoney(o.paid) : SHT_PAY_L[o.pay]) + how;
  return `<div class="ev"><div class="bk-when"><div><b>${esc(o.time)}</b></div></div>
    <div class="pname"><b>${esc(o.name)}</b>
      <span style="display:block;margin-top:2px;color:var(--forest)">🥗 ${esc(salItemsText(o))}${o.sum ? ` · <b>${shtMoney(o.sum)}</b>` : ''}</span>
      <span>📞 <a href="tel:${esc(String(o.phone).replace(/[^\d+]/g, ''))}" style="color:inherit">${esc(o.phone)}</a></span>
      <span style="display:block;margin-top:2px">${o.how === 'delivery' ? '🚗 Доставка: ' + esc(o.addr) : '🏃 Самовывоз'} · 💳 ${esc(pay)}</span>
      ${o.noteO ? `<span style="display:block;margin-top:4px;color:var(--forest-2)">📝 ${esc(o.noteO)}</span>` : ''}
      ${o.note ? `<span style="display:block;margin-top:4px;color:var(--forest-2)">💬 ${esc(o.note)}</span>` : ''}
      <span style="display:block;margin-top:4px;font-size:13px">принял(а) ${esc(o.bn)}${o.ub ? ' · изменил(а) ' + esc(o.ub) : ''}</span>
      ${o.can && o.st !== 'x' ? `<div style="display:flex;gap:8px;margin-top:8px"><button class="btn soft" style="padding:8px 14px;width:auto;min-height:0;font-size:14px" data-sed="${esc(o.id)}">✏️ Изменить</button>
        <button class="btn soft" style="padding:8px 14px;width:auto;min-height:0;font-size:14px;color:var(--danger)" data-sax="${esc(o.id)}">Отменить</button></div>` : ''}
    </div></div>`;
}
const salWord = n => n === 1 ? 'заказ' : n > 1 && n < 5 ? 'заказа' : 'заказов';
Object.assign(views, {
  async sal() {
    salData = salData || await call('salList');
    if (!salF) salF = salNew();
    const d = salData;
    const head = card(`<h2>🥗 Салаты на заказ</h2>
      <p class="sub">${d.items.length ? `Всего <b>${d.items.length} ${salWord(d.items.length)}</b>` : 'Заказов пока нет'}. За час до времени заказа бот напишет в группу и отметит тех, кто на смене.</p>
      <button class="btn soft" id="saSheet">📊 Открыть таблицу</button>`);
    const err = d.menuErr ? card(`<p class="sub" style="margin:0;color:var(--danger)">⚠️ ${esc(d.menuErr)}</p>`) : '';
    const form = `<details class="card" id="saBox" ${salOpen || salF.id ? 'open' : ''}><summary><div class="pname"><h2>${salF.id ? '✏️ Изменить заказ' : '＋ Новый заказ'}</h2>
      <p class="sub">${salF.id ? 'Поменяй, что нужно, и сохрани' : 'Клиент заказал салаты — внеси сюда'}</p></div></summary>${salForm()}</details>`;
    const days = d.totals.map(t => {
      const list = d.items.filter(o => o.date === t.date);
      const cook = t.cook.length ? `<div style="background:var(--cream);border-radius:12px;padding:10px 12px;margin:8px 0 4px"><b style="font-size:14px">Готовить</b>
        ${t.cook.map(c => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:14px;margin-top:4px"><span>${esc(c.k)}</span><b>${salCookQ(c)}</b></div>`).join('')}</div>` : '';
      return card(`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 style="margin:0">${esc(shtDay(t.date))}</h2><span class="pill">${t.n} ${salWord(t.n)}</span></div>
        <p class="sub">${t.dl ? `доставка ${t.dl}` : ''}${t.dl && t.pk ? ' · ' : ''}${t.pk ? `самовывоз ${t.pk}` : ''}</p>${cook}${list.map(salRow).join('')}`);
    }).join('');
    const cx = d.cancelled.length ? `<details class="card"><summary><div class="pname"><h2>Отменённые (${d.cancelled.length})</h2></div></summary>
      ${d.cancelled.map(o => `<div class="ev" style="opacity:.6"><div class="pname"><b>${esc(o.name)} · ${esc(shtDay(o.date))} ${esc(o.time)}</b><span>${esc(salItemsText(o))}</span><span>отменил(а) ${esc(o.ub || '')}${o.why ? ' · ' + esc(o.why) : ''}</span></div></div>`).join('')}</details>` : '';
    return head + err + form + days + cx;
  }
});
Object.assign(binds, {
  sal() {
    const g = id => document.getElementById(id);
    const keep = () => {
      if (!g('saName')) return;
      Object.assign(salF, { name: g('saName').value, phone: g('saPhone').value, date: g('saDate').value, time: g('saTime').value, addr: g('saAddr').value, paid: g('saPaid').value, noteO: g('saNoteO').value, note: g('saNote').value });
      document.querySelectorAll('[data-saa]').forEach(i => { salF.pa[i.dataset.saa] = i.value; });
      document.querySelectorAll('[data-saq]').forEach(i => { const it = salF.items[+i.dataset.saq]; if (it) it.q = i.value; });
    };
    // строки салатов перерисовываем на месте — остальная форма не сбрасывается
    const sumView = () => { const s = g('saSum'), x = salFormSum(); if (s) s.innerHTML = x ? 'Сумма заказа: <b>' + shtMoney(x) + '</b>' : ''; };
    const itemsBind = () => {
      document.querySelectorAll('[data-sas]').forEach(el => el.onchange = () => {
        keep(); const it = salF.items[+el.dataset.sas];
        if (it.s !== el.value) { it.s = el.value; it.f = SAL_PACK; }   // фасовка одна — 1 кг
        g('saItems').innerHTML = salItemsHtml(); itemsBind();
      });
      document.querySelectorAll('[data-saq]').forEach(el => el.oninput = () => { salF.items[+el.dataset.saq].q = el.value; sumView(); });
      document.querySelectorAll('[data-sadel]').forEach(b => b.onclick = () => { keep(); salF.items.splice(+b.dataset.sadel, 1); g('saItems').innerHTML = salItemsHtml(); itemsBind(); });
      const more = g('saMore'); if (more) more.onclick = () => { keep(); salF.items.push({ s: '', f: SAL_PACK, q: '1' }); g('saItems').innerHTML = salItemsHtml(); itemsBind(); };
    };
    const pmBind = () => {
      document.querySelectorAll('[data-sam]').forEach(b => b.onclick = () => {
        keep(); const on = shtPms(salF.pm), k = b.dataset.sam;
        salF.pm = (on.includes(k) ? on.filter(x => x !== k) : on.concat(k)).join(',');
        g('saPmL').innerHTML = salPmHtml(); pmBind(); payView();
      });
      document.querySelectorAll('[data-saa]').forEach(i => i.oninput = () => {
        salF.pa[i.dataset.saa] = i.value; const s = g('saPaSum');
        if (s) s.innerHTML = 'Предоплата всего: <b>' + shtMoney(shtPms(salF.pm).reduce((a, k) => a + (toNum(salF.pa[k]) || 0), 0)) + '</b>';
      });
    };
    const payView = () => {
      g('saPaidL').style.display = salF.pay === 'part' && shtPms(salF.pm).length < 2 ? '' : 'none';
      g('saPmL').style.display = salF.pay && salF.pay !== 'none' ? '' : 'none';
    };
    if (g('saItems')) itemsBind();
    if (g('saPmL')) pmBind();
    const box = g('saBox'); if (box) box.addEventListener('toggle', () => { salOpen = box.open; });
    const sb = g('saSheet'); if (sb) sb.onclick = () => { try { tg.openLink(salData.sheet); } catch (e) { window.open(salData.sheet, '_blank'); } };
    document.querySelectorAll('[data-sac]').forEach(b => b.onclick = () => {
      const k = b.dataset.sac; salF[k] = b.dataset.v;
      document.querySelectorAll(`[data-sac="${k}"]`).forEach(x => x.classList.toggle('on', x === b));
      g('saAddrL').style.display = salF.how === 'delivery' ? '' : 'none';
      if (k === 'pay') { keep(); g('saPmL').innerHTML = salPmHtml(); pmBind(); }
      payView();
    });
    const ce = g('saCancelEd'); if (ce) ce.onclick = () => { salF = salNew(); salOpen = false; render(); };
    const save = g('saSave');
    if (save) save.onclick = async () => {
      keep();
      const f = salF, bad = salCheckForm(f);
      if (bad) { haptic('error'); return toast(bad); }
      const on = f.pay === 'none' ? [] : shtPms(f.pm), many = on.length > 1;
      const items = f.items.filter(it => it.s || String(it.q || '').trim()).map(it => ({ s: it.s, f: it.f || SAL_PACK, q: salNum(it.q) }));
      save.disabled = true; save.textContent = 'Сохраняю…';
      try {
        salData = await call(f.id ? 'salEdit' : 'salAdd', Object.assign({}, f, { items: items, pm: on.join(','), pa: many ? Object.fromEntries(on.map(k => [k, toNum(f.pa[k])])) : null }));
        haptic('success'); toast(f.id ? 'Заказ изменён ✏️' : 'Заказ добавлен 🥗'); salF = salNew(); salOpen = false; render();
      } catch (e) { toast(e.message); save.disabled = false; save.textContent = f.id ? 'Сохранить изменения' : 'Добавить заказ'; }
    };
    document.querySelectorAll('[data-sed]').forEach(b => b.onclick = () => {
      const o = salData.items.find(x => x.id === b.dataset.sed); if (!o) return;
      salF = { id: o.id, name: o.name, phone: o.phone, date: o.date, time: o.time, items: (o.items || []).map(it => ({ s: it.s, f: it.f, q: salQ(it.q) })), how: o.how, addr: o.addr || '', pay: o.pay, pm: o.pm || '',
        pa: Object.fromEntries(Object.entries(o.pa || {}).map(e => [e[0], String(e[1])])), paid: o.paid ? String(o.paid) : '', noteO: o.noteO || '', note: o.note || '' };
      if (!salF.items.length) salF.items = [{ s: '', f: SAL_PACK, q: '1' }];
      render().then(() => { const bx = g('saBox'); if (bx) bx.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    });
    document.querySelectorAll('[data-sax]').forEach(b => b.onclick = async () => {
      const o = salData.items.find(x => x.id === b.dataset.sax); if (!o) return;
      if (!(await confirmBox('Отменить заказ ' + o.name + ' (' + salItemsText(o) + ')? Напоминания не будет.'))) return;
      try { salData = await call('salCancel', { id: o.id }); if (salF.id === o.id) salF = salNew(); haptic('success'); toast('Заказ отменён'); render(); } catch (e) { toast(e.message); }
    });
  }
});
