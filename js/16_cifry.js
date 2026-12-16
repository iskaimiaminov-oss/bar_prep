// Файл «js/16_cifry.js»: вкладка «📈 Цифры» — отчёты из iiko (бот: 22_iiko.gs → мост iiko-bridge)
// Пока один отчёт — «Продажи»: день / неделя / месяц, выручка, чеки, средний чек с % к прошлому периоду, хиты по группам, оплаты.
// Ответ бота cifrySales: {off} — iiko не подключена; {net} — мост не ответил; иначе данные (формат — в 22_iiko.gs, ikSales)
let cifRep = 'sales', cifKind = 'day';
const cifMem = {};   // kind → { at, d }: переключил день/неделю/месяц туда-обратно — без повторного запроса 5 минут
const CIF_KINDS = [['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц']];
const CIF_PAY = [['cash', '💵 Наличка'], ['card', '💳 Терминал'], ['transfer', '📲 Перевод']];
const cifPct = p => {   // доля 0.065 → «▲ 6,5%», null — сравнения нет
  if (typeof p !== 'number' || !isFinite(p)) return '';
  const v = Math.round(Math.abs(p) * 1000) / 10, s = String(v).replace('.', ',');
  return `<span class="cfpct ${p > 0.0005 ? 'up' : p < -0.0005 ? 'down' : ''}">${p > 0.0005 ? '▲' : p < -0.0005 ? '▼' : '='} ${s}%</span>`;
};
const cifShare = x => Math.round((Number(x) || 0) * 100) + '%';
function cifHead() {
  return card(`<h2>📈 Цифры</h2><p class="sub">Данные из iiko — обновляются при каждом открытии</p>
    <div class="chips"><button class="chip on" data-cfrep="sales">Продажи</button></div>
    <div class="cfkinds">${CIF_KINDS.map(([k, l]) => `<button class="${k === cifKind ? 'on' : ''}" data-cfkind="${k}">${l}</button>`).join('')}</div>`);
}
function cifSales(d) {
  const k = d.kind || cifKind;
  const top = card(`<p class="cflbl">${esc(String(d.label || '').replace(/^./, c => c.toUpperCase()))}</p>
    <div class="cfbig">${cu('cf:rev:' + k, d.revenue, 'money')}</div>
    <div class="cfrow0">выручка ${cifPct(d.pct && d.pct.revenue)}</div>
    <div class="cfgrid">
      <div class="stat"><b>${cu('cf:chk:' + k, d.checks, 'int')}</b><span>чеков ${cifPct(d.pct && d.pct.checks)}</span></div>
      <div class="stat"><b>${cu('cf:avg:' + k, d.avg, 'money')}</b><span>средний чек ${cifPct(d.pct && d.pct.avg)}</span></div></div>
    ${d.prevLabel ? `<p class="sub" style="margin:10px 0 0">Сравниваю с: ${esc(d.prevLabel)} — ${esc(money((d.prev || {}).revenue))}, ${(d.prev || {}).checks || 0} чеков</p>` : ''}`);
  const groups = (d.groups || []).length ? card(`<h2>🏆 Хиты по группам</h2><p class="sub">Группы — по выручке, внутри — топ-3 по штукам</p>` +
    d.groups.map(g => `<div class="cfgrp"><div class="cfgh"><b>${esc(g.group)}</b><span>${esc(money(g.sum))} · ${cifShare(g.share)}</span></div>
      <div class="cfbar"><i style="width:${Math.max(2, Math.min(100, Math.round((g.share || 0) * 100)))}%"></i></div>
      ${(g.items || []).map((it, i) => `<div class="cfit"><span>${i + 1}. ${esc(it.name)}</span><em>${it.qty} шт · ${esc(money(it.sum))}</em></div>`).join('')}</div>`).join(''))
    : card(`<h2>🏆 Хиты по группам</h2>${emptyMini('Продаж за этот период пока нет')}`);
  const p = d.pay || {}, all = CIF_PAY.reduce((a, [x]) => a + (Number(p[x]) || 0), 0) + (Number(p.yandex) || 0);
  const prow = (l, v, note) => `<div class="cfpay"><span>${l}${note ? `<small>${note}</small>` : ''}</span><b>${esc(money(v))}</b><em>${all ? Math.round((Number(v) || 0) / all * 100) + '%' : ''}</em></div>`;
  const pay = card(`<h2>💳 Оплаты</h2>${CIF_PAY.map(([x, l]) => prow(l, p[x])).join('')}
    <div class="cfsep"></div>${prow('🛵 Доставка (Яндекс)', p.yandex, 'деньги приходят от Яндекса, в кассе их нет')}`);
  return top + groups + pay;
}
function cifOff() {
  return card(`<div class="empty"><div class="icon"><i class="bird"></i><em>🔌</em></div><h2>iiko ещё не подключена</h2>
    <p class="sub">Как только подключим iiko к боту, здесь появятся продажи за день, неделю и месяц</p></div>`);
}
function cifNet() {
  return `<div class="card netc">${WIFI.replace('class="wifi"', 'class="wifi off"')}<b>Нет связи с iiko</b>
    <p class="sub">Не получилось достать цифры — попробуй ещё раз</p><button class="btn soft" data-retry>Повторить</button></div>`;
}
Object.assign(views, {
  async cifry() {
    const m = cifMem[cifKind];
    let d = m && Date.now() - m.at < 5 * 60e3 ? m.d : null;
    if (!d) {
      try { d = await call('cifrySales', { kind: cifKind }); } catch (e) { return cifHead() + cifNet(); }
      if (d && !d.off && !d.net) cifMem[cifKind] = { at: Date.now(), d };
    }
    if (!d || d.off) return cifHead() + cifOff();
    if (d.net) return cifHead() + cifNet();
    return cifHead() + cifSales(d);
  }
});
Object.assign(binds, {
  cifry() {
    document.querySelectorAll('[data-cfkind]').forEach(b => b.onclick = () => {
      if (b.dataset.cfkind === cifKind) return;
      try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
      cifKind = b.dataset.cfkind; render();
    });
    const rb = document.querySelector('#main [data-retry]');
    if (rb) rb.addEventListener('click', () => { delete cifMem[cifKind]; });
  }
});
