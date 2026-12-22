// Файл «js/08_grafik.js»: вкладка «График» (автографик, пожелания выходных)
Object.assign(views, {
  async grafik() {
    grD = grD || await call('grafik');
    const d = grD, r = d.req;
    const dayS = s => new Date(s + 'T12:00:00Z').toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
    const dmS = s => s.slice(8, 10) + '.' + s.slice(5, 7);
    const range = (a, b) => { const out = []; for (let x = a; x <= b && out.length < 40; x = addD(x, 1)) out.push(x); return out; };
    let out = '';
    // сотрудник: отметить желаемые выходные
    const pv = d.isAdmin && grPrev;   // админ смотрит, как видят сотрудники
    if (pv || (r && r.open && (d.inList || !d.isAdmin))) {
      const rr = pv ? grPrev : r, mineD = pv ? null : d.mine, days = pv ? grPrev.days : d.days;
      if (!grSel) { grSel = new Set((mineD && mineD.d) || []); }
      // список дней: день недели и число, сколько ещё можно взять выходных, кнопка «Выходной»
      // 🌴 мой выходной · 🔒 мест нет (можно заявление) · ⏳ заявление ждёт · ✅ заявление одобрено
      const info = x => (days || []).find(y => y.date === x) || { free: true, left: null, z: '' };
      const wdL = s => new Date(s + 'T12:00:00Z').toLocaleDateString('ru-RU', { weekday: 'long', timeZone: 'UTC' });
      const dnL = s => new Date(s + 'T12:00:00Z').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
      const places = n => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'место' : [2, 3, 4].indexOf(n % 10) >= 0 && (n % 100 < 12 || n % 100 > 14) ? 'места' : 'мест');
      const chips = range(rr.from, rr.to).filter(x => pv || !d.maxOff || d.maxOff >= 3 || (days || []).some(y => y.date === x)).map(x => {
        const i = info(x), mine = grSel.has(x), left = i.left == null ? null : Math.max(0, i.left - (mine ? 1 : 0));
        let btn;
        if (!mine && (i.z === 'ok' || i.z === 'wait')) btn = `<button class="grbtn ${i.z === 'ok' ? 'on' : 'busy'}" data-grz-st="${i.z}">${i.z === 'ok' ? '✅ Одобрено' : '⏳ Заявление'}</button>`;
        else if (!mine && !i.free) btn = `<button class="grbtn busy" data-grbusy="${x}">🔒 Занято</button>`;
        else btn = `<button class="grbtn ${mine ? 'on' : ''}" data-grday="${x}">${mine ? '🌴 Выходной' : 'Выходной'}</button>`;
        const sub = left == null ? '' : !mine && !i.free ? 'мест нет — можно заявление' : left ? 'ещё можно: ' + places(left) : 'мест больше нет';
        return `<div class="grrow${mine ? ' on' : ''}"><div class="grday"><b>${esc(wdL(x))}</b><span>${esc(dnL(x))}${sub ? ' · ' + sub : ''}</span></div>${btn}</div>`;
      }).join('');
      const zForm = grZ ? card(`<h2>📝 Заявление на выходной</h2><p class="sub">${esc(dayS(grZ))} уже занят — в один день могут отдыхать не все, иначе некому работать. Если очень нужно — напиши причину, админ решит и бот пришлёт ответ</p>
        <div class="form"><textarea id="grZr" rows="3" maxlength="300" placeholder="Например: запись к врачу, экзамен"></textarea></div>
        <div class="two"><button class="btn" id="grZSend">Отправить админу</button><button class="btn soft" id="grZNo">Отмена</button></div>`) : '';
      out += card(`${pv ? '<p class="sub" style="margin:0 0 8px;color:var(--warm)">👀 Предпросмотр — так увидят сотрудники. Нажимать можно, но ничего не сохранится</p>' : ''}<h2>🗓 Желаемые выходные</h2><p class="sub">График на ${dmS(rr.from)}–${dmS(rr.to)}. ${!pv && d.maxOff === 2 ? 'Обычно ты выходишь в субботу и воскресенье. Если нужен выходной — отметь один или оба дня' : 'Отметь дни, когда хочешь отдыхать'}, до <b>${esc(rr.dlText)}</b> — бот постарается учесть. В один день могут отдыхать не все: если мест нет (🔒), можно подать заявление</p>
        <div class="grlist2">${chips}</div>
        <div class="form"><label>Комментарий для админа (необязательно)<textarea id="grNote" rows="2" maxlength="300" placeholder="Например: в пятницу могу только с 16:00">${esc(grForm.note != null ? grForm.note : (mineD && mineD.note) || '')}</textarea></label></div>
        <button class="btn" id="${pv ? 'grPrevSave' : 'grSave'}">${mineD && mineD.done ? 'Сохранить изменения' : 'Сохранить'}</button>
        ${pv ? '<button class="btn soft" id="grPrevOff">Закрыть предпросмотр</button>' : ''}
        ${mineD && mineD.done ? `<p class="sub" style="margin-top:10px">✅ Записано: ${mineD.d.length ? mineD.d.map(dmS).join(', ') : 'без пожеланий'}</p>` : ''}`) + zForm;
    } else if (r && !r.open && !d.isAdmin) out += empty('🗓', 'Сбор выходных закончен', `Пожелания на ${dmS(r.from)}–${dmS(r.to)} собраны — скоро будет график`);
    else if (!d.isAdmin) out += empty('🗓', 'Сейчас сбор выходных не идёт', 'Когда админ начнёт составлять график, бот пришлёт сообщение — отметишь дни здесь или кнопками в чате');
    // «🏖 Запрос на отпуск» — всегда, всем, у кого есть вкладка (с 01.12). Решает главный админ или Роман — кто первый
    if (!pv) {
      const V = grVac || (grVac = { t: 'o', from: '', to: '', c: '' }), today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
      const ST = x => x.st === 'ok' ? '✅ Одобрено' + (x.by ? ' · ' + esc(x.by) : '') : x.st === 'no' ? '❌ Отказано' + (x.by ? ' · ' + esc(x.by) : '') : '⏳ Ждёт решения';
      const mineV = (d.vacs || []).map(x => `<div class="revrow${x.st === 'wait' ? ' attn' : ''}"><div class="grow"><b>${x.t === 'b' ? '🤒 Больничный' : '🏖 Отпуск'} · ${esc(x.from === x.to ? dmS(x.from) : dmS(x.from) + '–' + dmS(x.to))}</b>
        ${x.c ? `<div class="olog">💬 «${esc(x.c)}»</div>` : ''}<div>${ST(x)}</div></div></div>`).join('');
      out += card(`<h2>🏖 Запрос на отпуск</h2><p class="sub">Выбери даты и напиши, по какому поводу. Подтвердит админ или Роман — бот впишет отпуск в график и не поставит тебя на смены</p>
        <div class="two"><button class="grbtn ${V.t === 'o' ? 'on' : ''}" data-grvt="o">🏖 Отпуск</button><button class="grbtn ${V.t === 'b' ? 'on' : ''}" data-grvt="b">🤒 Больничный</button></div>
        <div class="form two"><label>С<input type="date" id="grVFrom" min="${today}" value="${esc(V.from || '')}"></label><label>По<input type="date" id="grVTo" min="${today}" value="${esc(V.to || '')}"></label></div>
        <div class="form"><label>Комментарий<textarea id="grVC" rows="2" maxlength="200" placeholder="Например: свадьба брата, еду домой">${esc(V.c || '')}</textarea></label></div>
        <button class="btn" id="grVSend">Отправить на подтверждение</button>
        ${mineV ? `<h2 style="margin-top:16px">Мои заявки</h2>${mineV}` : ''}`);
    }
    if (!d.isAdmin) return out;
    // заявки, где нужно решение админа (заявления, отпуск/больничный, замены) — самым верхом (с 26.11)
    const pend = d.pend || [];
    if (pend.length) out = card(`<h2>🔔 Ждут твоего решения (${pend.length})</h2>` + pend.map(x => `<div class="revrow attn"><div class="grow"><b>${esc(x.name)}</b> · ${esc(dmS(x.date))}<div>${esc(x.text)}</div></div>
      ${d.canEdit || (x.kind === 'vac' && d.canVac) ? `<button class="tkbtn" data-grdec="${esc(x.kind + '|' + x.id)}" data-ok="1">✅</button><button class="tkbtn" data-grdec="${esc(x.kind + '|' + x.id)}" data-ok="0" style="margin-left:6px">❌</button>` : ''}</div>`).join('')) + out;
    if (!d.canEdit) out += `<p class="sub" style="margin:0 0 8px">👀 График — только просмотр: составляет и меняет админ</p>`;
    else if (me.mgmt) out += `<button class="btn soft" id="grCfgBtn">⚙️ Настройки графика — в «Управлении»</button>`;
    // админ: по дням — сколько выходных занято (из скольки можно) и кто взял
    if (r && r.open) {   // сбор закрыт — кто какие выходные взял, админу уже не показываем
      const wdL = s => new Date(s + 'T12:00:00Z').toLocaleDateString('ru-RU', { weekday: 'long', timeZone: 'UTC' });
      const dnL = s => new Date(s + 'T12:00:00Z').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
      const rows = (d.days || []).map(x => { const n = (x.names || []).length, full = x.cap != null && n >= x.cap;
        return `<div class="grrow"><div class="grday"><b>${esc(wdL(x.date))}</b><span>${esc(dnL(x.date))}${n ? ' · 🌴 ' + esc(x.names.join(', ')) : ''}</span></div><span class="grbtn ${full ? 'on' : ''}">${n}${x.cap != null ? ' из ' + x.cap : ''}</span></div>`; }).join('');
      const zl = (d.answers || []).flatMap(w => (w.z || []).map(z => `<br>📝 ${esc(w.name)}, ${dmS(z.date)}: ${z.st === 'ok' ? '✅ одобрено' : z.st === 'no' ? '❌ отказано' : '⏳ ждёт решения'} — «${esc(z.r)}»`)).join('');
      out += card(`<h2>🗓 Выходные ${dmS(r.from)}–${dmS(r.to)}</h2><p class="sub">${r.open ? 'Сбор идёт до ' + esc(r.dlText) + '. График бот составит, когда нажмёшь кнопку' : r.done ? 'Сбор закрыт' : 'Сбор закончен'}. Справа — сколько выходных взяли из скольки можно</p>
        <div class="grlist2">${rows}</div>
        ${(d.wait || []).length ? `<p class="sub" style="margin-top:10px">Ещё не ответили: ${esc(d.wait.join(', '))}</p>` : ''}${zl ? `<p class="sub" style="margin-top:6px">Заявления:${zl}</p>` : ''}
        ${r.open && !d.job && d.canEdit ? `<p class="sub" style="margin-top:10px">Не хочешь ждать — составь по тем выходным, что уже отметили. Сбор не закроется: кто не ответил — 5/2, отмечать можно до ${esc(r.dlText)}. Новые выходные бот учтёт, только если нажмёшь ещё раз</p>
          <button class="btn" id="grNowBtn">${d.draft && d.draft.from === r.from && d.draft.status === 'done' ? '🔄 Пересоставить с новыми выходными' : '🧩 Составить график сейчас'}</button>
          <p class="sub" style="margin-top:12px">График уже готов (ботом или руками в таблице)? Можно закрыть сбор раньше — отмечать выходные больше не смогут</p>
          <button class="btn soft" id="grDoneBtn">✅ График готов, закрыть сбор</button>` : ''}`);
    } else if (!r) out += empty('🗓', 'Сбор выходных сейчас не идёт', 'Каждую пятницу в 12:00 бот сам открывает сбор на следующую неделю (до субботы 18:00). График составляет только по твоей кнопке');
    // админ: начать сбор на следующую неделю раньше пятницы
    const nx = d.next;
    if (nx && !nx.err && d.canEdit) out += card(`<h2>🚀 Сбор на ${dmS(nx.from)}–${dmS(nx.to)}</h2><p class="sub">${nx.ahead ? 'Заранее, на неделю вперёд' : 'Не ждать пятницы'}: бот сразу напишет команде, примет выходные до ${esc(nx.dlText)}, напомнит. График — по твоей кнопке. В пятницу второй сбор не откроется</p><button class="btn" id="grStartNext">🗓 Открыть сбор на ${dmS(nx.from)}–${dmS(nx.to)}</button>`);
    // админ: составленный график
    const dr = d.draft;
    if (d.job) out += card(`<h2>⏳ Составляю график…</h2><p class="sub">Это займёт пару минут — пришлю в бот</p><button class="btn soft" id="grReload">🔄 Обновить</button>`);
    else if (dr) {
      const st = { done: '✅ внесён в лист «' + dr.month + '»', new: 'ждёт решения', approved: '✅ утверждён — перенесён в лист «' + dr.month + '»', manual: '✍️ оставлен — правишь сам' }[dr.status] || dr.status;
      out += card(`<h2>🧩 График ${dmS(dr.from)}–${dmS(dr.to)}</h2><p class="sub">Лист «${esc(dr.sheet)}» · ${esc(st)}</p>
        ${dr.mode ? `<p class="sub">⚙️ Режим: ${esc(dr.mode)}</p>` : ''}
        ${dr.wishes ? `<p class="sub">🌴 Желаемые выходные: учтено ${dr.wishOk} из ${dr.wishes}</p>` : ''}
        ${dr.notes.length ? `<p class="sub">${dr.notes.map(x => '🕖 ' + esc(x)).join('<br>')}</p>` : ''}
        ${dr.issues.length ? `<h3>⚠️ Не сходится с правилами (${dr.issues.length})</h3><ul class="grlist">${dr.issues.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="sub">✅ Все правила соблюдены</p>'}
        ${(dr.urls || [{ sheet: dr.sheet, url: dr.url }]).map(u => `<button class="btn soft" data-grurl="${esc(u.url)}">📄 Открыть «${esc(u.sheet)}»</button>`).join('')}
        ${dr.status === 'new' && d.canEdit ? `<div class="two"><button class="btn" id="grApprove">✅ Утвердить</button><button class="btn soft" id="grManual">✍️ Поправлю сам</button></div>` : ''}
        ${dr.status === 'done' ? `<p class="sub" style="margin-top:10px">${dr.sent > 0 ? '📤 Команде разослан ' + esc(new Date(dr.sent).toLocaleString('ru-RU', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })) : '📤 ' + esc(dr.sendNote || '')}</p>
          ${d.canEdit ? `<div class="two"><button class="btn" id="grSend">📤 ${dr.sent > 0 ? 'Разослать ещё раз' : 'Разослать команде'}</button><button class="btn soft" id="grRegen">🔄 Пересоставить</button></div>` : ''}` : ''}
        ${d.snap && d.canEdit ? `<p class="sub" style="margin-top:10px">Не понравился новый вариант — можно вернуть график, составленный ${esc(new Date(d.snap.at).toLocaleString('ru-RU', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }))}</p><button class="btn soft" id="grRestore">↩️ Вернуть предыдущий график</button>` : ''}`);
    }
    return out;
  },
});

Object.assign(binds, {
  grafik() {
    const cb = document.getElementById('grCfgBtn'); if (cb) cb.onclick = () => { tab = 'mgmt'; mgSub = 'gr'; bmEd = null; acEd = null; grCfgD = null; grCfgP = null; grCfgNeed = null; grCfgT = null; render.toTop = true; render(); window.scrollTo(0, 0); };   // настройки живут в «Управлении» (js/14_mgmt.js)
    const act = async (btn, action, payload, ok) => {
      if (btn) btn.disabled = true;
      try { const r = await call(action, payload); grD = r; grSel = null; if (r.msg) toast(r.msg); else if (ok) toast(ok); haptic('success'); render(); return r; }
      catch (e) { toast(e.message); if (btn) btn.disabled = false; }
    };
    const keepNote = () => { const n = document.getElementById('grNote'); if (n) grForm.note = n.value; };
    document.querySelectorAll('[data-grdec]').forEach(b => b.onclick = async () => {
      const [kind, ...rest] = b.dataset.grdec.split('|'), ok = b.dataset.ok === '1';
      if (!(await confirmBox(ok ? 'Одобрить? Сотрудник получит ответ в боте' : 'Отказать? Сотрудник получит ответ в боте'))) return;
      act(b, 'grDecide', { kind, id: rest.join('|'), ok });
    });
    document.querySelectorAll('[data-grday]').forEach(b => b.onclick = () => {
      const x = b.dataset.grday;
      if (!grSel.has(x) && grSel.size + ((grD.days || []).filter(y => y.z === 'ok' || y.z === 'wait').length) >= (grD.maxOff || 3)) return toast(grD.maxOff === 2 ? 'Выходной можно взять только в сб или вс' : 'Можно не больше 3 выходных в неделю');
      if (grSel.has(x)) grSel.delete(x); else grSel.add(x);
      try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
      keepNote(); render();
    });
    document.querySelectorAll('[data-grbusy]').forEach(b => b.onclick = () => { keepNote(); grZ = b.dataset.grbusy; render(); });
    document.querySelectorAll('[data-grz-st]').forEach(b => b.onclick = () => toast(b.dataset.grzSt === 'ok' ? 'Выходной по заявлению одобрен ✅' : 'Заявление ждёт решения админа ⏳'));
    const po = document.getElementById('grPrevOn');
    if (po) po.onclick = async () => {
      po.disabled = true; po.textContent = 'Считаю лимиты по таблице…';
      try { grPrev = await call('grPreview'); grSel = null; render.toTop = true; render(); window.scrollTo(0, 0); } catch (e) { toast(e.message); po.disabled = false; po.textContent = '👀 Как видят сотрудники'; }
    };
    const pf = document.getElementById('grPrevOff'); if (pf) pf.onclick = () => { grPrev = null; grSel = null; render(); };
    const ps = document.getElementById('grPrevSave'); if (ps) ps.onclick = () => toast('Это предпросмотр — у сотрудника тут сохранится 🌴');
    if (grPrev) document.querySelectorAll('[data-grbusy]').forEach(b => b.onclick = () => toast('У сотрудника тут откроется заявление с причиной'));
    const zs = document.getElementById('grZSend');
    if (zs) zs.onclick = async () => {
      const reason = document.getElementById('grZr').value.trim();
      if (!reason) return toast('Напиши причину');
      keepNote(); const date = grZ;
      const r = await act(zs, 'grZ', { date, reason });
      if (r) { grZ = null; render(); }
    };
    const zn = document.getElementById('grZNo'); if (zn) zn.onclick = () => { keepNote(); grZ = null; render(); };
    const sv = document.getElementById('grSave');
    if (sv) sv.onclick = () => { grForm.note = null; return act(sv, 'grWish',{ d: Array.from(grSel), note: document.getElementById('grNote').value.trim() }, 'Записал 🌴 Спасибо!'); };
    const keepVac = () => { if (!grVac) return; [['from', 'grVFrom'], ['to', 'grVTo'], ['c', 'grVC']].forEach(([k, id]) => { const el = document.getElementById(id); if (el) grVac[k] = el.value; }); };
    document.querySelectorAll('[data-grvt]').forEach(b => b.onclick = () => { keepNote(); keepVac(); grVac.t = b.dataset.grvt; render(); });
    const vs = document.getElementById('grVSend');
    if (vs) vs.onclick = async () => {
      keepNote(); keepVac();
      if (!grVac.from) return toast('Выбери, с какого числа');
      if (grVac.to && grVac.to < grVac.from) return toast('Конец раньше начала');
      if (!grVac.c.trim()) return toast('Напиши, по какому поводу');
      const r = await act(vs, 'grVac', { t: grVac.t || 'o', from: grVac.from, to: grVac.to || grVac.from, c: grVac.c.trim(), needC: 1 });
      if (r) { grVac = null; render(); }
    };
    const gs = document.getElementById('grSend');
    if (gs) gs.onclick = async () => { if (await confirmBox('Разослать каждому его смены на эту неделю?')) act(gs, 'grSend', {}); };
    const gr = document.getElementById('grRegen');
    if (gr) gr.onclick = async () => { if (await confirmBox('Пересоставить график? Уберу то, что вписал бот, и составлю заново. Клетки, которые ты правил руками, останутся')) act(gr, 'grRegen', {}); };
    const gb = document.getElementById('grRestore');
    if (gb) gb.onclick = async () => { if (await confirmBox(grD && grD.snap ? grD.snap.ask : 'Вернуть предыдущий график?')) act(gb, 'grRestore', {}); };
    const rl = document.getElementById('grReload'); if (rl) rl.onclick = () => { grD = null; render(); };
    document.querySelectorAll('[data-grurl]').forEach(op => op.onclick = () => { try { tg.openLink(op.dataset.grurl); } catch (e) { window.open(op.dataset.grurl, '_blank'); } });
    const ap = document.getElementById('grApprove');
    if (ap) ap.onclick = async () => {
      if (!(await confirmBox('Перенести смены из черновика в лист месяца?'))) return;
      const r = await act(ap, 'grApprove', {});
      if (r && r.conflict && (await confirmBox('После черновика в листе месяца поменяли смены этого периода. Перенести черновик поверх? Ручные правки в этих днях пропадут'))) act(null, 'grApprove', { force: true });
    };
    const mn = document.getElementById('grManual'); if (mn) mn.onclick = () => act(mn, 'grManual', {});
    const stp = document.getElementById('grStop');
    if (stp) stp.onclick = async () => { if (await confirmBox('Закончить сбор? Бот пришлёт тебе итог')) act(stp, 'grStop', {}, 'Сбор закончен'); };
    const gen = document.getElementById('grGen'); if (gen) gen.onclick = () => act(gen, 'grGen', {}, 'Составляю — пришлю в бот через пару минут ⏳');
    const v = id => (document.getElementById(id) || {}).value || '';
    ['grFrom', 'grTo', 'grDl'].forEach((id, i) => { const el = document.getElementById(id); if (el) el.onchange = () => { grForm[['from', 'to', 'deadline'][i]] = el.value; }; });
    const st = document.getElementById('grStart');
    if (st) st.onclick = async () => {
      if (!(await confirmBox('Разослать команде просьбу отметить желаемые выходные?'))) return;
      act(st, 'grStart', { from: v('grFrom'), to: v('grTo'), deadline: v('grDl') }, 'Разослал команде 📨');
    };
    const nb = document.getElementById('grNowBtn');
    if (nb) nb.onclick = async () => { if (await confirmBox('Составить график по уже отмеченным выходным? Сбор не закроется')) act(nb, 'grGenNow', {}); };
    const db = document.getElementById('grDoneBtn');
    if (db) db.onclick = async () => { if (await confirmBox('Закрыть сбор выходных? Отмечать больше нельзя')) act(db, 'grDone', {}); };
    const sn = document.getElementById('grStartNext');
    if (sn) sn.onclick = async () => {
      const nx = grD.next || {};
      if (!(await confirmBox(`Начать сбор выходных на ${nx.from ? nx.from.slice(8, 10) + '.' + nx.from.slice(5, 7) : ''}–${nx.to ? nx.to.slice(8, 10) + '.' + nx.to.slice(5, 7) : ''}? Бот сразу напишет всей команде`))) return;
      act(sn, 'grStartNext', {});
    };
    const gn = document.getElementById('grGenNow'); if (gn) gn.onclick = () => act(gn, 'grGen', { from: v('grFrom'), to: v('grTo') }, 'Составляю — пришлю в бот через пару минут ⏳');
  },
});

// ===== «Настройки графика»: показываются в «Управление» → «График» (js/14_mgmt.js): режим потока, сколько людей на смене, правила по сотрудникам =====
let grCfgD = null, grCfgP = null, grCfgNeed = null, grCfgT = null, grcTG = 'wk';   // grCfgT — правим «Время смен» (копия), grcTG — какие дни смотрим: wk пн–чт / we пт–вс
const grcY = { list: 0 };   // где был экран: список сотрудников до входа в карточку
const grcGo = y => { render.toTop = true; return render().then(() => window.scrollTo(0, y || 0)); };   // перерисовать и вернуть экран на место   // grCfgP — правим сотрудника (копия), grCfgNeed — правим «сколько людей»
const GRC_LV = { S: 'Старший', P: 'Про', B: 'Бариста', T: 'Стажёр' };
const GRC_WD = ['', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const GRC_SH = [['M', 'Утро'], ['E', 'Вечер'], ['Mid', 'Середина']];
// клетка словами: можно (0) · реже (1–9) · редко (10–29) · очень редко (30+) · нельзя (нет)
const grcState = v => typeof v !== 'number' ? 'no' : v === 0 ? 'ok' : v < 10 ? 'less' : v < 30 ? 'rare' : 'vrare';
const GRC_IC = { ok: 'можно', less: 'реже', rare: 'редко', vrare: 'очень редко', no: 'нельзя' };
const GRC_NEXT = { ok: 5, less: 20, rare: 40, vrare: null, no: 0 };
const grcNeedRows = [['mWk', 'Утро, пн–чт'], ['mWe', 'Утро, пт–вс'], ['eWk', 'Вечер, пн–чт', 'плюс стажёр или середина'], ['eWe', 'Вечер, пт–вс'], ['mid', 'Середина, пн–вс', '0 — середину не ставить']];
// «Время смен»: общее время для всех; кто работает по своему времени (GR_PREFS в боте) — у тех остаётся своё
const GRC_TS = [['M', 'Открытие'], ['Mid', 'Середина'], ['E', 'Закрытие']];
const grcMin = x => { const m = /^(\d{1,2}):(\d{2})/.exec(x || ''); return m ? +m[1] * 60 + +m[2] : null; };
const grcHm = x => { const v = grcMin(x); return v == null ? '' : String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };   // 7:30 → 07:30 для поля type=time
const grcTS = t => ['wk', 'we'].map(g => GRC_TS.map(([c]) => (t[g][c] || []).map(grcHm).join('-')).join(',')).join(';');   // сравнить два набора времени
const grcTxt = x => x.map(v => grcHm(v).replace(/^0(?=\d:)/, '')).join('–');
const GRC_NMIN = { mid: 0 }, GRC_NMAX = { mid: 2 };
const grcDm = s => s ? s.slice(8, 10) + '.' + s.slice(5, 7) : '';
function grCfgView() {
  const c = grCfgD;
  if (!c) return card('<p class="sub">Загружаю настройки…</p>');
  let out = grCfgP ? `<button class="btn soft" id="grcBack">← К списку</button>` : '';
  const p = grCfgP;
  if (p) {   // карточка сотрудника
    const cells = [1, 2, 3, 4, 5, 6, 7].map(w => `<tr><th>${GRC_WD[w]}</th>${GRC_SH.map(([s]) => {
      const st = grcState((p.grid[w] || {})[s]);
      return `<td><button class="grcell ${st}" data-grcc="${w}:${s}">${GRC_IC[st]}</button></td>`; }).join('')}</tr>`).join('');
    out += card(`<h2>👤 ${esc(p.name)}</h2>
      <h3>Уровень</h3><div class="grcchips">${Object.keys(GRC_LV).map(l => `<button class="grbtn ${p.level === l ? 'on' : ''}" data-grclv="${l}">${GRC_LV[l]}</button>`).join('')}</div>
      <h3>Выходит с</h3><p class="sub">Новенький или после отпуска: до этой даты бот не ставит смены. Пусто — работает как обычно</p>
      <div class="grcfrom"><input type="date" id="grcFrom" value="${esc(p.from || '')}"><button class="btn soft" id="grcFromX">Очистить</button></div>
      <h3>Смены по дням недели</h3><p class="sub">Нажми на клетку — слово меняется по кругу: <b>можно</b> — ставит обычно · <b>реже</b> — можно, но лучше другого · <b>редко</b> — только если есть дыра · <b>очень редко</b> — самый крайний случай · <b>нельзя</b> — никогда</p>
      <table class="grcgrid"><tr><th></th>${GRC_SH.map(x => `<th>${x[1]}</th>`).join('')}</tr>${cells}</table>
      <button class="btn soft" id="grcByLv">Заполнить как обычно у уровня «${GRC_LV[p.level] || '—'}»</button>
      ${c.times ? `<h3>⏰ Время смен</h3><p class="sub">Своё время — только у этого человека. У открытия меняется конец, у закрытия — начало</p>
      <div class="grlist2">${GRC_TS.map(([cd, nm]) => { const own = grcOwn(p.t, cd); return `<div class="grrow grcp" data-grcot="${cd}"><div class="grday"><b>${own ? '<i class="grcdot"></i>' : ''}${nm}</b><span>${esc(grcTLine(p.t, cd, c.times))}</span></div><span class="grbtn">›</span></div>`; }).join('')}</div>` : ''}
      <h3>Ещё</h3>
      ${p.pt ? `<label class="grctg"><input type="checkbox" id="grcWe" ${p.we ? 'checked' : ''}> В Рассвете только сб/вс (будни — на точке)</label>` : ''}
      <label class="grctg"><input type="checkbox" id="grcFull" ${p.full ? 'checked' : ''}> Можно фулл (утро + закрытие), только если иначе никак</label>
      ${p.level === 'T' ? `<label class="grctg"><input type="checkbox" id="grcWeE" ${p.weE ? 'checked' : ''}> Стажёру можно закрывать в пт–вс</label>` : ''}
      <label class="grctg"><input type="checkbox" id="grcSkip" ${p.skip ? 'checked' : ''}> Не ставить в график (бот его пропускает)</label>
      <div class="two"><button class="btn" id="grcPSave">Сохранить</button><button class="btn soft" id="grcPNo">Отмена</button></div>
      ${p.custom ? '<button class="btn soft" id="grcPReset">↩️ Вернуть правила как были</button>' : ''}`);
    return out;
  }
  const m = c.modes.find(x => x.id === c.mode) || c.modes[0];
  out += card(`<h2>⚙️ Настройки графика</h2><p class="sub">Всё, что здесь поменяешь, бот учтёт, когда в следующий раз нажмут «Составить» или «Пересоставить» во вкладке «График». Уже составленный график не меняется</p>
    <h3>Режим потока</h3><div class="grcmodes">${c.modes.map(x => `<button class="grcmode ${x.id === c.mode ? 'on' : ''}" data-grcm="${x.id}"><b>${x.id === 'lo' ? '📉' : '📈'} ${esc(x.name)}</b><span>${esc(x.sub)}</span></button>`).join('')}</div>`);
  const nd = grCfgNeed || m.need;
  out += card(`<h2>👥 Сколько людей на смене</h2><p class="sub">Для режима «${esc(m.name)}». У каждого режима свои числа</p>
    ${grcNeedRows.map(([k, t, sub]) => `<div class="grrow"><div class="grday"><b>${t}${k === 'mid' && c.times ? ' ' + grcTxt(c.times.wk.Mid) : ''}</b>${sub ? `<span>${sub}</span>` : ''}</div><button class="grbtn" data-grcn="${k}:-1">−</button><b class="grcn">${nd[k]}</b><button class="grbtn" data-grcn="${k}:1">+</button></div>`).join('')}
    ${grCfgNeed ? `<div class="two"><button class="btn" id="grcNSave">Сохранить</button><button class="btn soft" id="grcNNo">Отмена</button></div>` : ''}
    ${!grCfgNeed && ['mWk', 'mWe', 'eWk', 'eWe', 'mid'].some(k => m.need[k] !== m.def[k]) ? `<button class="btn soft" id="grcNDef">Вернуть как было (${m.def.mWk} / ${m.def.mWe} / ${m.def.eWk} / ${m.def.eWe} / середина ${m.def.mid})</button>` : ''}`);
  if (c.times) out += grcTimesCard(c);
  out += card(`<h2>🧑‍🍳 Сотрудники</h2><p class="sub">Нажми на человека: уровень, с какого числа выходит, какие смены и в какие дни можно</p>
    <div class="grlist2">${c.ppl.map((x, i) => `<div class="grrow grcp" data-grcp="${i}"><div class="grday"><b>${esc(x.name)}</b><span>${[GRC_LV[x.level] || '⚠️ без уровня — бот не ставит', x.skip ? '🚫 не в графике' : '', x.from ? '🗓 с ' + grcDm(x.from) : '', x.full ? 'фулл можно' : '', x.custom ? '✏️ свои правила' : '', GRC_TS.some(([cd]) => grcOwn(x.t, cd)) ? '⏰ своё время' : '', x.we ? '📅 только сб/вс' : x.pt ? '📍 на точке, в график не ставится' : ''].filter(Boolean).join(' · ')}</span></div><span class="grbtn">›</span></div>`).join('')}</div>`);
  return out;
}
// Своё время человека (с @179): p.t = { M: {wk, we, d: {1..7}}, Mid, E } — пары ['с', 'до']; у открытия начало пустое, у закрытия — конец
const GRC_WD2 = ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const grcOwn = (t, cd) => { const s = t && t[cd]; return !!(s && (s.wk || s.we || (s.d && Object.keys(s.d).length))); };
const grcFull = (x, cd, gen) => [cd === 'M' ? gen[0] : x[0], cd === 'E' ? gen[1] : x[1]];   // защищённая сторона — общее время
const grcPart = (x, cd) => cd === 'M' ? 'до ' + grcTxt([x[1]]) : cd === 'E' ? 'с ' + grcTxt([x[0]]) : grcTxt(x);
function grcTLine(t, cd, times) {
  const s = t && t[cd], g = times;
  if (!grcOwn(t, cd)) { const a = grcTxt(g.wk[cd]), b = grcTxt(g.we[cd]); return 'как у всех ' + (a === b ? a : 'пн–чт ' + a + ', пт–вс ' + b); }
  const out = [];
  if (s.wk && s.we && grcPart(s.wk, cd) === grcPart(s.we, cd)) out.push(grcPart(s.wk, cd));
  else { if (s.wk) out.push('пн–чт ' + grcPart(s.wk, cd)); if (s.we) out.push('пт–вс ' + grcPart(s.we, cd)); }
  Object.keys(s.d || {}).sort().forEach(w => out.push(GRC_WD2[w] + ' ' + grcPart(s.d[w], cd)));
  return 'своё: ' + out.join(', ');
}
// Нижнее окно «Время смены» одного человека: как у всех / своё (все дни: пн–чт и пт–вс, или только в отдельные дни)
function grcOpenT(cd) {
  const p = grCfgP, g = grCfgD.times, nm = (GRC_TS.find(x => x[0] === cd) || [])[1], s0 = (p.t || {})[cd] || {};
  const genOf = w => g[w > 4 ? 'we' : 'wk'][cd];
  const st = { own: grcOwn(p.t, cd), days: !!(s0.d && Object.keys(s0.d).length) && !s0.wk && !s0.we, wk: grcFull(s0.wk || g.wk[cd], cd, g.wk[cd]), we: grcFull(s0.we || g.we[cd], cd, g.we[cd]), d: {} };
  Object.keys(s0.d || {}).forEach(w => { st.d[w] = grcFull(s0.d[w], cd, genOf(+w)); });
  const row = (id, lbl, x, gen) => `<div class="grctime"><div class="grday"><b>${lbl}</b><span>у всех ${grcTxt(gen)}${cd === 'E' && grcMin(gen[1]) <= grcMin(gen[0]) ? ' 🌙' : ''}</span></div>
    <label><span>с</span><input type="time" data-grcot2="${id}:0" value="${grcHm(x[0])}" ${cd === 'M' ? 'disabled' : ''}></label><label><span>до</span><input type="time" data-grcot2="${id}:1" value="${grcHm(x[1])}" ${cd === 'E' ? 'disabled' : ''}></label></div>`;
  closeSheet();
  const wrap = document.createElement('div'); wrap.className = 'sheet-bg'; wrap.id = 'sheet';
  const draw = () => {
    wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h2>⏰ ${nm} — ${esc(p.name)}</h2>
      <p class="sub" style="margin-top:4px">${cd === 'M' ? 'Начало — когда открывается бар, меняется только конец' : cd === 'E' ? 'Конец — когда закрывается бар, меняется только начало' : 'Любое время, пока бар работает'}</p>
      <div class="sgm"><button class="${st.own ? '' : 'on'}" data-grcow="0">Как у всех</button><button class="${st.own ? 'on' : ''}" data-grcow="1">Своё</button></div>
      ${!st.own ? `<p class="sub">${esc(grcTLine(null, cd, g))}</p>` : `
        <div class="sgm"><button class="${st.days ? '' : 'on'}" data-grcod="0">Все дни</button><button class="${st.days ? 'on' : ''}" data-grcod="1">Только в эти дни</button></div>
        ${!st.days ? `<div class="grctimes">${row('wk', 'Пн–Чт', st.wk, g.wk[cd])}${row('we', 'Пт–Вс', st.we, g.we[cd])}</div>` : `
          <div class="grcchips">${[1, 2, 3, 4, 5, 6, 7].map(w => `<button class="grbtn ${st.d[w] ? 'on' : ''}" data-grcodw="${w}">${GRC_WD[w]}</button>`).join('')}</div>
          <p class="sub">В остальные дни — как у всех</p>
          <div class="grctimes">${Object.keys(st.d).sort().map(w => row(w, GRC_WD[w], st.d[w], genOf(+w))).join('')}</div>`}`}
      <button class="btn" id="grcOtOk">Готово</button><button class="btn soft" id="closeSheet">Отмена</button></div>`;
    wrap.querySelector('#closeSheet').onclick = closeSheet;
    wrap.querySelectorAll('[data-grcow]').forEach(b => b.onclick = () => { st.own = b.dataset.grcow === '1'; draw(); });
    wrap.querySelectorAll('[data-grcod]').forEach(b => b.onclick = () => { st.days = b.dataset.grcod === '1'; draw(); });
    wrap.querySelectorAll('[data-grcodw]').forEach(b => b.onclick = () => { const w = b.dataset.grcodw; if (st.d[w]) delete st.d[w]; else st.d[w] = (w > 4 ? st.we : st.wk).slice(); try { tg.HapticFeedback.selectionChanged(); } catch (e) {} draw(); });
    wrap.querySelectorAll('[data-grcot2]').forEach(inp => inp.oninput = inp.onchange = () => { const [id, i] = inp.dataset.grcot2.split(':'); (id === 'wk' || id === 'we' ? st[id] : st.d[id])[i] = inp.value; });
    wrap.querySelector('#grcOtOk').onclick = () => {
      const t = p.t = p.t || {};
      if (!st.own) { delete t[cd]; closeSheet(); return render(); }
      const pairs = st.days ? Object.keys(st.d).map(w => [w, st.d[w], genOf(+w)]) : [['wk', st.wk, g.wk[cd]], ['we', st.we, g.we[cd]]], r = {};
      for (const [id, x, gen] of pairs) {   // то же, что проверит бот
        const lb = id === 'wk' ? 'пн–чт' : id === 'we' ? 'пт–вс' : GRC_WD2[id], a = grcMin(cd === 'M' ? gen[0] : x[0]), b0 = grcMin(cd === 'E' ? gen[1] : x[1]);
        if (a == null || b0 == null) return toast('Заполни время: ' + lb);
        const open = grcMin(g[(id === 'we' || id > 4) ? 'we' : 'wk'].M[0]); let b = b0; if (cd === 'E' && b <= a) b += 1440;
        if (b <= a) return toast(lb + ': конец раньше начала');
        if (cd !== 'M' && a < open) return toast(lb + ': не раньше открытия бара');
        const v = [cd === 'M' ? '' : grcHm(x[0]), cd === 'E' ? '' : grcHm(x[1])];
        if (grcHm(cd === 'M' ? gen[0] : x[0]) === grcHm(gen[0]) && grcHm(cd === 'E' ? gen[1] : x[1]) === grcHm(gen[1])) continue;   // как у всех — не храним
        if (st.days) (r.d = r.d || {})[id] = v; else r[id] = v;
      }
      if (st.days && !Object.keys(st.d).length) return toast('Выбери дни');
      if (r.wk || r.we || r.d) t[cd] = r; else delete t[cd];
      haptic('success'); closeSheet(); render();
    };
  };
  draw();
  wrap.onclick = e => { if (e.target === wrap) closeSheet(); };
  document.body.appendChild(wrap);
}
function grcTimesCard(c) {
  const t = grCfgT || c.times, g = grcTG, def = c.timesDef || c.times;
  const rows = GRC_TS.map(([cd, nm]) => {
    const x = t[g][cd], dx = def[g][cd], night = cd === 'E' && grcMin(x[1]) <= grcMin(x[0]);
    const was = grcHm(x[0]) !== grcHm(dx[0]) || grcHm(x[1]) !== grcHm(dx[1]);
    return `<div class="grctime"><div class="grday"><b>${nm}</b><span data-grctn="${cd}">${night ? '🌙 до утра следующего дня' : was ? 'обычно ' + grcTxt(dx) : ''}</span></div>
      <label><span>с</span><input type="time" data-grct="${cd}:0" value="${grcHm(x[0])}"></label><label><span>до</span><input type="time" data-grct="${cd}:1" value="${grcHm(x[1])}"></label></div>`; }).join('');
  return card(`<h2>⏰ Время смен</h2><p class="sub">Общее для всех. У кого в правилах своё время — у тех остаётся своё. Бот берёт это время, когда составляет график и считает прогноз</p>
    <div class="sgm"><button class="${g === 'wk' ? 'on' : ''}" data-grctg="wk">Пн–Чт</button><button class="${g === 'we' ? 'on' : ''}" data-grctg="we">Пт–Вс</button></div>
    <div class="grctimes">${rows}</div>
    <p class="sub">Закрытие может кончаться после полуночи — до 6:00 утра</p>
    <div class="two" id="grcTBar" ${grCfgT && grcTS(grCfgT) !== grcTS(c.times) ? '' : 'hidden'}><button class="btn" id="grcTSave">Сохранить</button><button class="btn soft" id="grcTNo">Отмена</button></div>
    ${!grCfgT && grcTS(c.times) !== grcTS(def) ? `<button class="btn soft" id="grcTDef">Вернуть как было</button>` : ''}`);
}
function grCfgBind() {
  const save = async (btn, payload, ok) => {
    if (btn) btn.disabled = true;
    try { grCfgD = await call('grCfgSave', payload); toast(ok); haptic('success'); render(); return true; }
    catch (e) { toast(e.message); if (btn) btn.disabled = false; return false; }
  };
  const $ = id => document.getElementById(id);
  const bk = $('grcBack'); if (bk) bk.onclick = () => { grCfgP = null; grcGo(grcY.list); };
  document.querySelectorAll('[data-grcm]').forEach(b => b.onclick = async () => {
    const id = b.dataset.grcm; if (id === grCfgD.mode) return;
    const x = grCfgD.modes.find(y => y.id === id);
    if (!(await confirmBox(`Включить режим «${x.name}» (${x.sub})? Сработает при следующем «Составить»`))) return;
    grCfgNeed = null; save(b, { mode: id }, 'Режим: ' + x.name + ' ✅');
  });
  document.querySelectorAll('[data-grcn]').forEach(b => b.onclick = () => {
    const [k, dv] = b.dataset.grcn.split(':'), m = grCfgD.modes.find(y => y.id === grCfgD.mode);
    grCfgNeed = grCfgNeed || Object.assign({}, m.need);
    grCfgNeed[k] = Math.max(GRC_NMIN[k] != null ? GRC_NMIN[k] : 1, Math.min(GRC_NMAX[k] || 8, (grCfgNeed[k] || 0) + Number(dv)));
    try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
    render();
  });
  const ns = $('grcNSave'); if (ns) ns.onclick = async () => { if (await save(ns, { need: Object.assign({ mode: grCfgD.mode }, grCfgNeed) }, 'Сохранил 👥')) { grCfgNeed = null; render(); } };
  const nn = $('grcNNo'); if (nn) nn.onclick = () => { grCfgNeed = null; render(); };
  const nd = $('grcNDef'); if (nd) nd.onclick = async () => { const m = grCfgD.modes.find(y => y.id === grCfgD.mode); if (await confirmBox('Вернуть числа как были?')) save(nd, { need: Object.assign({ mode: m.id }, m.def) }, 'Вернул как было'); };
  document.querySelectorAll('[data-grctg]').forEach(b => b.onclick = () => { if (grcTG === b.dataset.grctg) return; grcTG = b.dataset.grctg; const y = window.scrollY; grcGo(y); });
  document.querySelectorAll('[data-grct]').forEach(inp => inp.oninput = inp.onchange = () => {
    if (!inp.value) return;
    const [cd, i] = inp.dataset.grct.split(':');
    grCfgT = grCfgT || JSON.parse(JSON.stringify(grCfgD.times));
    grCfgT[grcTG][cd][i] = inp.value;
    const x = grCfgT[grcTG][cd], dx = (grCfgD.timesDef || grCfgD.times)[grcTG][cd], n = document.querySelector('[data-grctn="' + cd + '"]');
    if (n) n.textContent = cd === 'E' && grcMin(x[1]) <= grcMin(x[0]) ? '🌙 до утра следующего дня' : grcHm(x[0]) !== grcHm(dx[0]) || grcHm(x[1]) !== grcHm(dx[1]) ? 'обычно ' + grcTxt(dx) : '';
    const bar = $('grcTBar'); if (bar) bar.hidden = grcTS(grCfgT) === grcTS(grCfgD.times);
    const df = $('grcTDef'); if (df) df.hidden = true;
  });
  const tsv = $('grcTSave'); if (tsv) tsv.onclick = async () => {
    const t = grCfgT; if (!t) return;
    for (const g of ['wk', 'we']) for (const [cd, nm] of GRC_TS) {   // то же, что проверит бот — чтобы не ждать ответа
      const [a, b] = t[g][cd].map(grcMin), dn = g === 'wk' ? ' (пн–чт)' : ' (пт–вс)';
      if (a == null || b == null) return toast('Заполни время: ' + nm.toLowerCase() + dn);
      if (b <= a && !(cd === 'E' && b <= 360)) return toast(cd === 'E' ? 'Закрытие после полуночи — не позже 6:00' + dn : nm + dn + ': конец раньше начала');
    }
    if (grcMin(t.wk.M[0]) > grcMin(t.wk.Mid[0]) || grcMin(t.we.M[0]) > grcMin(t.we.Mid[0])) return toast('Открытие должно начинаться не позже середины');
    const y = window.scrollY;
    if (await save(tsv, { times: t }, 'Время смен сохранил ⏰')) { grCfgT = null; grcGo(y); }
  };
  const tno = $('grcTNo'); if (tno) tno.onclick = () => { grCfgT = null; grcGo(window.scrollY); };
  const tdf = $('grcTDef'); if (tdf) tdf.onclick = async () => { const d = grCfgD.timesDef; if (d && await confirmBox('Вернуть время смен как было? Пн–Чт: ' + GRC_TS.map(([c, n]) => n.toLowerCase() + ' ' + grcTxt(d.wk[c])).join(', ') + '. Пт–Вс: ' + GRC_TS.map(([c, n]) => n.toLowerCase() + ' ' + grcTxt(d.we[c])).join(', '))) { const y = window.scrollY; if (await save(tdf, { times: d }, 'Вернул как было')) grcGo(y); } };
  document.querySelectorAll('[data-grcp]').forEach(r => r.onclick = () => { grcY.list = window.scrollY; grCfgP = JSON.parse(JSON.stringify(grCfgD.ppl[Number(r.dataset.grcp)])); render.toTop = true; render(); window.scrollTo(0, 0); });
  const p = grCfgP; if (!p) return;
  const keep = () => { const f = $('grcFrom'); if (f) p.from = f.value; [['grcFull', 'full'], ['grcWeE', 'weE'], ['grcSkip', 'skip'], ['grcWe', 'we']].forEach(([id, k]) => { const el = $(id); if (el) p[k] = el.checked; }); };
  document.querySelectorAll('[data-grclv]').forEach(b => b.onclick = () => { keep(); p.level = b.dataset.grclv; render(); });
  document.querySelectorAll('[data-grcc]').forEach(b => b.onclick = () => {
    keep(); const [w, s] = b.dataset.grcc.split(':'), g = p.grid[w] = p.grid[w] || {}, nv = GRC_NEXT[grcState(g[s])];
    if (nv == null) delete g[s]; else g[s] = nv;
    try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
    render();
  });
  document.querySelectorAll('[data-grcot]').forEach(r => r.onclick = () => { keep(); grcOpenT(r.dataset.grcot); });
  const fx = $('grcFromX'); if (fx) fx.onclick = () => { keep(); p.from = ''; render(); };
  const bl = $('grcByLv'); if (bl) bl.onclick = () => { keep(); if (!grCfgD.lv[p.level]) return toast('Сначала выбери уровень'); p.grid = JSON.parse(JSON.stringify(grCfgD.lv[p.level])); render(); };
  const pn = $('grcPNo'); if (pn) pn.onclick = () => { grCfgP = null; grcGo(grcY.list); };
  const ps = $('grcPSave'); if (ps) ps.onclick = async () => {
    keep(); if (!p.level) return toast('Выбери уровень');
    if (await save(ps, { person: { name: p.name, key: p.key, level: p.level, from: p.from, skip: p.skip, full: p.full, weE: p.weE, grid: p.grid, t: p.t || {}, we: p.pt ? !!p.we : undefined } }, 'Сохранил — учту при следующем «Составить» ✅')) { grCfgP = null; grcGo(grcY.list); }
  };
  const pr = $('grcPReset'); if (pr) pr.onclick = async () => { if (await confirmBox('Вернуть правила «' + p.name + '» как были? Уровень останется')) { if (await save(pr, { reset: p.name }, 'Вернул как было')) { grCfgP = null; grcGo(grcY.list); } } };
}
