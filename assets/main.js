/* Mikołaj Tumalewicz — portfolio interactions (no dependencies) */
(() => {
  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } },
  };

  const parseYM = (s) => {
    if (s === 'now') return new Date();
    const [y, m] = s.split('-').map(Number);
    return new Date(y, m - 1, 1);
  };
  const monthsBetween = (a, b) => (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());

  /* ── Theme ─────────────────────────────────────────── */
  const themeButtons = $$('[data-set-theme]');
  const themeColor = $('meta[name="theme-color"]');
  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    themeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setTheme === theme)));
    if (themeColor) themeColor.content = getComputedStyle(root).getPropertyValue('--ink').trim() || '#09090b';
  };
  themeButtons.forEach((b) => b.addEventListener('click', () => {
    applyTheme(b.dataset.setTheme);
    store.set('mt-theme', b.dataset.setTheme);
  }));
  applyTheme(root.dataset.theme || 'modern');

  /* ── CRT effect ────────────────────────────────────── */
  const postButtons = $$('[data-toggle-post]');
  const applyPost = (on) => {
    root.dataset.post = on ? 'on' : 'off';
    postButtons.forEach((b) => b.setAttribute('aria-pressed', String(on)));
  };
  postButtons.forEach((b) => b.addEventListener('click', () => {
    const on = root.dataset.post !== 'on';
    applyPost(on);
    store.set('mt-post', on ? 'on' : 'off');
  }));
  applyPost(root.dataset.post === 'on');

  /* ── Mobile menu ───────────────────────────────────── */
  const topbar = $('.topbar');
  const menuBtn = $('.menu-btn');
  const setMenu = (open) => {
    if (open) topbar.setAttribute('data-open', ''); else topbar.removeAttribute('data-open');
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  menuBtn.addEventListener('click', () => setMenu(!topbar.hasAttribute('data-open')));
  $$('.top-nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', (e) => {
    if (topbar.hasAttribute('data-open') && !topbar.contains(e.target)) setMenu(false);
  });

  /* ── Clock (Europe/Warsaw) ─────────────────────────── */
  const clock = $('#clock');
  const clockTz = $('#clock-tz');
  const timeFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
  const tzFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', timeZoneName: 'short' });
  const tick = () => {
    const now = new Date();
    clock.textContent = timeFmt.format(now);
    clock.dateTime = now.toISOString();
    const tz = tzFmt.formatToParts(now).find((p) => p.type === 'timeZoneName');
    if (tz) clockTz.textContent = tz.value.replace('GMT+1', 'CET').replace('GMT+2', 'CEST');
  };
  tick();
  setInterval(tick, 1000);

  $('#year').textContent = String(new Date().getFullYear());

  /* ── Years-in-IT readout + year meter ──────────────── */
  const since = new Date(2015, 8, 1); // Sep 2015 — first sysadmin role
  const now = new Date();
  const years = (now - since) / (365.2425 * 864e5);
  $('#years').textContent = years.toFixed(1);

  const life = $('#life');
  const firstYear = since.getFullYear();
  const lastYear = now.getFullYear();
  for (let y = firstYear; y <= lastYear; y += 1) {
    const seg = document.createElement('i');
    seg.title = String(y);
    if (y === lastYear) seg.setAttribute('data-current', '');
    else seg.setAttribute('data-lit', '');
    life.appendChild(seg);
  }
  $('#life-end').textContent = String(lastYear);

  /* ── Durations on record entries ───────────────────── */
  const fmtDuration = (months) => {
    const y = Math.floor(months / 12);
    const m = months % 12;
    const part = (n, unit) => (n ? `${n} ${unit}${n > 1 ? 's' : ''}` : '');
    return [part(y, 'yr'), part(m, 'mo')].filter(Boolean).join(' ');
  };
  $$('.entry-dur').forEach((el) => {
    const months = monthsBetween(parseYM(el.dataset.start), parseYM(el.dataset.end)) + (el.dataset.end === 'now' ? 1 : 0);
    el.textContent = fmtDuration(Math.max(months, 1));
  });

  /* ── Timeline ────────────────────────────────────── */
  const timeline = $('#timeline');
  if (timeline) {
    const tlStart = new Date(2015, 0, 1);
    const tlEnd = new Date(now.getFullYear() + 1, 0, 1);
    const span = tlEnd - tlStart;
    const pct = (d) => ((d - tlStart) / span) * 100;
    const yearCount = tlEnd.getFullYear() - tlStart.getFullYear();
    const yearW = `${100 / yearCount}%`;

    $$('.tl-row', timeline).forEach((row) => {
      const start = parseYM(row.dataset.start);
      const end = parseYM(row.dataset.end);
      const bar = $('.tl-bar', row);
      const track = $('.tl-track', row);
      bar.style.setProperty('--l', `${pct(start)}%`);
      bar.style.setProperty('--w', `${Math.max(pct(end) - pct(start), 0.6)}%`);
      track.style.setProperty('--year-w', `calc(${yearW})`);
      const endLabel = row.dataset.end === 'now' ? 'present' : row.dataset.end.replace('-', '.');
      bar.title = `${row.dataset.start.replace('-', '.')} — ${endLabel}`;
    });

    const ticks = $('#tl-ticks');
    const compact = window.matchMedia('(max-width: 720px)');
    const renderTicks = () => {
      ticks.textContent = '';
      for (let y = tlStart.getFullYear(); y < tlEnd.getFullYear(); y += 1) {
        if (compact.matches && (y - tlStart.getFullYear()) % 2 === 1) continue;
        const t = document.createElement('span');
        t.textContent = compact.matches ? `’${String(y).slice(2)}` : String(y);
        t.style.left = `${pct(new Date(y, 6, 1))}%`;
        ticks.appendChild(t);
      }
    };
    renderTicks();
    compact.addEventListener?.('change', renderTicks);
  }

  /* ── Reveal on scroll ──────────────────────────────── */
  const revealables = $$('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealables.forEach((el, i) => {
      el.style.transitionDelay = `${Math.min((i % 5) * 60, 240)}ms`;
      io.observe(el);
    });
  } else {
    revealables.forEach((el) => el.classList.add('is-in'));
  }

  /* ── Active section in nav ─────────────────────────── */
  const navLinks = $$('.top-nav a');
  const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const setActive = () => {
    const probe = window.innerHeight * 0.35;
    let current = sections[0];
    sections.forEach((s) => { if (s.getBoundingClientRect().top - probe <= 0) current = s; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1];
    navLinks.forEach((a) => {
      if (a.getAttribute('href') === `#${current.id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { setActive(); ticking = false; });
  }, { passive: true });
  setActive();

  /* ── Boot line ─────────────────────────────────────── */
  const boot = $('#boot-line');
  const bootLines = [
    'whoami — devops / platform engineer',
    'kubectl get nodes — all Ready',
    'argocd app list — Synced · Healthy',
    'pulumi preview — no changes',
  ];
  if (boot) {
    if (reducedMotion) {
      boot.textContent = bootLines[bootLines.length - 1];
    } else {
      let line = 0;
      const type = () => {
        const text = bootLines[line];
        let i = 0;
        const write = () => {
          boot.textContent = text.slice(0, i);
          i += 1;
          if (i <= text.length) setTimeout(write, 22 + Math.random() * 28);
          else if (line < bootLines.length - 1) { line += 1; setTimeout(type, 900); }
        };
        write();
      };
      setTimeout(type, 400);
    }
  }

  /* ── Copy email ────────────────────────────────────── */
  const toast = $('#toast');
  let toastTimer;
  const showToast = (msg) => {
    $('.toast-msg', toast).textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
  };
  const copyBtn = $('#copy-email');
  copyBtn?.addEventListener('click', async () => {
    const value = copyBtn.dataset.copy;
    try {
      await navigator.clipboard.writeText(value);
      showToast('Email copied');
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('.transmit-email'));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      showToast('Email selected — press Ctrl+C / ⌘C');
    }
  });
})();
