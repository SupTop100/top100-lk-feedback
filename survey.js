// Отзыв экспертов о новом личном кабинете TOP100 (Лиза 17.12.2026). Вопросы — questions.js, настройки — config.js.
// Движок — от опроса 24.12 (KR3_опрос), отличия: отзыв можно оставить несколько раз (после каждого видео),
// метка видео из ссылки (?v=tour) уходит вместе с ответами, оценки обязательны (Лиза 17.12), комментарии на последнем экране — по желанию ("optional": true, Лиза 18.12). Анонимно: не спрашиваем имя и контакты,
// наружу уходят только ответы, источник (?src=channel / team), метка видео и номер отзыва с этого устройства.
(function () {
  const S = window.SURVEY, CFG = window.SURVEY_CONFIG || {};
  const QS = new URLSearchParams(location.search);
  const PREVIEW = QS.has('preview');
  const SRC = ['channel', 'team'].includes(QS.get('src')) ? QS.get('src') : 'direct';
  const VIDEOS = CFG.videos || {};
  // ?v=<метка> — к какому видео отзыв; без метки (или с неизвестной) — последнее видео из config.js
  const VKEYS = Object.keys(VIDEOS);
  const VRAW = QS.get('v') || '';
  const VID = /^[a-z0-9-]{1,24}$/.test(VRAW) && VIDEOS[VRAW] ? VRAW : (VKEYS[VKEYS.length - 1] || '');
  const KEY = 'top100_survey_' + S.id;
  const N = S.blocks.length;
  const COLORS = { blue: '#7691E6', orange: '#F4794F', green: '#33A16E', beige: '#B09777' };
  const app = document.getElementById('app');
  const isClosed = () => CFG.closeAt && Date.now() > Date.parse(CFG.closeAt);

  const ls = {
    get(k) { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } },
    set(k, v) { if (PREVIEW) return; try { localStorage.setItem(KEY + k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(KEY + k); } catch (e) {} }
  };
  const fresh = () => ({ step: -1, a: {} });
  let st = fresh();
  if (!PREVIEW) { try { st = JSON.parse(ls.get('_draft')) || st; } catch (e) {} }
  const sentCount = () => +(ls.get('_n') || 0);
  let view = 'start', err = '', sending = false;
  const miss = new Set();   // вопросы без ответа, подсвечиваем после «Далее» / «Отправить»
  const save = () => ls.set('_draft', JSON.stringify(st));

  // Счётчик открытий и отправок (тот же, что у игры): только событие и источник
  const sent = {};
  function track(ev) {
    if (PREVIEW || !CFG.trackUrl || sent[ev]) return;
    sent[ev] = 1;
    const body = JSON.stringify({ game: CFG.track, src: SRC, ev });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(CFG.trackUrl, body)) return;
      fetch(CFG.trackUrl, { method: 'POST', body, mode: 'no-cors', keepalive: true });
    } catch (e) {}
  }
  function firstTime(k) { if (PREVIEW || ls.get(k)) return false; ls.set(k, '1'); return true; }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const garland = () => `<div class="gar">${NY.garland(460, 44, { spans: 3, sag: 9, top: 9, per: 5, hookSize: 18 })}</div>`;
  const header = pill => `${garland()}<div class="top"><img src="logo.svg" alt="TOP100"><div class="pill">${pill}</div></div>` +
    (PREVIEW ? '<div class="preview"><b>Предпросмотр.</b> Ответы не сохраняются и не уходят на сервер: можно спокойно прокликать.</div>' : '');
  const PILL = 'Отзыв · анонимно';
  const chatNote = 'Если что-то не работает прямо сейчас, напишите нам в чат — поможем сразу. Форма анонимная, ответить по ней лично мы не сможем.';
  const NQ = S.blocks.reduce((k, b) => k + b.q.length, 0);
  const nq = n => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'вопрос' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'вопроса' : 'вопросов');
  const video = () => { const v = VIDEOS[VID]; return v ? (typeof v === 'string' ? { title: v, url: '' } : v) : null; };
  const closeText = () => {
    if (!CFG.closeAt) return '';
    const d = new Date(CFG.closeAt);
    return 'до ' + d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' }) + ', ' +
      d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' });
  };

  // ── экраны ────────────────────────────────────────────────────────────────
  function start() {
    const cont = st.step >= 0, n = sentCount();
    const vid = video() ? `<div class="vid">Отзыв к видео: <b>${esc(video().title)}</b></div>` : '';
    const again = n && !cont ? '<p class="small"><b>Вы уже оставляли отзыв — спасибо!</b> Можно рассказать ещё: например, после нового видео.</p>' : '';
    return `${header(PILL)}
    <div class="card start">
      <h1>${esc(S.title)}</h1>
      <p class="lead">${esc(S.lead)}${S.about ? ' ' + esc(S.about) : ''}</p>
      ${vid}
      <div class="meta"><span>${nq(NQ)}</span><span>анонимно</span>${CFG.closeAt ? `<span>${closeText()}</span>` : ''}</div>
      <div class="blocks">${S.blocks.map(b => `<div><i style="background:${COLORS[b.color]}"></i>${esc(b.title)}</div>`).join('')}</div>
      ${again}
      <p class="small">Что-то не работает прямо сейчас? Напишите нам в чат — поможем сразу.</p>
      <div class="nav"><button class="next" data-go="${cont ? st.step : 0}">${cont ? 'Продолжить' : 'Начать'}</button></div>
    </div>`;
  }

  function scale(q, v, from, to, cls) {
    let s = `<div class="${cls}">`;
    for (let i = from; i <= to; i++) s += `<button data-q="${q.id}" data-v="${i}" class="${v === i ? 'on' : ''}" aria-pressed="${v === i}">${i}</button>`;
    s += `</div><div class="ends"><span>${from} — ${esc(q.lo)}</span><span>${to} — ${esc(q.hi)}</span></div>`;
    if (q.na) s += `<button class="na ${v === 'na' ? 'on' : ''}" data-q="${q.id}" data-v="na">${esc(q.na)}</button>`;
    return s;
  }
  function opts(q, v, multi) {
    const list = q.options.concat(q.none ? [q.none] : [], q.other ? [q.other] : []);
    const on = o => multi ? (v || []).includes(o) : v === o;
    let s = `<div class="opts">${list.map(o => `<button class="opt ${multi ? '' : 'r'} ${on(o) ? 'on' : ''}" data-q="${q.id}" data-o="${esc(o)}" aria-pressed="${on(o)}"><i></i><span>${esc(o)}</span></button>`).join('')}</div>`;
    if (q.other && on(q.other)) s += `<input class="other" data-t="${q.id}_other" maxlength="300" placeholder="Напишите свой вариант" value="${esc(st.a[q.id + '_other'] || '')}">`;
    return s;
  }
  function question(q) {
    const v = st.a[q.id];
    let body = '';
    if (q.type === 'scale') body = scale(q, v, 1, 5, 'scale');
    else if (q.type === 'nps') body = scale(q, v, 0, 10, 'nps');
    else if (q.type === 'single') body = opts(q, v, false);
    else if (q.type === 'multi') body = opts(q, v, true);
    else if (q.type === 'text') body = `<textarea data-t="${q.id}" maxlength="1500" placeholder="${esc(q.placeholder || '')}">${esc(v || '')}</textarea>`;
    if (q.video && video()) {
      const v = video();
      body += v.url ? `<a class="vlink" href="${esc(v.url)}" target="_blank" rel="noopener">▶ Смотреть видео «${esc(v.title)}»</a>`
        : `<p class="vhint">Видео «${esc(v.title)}» — в канале «TOP100 для экспертов».</p>`;
    }
    return `<div class="q${miss.has(q.id) ? ' miss' : ''}" data-qid="${q.id}"><div class="qt">${esc(q.text)}${q.hint ? `<span class="qh">${esc(q.hint)}</span>` : ''}</div>${body}</div>`;
  }
  function block(i) {
    const b = S.blocks[i], last = i === N - 1;
    return `${header(PILL)}
    <div class="prog">${S.blocks.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="card c-${b.color}">
      <div class="bh"><h1><span class="dot"></span>${esc(b.title)}</h1><span>${i + 1} из ${N}</span></div>
      ${b.q.map(question).join('')}
      ${b.note ? `<div class="bnote">${b.note}</div>` : ''}
      ${err ? `<div class="err">${err}</div>` : ''}
      <div class="nav"><button class="back" data-go="${i - 1}">Назад</button>
      <button class="next" ${last ? 'data-send="1"' : `data-go="${i + 1}"`} ${sending ? 'disabled' : ''}>${last ? (sending ? 'Отправляем…' : 'Отправить') : 'Далее'}</button></div>
    </div>`;
  }
  function done() {
    const back = CFG.backUrl ? `<a class="next" href="${esc(CFG.backUrl)}">Вернуться в канал</a>`
      : '<p class="small" style="text-align:center">Закройте окно — вы вернётесь к посту в канале.</p>';
    return `${header(PILL)}
    <div class="card done">
      <h1>Спасибо!</h1>
      <p class="lead">Отзыв у нас. Новые видео про кабинет будут выходить в канале — после следующего можно рассказать ещё.</p>
      <div class="cta">${chatNote}</div>
      <div class="nav"><button class="back again" data-again="1">Оставить ещё отзыв</button></div>
      <div style="margin-top:8px">${back}</div>
    </div>
    <p class="note">Отзыв анонимный: мы не знаем, кто отвечал. Сохраняем только ответы — без контактов и IP.</p>`;
  }
  function closed() {
    return `${header('Отзыв')}<div class="card done"><h1>Сбор отзывов завершён</h1>
      <p class="lead">Спасибо всем, кто рассказал о новом кабинете! ${chatNote}</p></div>`;
  }

  // ── отрисовка и действия ──────────────────────────────────────────────────
  function render() {
    if (view === 'done') app.innerHTML = done();
    else if (isClosed() && !PREVIEW) app.innerHTML = closed();
    else if (view === 'start') app.innerHTML = start();
    else app.innerHTML = block(st.step);
  }
  // Ответ есть: число или «не смотрели», вариант, непустой текст (у «своего варианта» — и его текст); необязательный вопрос пропустить можно
  function answered(q) {
    if (q.optional) return true;
    const v = st.a[q.id];
    if (q.type === 'text') return typeof v === 'string' && !!v.trim();
    if (q.type === 'multi') return Array.isArray(v) && v.length > 0 && (!v.includes(q.other) || !!(st.a[q.id + '_other'] || '').trim());
    if (q.type === 'single' && v === q.other) return !!(st.a[q.id + '_other'] || '').trim();
    return v !== undefined && v !== null && v !== '';
  }
  // Все ли ответы на экране i; если нет — подсветить пропущенные и прокрутить к первому
  function check(i) {
    miss.clear();
    S.blocks[i].q.forEach(q => { if (!answered(q)) miss.add(q.id); });
    if (!miss.size) { err = ''; return true; }
    err = miss.size === 1 ? 'Остался один вопрос — ответьте, пожалуйста, и можно дальше.' : 'Ответьте, пожалуйста, на все вопросы на этом экране.';
    render();
    const el = app.querySelector('.q.miss');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return false;
  }
  function go(i) {
    if (view === 'block' && i > st.step && !check(st.step)) return;
    err = ''; miss.clear();
    if (i < 0) { view = 'start'; } else { view = 'block'; st.step = i; save(); }
    render(); window.scrollTo(0, 0);
  }
  function pick(id, val) {
    const q = S.blocks.flatMap(b => b.q).find(x => x.id === id);
    if (!q) return;
    if (q.type === 'multi') {
      let cur = (st.a[id] || []).slice();
      if (cur.includes(val)) cur = cur.filter(x => x !== val);
      else if (val === q.none) cur = [val];
      else { cur = cur.filter(x => x !== q.none); cur.push(val); }
      if (cur.length) st.a[id] = cur; else delete st.a[id];
      if (!cur.includes(q.other)) delete st.a[id + '_other'];
    } else {
      st.a[id] = st.a[id] === val ? undefined : val;
      if (st.a[id] === undefined) delete st.a[id];
    }
    if (answered(q)) miss.delete(id);
    if (!miss.size) err = '';
    save();
    const y = window.scrollY; render(); window.scrollTo(0, y);
  }
  function payload() {
    const a = {};
    for (const [k, v] of Object.entries(st.a)) {
      if (typeof v === 'string' && !v.trim()) continue;
      if (Array.isArray(v) && !v.length) continue;
      a[k] = typeof v === 'string' ? v.trim() : v;
    }
    return a;
  }
  async function send() {
    for (let i = 0; i < N; i++) {
      if (i !== st.step && S.blocks[i].q.some(q => !answered(q))) { go(i); check(i); return; }
    }
    if (!check(st.step)) return;
    const a = payload();
    if (PREVIEW) { view = 'done'; render(); confetti(); window.scrollTo(0, 0); return; }
    if (!CFG.answerUrl) { err = 'Форма пока не принимает ответы. Загляните чуть позже — ответы сохранены на этом устройстве.'; render(); return; }
    // Служебные поля: после какого видео (метка из ссылки) и который это отзыв с устройства (0 — первый)
    if (VID) a.video = VID;
    a.repeat_n = Math.min(sentCount(), 10);
    sending = true; err = ''; render();
    let ok = false;
    try {
      const r = await fetch(CFG.answerUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ survey: S.id, src: SRC, a }) });
      const j = await r.json().catch(() => ({}));
      ok = r.ok && j.ok === true;
    } catch (e) {}
    sending = false;
    if (!ok) { err = 'Не получилось отправить. Проверьте интернет и нажмите «Отправить» ещё раз — ответы сохранены на этом устройстве.'; render(); return; }
    ls.set('_n', String(sentCount() + 1)); ls.del('_draft'); st = fresh();
    track('finish'); if (firstTime('_finish_u')) track('finish_u');
    view = 'done'; render(); confetti(); window.scrollTo(0, 0);
  }
  function again() { st = fresh(); ls.del('_draft'); err = ''; miss.clear(); view = 'start'; go(0); }
  function confetti() {
    const box = document.getElementById('confetti'), cols = Object.values(COLORS);
    for (let i = 0; i < 46; i++) {
      const e = document.createElement('i');
      e.style.left = Math.random() * 100 + 'vw';
      e.style.background = cols[i % cols.length];
      e.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
      e.style.animationDelay = Math.random() * .5 + 's';
      box.appendChild(e);
    }
    setTimeout(() => { box.innerHTML = ''; }, 4200);
  }

  app.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.again) again();
    else if (t.dataset.go !== undefined) go(+t.dataset.go);
    else if (t.dataset.send) send();
    else if (t.dataset.q && t.dataset.v !== undefined) pick(t.dataset.q, t.dataset.v === 'na' ? 'na' : +t.dataset.v);
    else if (t.dataset.q && t.dataset.o !== undefined) pick(t.dataset.q, t.dataset.o);
  });
  app.addEventListener('input', e => {
    const k = e.target.dataset.t;
    if (!k) return;
    if (e.target.value.trim()) st.a[k] = e.target.value; else delete st.a[k];
    const box = e.target.closest('.q');
    if (box && e.target.value.trim() && miss.delete(box.dataset.qid)) {
      box.classList.remove('miss');
      if (!miss.size) { err = ''; const m = app.querySelector('.err'); if (m) m.remove(); }
    }
    save();
  });

  track('open'); if (firstTime('_open_u')) track('open_u');
  render();
})();
