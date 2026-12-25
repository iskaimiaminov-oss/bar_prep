// Файл «js/19_people.js»: «Управление» → «Сотрудники» (с 25.12): список людей и единая карточка — статус, день рождения, график, админ, вкладки.
// Сюда переехали бывшие вкладка «Команда», «Персонал» и правила человека из настроек графика.
// Права прежние: ключ staff (canStaff) — config, saveStaff, setBirthday, setViewer, removeUser, whoToday; ключ mgmt (me.mgmt) — acList, acSave, grCfg. Бот проверяет сам.
let plN = null, plWas = '', plGrErr = '', plY = 0;   // plN — чья карточка открыта; plWas — слепок графика до правок; черновик графика — grCfgP
let plAdd = null, plEx = null, plBusy = false;       // plAdd — строка нового имени (null — форма закрыта); plEx — правленые слова «не в баре»
const plK = n => String(n == null ? '' : n).toLowerCase().trim();
const plHas = (list, n) => (list || []).some(x => plK(x) === plK(n));
const plGet = (o, n) => { o = o || {}; if (o[n]) return o[n]; const k = Object.keys(o).find(x => plK(x) === plK(n)); return k ? o[k] : ''; };
const plKey = (o, n) => Object.keys(o || {}).find(k => plK(k) === plK(n)) || n;   // как имя уже записано у бота
const plSig = p => p ? JSON.stringify(Object.assign({}, p, { level: 0 })) : '';   // статус живёт отдельно и сохраняется сразу
const plId = id => document.getElementById(id);

// ---- данные ----
// cfg общий с «Заготовками», там могут быть несохранённые правки — поэтому берём только своё
function plMerge(r) { if (!cfg) cfg = r; else ['schedule', 'off', 'extra', 'exclude', 'users', 'viewers', 'statuses', 'bdays'].forEach(k => { if (r[k] !== undefined) cfg[k] = r[k]; }); }
async function plFresh() { plMerge(await call('config')); return cfg; }
async function plLoad() {
  const w = [];
  if (canStaff()) w.push(getCfg());
  if (me.mgmt) {
    if (!acD) w.push(call('acList').then(r => { acD = r; }));
    if (!grCfgD && !plGrErr) w.push(call('grCfg').then(r => { grCfgD = r; }).catch(e => { plGrErr = e.message || 'не загрузилось'; }));   // без графика остальное работает
  }
  await Promise.all(w);
}
// после смены статуса или состава: правила графика перечитать. Черновик не трогали — соберётся заново, трогали — остаётся
async function plSync() {
  if (!me.mgmt) return;
  const dirty = plDirty();
  const [a, g] = await Promise.all([call('acList').catch(() => null), call('grCfg').catch(e => { plGrErr = e.message || 'не загрузилось'; return null; })]);
  if (a) acD = a;
  grCfgD = g; if (g) plGrErr = '';
  if (!dirty) { grCfgP = null; return; }
  const n = g && g.ppl.find(x => x.key === grCfgP.key); if (n) grCfgP.level = n.level;
}
function plPeople() {
  const L = [], by = {}, put = n => { const k = plK(n); if (!k) return {}; if (!by[k]) L.push(by[k] = { name: String(n).trim() }); return by[k]; };
  if (canStaff() && cfg) {
    (cfg.schedule || []).forEach(n => { put(n).sch = true; });
    (cfg.extra || []).forEach(n => { put(n).extra = true; });
    (cfg.users || []).forEach(u => { put(u.name).id = String(u.id); });
    (cfg.off || []).forEach(n => { put(n).off = true; });
  }
  if (me.mgmt && acD) acD.people.forEach(p => { const x = put(p.name); x.ac = p; if (p.id) x.id = String(p.id); });
  if (me.mgmt && grCfgD) grCfgD.ppl.forEach(g => {   // в графике ключ — первое слово имени
    let x = by[plK(g.name)];
    if (!x) { const c = L.filter(y => !y.gr && plK(y.name).split(/\s+/)[0] === plK(g.key)); x = c.length === 1 ? c[0] : put(g.name); }
    x.gr = g;
  });
  L.forEach(x => {
    x.st = x.ac ? x.ac.status || '' : plGet(canStaff() && cfg ? cfg.statuses : me.statuses, x.name);
    x.pt = !!(x.gr && x.gr.pt);   // точка (Яндекс/Узум): в списке доступов её нет, вкладки у неё свои
    x.boss = !!(x.id && acD && acD.boss && !x.ac && plK(x.name) === plK(me.name));   // главный админ смотрит сам на себя: в списке доступов бот его не присылает
    x.vw = !!x.id && !!(canStaff() && cfg) && (cfg.viewers || []).map(String).indexOf(x.id) >= 0;   // стоит ли переключатель «Админ»
    x.adm = x.vw || !!(x.ac && (x.ac.admin || x.ac.viewer));   // Роман — админ и без переключателя
    x.bad = !!(x.id && !x.boss && !x.pt && !x.off && canStaff() && cfg && (cfg.schedule || []).length && !x.sch);
  });
  return L;
}
const plCur = () => plN ? plPeople().find(x => plK(x.name) === plK(plN)) : null;

