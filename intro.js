/* ==========================================================
   intro.js — Ponrishi M decode intro
   Add before </body>:  <script src="intro.js"></script>
   Edit CONFIG below for name, role, speed and playOnce.
   Fires a "intro:done" event on document when it finishes.
   ========================================================== */
(() => {
  'use strict';

  const CONFIG = {
    name:     'Ponrishi M',
    role:     'Full-Stack & Mobile Application Developer',
    typed:    '// hello, world',
    duration: 1900,     // loader length in ms (whole intro ≈ duration + 1.3s)
    playOnce: false     // true = once per browser tab session
  };
  const GLYPHS = '!<>-_\\/[]{}=+*^?#%&01';

  const root    = document.documentElement;
  const intro   = document.getElementById('intro');
  const ring    = document.getElementById('intro-ring');
  const nameEl  = document.getElementById('intro-name');
  const roleEl  = document.getElementById('intro-role');
  const typedEl = document.getElementById('intro-typed');
  const reelH   = document.getElementById('reel-h');
  const reelT   = document.getElementById('reel-t');
  const reelO   = document.getElementById('reel-o');
  const barEl   = document.getElementById('intro-bar');
  const skipBtn = document.getElementById('intro-skip');
  const glowEl  = intro.querySelector('.glow');
  const reduce  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const irisOK  = !!(window.CSS && CSS.registerProperty);
  if (!irisOK) intro.classList.add('no-iris');

  const timers = [];
  let raf = 0, decodeRaf = 0, finished = false, prevOverflow = '', chars = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const rnd   = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
  const baseClass = () => (reduce ? 'reduced' : '') + (irisOK ? '' : ' no-iris');

  /* ---- build name: fixed-width cells so decoding never shifts the layout ---- */
  function buildName() {
    nameEl.textContent = ''; chars = [];
    const words = CONFIG.name.trim().split(/\s+/);
    nameEl.setAttribute('aria-label', CONFIG.name);
    words.forEach((word, wi) => {
      const w = document.createElement('span');
      w.className = 'word' + (words.length > 1 && wi === words.length - 1 ? ' accent' : '');
      for (const ch of word) {
        const c = document.createElement('span'); c.className = 'char';
        const i = document.createElement('span'); i.className = 'inner'; i.textContent = ch;
        c.appendChild(i); w.appendChild(c);
        chars.push({ wrap: c, el: i, ch });
      }
      nameEl.appendChild(w);
    });
    chars.forEach(o => { o.wrap.style.width = ''; o.w = o.wrap.getBoundingClientRect().width; });
    chars.forEach(o => { o.wrap.style.width = o.w + 'px'; });
    roleEl.textContent = '';
  }

  /* ---- decode: name letters lock in left → right, then the role line ---- */
  function decode() {
    const T0 = 200, STEP = 85, DUR = 380;     // name
    const R0 = 900, RDUR = 650;               // role
    const role = CONFIG.role, start = performance.now();
    let roleLast = 0;
    chars.forEach((o, i) => { o.lock = T0 + i * STEP + DUR; o.on = false; o.done = false; o.last = 0; });

    const tick = now => {
      const t = now - start;
      let busy = false;
      for (const o of chars) {
        if (o.done) continue;
        if (t < T0) { busy = true; continue; }
        if (!o.on) { o.on = true; o.el.classList.add('on', 'scr'); }
        if (t >= o.lock) {
          o.el.textContent = o.ch;
          o.el.classList.remove('scr'); o.el.classList.add('lock');
          o.done = true;
        } else {
          busy = true;
          if (now - o.last > 45) { o.el.textContent = rnd(); o.last = now; }
        }
      }
      if (t >= R0) {
        const shown = Math.min(role.length, Math.floor(((t - R0) / RDUR) * role.length));
        if (now - roleLast > 40 || shown >= role.length) {
          roleLast = now;
          let out = '';
          for (let k = 0; k < role.length; k++) out += (k < shown || role[k] === ' ') ? role[k] : rnd();
          roleEl.textContent = out;
        }
        if (shown < role.length) busy = true;
      } else busy = true;
      if (busy) decodeRaf = requestAnimationFrame(tick);
    };
    decodeRaf = requestAnimationFrame(tick);
  }

  /* ---- typed eyebrow ---- */
  function type() {
    typedEl.textContent = ''; let n = 0;
    const iv = setInterval(() => {
      typedEl.textContent = CONFIG.typed.slice(0, ++n);
      if (n >= CONFIG.typed.length) clearInterval(iv);
    }, 38);
    timers.push(iv);
  }

  /* ---- sliding counter: each digit is a vertical reel that rolls continuously ---- */
  function setCount(x) {                       // x = 0 … 100
    const o = x % 10;
    const t = Math.floor(x / 10) + Math.max(0, Math.min(1, o - 9));
    const h = x >= 99 ? Math.min(1, x - 99) : 0;
    reelO.style.transform = 'translateY(' + (-o) + 'em)';
    reelT.style.transform = 'translateY(' + (-t) + 'em)';
    reelH.style.transform = 'translateY(' + (-h) + 'em)';
  }

  /* ---- loader ---- */
  function count() {
    const t0 = performance.now();
    const tick = now => {
      const p = Math.min((now - t0) / CONFIG.duration, 1);
      const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      setCount(e * 100);
      barEl.style.transform = 'scaleX(' + e + ')';
      if (p < 1) raf = requestAnimationFrame(tick); else exit();
    };
    raf = requestAnimationFrame(tick);
  }


  intro.addEventListener('pointermove', e => {
    glowEl.style.setProperty('--gx', ((e.clientX - innerWidth  / 2) * .06) + 'px');
    glowEl.style.setProperty('--gy', ((e.clientY - innerHeight / 2) * .06) + 'px');
  });

  /* ---- exit: glitch → content dissolves → glowing iris opens the page ---- */
  function exit(fast) {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    setCount(100); barEl.style.transform = 'scaleX(1)';
    if (!fast && !reduce) intro.classList.add('s-glitch');
    later(() => intro.classList.add('s-exit'), fast || reduce ? 0   : 200);
    later(() => { intro.classList.add('s-open'); if (!reduce) ring.classList.add('go'); },
                                                fast || reduce ? 120 : 320);
    later(done, (fast || reduce ? 120 : 320) + 1050);
  }
  function done() {
    cancelAnimationFrame(decodeRaf);
    intro.hidden = true; ring.classList.remove('go');
    root.style.overflow = prevOverflow;
    try { if (CONFIG.playOnce) sessionStorage.setItem('introSeen', '1'); } catch (e) {}
    document.dispatchEvent(new CustomEvent('intro:done'));
  }

  /* ---- play ---- */
  function play() {
    timers.forEach(clearTimeout); timers.length = 0;
    cancelAnimationFrame(raf); cancelAnimationFrame(decodeRaf);
    finished = false;
    prevOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    ring.classList.remove('go');
    intro.hidden = false;
    intro.className = baseClass().trim();
    setCount(0); barEl.style.transform = 'scaleX(0)'; typedEl.textContent = '';
    buildName();
    void intro.offsetWidth;

    if (reduce) {
      chars.forEach(o => o.el.classList.add('on'));
      roleEl.textContent = CONFIG.role; typedEl.textContent = CONFIG.typed;
      intro.classList.add('s-on', 's-frame', 's-role');
      later(() => exit(true), 1100);
      return;
    }
    intro.classList.add('s-on');
    type();
    later(() => intro.classList.add('s-frame'),  120);
    decode();
    later(() => intro.classList.add('s-role'),   900);
    later(() => intro.classList.add('s-beam'),  1000);
    count();
  }

  skipBtn.addEventListener('click', () => exit(true));
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !intro.hidden) exit(true); });
  window.PonrishiIntro = { play };

  /* ---- boot: wait briefly for fonts so cell widths are measured correctly ---- */
  let seen = false;
  try { seen = CONFIG.playOnce && sessionStorage.getItem('introSeen') === '1'; } catch (e) {}
  if (seen) { intro.hidden = true; return; }

  const fontsReady = (document.fonts && document.fonts.load)
    ? Promise.all([
        document.fonts.load('700 100px "Space Grotesk"'),
        document.fonts.load('500 14px "JetBrains Mono"')
      ]).catch(() => {})
    : Promise.resolve();
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 1200))]).then(play);
})();
