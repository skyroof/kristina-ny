(() => {
  const C = window.CONTENT;
  const $ = id => document.getElementById(id);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const SAVE_KEY = 'kristina-quest-v1';

  if (new URLSearchParams(location.search).has('reset')) localStorage.removeItem(SAVE_KEY);

  const save = checkpoint => localStorage.setItem(SAVE_KEY, checkpoint);
  const load = () => localStorage.getItem(SAVE_KEY);

  function show(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    $('screen-' + name).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ---------- Интро ---------- */
  async function runIntro() {
    show('intro');
    const body = $('chat-body');
    const status = $('chat-status');
    const addBubble = (text, time) => {
      const b = document.createElement('div');
      b.className = 'bubble';
      b.textContent = text;
      const t = document.createElement('span');
      t.className = 'bubble__time';
      t.textContent = time;
      b.appendChild(t);
      body.appendChild(b);
    };
    const typing = async ms => {
      status.textContent = 'печатает…';
      await sleep(ms);
      status.textContent = 'в сети';
    };

    const date = document.createElement('div');
    date.className = 'chat__date';
    date.textContent = C.intro.first.date;
    body.appendChild(date);

    await sleep(700);
    await typing(1300);
    addBubble(C.intro.first.text, C.intro.first.time);
    await sleep(1400);

    const today = document.createElement('div');
    today.className = 'chat__date';
    today.textContent = 'Сегодня';
    body.appendChild(today);

    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    for (const line of C.intro.then) {
      await typing(900 + line.length * 18);
      addBubble(line, hhmm);
      await sleep(500);
    }
    const btn = $('intro-start');
    btn.textContent = C.intro.button;
    btn.classList.remove('hidden');
    btn.onclick = () => startLevel(0);
  }

  /* ---------- Уровни ---------- */
  let levelIdx = 0;
  let qIdx = 0;
  const totalQuestions = C.levels.reduce((s, l) => s + l.questions.length, 0);
  const doneBefore = li => C.levels.slice(0, li).reduce((s, l) => s + l.questions.length, 0);

  function startLevel(li) {
    levelIdx = li;
    qIdx = 0;
    save('level:' + li);
    const lvl = C.levels[li];
    $('level-num').textContent = `Уровень ${li + 1} из ${C.levels.length}`;
    $('level-emoji').textContent = lvl.emoji;
    $('level-title').textContent = lvl.title;
    $('level-start').onclick = renderQuestion;
    show('level');
  }

  function renderQuestion() {
    const lvl = C.levels[levelIdx];
    const q = lvl.questions[qIdx];
    show('question');
    $('progress-bar').style.width = `${(doneBefore(levelIdx) + qIdx) / totalQuestions * 100}%`;
    $('q-meta').textContent = `${lvl.emoji} ${lvl.title} · ${qIdx + 1}/${lvl.questions.length}`;
    $('q-text').textContent = q.q;
    $('quote').classList.add('hidden');

    const box = $('options');
    box.innerHTML = '';
    box.classList.toggle('options--two', q.options.length === 2);
    q.options.forEach((opt, i) => {
      const b = document.createElement('button');
      b.className = 'option';
      b.textContent = opt;
      b.onclick = () => answer(b, i, q);
      box.appendChild(b);
    });
  }

  let reactionIdx = Math.floor(Math.random() * C.wrongReactions.length);
  let toastTimer;
  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  function answer(btn, i, q) {
    if (i !== q.answer) {
      btn.classList.add('option--bad');
      btn.disabled = true;
      toast(C.wrongReactions[reactionIdx++ % C.wrongReactions.length]);
      navigator.vibrate?.(80);
      return;
    }
    btn.classList.add('option--ok');
    $('options').querySelectorAll('.option').forEach(o => { o.disabled = true; });
    $('toast').classList.remove('show');
    burst(40, btn.getBoundingClientRect());

    $('quote-who').textContent = q.quote.who;
    $('quote-date').textContent = q.quote.date;
    $('quote-text').textContent = q.quote.text;
    $('quote-photo').classList.toggle('hidden', !q.photo);
    if (q.photo) {
      $('quote-img').src = q.photo.src;
      $('quote-caption').textContent = q.photo.caption;
    }
    $('quote').classList.remove('hidden');
    $('quote').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    $('q-next').onclick = next;
  }

  function next() {
    const lvl = C.levels[levelIdx];
    if (qIdx < lvl.questions.length - 1) {
      qIdx++;
      renderQuestion();
    } else if (levelIdx < C.levels.length - 1) {
      startLevel(levelIdx + 1);
    } else {
      showStats();
    }
  }

  /* ---------- Статистика ---------- */
  function showStats() {
    save('stats');
    show('stats');
    const box = $('stats');
    box.innerHTML = '';
    C.stats.forEach((s, i) => {
      const el = document.createElement('div');
      el.className = 'stat';
      el.style.animationDelay = `${i * 0.12}s`;
      el.innerHTML = '<div class="stat__value">0</div><div class="stat__label"></div>';
      el.querySelector('.stat__label').textContent = s.label;
      box.appendChild(el);
      countUp(el.querySelector('.stat__value'), s.value, 1400 + i * 150);
    });
    $('stats-next').onclick = showApple;
  }

  function countUp(el, to, ms) {
    const fmt = n => n.toLocaleString('ru-RU');
    const start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / ms);
      el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Яблоко ---------- */
  function showApple() {
    save('apple');
    show('apple');
    $('apple-lead').textContent = C.apple.lead;
    $('apple-quote').textContent = C.apple.quote;
    $('apple-after').textContent = C.apple.after;
    const apple = $('apple');
    apple.classList.remove('gold');
    $('apple-hint').textContent = 'нажми на яблоко';
    $('apple-after').classList.add('hidden');
    $('apple-next').classList.add('hidden');
    apple.onclick = async () => {
      if (apple.classList.contains('gold')) return;
      apple.classList.add('gold');
      $('apple-hint').textContent = '✨';
      burst(80, apple.getBoundingClientRect(), ['#f5c542', '#ffe7a0', '#fff6c8', '#d99a10']);
      await sleep(1300);
      $('apple-after').classList.remove('hidden');
      $('apple-next').classList.remove('hidden');
    };
    $('apple-next').onclick = showSecret;
  }

  /* ---------- Секрет и расшифровка ---------- */
  const normalizeAnswer = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
  const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  async function tryDecrypt(answer) {
    const { iterations, locks } = window.VAULT;
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(answer), 'PBKDF2', false, ['deriveKey']);
    for (const lock of locks) {
      const key = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: fromB64(lock.salt), iterations, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
      );
      try {
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(lock.iv) }, key, fromB64(lock.ct));
        return JSON.parse(new TextDecoder().decode(plain));
      } catch { /* не этот замок */ }
    }
    return null;
  }

  function showSecret() {
    save('secret');
    show('secret');
    $('secret-title').textContent = C.secret.title;
    $('secret-question').textContent = C.secret.question;
    $('secret-input').placeholder = C.secret.placeholder;
    $('secret-hint').textContent = C.secret.hint;
    let fails = 0;

    $('secret-form').onsubmit = async e => {
      e.preventDefault();
      const input = $('secret-input');
      const answer = normalizeAnswer(input.value);
      if (!answer) return;
      const btn = $('secret-btn');
      btn.disabled = true;
      btn.textContent = 'Проверяю… 🔓';
      $('secret-msg').textContent = '';
      const card = await tryDecrypt(answer);
      btn.disabled = false;
      btn.textContent = 'Открыть';
      if (!card) {
        fails++;
        $('secret-msg').textContent = C.secret.wrong;
        input.classList.remove('bad');
        void input.offsetWidth;
        input.classList.add('bad');
        navigator.vibrate?.(120);
        if (fails >= 2) $('secret-hint').classList.remove('hidden');
        return;
      }
      input.blur();
      showFinal(card);
    };
  }

  /* ---------- Финал ---------- */
  function showFinal(card) {
    save('secret');
    show('final');
    $('final-title').textContent = C.final.title;
    $('ga-qr').innerHTML = card.qrSvg;
    $('ga-link').href = card.url;
    $('ga-amount').textContent = card.amount;
    $('ga-number').textContent = card.number;
    $('ga-cvc').textContent = card.cvc;
    $('final-quote-lead').textContent = C.final.quoteLead;
    $('final-quote-who').textContent = `${C.final.quote.who} · ${C.final.quote.date}`;
    $('final-quote-text').textContent = C.final.quote.text;
    $('final-punch').textContent = C.final.punch;
    $('final-again').onclick = bigConfetti;
    setTimeout(bigConfetti, 400);
  }

  /* ---------- Снег ---------- */
  function initSnow() {
    const cv = $('snow');
    const ctx = cv.getContext('2d');
    let w, h, flakes;
    const resize = () => {
      w = cv.width = innerWidth * devicePixelRatio;
      h = cv.height = innerHeight * devicePixelRatio;
      const n = Math.min(140, Math.round(innerWidth / 4));
      flakes = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: (Math.random() * 2.2 + .6) * devicePixelRatio,
        s: (Math.random() * .6 + .25) * devicePixelRatio,
        d: Math.random() * Math.PI * 2,
      }));
    };
    resize();
    addEventListener('resize', resize);
    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (const f of flakes) {
        f.y += f.s;
        f.d += .01;
        f.x += Math.sin(f.d) * .4 * devicePixelRatio;
        if (f.y > h) { f.y = -5; f.x = Math.random() * w; }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(loop);
    };
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) loop();
  }

  /* ---------- Конфетти ---------- */
  const confettiCv = $('confetti');
  const cctx = confettiCv.getContext('2d');
  let pieces = [];
  let running = false;
  const DEFAULT_COLORS = ['#f5c542', '#ff5d73', '#3ddc84', '#6ab3f3', '#dfff1f', '#ffffff'];

  function burst(n, rect, colors = DEFAULT_COLORS) {
    const dpr = devicePixelRatio;
    const cx = (rect.left + rect.width / 2) * dpr;
    const cy = (rect.top + rect.height / 2) * dpr;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (Math.random() * 7 + 3) * dpr;
      pieces.push({
        x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4 * dpr,
        w: (Math.random() * 6 + 4) * dpr, h: (Math.random() * 8 + 6) * dpr,
        rot: Math.random() * Math.PI, vr: Math.random() * .3 - .15,
        c: colors[i % colors.length], life: 0,
      });
    }
    runConfetti();
  }

  function bigConfetti() {
    const W = innerWidth;
    for (let k = 0; k < 5; k++) {
      setTimeout(() => burst(70, { left: W * (0.1 + 0.2 * k), top: innerHeight * 0.3, width: 0, height: 0 }), k * 180);
    }
  }

  function runConfetti() {
    if (running) return;
    running = true;
    const loop = () => {
      confettiCv.width = innerWidth * devicePixelRatio;
      confettiCv.height = innerHeight * devicePixelRatio;
      const g = .25 * devicePixelRatio;
      pieces = pieces.filter(p => p.y < confettiCv.height + 40 && p.life < 400);
      for (const p of pieces) {
        p.vy += g; p.vx *= .985; p.vy *= .985;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life++;
        cctx.save();
        cctx.translate(p.x, p.y);
        cctx.rotate(p.rot);
        cctx.fillStyle = p.c;
        cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cctx.restore();
      }
      if (pieces.length) requestAnimationFrame(loop);
      else running = false;
    };
    requestAnimationFrame(loop);
  }

  /* ---------- Старт ---------- */
  initSnow();
  const cp = load();
  if (cp?.startsWith('level:')) startLevel(Math.min(+cp.slice(6) || 0, C.levels.length - 1));
  else if (cp === 'stats') showStats();
  else if (cp === 'apple') showApple();
  else if (cp === 'secret') showSecret();
  else runIntro();
})();