// ---- черновик графика ----
function plKeep() {
  const p = grCfgP, f = plId('grcFrom'); if (!p || !f) return;
  p.from = f.value;
  [['grcFull', 'full'], ['grcWeE', 'weE'], ['grcSkip', 'skip'], ['grcWe', 'we']].forEach(([id, k]) => { const el = plId(id); if (el) p[k] = el.checked; });
}
function plDirty() { if (!plN || !grCfgP) return false; plKeep(); return plSig(grCfgP) !== plWas; }
function plMark() { const d = plDirty(); document.querySelectorAll('[data-pldr]').forEach(x => { x.hidden = !d; }); }
const plExDirty = () => plEx !== null && !!cfg && plEx.trim() !== (cfg.exclude || []).join(', ');
function plLost() {   // что пропадёт, если уйти (пусто — уходить можно молча)
  return plDirty() ? 'Правки в графике' : plExDirty() ? 'Слова «не в баре»' : plAdd && plAdd.trim() ? 'Имя нового сотрудника' : '';
}
async function plLeave() {   // карточка → список: спросить только про график карточки
  if (plDirty() && !(await confirmBox('Правки в графике не сохранены. Выйти без сохранения?'))) return false;
  plClose(); return true;
}
function plClose() { plN = null; grCfgP = null; plWas = ''; }
function plReset() { plClose(); plGrErr = ''; plAdd = null; plEx = null; }

