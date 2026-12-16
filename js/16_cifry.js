// Файл «js/16_cifry.js»: вкладка «📈 Цифры» — отчёты из iiko (бот: 22_iiko.gs → мост iiko-bridge)
// Две точки — «Рассвет» и «Яндекс» (у каждой своя касса в iiko), отчёты строго раздельно, переключатель сверху.
// Пока один отчёт — «Продажи»: день / неделя / месяц, выручка (под ней раскрывашка «Откуда оплаты» — каждый тип оплаты iiko), чеки, средний чек с % к прошлому периоду, хиты по группам.
// «День» — лента дней как в «На смене» (сегодня и 7 дней назад, стрелки, свайп), по умолчанию вчера; неделя и месяц — последние.
// Ответ бота cifrySales: {off} — iiko не подключена; {net} — мост не ответил; иначе данные (формат — в 22_iiko.gs, ikSales)
let cifRep = 'sales', cifKind = 'day', cifPt = 'rassvet', cifDay = null;
const CIF_BACK = 7;   // лента «День»: сегодня и 7 дней назад, дальше не листается
const cifToday = () => (me.today && me.today.date) || new Date().toISOString().slice(0, 10);
const cifMem = {};   // «точка:период[:день]» → { at, d }: переключил туда-обратно — без повторного запроса 5 минут
const cifKey = () => cifPt + ':' + cifKind + (cifKind === 'day' ? ':' + cifDay : '');
const CIF_PTS = [['rassvet', 'Рассвет'], ['yandex', 'Яндекс']];
const CIF_KINDS = [['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц']];
let cifPayOpen = false;   // «Откуда оплаты» раскрыто — помним, пока открыто приложение
const cifPct = p => {   // доля 0.065 → «▲ 6,5%», null — сравнения нет
  if (typeof p !== 'number' || !isFinite(p)) return '';
  const v = Math.round(Math.abs(p) * 1000) / 10, s = String(v).replace('.', ',');
  return `<span class="cfpct ${p > 0.0005 ? 'up' : p < -0.0005 ? 'down' : ''}">${p > 0.0005 ? '▲' : p < -0.0005 ? '▼' : '='} ${s}%</span>`;
};
const cifShare = x => Math.round((Number(x) || 0) * 100) + '%';
const cifChk = n => { const m = n % 10, h = n % 100; return h > 10 && h < 20 ? 'чеков' : m === 1 ? 'чек' : m > 1 && m < 5 ? 'чека' : 'чеков'; };
const cifShare1 = x => {   // доля с десятыми, когда меньше 10%: 0,1% / 4,0% / 41%
  const v = (Number(x) || 0) * 100;
  return v > 0 && v < 10 ? String(Math.round(v * 10) / 10).replace('.', ',') + '%' : Math.round(v) + '%';
};
// «Откуда оплаты» под выручкой: каждый тип оплаты iiko как есть (как в чеке «Итого по смене»). Список готовит бот (ikPayList), сумма строк = выручке
function cifPays(d) {
  const L = d.payList || [];
  if (!L.length) return '';
  const max = Math.max(...L.map(x => Math.abs(Number(x.sum) || 0)), 1);
  // zero — тип есть в iiko, но в этот период им не платили: серым, «0 сум», без полоски и доли
  const rows = L.map(x => x.zero ? `<div class="cfpt zero"><div class="cfgh"><b>${esc(x.name)}</b><span>${esc(money(0))}</span></div></div>` : `<div class="cfpt${x.other ? ' other' : ''}"><div class="cfgh"><b>${esc(x.name)}</b><span>${esc(money(x.sum))}</span></div>
    <div class="cfptm"><div class="cfbar"><i style="width:${Math.max(2, Math.round(Math.abs(Number(x.sum) || 0) / max * 100))}%"></i></div><em>${x.share == null ? '' : cifShare1(x.share)}${x.checks == null ? '' : ' · ' + x.checks + ' ' + cifChk(x.checks)}</em></div>
    ${/яндекс|yandex/i.test(x.name) ? '<small>деньги приходят от Яндекса, в кассе их нет</small>' : ''}${x.other ? '<small>выручка по блюдам больше, чем по оплатам, — разница здесь</small>' : ''}</div>`).join('');
  return `<button class="cfpaybtn" id="cfPayBtn" aria-expanded="${cifPayOpen}" aria-controls="cfPayList">Откуда оплаты <span>${L.length}</span><i>▾</i></button>
    <div class="cfpaywrap${cifPayOpen ? ' open' : ''}" id="cfPayList"><div><div class="cfpaylist">${rows}
      <div class="cfpaysum"><span>Итого</span><b>${esc(money(L.reduce((a, x) => a + (Number(x.sum) || 0), 0)))}</b></div></div></div></div>`;
}
function cifBindPay() {
  const b = document.getElementById('cfPayBtn'); if (!b) return;
  b.onclick = () => {
    cifPayOpen = !cifPayOpen;
    try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
    b.setAttribute('aria-expanded', cifPayOpen);
    document.getElementById('cfPayList').classList.toggle('open', cifPayOpen);
  };
}
function cifHead() {
  return card(`<h2>📈 Цифры</h2><p class="sub">Данные из iiko — обновляются при каждом открытии</p>
    <div class="cfkinds cfpts" role="tablist" aria-label="Точка">${CIF_PTS.map(([k, l]) => `<button role="tab" aria-selected="${k === cifPt}" class="${k === cifPt ? 'on' : ''}" data-cfpt="${k}">${l}</button>`).join('')}</div>
    <div class="chips" style="margin-top:12px"><button class="chip on" data-cfrep="sales">Продажи</button></div>
    <div class="cfkinds">${CIF_KINDS.map(([k, l]) => `<button class="${k === cifKind ? 'on' : ''}" data-cfkind="${k}">${l}</button>`).join('')}</div>
    ${cifKind === 'day' ? cifStrip() : ''}`);
}
// Лента дней (классы ленты из «На смене»: .dayhead .navb .strip .dchip)
function cifStrip() {
  const today = cifToday();
  let chips = '';
  for (let i = -CIF_BACK; i <= 0; i++) {
    const d = addD(today, i), dt = new Date(d + 'T12:00:00Z');
    chips += `<button class="dchip ${d === today ? 'today' : ''} ${d === cifDay ? 'on' : ''} ${dt.getUTCDay() === 1 && i !== -CIF_BACK ? 'wk' : ''}" data-cfday="${d}"><small>${wdS[dt.getUTCDay()]}</small><b>${dt.getUTCDate()}</b></button>`;
  }
  return `<div class="dayhead cfdays"><button class="navb" id="cfPrev">‹</button><div class="grow"><p class="sub" id="cfTitle" style="margin:0"></p></div><button class="navb" id="cfNext">›</button></div>
    <div class="strip" id="cfStrip">${chips}</div>`;
}
function cifDayHead(smooth) {   // подпись дня, стрелки, выделенный день по центру ленты
  const t = document.getElementById('cfTitle'); if (!t) return;
  const diff = diffD(cifDay, cifToday());
  t.textContent = new Date(cifDay + 'T12:00:00Z').toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) +
    (diff === 0 ? ' · сегодня' : diff === -1 ? ' · вчера' : '');
  document.getElementById('cfPrev').disabled = diff <= -CIF_BACK;
  document.getElementById('cfNext').disabled = diff >= 0;
  const strip = document.getElementById('cfStrip');
  strip.querySelectorAll('.dchip').forEach(c => c.classList.toggle('on', c.dataset.cfday === cifDay));
  const on = strip.querySelector('.dchip.on');
  if (on) strip.scrollTo({ left: on.offsetLeft - strip.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
}
function cifSales(d) {
  const k = (d.point || cifPt) + ':' + (d.kind || cifKind);
  const live = (d.kind || cifKind) === 'day' && cifDay === cifToday();
  const top = card(`<p class="cflbl">${esc(String(d.label || '').replace(/^./, c => c.toUpperCase()))}</p>
    ${live ? '<p class="sub" style="margin:2px 0 6px">День ещё идёт — цифры на этот момент</p>' : ''}
    <div class="cfbig">${cu('cf:rev:' + k, d.revenue, 'money')}</div>
    <div class="cfrow0">выручка ${cifPct(d.pct && d.pct.revenue)}</div>
    ${cifPays(d)}
    <div class="cfgrid">
      <div class="stat"><b>${cu('cf:chk:' + k, d.checks, 'int')}</b><span>чеков ${cifPct(d.pct && d.pct.checks)}</span></div>
      <div class="stat"><b>${cu('cf:avg:' + k, d.avg, 'money')}</b><span>средний чек ${cifPct(d.pct && d.pct.avg)}</span></div></div>
    ${d.prevLabel ? `<p class="sub" style="margin:10px 0 0">Сравниваю с: ${esc(d.prevLabel)} — ${esc(money((d.prev || {}).revenue))}, ${(d.prev || {}).checks || 0} чеков</p>` : ''}`);
  const groups = (d.groups || []).length ? card(`<h2>🏆 Хиты по группам</h2><p class="sub">Группы — по выручке, внутри — топ-3 по штукам</p>` +
    d.groups.map(g => `<div class="cfgrp"><div class="cfgh"><b>${esc(g.group)}</b><span>${esc(money(g.sum))} · ${cifShare(g.share)}</span></div>
      <div class="cfbar"><i style="width:${Math.max(2, Math.min(100, Math.round((g.share || 0) * 100)))}%"></i></div>
      ${(g.items || []).map((it, i) => `<div class="cfit"><span>${i + 1}. ${esc(it.name)}</span><em>${it.qty} шт · ${esc(money(it.sum))}</em></div>`).join('')}</div>`).join(''))
    : card(`<h2>🏆 Хиты по группам</h2>${emptyMini('Продаж за этот период пока нет')}`);
  return top + groups;
}
function cifOff() {
  return card(`<div class="empty"><div class="icon"><i class="bird"></i><em>⚡</em></div><h2>iiko ещё не подключена</h2>
    <p class="sub">Как только подключим iiko к боту, здесь появятся продажи за день, неделю и месяц</p></div>`);
}
function cifNet() {
  return `<div class="card netc">${WIFI.replace('class="wifi"', 'class="wifi off"')}<b>Нет связи с iiko</b>
    <p class="sub">Не получилось достать цифры — попробуй ещё раз</p><button class="btn soft" data-retry>Повторить</button></div>`;
}
// Тело отчёта (без шапки): из памяти или у бота
async function cifBody() {
  const key = cifKey(), m = cifMem[key];
  let d = m && Date.now() - m.at < 5 * 60e3 ? m.d : null;
  if (!d) {
    const q = { kind: cifKind, point: cifPt };
    if (cifKind === 'day') q.date = cifDay;
    try { d = await call('cifrySales', q); } catch (e) { return cifNet(); }
    if (d && !d.off && !d.net) cifMem[key] = { at: Date.now(), d };
  }
  if (!d || d.off) return cifOff();
  if (d.net) return cifNet();
  return cifSales(d);
}
Object.assign(views, {
  async cifry() {
    const t = cifToday();
    if (!cifDay || diffD(cifDay, t) < -CIF_BACK || cifDay > t) cifDay = addD(t, -1);   // по умолчанию вчера
    return cifHead() + `<div id="cfBody">${await cifBody()}</div>`;
  }
});
// Сменить день: шапка сразу, тело — когда придёт ответ (пока грузится — приглушено)
let cifSeq = 0;
async function cifGo(n) {
  const nd = addD(cifDay, n), diff = diffD(nd, cifToday());
  if (diff < -CIF_BACK || diff > 0) return;
  try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
  cifDay = nd; cifDayHead(true);
  const body = document.getElementById('cfBody'); if (!body) return;
  const my = ++cifSeq;
  body.classList.add('cfwait');
  const html = await cifBody();
  if (my !== cifSeq || !document.getElementById('cfBody')) return;
  body.innerHTML = html; body.classList.remove('cfwait');
  cifBindRetry(); cifBindPay();
}
function cifBindRetry() {
  const rb = document.querySelector('#cfBody [data-retry]');
  if (rb) rb.onclick = () => { delete cifMem[cifKey()]; render(); };
}
Object.assign(binds, {
  cifry() {
    document.querySelectorAll('[data-cfkind]').forEach(b => b.onclick = () => {
      if (b.dataset.cfkind === cifKind) return;
      try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
      cifKind = b.dataset.cfkind; render();
    });
    document.querySelectorAll('[data-cfpt]').forEach(b => b.onclick = () => {
      if (b.dataset.cfpt === cifPt) return;
      try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
      cifPt = b.dataset.cfpt; render();
    });
    const rb = document.querySelector('#main [data-retry]');
    if (rb) rb.addEventListener('click', () => { delete cifMem[cifKey()]; });
    cifBindPay();
    if (cifKind !== 'day' || !document.getElementById('cfStrip')) return;
    document.getElementById('cfPrev').onclick = () => cifGo(-1);
    document.getElementById('cfNext').onclick = () => cifGo(1);
    document.querySelectorAll('[data-cfday]').forEach(c => c.onclick = () => { const n = diffD(c.dataset.cfday, cifDay); if (n) cifGo(n); });
    const body = document.getElementById('cfBody');   // свайп по отчёту — соседний день, как в «На смене»
    let x0 = null, y0 = null;
    body.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    body.addEventListener('touchend', e => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) cifGo(dx < 0 ? 1 : -1);
    }, { passive: true });
    cifDayHead(false);
  }
});
