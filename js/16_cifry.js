// Файл «js/16_cifry.js»: вкладка «📈 Цифры» — отчёты из iiko (бот: 22_iiko.gs → мост iiko-bridge)
// Две точки — «Рассвет» и «Яндекс» (у каждой своя касса в iiko), отчёты строго раздельно, переключатель сверху.
// Отчёты: «Продажи» — день / неделя / месяц, выручка (под ней раскрывашка «Откуда оплаты» — каждый тип оплаты iiko), чеки, средний чек с % к прошлому периоду, хиты по группам.
// «Прогноз» — только у Рассвета: Завтра (часы, нужно/в графике, окна, брони, сверка «вчера») и Неделя (7 дней, нажатие — день по часам).
// «День» — лента дней как в «На смене» (сегодня и 7 дней назад, стрелки, свайп), по умолчанию вчера.
// «Неделя» и «Месяц» — такие же ленты: 12 последних недель / месяцев. Прошлые — целиком, текущие — по вчера. Боту уходит последний день периода (date).
// Ответ бота cifrySales: {off} — iiko не подключена; {net} — мост не ответил; иначе данные (формат — в 22_iiko.gs, ikSales)
let cifRep = 'sales', cifKind = 'day', cifPt = 'rassvet', cifDay = null;
const CIF_BACK = 7;   // лента «День»: сегодня и 7 дней назад, дальше не листается
const cifToday = () => (me.today && me.today.date) || new Date().toISOString().slice(0, 10);
const cifMem = {};   // «точка:период[:день]» → { at, d }: переключил туда-обратно — без повторного запроса 5 минут
const cifSel = { week: null, month: null };   // выбранная неделя (её понедельник) и месяц ('YYYY-MM')
const CIF_N = { week: 12, month: 12 };        // сколько недель / месяцев назад листается
const CIF_MS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const CIF_MG = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const CIF_MN = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const cifLast = () => addD(cifToday(), -1);   // вчера — последний полный день
const cifMon = d => addD(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
const cifMAdd = (ym, n) => { const t = +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1 + n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };
const cifMEnd = ym => ym + '-' + String(new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate()).padStart(2, '0');
// ключи ленты (от старых к новым): день — дата, неделя — понедельник, месяц — 'YYYY-MM'
function cifKeys(kind) {
  const k = kind || cifKind, out = [];
  if (k === 'day') { for (let i = -CIF_BACK; i <= 0; i++) out.push(addD(cifToday(), i)); return out; }
  if (k === 'week') { const m = cifMon(cifLast()); for (let i = CIF_N.week - 1; i >= 0; i--) out.push(addD(m, -7 * i)); return out; }
  const ym = cifLast().slice(0, 7); for (let i = CIF_N.month - 1; i >= 0; i--) out.push(cifMAdd(ym, -i)); return out;
}
const cifCur = () => (cifKind === 'day' ? cifDay : cifSel[cifKind]);
// последний день выбранного периода — его и просим у бота; текущая неделя / месяц — по вчера
function cifEnd(key, kind) {
  const k = kind || cifKind, last = cifLast();
  if (k === 'day') return key;
  const e = k === 'week' ? addD(key, 6) : cifMEnd(key);
  return e < last ? e : last;
}
const cifOpen = () => cifKind !== 'day' && cifEnd(cifCur()) === cifLast() && cifEnd(cifCur()) < (cifKind === 'week' ? addD(cifCur(), 6) : cifMEnd(cifCur()));
const cifKey = () => cifRep === 'order' ? 'order' : cifRep === 'fc' ? 'fc:' + cifFc + ':' + (cifFcD || '') : cifPt + ':' + cifKind + ':' + cifCur();
// «Прогноз» (только Рассвет): Завтра / Неделя; cifFcD — день, открытый из недели (null — завтра)
let cifFc = 'day', cifFcD = null;
const CIF_FCK = [['day', 'Завтра'], ['week', 'Неделя']];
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
  if (cifPt !== 'rassvet' && cifRep === 'fc') cifRep = 'sales';   // прогноз — только по кассе Рассвета (закуп — общий склад бара, на обеих)
  const fc = cifRep === 'fc', ord = cifRep === 'order';
  return card(`<div class="cfhd"><div class="grow"><h2>📈 Цифры</h2><p class="sub">Данные из iiko — обновляются при каждом открытии</p></div><button class="btn soft cffbtn" id="cfFile">📄 Отчёт файлом</button></div>
    <div class="sgm" style="margin-top:14px" role="tablist" aria-label="Точка">${CIF_PTS.map(([k, l]) => `<button role="tab" aria-selected="${k === cifPt}" class="${k === cifPt ? 'on' : ''}" data-cfpt="${k}">${l}</button>`).join('')}</div>
    <div class="sgm" style="margin-top:10px"><button class="chip ${fc || ord ? '' : 'on'}" data-cfrep="sales">Продажи</button>${cifPt === 'rassvet' ? `<button class="chip ${fc ? 'on' : ''}" data-cfrep="fc">Прогноз</button>` : ''}<button class="chip ${ord ? 'on' : ''}" data-cfrep="order">🛒 Закуп</button></div>
    ${ord ? '' : fc ? `<div class="sgm" style="margin-top:10px">${CIF_FCK.map(([k, l]) => `<button class="${k === cifFc && !(k === 'day' && cifFcD) ? 'on' : ''}" data-cffc="${k}">${l}</button>`).join('')}</div>`
      : `<div class="sgm" style="margin-top:10px">${CIF_KINDS.map(([k, l]) => `<button class="${k === cifKind ? 'on' : ''}" data-cfkind="${k}">${l}</button>`).join('')}</div>
    ${cifStrip()}`}`);
}
// Лента дней / недель / месяцев (классы ленты из «На смене»: .dayhead .navb .strip .dchip)
function cifStrip() {
  const today = cifToday(), cur = cifCur(), keys = cifKeys();
  const chips = keys.map((k, i) => {
    let sm, b, cls = '';
    if (cifKind === 'day') { const dt = new Date(k + 'T12:00:00Z'); sm = wdS[dt.getUTCDay()]; b = dt.getUTCDate(); cls = (k === today ? 'today' : '') + (dt.getUTCDay() === 1 && i ? ' wk' : ''); }
    else if (cifKind === 'week') { const e = addD(k, 6); sm = CIF_MS[+e.slice(5, 7) - 1]; b = (+k.slice(8)) + '–' + (+e.slice(8)); cls = i === keys.length - 1 ? 'today' : ''; }
    else { sm = k.slice(0, 4); b = CIF_MS[+k.slice(5, 7) - 1]; cls = (i === keys.length - 1 ? 'today' : '') + (k.slice(5) === '01' && i ? ' wk' : ''); }
    return `<button class="dchip ${cls} ${k === cur ? 'on' : ''}" data-cfday="${k}"><small>${sm}</small><b>${b}</b></button>`;
  }).join('');
  return `<div class="dayhead cfdays"><button class="navb" id="cfPrev" aria-label="Назад">‹</button><div class="grow"><p class="sub" id="cfTitle" style="margin:0"></p></div><button class="navb" id="cfNext" aria-label="Вперёд">›</button></div>
    <div class="strip${cifKind === 'week' ? ' cfw' : ''}" id="cfStrip">${chips}</div>`;
}
function cifTitle() {
  const k = cifCur();
  if (cifKind === 'day') {
    const diff = diffD(k, cifToday());
    return new Date(k + 'T12:00:00Z').toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) + (diff === 0 ? ' · сегодня' : diff === -1 ? ' · вчера' : '');
  }
  const open = cifOpen();
  if (cifKind === 'week') {
    const e = addD(k, 6), m1 = +k.slice(5, 7) - 1, m2 = +e.slice(5, 7) - 1;
    return (m1 === m2 ? (+k.slice(8)) + '–' + (+e.slice(8)) + ' ' + CIF_MG[m2] : (+k.slice(8)) + ' ' + CIF_MG[m1] + ' – ' + (+e.slice(8)) + ' ' + CIF_MG[m2]) + (open ? ' · идёт' : '');
  }
  return CIF_MN[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4) + (open ? ' · идёт' : '');
}
function cifDayHead(smooth) {   // подпись периода, стрелки, выделенный по центру ленты
  const t = document.getElementById('cfTitle'); if (!t) return;
  t.textContent = cifTitle();
  const keys = cifKeys(), i = keys.indexOf(cifCur());
  document.getElementById('cfPrev').disabled = i <= 0;
  document.getElementById('cfNext').disabled = i >= keys.length - 1;
  const strip = document.getElementById('cfStrip');
  strip.querySelectorAll('.dchip').forEach(c => c.classList.toggle('on', c.dataset.cfday === cifCur()));
  const on = strip.querySelector('.dchip.on');
  if (on) strip.scrollTo({ left: on.offsetLeft - strip.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
}
function cifSales(d) {
  const k = (d.point || cifPt) + ':' + (d.kind || cifKind);
  const live = (d.kind || cifKind) === 'day' ? cifDay === cifToday() : cifOpen();
  const top = card(`<p class="cflbl">${esc(String(d.label || '').replace(/^./, c => c.toUpperCase()))}</p>
    ${live ? `<p class="sub" style="margin:2px 0 6px">${cifKind === 'day' ? 'День ещё идёт — цифры на этот момент' : (cifKind === 'week' ? 'Неделя' : 'Месяц') + ' ещё идёт — цифры по вчера'}</p>` : ''}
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
// ── «Прогноз»: ответ бота cifryForecast / cifryWeek (формат — в 22_iiko.gs, ikForecast / ikWeek)
const cifHH = h => String(h).padStart(2, '0');
const cifDL = (k, wd) => new Date(k + 'T12:00:00Z').toLocaleDateString('ru-RU', { weekday: wd || 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const cifDayName = k => (k === addD(cifToday(), 1) ? 'завтра, ' : '') + cifDL(k);
function cifWx(w) {   // погода строкой: утро / день / вечер и часы с осадками
  if (!w || !w.length) return '';
  const at = h => (w.find(x => x.h === h) || {}).t, tt = [[9, 'утром'], [14, 'днём'], [19, 'вечером']].filter(([h]) => at(h) != null).map(([h, l]) => `${l} ${at(h) > 0 ? '+' : ''}${at(h)}°`);
  const wet = w.filter(x => x.p >= 0.2).map(x => x.h);
  return '🌤 ' + tt.join(', ') + (wet.length ? ` · осадки ${cifHH(wet[0])}–${cifHH(wet[wet.length - 1] + 1)}` : ' · без осадков');
}
// Живой текст прогноза: людей словами, характер дня, темп недели, пик и люди по часам, сверка за вчера
const cifPpl = n => ['', 'один', 'двое', 'трое', 'четверо', 'пятеро', 'шестеро'][n] || n + ' человек';
function cifMood(d) {   // день против среднего дня последней недели (факт темпа / 7)
  const t = d.tempo, avg = t && t.days ? t.fact / t.days : 0;
  if (!avg) return '';
  const r = (d.checks || 0) / avg;
  return r < 0.8 ? 'спокойный день' : r > 1.15 ? 'будет людно' : 'обычный день';
}
function cifTempo(t, week) {
  if (!t || t.off) return '';
  const p = Math.abs(t.pct || 0), down = (t.pct || 0) < 0;
  if (p < 3) return `<div class="fctmp"><span>→</span><p>Неделя идёт как обычно — прогноз без поправки</p></div>`;
  const clamp = t.raw != null && (t.raw < 0.7 || t.raw > 1.3);
  return `<div class="fctmp ${down ? 'dn' : 'up'}"><span>${down ? '↓' : '↑'}</span><p>Неделя идёт ${down ? 'тише' : 'бойче'} обычного на ${p}% — прогноз${week ? ' на все дни' : ''} ${down ? 'ниже' : 'выше'}${clamp ? `<small>На деле ещё ${down ? 'тише' : 'бойче'}, но больше чем на 30% не поправляем</small>` : ''}</p></div>`;
}
function cifStaffTxt(d) {   // «С 08:00 хватит одного, к 11:00 нужно двое, с 14:00 снова один»
  const hs = (d.hours || []).filter(x => x.checks > 0), segs = [];
  hs.forEach(x => { const l = segs[segs.length - 1]; if (l && l.n === x.need) return; segs.push({ h: x.h, n: x.need }); });
  if (!segs.length) return '';
  return segs.map((g, i) => {
    const prev = i ? segs[i - 1].n : 0, seen = segs.slice(0, i).some(z => z.n === g.n);
    return i === 0 ? `С ${cifHH(g.h)}:00 ${g.n === 1 ? 'хватит одного' : `нужно ${cifPpl(g.n)}`}`
      : g.n > prev ? `к ${cifHH(g.h)}:00 нужно ${cifPpl(g.n)}` : `с ${cifHH(g.h)}:00 ${seen ? 'снова ' : ''}${g.n === 1 ? 'хватит одного' : cifPpl(g.n)}`;
  }).join(', ') + ' у стойки.';
}
function cifCheckTxt(c) {   // «Ждали 89, пришло 49 — тише на 45%, в обед почти пусто»
  const pct = c.plan ? Math.round((c.fact - c.plan) / c.plan * 100) : 0;
  let s = `ждали ${c.plan}, пришло ${c.fact} — ${Math.abs(pct) <= 10 ? 'почти точно ✓' : `${pct < 0 ? 'тише' : 'бойче'} на ${Math.abs(pct)}%`}`;
  const parts = [[6, 11, 'утром'], [12, 15, 'в обед'], [16, 22, 'вечером']].map(([a, b, l]) => {
    const xs = (c.hours || []).filter(x => x.h >= a && x.h <= b), pl = xs.reduce((t, x) => t + x.plan, 0), fa = xs.reduce((t, x) => t + x.fact, 0);
    return { l, pl, fa, r: pl >= 5 ? fa / pl : 1 };
  }).filter(x => x.pl >= 5);
  const lo = parts.reduce((a, x) => (!a || x.r < a.r ? x : a), null), hi = parts.reduce((a, x) => (!a || x.r > a.r ? x : a), null);
  if (lo && lo.r <= 0.45) s += `, ${lo.l} почти пусто`;
  else if (lo && pct < -10 && lo.r < 0.75) s += `, ${lo.l} тише всего`;
  if (hi && hi.r >= 1.4) s += `, ${hi.l} было людно`;
  return s;
}
function cifFcOne(d) {
  const p = d.peak || {}, hs = d.hours || [], mx = Math.max(1, ...hs.map(x => Math.max(x.hi || 0, x.checks || 0)));
  const pc = n => Math.round((n || 0) / mx * 100);
  const notes = [d.basis ? `по ${d.basis} таким же дням недели` : '', d.holiday && d.holiday !== 1 ? `праздник ×${String(d.holiday).replace('.', ',')}` : ''].filter(Boolean).join(' · ');
  const band = d.lo != null && d.hi != null && d.hi > d.lo ? `${d.lo}–${d.hi}` : `≈ ${d.checks || 0}`, mood = cifMood(d);
  const pkTxt = p.h != null ? `Пик — ${cifHH(p.h)}:00–${cifHH(p.h + 1)}:00, около ${p.checks} ${cifChk(p.checks)} за час. ` : '';
  const top = card(`<p class="cflbl">🏠 Рассвет · прогноз на ${esc(cifDayName(d.day))}</p>
    <p class="fcpre">скорее всего</p>
    <div class="cfbig">${band} <small>${cifChk(d.hi || d.checks || 0)}</small></div>
    <p class="fcmood">около ${d.checks || 0}${mood ? ` — <b>${esc(mood)}</b>` : ''}</p>
    ${cifTempo(d.tempo)}
    <p class="fctxt">${esc(pkTxt + (d.shifts ? '' : cifStaffTxt(d)))}</p>
    ${d.weather ? `<p class="sub" style="margin:8px 0 0">${esc(cifWx(d.weather))}</p>` : ''}
    ${notes ? `<p class="sub" style="margin:4px 0 0">${esc(notes)}</p>` : ''}`);
  const win = (d.windows || []).map(w => w.kind === 'more'
    ? `<div class="fcw more">⚠️ Усилить ${cifHH(w.from)}–${cifHH(w.to)}: нужно ${w.need}, в графике ${w.staff}</div>`
    : `<div class="fcw less">↔️ Можно сдвинуть выход ${cifHH(w.from)}–${cifHH(w.to)}: нужно ${w.need}, в графике ${w.staff}</div>`).join('');
  const people = card(`<h2>👥 Люди на смене</h2>${!d.inGraph ? `<p class="sub">Этого дня ещё нет в графике — сравнить не с чем, ниже только сколько людей нужно</p>`
    : win || `<p class="sub">По графику людей хватает весь день ✓</p>`}${d.norm ? `<p class="sub" style="margin:8px 0 0">Норма: ≈ ${String(d.norm).replace('.', ',')} ${d.norm % 1 ? 'чека' : cifChk(d.norm)} на человека в час</p>` : ''}`);
  const rows = card(`<h2>🕐 По часам</h2><p class="sub">Полоска — ожидаемые чеки, светлая часть — разброс</p>` + hs.map(x => {
    const bad = x.staff != null && x.staff < x.need && x.checks > 0, much = x.staff != null && x.staff > x.need + 1;
    return `<div class="fch${x.h === p.h ? ' pk' : ''}"><span class="fct">${cifHH(x.h)}</span>
      <div class="fcb"><s style="left:${pc(x.lo)}%;width:${Math.max(0, pc(x.hi) - pc(x.lo))}%"></s><i style="width:${pc(x.checks)}%"></i></div>
      <b>${x.checks}</b></div>
      <div class="fcs${bad ? ' bad' : much ? ' much' : ''}">нужно ${x.need}${x.staff != null ? ` · в графике ${x.staff}${x.who && x.who.length ? ' — ' + esc(x.who.join(', ')) : ''}` : ''}${x.extra ? ` · <em>+${x.extra} бронь</em>` : ''}</div>`;
  }).join(''));
  const bk = (d.bookings || []).length || (d.events || []).length ? card(`<h2>📅 Брони и события</h2>` +
    (d.bookings || []).map(b => `<div class="cfit"><span>${esc(b.time || '')} · ${esc(b.guest || 'Бронь')}</span><em>${b.people || '?'} чел.</em></div>`).join('') +
    (d.events || []).map(e => `<div class="cfit"><span>${esc(e.time || '')} · ${esc(e.title || '')}</span><em>событие</em></div>`).join('')) : '';
  const c = d.check, e = d.err;
  const chk = card(`<h2>🎯 Насколько точен</h2>
    ${!c || c.none ? `<p class="sub">Сверки за вчера пока нет — прогноз на день запоминается, когда его открывают накануне</p>`
      : `<p class="fctxt" style="margin:0">Вчера ${esc(cifCheckTxt(c))}</p>${c.peakErr != null ? `<p class="sub" style="margin:4px 0 0">В пиковый час ошиблись на ${c.peakErr} ${cifChk(c.peakErr)}</p>` : ''}
      ${c.peak && c.peak.planH !== c.peak.factH ? `<p class="sub" style="margin:4px 0 0">Пик ждали в ${cifHH(c.peak.planH)}:00, а был в ${cifHH(c.peak.factH)}:00</p>` : ''}`}
    ${e && e.n != null ? `<p class="sub" style="margin:8px 0 0">Обычно ошибаемся в пиковый час на ${e.n} ${cifChk(e.n)} (${e.from === 'checks' ? `по ${e.count} сверкам` : 'оценка по истории'})</p>` : ''}`);
  return top + (d.shifts ? cifShifts(d) : people + rows) + bk + chk;
}
// Смены дня (с @178): окно из «Время смен», ждём N чеков, пик, нужно / в графике, совет
const CIF_SHI = { M: '🌅', Mid: '☀️', E: '🌙' };
const CIF_SHT = { M: 'открытие', E: 'закрытие', Mid: 'середину' };
// «➕ Добавить» (с 23.12): кого позвали — «ждём ответ», кнопка — пока позвали меньше, чем не хватает (бот: 27_invite.gs). Пустой день — график ещё не составлен, не зовём
function cifShiftDo(s, d) {
  if (s.more) {
    const inv = (d.invites || []).filter(w => w.sh === s.id), can = d.canAdd && d.inGraph;
    return `<div class="fcw more">⚠️ Добавь на ${CIF_SHT[s.id] || 'смену'} ещё ${cifPpl(s.more)}</div>` +
      inv.map(w => `<div class="fcinv"><span>⏳ Ждём ответ: <b>${esc(w.name)}</b></span>${can ? `<button data-fcinvoff="${esc(w.id)}">Отменить</button>` : ''}</div>`).join('') +
      (can && s.more > inv.length && d.shifts.some(x => x.staff) ? `<button class="btn soft fcadd" data-fcadd="${s.id}">➕ Добавить</button>` : '');
  }
  if (s.less) return `<div class="fcw less">↔️ Можно на 1 человека меньше</div>`;
  return '';
}
function cifShifts(d) {
  const nm = d.norm ? `<p class="sub" style="margin:10px 0 0">Норма: ≈ ${String(d.norm).replace('.', ',')} ${d.norm % 1 ? 'чека' : cifChk(d.norm)} на человека в час. «Нужно» — с учётом тех, кто в эти часы стоит на других сменах</p>` : '';
  const ok = d.inGraph && d.shifts.every(s => !s.more);
  return card(`<h2>👥 Смены</h2>${!d.inGraph ? `<p class="sub">Этого дня ещё нет в графике — ниже только сколько людей нужно</p>` : ok ? `<p class="sub">По графику людей хватает ✓</p>` : ''}` +
    d.shifts.map(s => {
      const none = s.id === 'Mid' && !s.need && !s.staff;
      return `<div class="fcsh${s.more ? ' bad' : ''}">
      <div class="fcshh"><b>${CIF_SHI[s.id] || ''} ${esc(s.name)}</b><span>${esc(s.from)}–${esc(s.to)}${s.night ? ' ночи' : ''}</span></div>
      <p class="fcshc">ждём ≈ ${s.checks} ${cifChk(s.checks)}${s.peak && s.peak.checks ? ` · пик ${cifHH(s.peak.h)}:00 (${s.peak.checks})` : ''}</p>
      <p class="fcshn">${none ? 'середина не нужна — хватает открытия и закрытия' : `нужно <b>${s.need}</b>${s.staff != null ? ` · в графике <b>${s.staff}</b>${s.who && s.who.length ? ' — ' + esc(s.who.join(', ')) : ''}` : ''}`}</p>
      ${cifShiftDo(s, d)}${s.cut ? `<p class="sub" style="margin:4px 0 0">После 23:00 касса пока не даёт истории — считаем до 23:00</p>` : ''}</div>`;
    }).join('') + nm);
}
function cifFcWeek(d) {
  return card(`<p class="cflbl">🏠 Рассвет · прогноз на неделю</p><p class="sub" style="margin:2px 0 6px">Нажми на день — откроются смены</p>${cifTempo(d.tempo, true)}` +
    (d.days || []).map(x => {
      const w = x.windows || [], more = w.filter(v => v.kind === 'more').length, less = w.length - more;
      const sh = x.shifts, shm = sh && sh.filter(z => z.more), shl = sh && sh.filter(z => z.less), low = z => z.name.toLowerCase();
      const st = x.empty ? 'мало данных' : sh ? (!x.inGraph ? 'нужно: ' + sh.filter(z => z.need).map(z => `${low(z)} ${z.need}`).join(', ')
        : shm.length ? '⚠️ добавь: ' + shm.map(z => `${low(z)} +${z.more}`).join(', ') : shl.length ? '↔️ можно меньше: ' + shl.map(low).join(', ') : 'людей хватает ✓')
        : !x.inGraph ? 'нет в графике' : more ? `⚠️ усилить: ${more}` : less ? `↔️ сдвинуть: ${less}` : 'людей хватает ✓';
      return `<button class="fcd${(sh ? shm.length : more) ? ' bad' : ''}" data-fcday="${x.day}"${x.empty ? ' disabled' : ''}><span><b>${esc(cifDL(x.day, 'short'))}</b><small>${st}</small></span>
        <em>${x.empty ? '—' : `≈ ${x.checks}<small>${x.peak && x.peak.h != null ? `пик ${cifHH(x.peak.h)}:00` : ''}</small>`}</em></button>`;
    }).join(''));
}
function cifFcEmpty() {
  return card(`<div class="empty"><div class="icon"><i class="bird"></i></div><h2>Мало данных</h2>
    <p class="sub">Для прогноза нужна история продаж Рассвета хотя бы за несколько недель — как накопится, здесь появятся часы и люди</p></div>`);
}
function cifOff() {
  return card(`<div class="empty"><div class="icon"><i class="bird"></i><em>⚡</em></div><h2>iiko ещё не подключена</h2>
    <p class="sub">Как только подключим iiko к боту, здесь появятся продажи за день, неделю и месяц</p></div>`);
}
function cifNet() {
  return `<div class="card netc">${WIFI.replace('class="wifi"', 'class="wifi off"')}<b>Нет связи с iiko</b>
    <p class="sub">Не получилось достать цифры — попробуй ещё раз</p><button class="btn soft" data-retry>Повторить</button></div>`;
}
// «🛒 Закуп» (с 23.12): что заказать на «Склад бар» к ближайшей поставке — по поставщикам (бот cifryOrder → мост order). Только просмотр.
// Строка: сколько заказать, сколько сейчас, когда кончится («закончилось» — красным). «Без графика поставки» — нет поставщика/графика в накладных,
// но кончится за 3 дня. «👀 В iiko минус» — свёрнуто, серым: только посмотреть, без тревог (iiko не меняем)
let cifOrdFresh = false, cifMinusOpen = false;
const cifDm = d => { if (!d) return ''; const t = new Date(d + 'T12:00:00Z'); return wdS[t.getUTCDay()] + ' ' + d.slice(8) + '.' + d.slice(5, 7); };
const cifQty = v => String(Math.round((Number(v) || 0) * 100) / 100).replace('.', ',');
function cifOrdLine(l, need) {
  const u = l.unit ? ' ' + esc(l.unit) : '';
  return `<div class="cfol"><div class="cfgh"><b>${esc(l.name)}</b><span class="cfolq">${need ? 'нужно' : 'заказать'} ~${cifQty(need ? l.need : l.order)}${u}</span></div>
    <p class="cfolm">сейчас ${cifQty(l.now)}${u} · ${l.gone ? '<em class="cfgone">закончилось</em>' : 'кончится ~' + esc(cifDm(l.runOut))}${need && l.supplier ? ' · ' + esc(l.supplier) : ''}</p></div>`;
}
function cifOrder(d) {
  const S = d.suppliers || [], N = d.noSchedule || [], M = d.minus || [];
  const head = card(`<div class="cfgh"><b>🛒 Закуп · Склад бар</b><button class="btn soft cfolref" id="cfOrdRef">↻ Обновить</button></div>
    <p class="sub" style="margin-top:4px">Остатки iiko${d.at ? ' на ' + esc(d.at) : ''}, расход — по техкартам и продажам 4 недель. Только посмотреть, заказываешь сам</p>`);
  const sups = S.map(x => card(`<div class="cfgh"><b>${esc(x.supplier)}</b><span>${x.lines.length}</span></div>
    <p class="sub" style="margin:2px 0 4px">Поставка ${esc(cifDm(x.next))}${x.after ? ' · следующая ' + esc(cifDm(x.after)) : ''}</p>${x.lines.map(l => cifOrdLine(l)).join('')}`)).join('');
  const none = N.length ? card(`<div class="cfgh"><b>⚠️ Без графика поставки</b><span>${N.length}</span></div>
    <p class="sub" style="margin:2px 0 4px">Кончится за 3 дня, а поставщика или его дней в накладных нет</p>${N.map(l => cifOrdLine(l, true)).join('')}`) : '';
  const empty = !S.length && !N.length ? card(`<p style="margin:0;font-size:16px">✅ Заказывать пока ничего не нужно</p><p class="sub" style="margin-top:4px">До ближайших поставок всего хватает</p>`) : '';
  const minus = M.length ? `<div class="card cfminus"><button class="cfminbtn" id="cfMinBtn" aria-expanded="${cifMinusOpen}" aria-controls="cfMinList">👀 В iiko минус <span>${d.minusAll || M.length}</span><i>▾</i></button>
    <div class="cfpaywrap${cifMinusOpen ? ' open' : ''}" id="cfMinList"><div><p class="sub" style="margin:8px 0 2px">Так считает iiko — просто посмотреть, в закуп это уже учтено как «закончилось»</p>
    ${M.map(m => `<div class="cfit"><span>${esc(m.name)}</span><em>${cifQty(m.amount)}${m.unit ? ' ' + esc(m.unit) : ''}</em></div>`).join('')}${d.minusAll > M.length ? `<p class="sub">…и ещё ${d.minusAll - M.length}</p>` : ''}</div></div></div>` : '';
  return head + empty + sups + none + minus;
}
function cifBindOrder() {
  const r = document.getElementById('cfOrdRef');
  if (r) r.onclick = () => { try { tg.HapticFeedback.selectionChanged(); } catch (e) {} delete cifMem.order; cifOrdFresh = true; render(); };
  const b = document.getElementById('cfMinBtn'); if (!b) return;
  b.onclick = () => {
    cifMinusOpen = !cifMinusOpen;
    try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
    b.setAttribute('aria-expanded', cifMinusOpen);
    document.getElementById('cfMinList').classList.toggle('open', cifMinusOpen);
  };
}
// Тело отчёта (без шапки): из памяти или у бота
async function cifBody() {
  const key = cifKey(), m = cifMem[key];
  let d = m && Date.now() - m.at < 5 * 60e3 ? m.d : null;
  const fc = cifRep === 'fc', ord = cifRep === 'order';
  if (!d) {
    const [a, q] = ord ? ['cifryOrder', cifOrdFresh ? { fresh: 1 } : {}] : !fc ? ['cifrySales', { kind: cifKind, point: cifPt, date: cifEnd(cifCur()) }]
      : cifFc === 'week' ? ['cifryWeek', { point: 'rassvet' }] : ['cifryForecast', cifFcD ? { point: 'rassvet', date: cifFcD } : { point: 'rassvet' }];
    cifOrdFresh = false;
    try { d = await call(a, q); } catch (e) { return cifNet(); }
    if (d && !d.off && !d.net) cifMem[key] = { at: Date.now(), d };
  }
  if (!d || d.off) return cifOff();
  if (d.net) return cifNet();
  if (ord) return cifOrder(d);
  if (!fc) return cifSales(d);
  if (d.empty) return cifFcEmpty();
  return cifFc === 'week' ? cifFcWeek(d) : cifFcOne(d);
}
Object.assign(views, {
  async cifry() {
    const t = cifToday();
    if (!cifDay || diffD(cifDay, t) < -CIF_BACK || cifDay > t) cifDay = addD(t, -1);   // по умолчанию вчера
    for (const k of ['week', 'month']) { const ks = cifKeys(k); if (ks.indexOf(cifSel[k]) < 0) cifSel[k] = ks[ks.length - 1]; }   // по умолчанию — текущие
    return cifHead() + `<div id="cfBody">${await cifBody()}</div>`;
  }
});
// Сменить день: шапка сразу, тело — когда придёт ответ (пока грузится — приглушено)
let cifSeq = 0;
async function cifGo(n) {
  const keys = cifKeys(), i = keys.indexOf(cifCur()) + n;
  if (i < 0 || i >= keys.length) return;
  try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
  if (cifKind === 'day') cifDay = keys[i]; else cifSel[cifKind] = keys[i];
  cifDayHead(true);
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
    const fb = document.getElementById('cfFile'); if (fb) fb.onclick = () => cifFileSheet();
    const rb = document.querySelector('#main [data-retry]');
    if (rb) rb.addEventListener('click', () => { delete cifMem[cifKey()]; });
    cifBindPay(); cifBindOrder();
    const pick = fn => () => { try { tg.HapticFeedback.selectionChanged(); } catch (e) {} fn(); render(); };
    document.querySelectorAll('[data-cfrep]').forEach(b => b.onclick = b.dataset.cfrep === cifRep ? null : pick(() => { cifRep = b.dataset.cfrep; }));
    document.querySelectorAll('[data-cffc]').forEach(b => b.onclick = pick(() => { cifFc = b.dataset.cffc; cifFcD = null; }));
    document.querySelectorAll('[data-fcday]').forEach(b => b.onclick = pick(() => { cifFc = 'day'; cifFcD = b.dataset.fcday === addD(cifToday(), 1) ? null : b.dataset.fcday; }));
    const fcd = (cifMem[cifKey()] || {}).d;
    document.querySelectorAll('[data-fcadd]').forEach(b => b.onclick = () => { const s = fcd && fcd.shifts.find(x => x.id === b.dataset.fcadd); if (s) cifAddSheet(fcd, s); });
    document.querySelectorAll('[data-fcinvoff]').forEach(b => b.onclick = async () => {
      const w = fcd && (fcd.invites || []).find(x => x.id === b.dataset.fcinvoff);
      if (!w || !await confirmBox(`Отменить приглашение? Бот напишет, что уже не нужно: ${w.name}`)) return;
      b.disabled = true;
      try {
        const r = await call('cifryInviteOff', { id: w.id });
        fcd.invites = r.invites || [];
        if (r.st === 'yes') delete cifMem[cifKey()];   // успел согласиться — смена уже в графике, берём прогноз заново
        toast(r.st === 'x' ? 'Приглашение отменено' : r.st === 'yes' ? 'Поздно: человек уже согласился, смена в графике' : 'Ответ уже пришёл — смотри в Телеграме');
        render();
      } catch (e) { haptic('error'); toast(e.message || 'Нет связи — попробуй ещё раз'); b.disabled = false; }
    });
    if (!document.getElementById('cfStrip')) return;
    document.getElementById('cfPrev').onclick = () => cifGo(-1);
    document.getElementById('cfNext').onclick = () => cifGo(1);
    document.querySelectorAll('[data-cfday]').forEach(c => c.onclick = () => { const ks = cifKeys(), n = ks.indexOf(c.dataset.cfday) - ks.indexOf(cifCur()); if (n) cifGo(n); });
    const body = document.getElementById('cfBody');   // свайп по отчёту — соседний день / неделя / месяц, как в «На смене»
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

// «➕ Добавить» (с 23.12): нижнее окно — кто свободен в этот день. Бот спросит человека в личке, в график смена встанет сама после «Выйду».
// people: warn — помехи (можно позвать, но переспросим), stop — позвать нельзя и почему
async function cifAddSheet(d, s) {
  closeSheet();
  const key = cifKey(), wrap = document.createElement('div'); wrap.className = 'sheet-bg'; wrap.id = 'sheet';
  const shell = html => { wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h2>➕ Кого позвать</h2>
    <p class="sub" style="margin-top:4px">${esc(cifDayName(d.day))} · ${CIF_SHT[s.id] || 'смена'}. Бот спросит человека, и после «Выйду» смена сама встанет в график</p>${html}
    <p class="sub" id="fcErr" role="alert" style="display:none;margin-top:8px;color:var(--warm)"></p><button class="btn soft" id="fcNo">Закрыть</button></div>`;
    wrap.querySelector('#fcNo').onclick = () => closeSheet(); };
  const err = t => { const e = wrap.querySelector('#fcErr'); e.textContent = t; e.style.display = ''; haptic('error'); };
  shell('<p class="sub" style="padding:18px 0">⏳ Смотрю, кто свободен…</p>');
  wrap.onclick = e => { if (e.target === wrap) closeSheet(); };
  document.body.appendChild(wrap);
  let r; try { r = await call('cifryFree', { date: d.day, sh: s.id }); } catch (e) { if (wrap.isConnected) { shell(''); err(e.message || 'Нет связи — попробуй ещё раз'); } return; }
  if (!wrap.isConnected) return;
  const ps = r.people || [], sm = n => n % 10 === 1 && n % 100 !== 11 ? 'смена' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'смены' : 'смен';
  shell(ps.length ? `<div class="fcps">${ps.map((p, i) => `<button class="fcp" data-i="${i}"${p.stop ? ' disabled' : ''}><span><b>${esc(p.name)}</b>
    <small>${String(p.hours).replace('.', ',')} ч · ${p.shifts} ${sm(p.shifts)} за месяц</small>${p.stop ? `<small>${esc(p.stop)}</small>` : p.warn.length ? `<small class="w">${esc(p.warn.join(', '))}</small>` : ''}</span><em>${esc(p.from)}–${esc(p.to)}</em></button>`).join('')}</div>`
    : '<p class="sub" style="padding:18px 0">В этот день свободных нет — все на смене, в отпуске или на больничном</p>');
  wrap.querySelectorAll('.fcp').forEach(b => b.onclick = async () => {
    const p = ps[+b.dataset.i];
    if (!await confirmBox(`${p.warn.length ? 'Внимание: ' + p.warn.join(', ') + '. Всё равно позвать' : 'Позвать'}: ${p.name}, ${p.from}–${p.to}?`)) return;
    const all = [...wrap.querySelectorAll('.fcp')], was = all.map(x => x.disabled); all.forEach(x => { x.disabled = true; });
    try {
      const a = await call('cifryInvite', { date: d.day, sh: s.id, name: p.name, need: s.need });
      d.invites = a.invites || [];
      if (wrap.isConnected) closeSheet();
      okMark(); toast('Бот спросил: ' + p.name + '. Ответ придёт в Телеграм');
      if (tab === 'cifry' && cifKey() === key) render();
    } catch (e) { if (!wrap.isConnected) return toast(e.message || 'Не получилось позвать'); all.forEach((x, i) => { x.disabled = was[i]; }); err(e.message || 'Нет связи — попробуй ещё раз'); }
  });
}

// «📄 Отчёт файлом» (с 17.12): нижнее окно — отчёт, точка, период → бот (cifryFile, 24_cifryfile.gs) присылает PDF + Excel в личку.
// Себестоимость можно и по обеим точкам сразу. Свои даты — до вчера, не больше 3 месяцев (проверяет и бот). Ответ: {sent} | {off} | {net} | {err}
const cifF = { rep: 'sales', pt: null, kind: 'week', from: '', to: '' };
function cifFileSheet() {
  const y = cifLast(), mn = addD(y, -365);
  if (!cifF.pt) cifF.pt = cifPt;
  if (!cifF.to) { cifF.to = y; cifF.from = addD(y, -6); }
  closeSheet();
  const wrap = document.createElement('div'); wrap.className = 'sheet-bg'; wrap.id = 'sheet';
  const seg = (name, list, cur) => `<div class="sgm">${list.map(([k, l]) => `<button class="${k === cur ? 'on' : ''}" data-${name}="${k}">${l}</button>`).join('')}</div>`;
  const draw = () => {
    if (cifF.rep === 'sales' && cifF.pt === 'all') cifF.pt = cifPt === 'yandex' ? 'yandex' : 'rassvet';
    const pts = cifF.rep === 'cost' ? CIF_PTS.concat([['all', 'Обе']]) : CIF_PTS;
    const per = { day: 'вчера', week: 'эта неделя по вчера', month: 'этот месяц по вчера' }[cifF.kind];
    wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h2>📄 Отчёт файлом</h2>
      <p class="sub" style="margin-top:4px">Бот пришлёт в личку два файла — PDF и Excel</p>
      <p class="cflbl">Отчёт</p>${seg('ffrep', [['sales', 'Продажи'], ['cost', 'Себестоимость']], cifF.rep)}
      <p class="cflbl">Точка</p>${seg('ffpt', pts, cifF.pt)}
      <p class="cflbl">Период</p>${seg('ffkind', [['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц'], ['range', 'Свои даты']], cifF.kind)}
      ${cifF.kind === 'range' ? `<div class="amount"><span>С</span><input id="ffFrom" type="date" min="${mn}" max="${y}" value="${cifF.from}"></div>
        <div class="amount"><span>По</span><input id="ffTo" type="date" min="${mn}" max="${y}" value="${cifF.to}"></div>` : `<p class="sub" style="margin-top:8px">${per} — сравню с таким же прошлым периодом</p>`}
      ${cifF.rep === 'cost' ? '<p class="sub" style="margin-top:8px">Себестоимость считает iiko по техкартам и ценам прихода — точность зависит от них</p>' : ''}
      <p class="sub" id="ffErr" style="display:none;margin-top:8px;color:var(--warm)"></p>
      <button class="btn" id="ffGo">📨 Прислать в личку</button><button class="btn soft" id="ffNo">Отмена</button></div>`;
    const $ = q => wrap.querySelector(q);
    const pick = (name, key) => wrap.querySelectorAll(`[data-${name}]`).forEach(b => b.onclick = () => { try { tg.HapticFeedback.selectionChanged(); } catch (e) {} cifF[key] = b.dataset[name]; draw(); });
    pick('ffrep', 'rep'); pick('ffpt', 'pt'); pick('ffkind', 'kind');
    if ($('#ffFrom')) { $('#ffFrom').onchange = () => { cifF.from = $('#ffFrom').value; }; $('#ffTo').onchange = () => { cifF.to = $('#ffTo').value; }; }
    $('#ffNo').onclick = () => closeSheet();
    $('#ffGo').onclick = async () => {
      const err = t => { const e = $('#ffErr'); e.textContent = t; e.style.display = ''; haptic('error'); };
      let q = { rep: cifF.rep, kind: cifF.kind, point: cifF.pt, date: y };
      if (cifF.kind === 'range') {
        if (!cifF.from || !cifF.to) return err('Выбери обе даты');
        const [a, b] = cifF.from <= cifF.to ? [cifF.from, cifF.to] : [cifF.to, cifF.from];
        if (b > y) return err('Выбери даты до вчера — сегодняшний день ещё идёт');
        if (diffD(b, a) > 92) return err('Слишком длинный период — не больше 3 месяцев');
        q = Object.assign(q, { from: a, date: b });
      }
      const btn = $('#ffGo'); btn.disabled = true; btn.textContent = '⏳ Собираю файлы…';
      let r = null;
      try { r = await call('cifryFile', q); } catch (e) { r = { err: 'Нет связи — попробуй ещё раз' }; }
      if (!document.getElementById('sheet')) return;
      btn.disabled = false; btn.textContent = '📨 Прислать в личку';
      if (r && r.sent) {
        okMark(); toast(r.sent < r.total ? 'Файл в личке ✓ (Excel не собрался — только PDF)' : 'Файл в личке ✓');
        btn.textContent = '✓ Файл в личке'; btn.disabled = true; setTimeout(closeSheet, 1200); return;
      }
      err(!r ? 'Что-то пошло не так — попробуй ещё раз' : r.off ? 'iiko ещё не подключена' : r.net ? 'iiko сейчас не ответила — попробуй ещё раз' : r.err || 'Что-то пошло не так — попробуй ещё раз');
    };
  };
  draw();
  wrap.onclick = e => { if (e.target === wrap) closeSheet(); };
  document.body.appendChild(wrap);
}