// ---- список ----
function plRow(x) {
  const g = x.gr, s = [];
  if (x.pt) s.push('📍 точка');
  if (g) s.push(!x.st && !GRC_LV[g.level] ? '⚠️ без статуса — бот не ставит в график' : '', g.skip ? '🚫 не в графике' : '', g.from ? '🗓 выходит с ' + grcDm(g.from) : '', g.we ? '📅 только сб/вс' : '', g.full ? 'фулл можно' : '', g.custom ? '✏️ свои правила' : '', GRC_TS.some(([cd]) => grcOwn(g.t, cd)) ? '⏰ своё время' : '');
  s.push(x.boss ? '👑 полный доступ' : x.adm ? '🛡 админ' : '', x.ac && x.ac.own.length ? '✏️ свои вкладки' : '', x.extra && !x.sch ? 'добавлен вручную' : '', x.id || !(canStaff() || x.ac) ? '' : 'не подключён к боту', x.bad ? '⚠️ имя не как в графике' : '');
  return `<div class="mgrow" role="button" tabindex="0" data-pl="${esc(x.name)}">${avaHtml(x.name)}<div class="mgtxt"><b>${esc(x.name)}${stBadge(x.st)}</b><span>${esc(s.filter(Boolean).join(' · '))}</span></div><span class="mgchev">›</span></div>`;
}
function plListView() {
  const all = plPeople(), on = all.filter(x => !x.off), off = all.filter(x => x.off), cs = canStaff() && cfg;
  let h = `<h2>👥 Сотрудники</h2><p class="sub">Нажми на человека: там всё его, от статуса и дня рождения до ${me.mgmt ? 'графика и вкладок' : 'доступа'}. Кто есть в графике месяца, появляется здесь сам</p>`;
  if (cs) h += plAdd === null ? '<button class="btn soft" id="plAddOpen">＋ Добавить сотрудника</button>'
    : `<h3>Новый сотрудник</h3><p class="sub">Нужно, только если его ещё нет в графике месяца. Бот сам впишет строку с этим именем в таблицу графика</p><div class="grcfrom"><input id="plNew" placeholder="Имя, как в графике" aria-label="Имя нового сотрудника" value="${esc(plAdd)}"><button class="btn" id="plAddGo">Добавить</button></div><button class="btn soft" id="plAddNo">Отмена</button>`;
  let out = card(h) + card(on.length ? on.map(plRow).join('') : '<p class="sub">Пока никого</p>');
  if (off.length) out += `<details class="card"${plListView.open ? ' open' : ''} id="plOff"><summary><div class="pname"><h2>Не работают в баре (${off.length})</h2></div></summary>${off.map(x => `<div class="mgrow">${avaHtml(x.name)}<div class="mgtxt" data-pl="${esc(x.name)}"><b>${esc(x.name)}${stBadge(x.st)}</b></div><button class="tkbtn" data-plback="${esc(x.name)}">Вернуть</button></div>`).join('')}</details>`;
  let c = '';
  if (me.mgmt && acD) c += `<h3>Какие вкладки видит каждый статус</h3>` + acTpls().map(t => `<div class="mgrow" role="button" tabindex="0" data-actpl="${esc(t.st)}"><div class="mgtxt"><b><span class="stb st${ST_LIST.indexOf(t.st)}">${esc(acTplNm(t.st))}</span></b>
    <span>${acTabsW(acN(t.on))}${t.own.length ? ' · ✏️ изменено: ' + t.own.length : ' · как обычно'}</span></div><span class="mgchev">›</span></div>`).join('');
  if (cs) {
    const bd = l => l && l.length ? l.map(n => `<span class="badge">${esc(n)}</span>`).join('') : '<span class="sub">никого</span>';
    c += `<h3>Кого бот отметит сегодня</h3><p class="sub">Поменял график — сначала нажми «Обновить график» на вкладке «Сегодня»</p>${who ? `<p class="sub">Заготовки 14:00–15:30</p>${bd(who.prep)}<p class="sub">Подсчёт в ${esc(who.countAt)}</p>${bd(who.count)}` : ''}<button class="btn soft" id="who">Проверить сегодня</button>
      <h3>Слова «не в баре»</h3><p class="sub">Стоит такое слово в графике — человек в этот день не в баре. Через запятую</p><textarea id="exclude" rows="3" aria-label="Слова «не в баре»">${esc(plEx === null ? (cfg.exclude || []).join(', ') : plEx)}</textarea><button class="btn" id="plExSave">Сохранить слова</button>`;
  }
  return out + (c ? card('<h2>Общее для всех</h2>' + c) : '');
}

// ---- карточка ----
const plSw = (id, t, sub, on) => `<div class="mgrow acrow"><div class="mgtxt"><b>${t}</b><span>${sub}</span></div><label class="mgsw"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} aria-label="${t}"><i></i></label></div>`;
// точка для того, кто видит только «Управление» без людей: управляющий и владелец уходят из графика — карточка пропала бы, вернуть было бы нечем
const plStBtns = x => ST_LIST.filter(s => canStaff() || x.ac || x.st === s || (s !== 'управляющий' && s !== 'владелец')).map(s => `<button data-plst="${esc(s)}" aria-pressed="${x.st === s}" class="chip ${x.st === s ? 'on' : ''}">${esc(ST_LABEL[s])}</button>`).join('');
function plCardView(x) {
  const cs = canStaff() && cfg;
  let out = backBtn('plBack') + card(`<div class="user">${avaHtml(x.name)}<div class="pname"><b>${esc(x.name)}${stBadge(x.st)}</b><span>${x.id ? '✅ подключён к боту' : canStaff() || x.ac ? 'Не подключён к боту' : ''}${x.pt ? ' · 📍 точка' : ''}${x.off ? ' · не работает в баре' : ''}${x.boss ? ' · 👑 полный доступ' : x.adm ? ' · 🛡 админ' : ''}</span></div></div>
    ${x.bad ? '<p class="sub">⚠️ Имя не как в графике: бот не нашёл однозначную строку, поправь имя вручную</p>' : ''}`);
  // Основное
  let h = `<h2>Основное</h2><h3>Статус</h3><div class="sgm">${plStBtns(x)}</div><p class="sub" style="margin-top:8px">${x.st ? '' : 'Статуса нет.' + (x.gr && GRC_LV[x.gr.level] ? ' Для графика бот считает: ' + GRC_LV[x.gr.level] + '.' : '') + ' '}От статуса зависят вкладки и смены. Нажми ещё раз, чтобы снять</p>`;
  if (cs) {
    const b = plGet(cfg.bdays, x.name);
    h += `<div class="mgrow acrow"><div class="mgtxt"><b>🎂 День рождения</b><span>день и месяц</span></div><input class="bdin" id="plBd" aria-label="День рождения" placeholder="дд.мм" inputmode="numeric" maxlength="5" value="${b ? b.slice(3) + '.' + b.slice(0, 2) : ''}"></div>`;
  }
  out += card(h) + plGrView(x);
  // Доступ
  h = '';
  if (cs && !x.boss) h += x.id ? plSw('plAdm', '🛡 Админ', 'видит историю закрытий и фото, ставит задачи, создаёт события', x.vw) : '<p class="sub">Не подключён к боту — админом сделать нельзя</p>';
  if (x.boss) h += '<p class="sub">👑 Полный доступ: видит все вкладки, галочки не нужны</p>';
  else if (x.ac) h += `<h3>Вкладки</h3>${x.id ? '' : '<p class="sub">Галочки заработают, когда подключится к боту</p>'}` + acTabsHtml(x.ac, false);
  else if (me.mgmt && x.pt) h += '<p class="sub">📍 У точки свои вкладки, здесь они не настраиваются</p>';
  else if (me.mgmt) h += '<p class="sub">Вкладки этого человека здесь не настраиваются</p>';
  if (h) out += card('<h2>Доступ</h2>' + h);
  // точку из команды не убираем: её строки в графике бара нет
  if (cs && x.off) out += card(`<h2>Не работает в баре</h2><button class="btn" data-plback="${esc(x.name)}">Вернуть в команду</button>`);
  else if (cs && !x.boss && (x.sch || x.extra)) out += card('<h2>Больше не работает</h2><p class="sub">Бот перестанет его отмечать. Настройки останутся, вернуть можно в конце списка</p><button class="btn soft" id="plOut">Убрать из команды</button>');
  if (cs && x.id && !x.boss) out += card('<h2>Связь с ботом</h2><p class="sub">Человек перестанет получать сообщения и видеть приложение, пока не подключится заново</p><button class="btn soft" id="plRm">Отключить от бота</button>');
  return out;
}
function plGrView(x) {
  if (!me.mgmt) return '';
  const c = grCfgD, T = '<h2>График</h2>';
  if (!c) return card(T + `<p class="sub">Не загрузился: ${esc(plGrErr)}</p><button class="btn soft" id="plGrRe">Повторить</button>`);
  if (!x.gr) { grCfgP = null; return card(T + `<p class="sub">${x.st === 'управляющий' || x.st === 'владелец' ? 'Управляющих и владельцев бот в график не ставит' : x.off ? 'Не работает в баре — в график не ставится' : 'Этого имени пока нет в графике. Настройки появятся, когда оно там будет'}</p>`); }
  if (!grCfgP || grCfgP.key !== x.gr.key) { grCfgP = JSON.parse(JSON.stringify(x.gr)); plWas = plSig(grCfgP); }
  const p = grCfgP, dirty = plSig(p) !== plWas;
  const cells = [1, 2, 3, 4, 5, 6, 7].map(w => `<tr><th>${GRC_WD[w]}</th>${GRC_SH.map(([s, nm]) => {
    const st = grcState((p.grid[w] || {})[s]);
    return `<td><button class="grcell ${st}" data-grcc="${w}:${s}" aria-label="${GRC_WD[w]}, ${nm}: ${GRC_IC[st]}">${GRC_IC[st]}</button></td>`; }).join('')}</tr>`).join('');
  return card(`${T}<p class="sub">Здесь правки сохраняются кнопкой внизу блока, остальное в карточке — сразу</p>
    <h3>Выходит с</h3><p class="sub">Новенький или после отпуска: до этой даты бот не ставит смены. Пусто — работает как обычно</p>
    <div class="grcfrom"><input type="date" id="grcFrom" aria-label="Выходит с" value="${esc(p.from || '')}"><button class="btn soft" id="grcFromX">Очистить</button></div>
    <h3>Смены по дням недели</h3><p class="sub">Нажми на клетку — слово меняется по кругу: <b>можно</b> — ставит обычно · <b>реже</b> — можно, но лучше другого · <b>редко</b> — только если есть дыра · <b>очень редко</b> — самый крайний случай · <b>нельзя</b> — никогда</p>
    <table class="grcgrid"><tr><th></th>${GRC_SH.map(s => `<th>${s[1]}</th>`).join('')}</tr>${cells}</table>
    <button class="btn soft" id="grcByLv">Заполнить как обычно${GRC_LV[p.level] ? ' у статуса «' + GRC_LV[p.level] + '»' : ''}</button>
    ${c.times ? `<h3>⏰ Время смен</h3><p class="sub">Своё время — только у этого человека. У открытия меняется конец, у закрытия — начало</p>
    <div class="grlist2">${GRC_TS.map(([cd, nm]) => `<div class="grrow grcp" role="button" tabindex="0" data-grcot="${cd}"><div class="grday"><b>${grcOwn(p.t, cd) ? '<i class="grcdot"></i>' : ''}${nm}</b><span>${esc(grcTLine(p.t, cd, c.times))}</span></div><span class="grbtn">›</span></div>`).join('')}</div>` : ''}
    <h3>Ещё</h3>
    ${p.pt ? `<label class="grctg"><input type="checkbox" id="grcWe" ${p.we ? 'checked' : ''}> В Рассвете только сб/вс (будни — на точке)</label>` : ''}
    <label class="grctg"><input type="checkbox" id="grcFull" ${p.full ? 'checked' : ''}> Можно фулл (утро + закрытие), только если иначе никак</label>
    ${p.level === 'T' ? `<label class="grctg"><input type="checkbox" id="grcWeE" ${p.weE ? 'checked' : ''}> Стажёру можно закрывать в пт–вс</label>` : ''}
    <label class="grctg"><input type="checkbox" id="grcSkip" ${p.skip ? 'checked' : ''}> Не ставить в график (бот его пропускает)</label>
    <p class="sub" data-pldr ${dirty ? '' : 'hidden'}>✏️ Есть несохранённые правки в графике</p>
    <button class="btn" id="grcPSave">Сохранить график</button>
    <button class="btn soft" id="grcPNo" data-pldr ${dirty ? '' : 'hidden'}>Отменить правки</button>
    ${p.custom ? '<button class="btn soft" id="grcPReset">↩️ Вернуть правила как были</button>' : ''}`);
}
async function plView() {
  await plLoad(); plKeep();
  if (acEd && me.mgmt) return acEdView();
  if (plN) { const x = plCur(); if (x) return plCardView(x); plClose(); }
  return plListView();
}

// ---- нажатия ----
const plGo = y => { render.toTop = true; return render().then(() => window.scrollTo(0, y || 0)); };
const plRe = () => { plKeep(); const y = window.scrollY; return render().then(() => window.scrollTo(0, y)); };
// одно действие за раз: второе нажатие, пока бот отвечает, не проходит
async function plDo(fn, undo) {
  if (plBusy) { if (undo) undo(); return; }
  plBusy = true;
  try { await fn(); haptic('success'); plBusy = false; await plRe(); }
  catch (e) { plBusy = false; if (undo) undo(); toast(e.message); }
}
// списки «не работают» и «добавлены вручную» бот пишет целиком — поэтому берём свежие и меняем одного. Слова «не в баре» не шлём: тогда бот их не трогает
async function plLists(edit) {
  await plFresh();
  const d = { off: (cfg.off || []).slice(), extra: (cfg.extra || []).slice() };
  edit(d);
  const r = await call('saveStaff', d);
  cfg.off = d.off; cfg.extra = (r && r.extra) || d.extra; if (r && r.schedule) cfg.schedule = r.schedule;
  await plSync();
}
const plNot = (list, n) => list.filter(x => plK(x) !== plK(n));
async function plBack(n) {
  try { await plFresh(); } catch (e) { return toast(e.message); }
  const add = !plHas(cfg.schedule, n);   // в графике месяца его нет — возвращаем как добавленного вручную
  if (add && !(await confirmBox('Вернуть «' + n + '»? В графике этого месяца его нет — бот впишет строку с этим именем в таблицу графика'))) return;
  await plDo(async () => { await plLists(d => { d.off = plNot(d.off, n); if (add && !plHas(d.extra, n)) d.extra.push(n); }); toast('Снова работает в баре ✅'); });
}

function plBind() {
  document.querySelectorAll('#main [role="button"]').forEach(r => { r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); r.click(); } }; });
  if (acEd && me.mgmt) return acBind();
  const x = plCur();
  if (x) return plCardBind(x);
  document.querySelectorAll('[data-pl]').forEach(r => r.onclick = () => { plY = window.scrollY; plClose(); plN = r.dataset.pl; plGo(0); });
  document.querySelectorAll('[data-actpl]').forEach(r => r.onclick = () => { mgY = window.scrollY; acEd = { t: r.dataset.actpl }; plGo(0); });
  document.querySelectorAll('[data-plback]').forEach(b => b.onclick = () => { b.disabled = true; plBack(b.dataset.plback).then(() => { b.disabled = false; }); });
  const of = plId('plOff'); if (of) of.ontoggle = () => { plListView.open = of.open; };
  const ao = plId('plAddOpen'); if (ao) ao.onclick = () => { plAdd = ''; plRe().then(() => { const i = plId('plNew'); if (i) i.focus(); }); };
  const nw = plId('plNew'); if (nw) nw.oninput = () => { plAdd = nw.value; };
  const an = plId('plAddNo'); if (an) an.onclick = () => { plAdd = null; plRe(); };
  const ag = plId('plAddGo'); if (ag) ag.onclick = async () => {
    const n = String(plAdd || '').trim(); if (!n) return toast('Впиши имя');
    ag.disabled = true;
    await plDo(async () => {
      await plFresh();
      if (plHas(cfg.off, n)) { plAdd = null; plListView.open = true; throw new Error('Такой уже есть в «Не работают в баре» — нажми там «Вернуть»'); }
      if (plHas(cfg.schedule, n) || plHas(cfg.extra, n)) throw new Error('Такой сотрудник уже есть');
      await plLists(d => { d.extra.push(n); });
      plAdd = null; toast('Добавлен ✅');
    });
    if (ag.isConnected) { ag.disabled = false; if (plAdd === null) plRe(); }
  };
  const ex = plId('exclude'); if (ex) ex.oninput = () => { plEx = ex.value; };
  const es = plId('plExSave'); if (es) es.onclick = async () => {
    const exclude = plId('exclude').value.split(',').map(s => s.trim()).filter(Boolean);
    es.disabled = true;
    await plDo(async () => { await plFresh(); await call('saveStaff', { off: cfg.off || [], extra: cfg.extra || [], exclude }); cfg.exclude = exclude; plEx = null; toast('Сохранено ✅'); });
    es.disabled = false;
  };
  const wh = plId('who'); if (wh) wh.onclick = async () => {
    wh.disabled = true; wh.textContent = 'Смотрю график…';
    try { who = await call('whoToday'); plRe(); } catch (e) { toast(e.message); wh.disabled = false; wh.textContent = 'Проверить сегодня'; }
  };
}

function plCardBind(x) {
  plId('plBack').onclick = async () => { if (await plLeave()) plGo(plY); };
  // статус — сразу
  document.querySelectorAll('[data-plst]').forEach(b => b.onclick = () => plDo(async () => {
    const s = x.st === b.dataset.plst ? '' : b.dataset.plst;
    if (me.mgmt) {
      const n = plKey(me.statuses, x.ac ? x.ac.name : x.name);   // бот пишет и стирает по точному ключу
      acD = await call('acStatus', { name: n, status: s });
      [me.statuses, cfg && cfg.statuses].forEach(o => { if (!o) return; Object.keys(o).forEach(k => { if (plK(k) === plK(n)) delete o[k]; }); if (s) o[n] = s; });
    } else { const r = await call('setStatus', { name: plKey(cfg && cfg.statuses, x.name), status: s }); if (cfg) cfg.statuses = r.statuses; me.statuses = r.statuses; }
    await plSync();
  }));
  // день рождения: можно набирать только цифры — точка ставится сама (2210 → 22.10)
  const bd = plId('plBd');
  if (bd) {
    bd.oninput = () => { const g = bd.value.replace(/\D/g, '').slice(0, 4); bd.value = g.length > 2 ? g.slice(0, 2) + '.' + g.slice(2) : g; };
    bd.onchange = async () => {
      const g = bd.value.replace(/\D/g, ''), dd = g.length === 4 ? +g.slice(0, 2) : g.length === 3 ? +g.slice(0, 1) : 0, mm = g.length === 4 ? +g.slice(2) : g.length === 3 ? +g.slice(1) : 0;
      if (g && !(dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12)) return toast('Введи день и месяц, например 2210 → 22.10');
      const two = n => String(n).padStart(2, '0'); if (g) bd.value = two(dd) + '.' + two(mm);
      const old = plKey(cfg.bdays, x.name);
      try { const r = await call('setBirthday', { name: old, date: g ? two(mm) + '-' + two(dd) : '' }); if (cfg) cfg.bdays = r.bdays; if (homeData) homeData.bdays = r.bdays; toast(g ? 'День рождения сохранён 🎂' : 'Удалено'); } catch (e) { toast(e.message); }
    };
  }
  const ad = plId('plAdm'); if (ad) ad.onchange = async () => {
    const on = ad.checked, undo = () => { ad.checked = !on; };
    if (on && !(await confirmBox('Сделать админом? Он увидит отчёты закрытий, сможет ставить задачи и создавать события. Менять заготовки и закрывать смену не сможет.'))) return undo();
    plDo(async () => { const r = await call('setViewer', { id: x.id, on }); if (cfg) cfg.viewers = r.viewers; if (me.mgmt) acD = await call('acList'); }, undo);
  };
  if (x.ac) acTabsBind({ name: x.ac.name }, 'Убрать личные галочки? Останется как по шаблону статуса', plRe);
  const rm = plId('plRm'); if (rm) rm.onclick = async () => {
    if (!(await confirmBox('Отключить сотрудника от бота?'))) return;
    plDo(async () => { await call('removeUser', { id: x.id }); await plFresh(); await plSync(); toast('Отключён от бота'); });
  };
  const dl = plId('plOut'); if (dl) dl.onclick = async () => {
    if (!(await confirmBox('Убрать «' + x.name + '» из команды? Настройки останутся, вернуть можно в конце списка' + (plDirty() ? '. Несохранённые правки графика пропадут' : '')))) return;
    plDo(async () => {
      await plLists(d => { d.extra = plNot(d.extra, x.name); if (!plHas(d.off, x.name)) d.off.push(x.name); });
      plClose(); plListView.open = true; toast('Убрал из команды');
    });
  };
  document.querySelectorAll('[data-plback]').forEach(b => b.onclick = () => plBack(b.dataset.plback));
  // график — черновик и своя кнопка
  const re = plId('plGrRe'); if (re) re.onclick = () => { plGrErr = ''; plRe(); };
  const p = grCfgP; if (!p || !plId('grcPSave')) return;
  ['grcFrom', 'grcWe', 'grcFull', 'grcWeE', 'grcSkip'].forEach(id => { const el = plId(id); if (el) el.onchange = plMark; });
  document.querySelectorAll('[data-grcc]').forEach(b => b.onclick = () => {
    const [w, s] = b.dataset.grcc.split(':'), g = p.grid[w] = p.grid[w] || {}, nv = GRC_NEXT[grcState(g[s])];
    if (nv == null) delete g[s]; else g[s] = nv;
    try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
    plRe();
  });
  document.querySelectorAll('[data-grcot]').forEach(r => r.onclick = () => { plKeep(); grcOpenT(r.dataset.grcot); });
  plId('grcFromX').onclick = () => { plId('grcFrom').value = ''; plRe(); };
  plId('grcByLv').onclick = () => { if (!grCfgD.lv[p.level]) return toast('Сначала выбери статус'); p.grid = JSON.parse(JSON.stringify(grCfgD.lv[p.level])); plRe(); };
  plId('grcPNo').onclick = () => { plId('grcFrom').id = ''; grCfgP = null; plRe(); };
  const save = (btn, payload, ok) => { btn.disabled = true; return plDo(async () => {
    grCfgD = await call('grCfgSave', payload); grCfgP = null;
    toast(grCfgD.note ? ok + '\n' + grCfgD.note : ok, grCfgD.note ? 7000 : 0);
  }).then(() => { btn.disabled = false; }); };
  // статус (level) не шлём: он задаётся в «Основном», иначе сохранение графика перетёрло бы его
  plId('grcPSave').onclick = e => { plKeep(); save(e.target, { person: { name: p.name, key: p.key, from: p.from, skip: p.skip, full: p.full, weE: p.weE, grid: p.grid, t: p.t || {}, we: p.pt ? !!p.we : undefined } }, 'Сохранил — учту при следующем «Составить» ✅'); };
  const pr = plId('grcPReset'); if (pr) pr.onclick = async () => { if (await confirmBox('Вернуть правила «' + p.name + '» как были? Статус останется')) save(pr, { reset: p.name }, 'Вернул как было'); };
}
