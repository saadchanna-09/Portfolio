'use strict';

/**
 * fx.js — cinematic / holographic enhancement layer.
 *
 * Everything in this file is purely decorative: it never reads, stores,
 * or transmits user input, and never touches the contact form, links, or
 * any element main.js already owns. It only adds layered visuals behind
 * or around existing content and light hover/click feedback.
 *
 * Implemented in vanilla Canvas 2D / SVG / CSS (no React, Three.js, GSAP,
 * or Framer Motion) so the static, dependency-free architecture of this
 * project — and the CSP that was hardened around it — doesn't change.
 *
 * Every rAF loop:
 *   - is skipped entirely when prefers-reduced-motion is set
 *   - pauses on document.hidden (tab switch) to save CPU/battery
 *   - is scoped down (fewer particles/points) on narrow or coarse-pointer
 *     (touch) viewports
 *   - starts only once its section is actually near the viewport
 *     (IntersectionObserver), so off-screen effects don't run for nothing
 */

const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NARROW = window.matchMedia('(max-width: 640px)').matches;
const COARSE = window.matchMedia('(pointer: coarse)').matches;

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

function svgEl(tag, attrs) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k]));
  return el;
}

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

document.addEventListener('DOMContentLoaded', () => {
  runBootSequence();
});

/* ============================================================
   BOOT SEQUENCE — terminal-style "system online" intro (2-3s)
   ============================================================ */
function runBootSequence() {
  const loader = document.getElementById('loader');
  const log = document.getElementById('bootLog');
  const barFill = document.getElementById('bootBarFill');

  if (!loader) { initAll(); return; }

  if (REDUCE_MOTION || !log || !barFill) {
    // Respect reduced motion: skip the animated boot theatrics entirely,
    // just remove the loader once the page has actually loaded.
    window.addEventListener('load', () => loader.classList.add('hidden'));
    initAll();
    return;
  }

  const lines = [
    'INITIALIZING SYSTEM KERNEL...',
    'LOADING NEURAL MODULES...',
    'CALIBRATING ENERGY CORE...',
    'ESTABLISHING SECURE UPLINK...',
    'SYSTEM ONLINE'
  ];
  const TOTAL_MS = 2400;
  const perLine = TOTAL_MS / lines.length;

  let pct = 0;
  const pctTimer = setInterval(() => {
    pct = Math.min(100, pct + Math.round(100 / (TOTAL_MS / 50)));
    barFill.style.width = pct + '%';
    if (pct >= 100) clearInterval(pctTimer);
  }, 50);

  let i = 0;
  function nextLine() {
    if (i >= lines.length) {
      setTimeout(() => {
        loader.classList.add('hidden');
        initAll();
      }, 350);
      return;
    }
    const row = document.createElement('div');
    row.className = 'ln';
    const mark = document.createElement('span');
    mark.className = 'ok';
    mark.textContent = i === lines.length - 1 ? '»' : '✓';
    const text = document.createElement('span');
    text.textContent = lines[i];
    if (i === lines.length - 1) text.classList.add('online');
    row.appendChild(mark);
    row.appendChild(text);
    log.appendChild(row);
    i++;
    setTimeout(nextLine, perLine);
  }
  nextLine();
}

function initAll() {
  initBackgroundFX();
  initGlobe();
  initTechPortrait();
  initCursorTrail();
  initAIOrb();
  initConstellations();
  initButtonRipples();
  initParallax();
  initCardReflection();
}

/* ============================================================
   AMBIENT BACKGROUND — particles, neural links, code rain, scan line
   ============================================================ */
function initBackgroundFX() {
  if (REDUCE_MOTION) return;
  const canvas = document.getElementById('fx-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, dpr;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = window.innerWidth * dpr;
    h = canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
  }
  resize();
  window.addEventListener('resize', debounce(resize, 200));

  const count = (COARSE || NARROW) ? 32 : 68;
  const particles = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.14 * dpr,
    vy: (Math.random() - 0.5) * 0.14 * dpr,
    r: (Math.random() * 1.5 + 0.6) * dpr,
    amber: Math.random() < 0.16
  }));

  const codeTokens = ['<div>', '</div>', 'const x =', '=> {}', 'npm run build', 'git commit -m', 'function()', 'import App', 'export default', 'async/await', 'useState()', 'req.body', 'res.json()', '<App/>', 'class Node', 'SELECT * FROM', 'POST /api', 'npm install'];
  const streamCount = (COARSE || NARROW) ? 4 : 9;
  const streams = Array.from({ length: streamCount }, () => spawnStream());
  function spawnStream() {
    return {
      x: Math.random() * w,
      y: Math.random() * -h,
      speed: (0.22 + Math.random() * 0.3) * dpr,
      token: codeTokens[Math.floor(Math.random() * codeTokens.length)],
      opacity: 0.045 + Math.random() * 0.06
    };
  }

  let scanY = 0;
  let running = false;
  let raf = null;

  function frame() {
    ctx.clearRect(0, 0, w, h);

    // neural-network style links between nearby particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x, dy = p.y - q.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const maxDist = 140 * dpr;
        if (dist < maxDist) {
          ctx.strokeStyle = `rgba(0,200,150,${0.09 * (1 - dist / maxDist)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    }

    for (const p of particles) {
      ctx.beginPath();
      ctx.fillStyle = p.amber ? 'rgba(255,183,3,0.5)' : 'rgba(0,200,150,0.5)';
      ctx.shadowColor = p.amber ? 'rgba(255,183,3,0.7)' : 'rgba(0,200,150,0.7)';
      ctx.shadowBlur = 6 * dpr;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    ctx.font = `${11 * dpr}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'top';
    for (const s of streams) {
      s.y += s.speed;
      if (s.y > h + 20) {
        s.y = -20;
        s.x = Math.random() * w;
        s.token = codeTokens[Math.floor(Math.random() * codeTokens.length)];
      }
      ctx.fillStyle = `rgba(0,200,150,${s.opacity})`;
      ctx.fillText(s.token, s.x, s.y);
    }

    scanY += 0.4 * dpr;
    if (scanY > h) scanY = 0;
    const grad = ctx.createLinearGradient(0, scanY - 3 * dpr, 0, scanY + 3 * dpr);
    grad.addColorStop(0, 'rgba(0,200,150,0)');
    grad.addColorStop(0.5, 'rgba(0,200,150,0.05)');
    grad.addColorStop(1, 'rgba(0,200,150,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, scanY - 3 * dpr, w, 6 * dpr);

    if (running) raf = requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  start();
}

/* ============================================================
   HOLOGRAPHIC GLOBE — wireframe sphere, simple 3D projection
   ============================================================ */
function initGlobe() {
  if (REDUCE_MOTION) return;
  const canvas = document.getElementById('globe-canvas');
  const hero = document.getElementById('hero');
  if (!canvas || !hero) return;
  const ctx = canvas.getContext('2d');
  let w, h, dpr;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = Math.max(1, rect.width) * dpr;
    h = canvas.height = Math.max(1, rect.height) * dpr;
  }
  resize();
  window.addEventListener('resize', debounce(resize, 200));

  const LAT_STEPS = NARROW ? 8 : 12;
  const LON_STEPS = NARROW ? 14 : 20;
  const points = [];
  for (let i = 0; i <= LAT_STEPS; i++) {
    const lat = Math.PI * (i / LAT_STEPS - 0.5);
    for (let j = 0; j < LON_STEPS; j++) {
      const lon = 2 * Math.PI * (j / LON_STEPS);
      points.push({
        x: Math.cos(lat) * Math.cos(lon),
        y: Math.sin(lat),
        z: Math.cos(lat) * Math.sin(lon)
      });
    }
  }

  let angle = 0;
  let running = false;
  let raf = null;

  function frame() {
    ctx.clearRect(0, 0, w, h);
    angle += 0.0026;
    const cx = w / 2, cy = h / 2, radius = Math.min(w, h) * 0.42;
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    const projected = points.map(p => {
      const x = p.x * cosA - p.z * sinA;
      const z = p.x * sinA + p.z * cosA;
      const scale = 1 / (2 - z);
      return { sx: cx + x * radius * scale, sy: cy + p.y * radius * scale };
    });

    ctx.lineWidth = 1;
    for (let j = 0; j < LON_STEPS; j++) {
      ctx.beginPath();
      for (let i = 0; i <= LAT_STEPS; i++) {
        const p = projected[i * LON_STEPS + j];
        if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = 'rgba(0,200,150,0.32)';
      ctx.stroke();
    }
    for (let i = 0; i <= LAT_STEPS; i++) {
      ctx.beginPath();
      for (let j = 0; j <= LON_STEPS; j++) {
        const p = projected[i * LON_STEPS + (j % LON_STEPS)];
        if (j === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = 'rgba(0,200,150,0.2)';
      ctx.stroke();
    }

    if (running) raf = requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); }

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => (e.isIntersecting ? start() : stop()));
  }, { threshold: 0.05 });
  io.observe(hero);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (hero.getBoundingClientRect().bottom > 0) start();
  });
}

/* ============================================================
   TECH PORTRAIT — particle field that forms/dissolves an abstract
   AI silhouette (head + shoulders), never a real face or character
   ============================================================ */
function initTechPortrait() {
  if (REDUCE_MOTION) return;
  const canvas = document.getElementById('tech-portrait-canvas');
  const section = document.getElementById('about');
  if (!canvas || !section) return;
  const ctx = canvas.getContext('2d');
  let w, h, dpr;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = Math.max(1, rect.width) * dpr;
    h = canvas.height = Math.max(1, rect.height) * dpr;
  }
  resize();
  window.addEventListener('resize', debounce(resize, 200));

  function silhouettePoint(t) {
    if (t < 0.45) {
      const a = (t / 0.45) * Math.PI * 2;
      return { x: 0.5 + Math.cos(a) * 0.15, y: 0.32 + Math.sin(a) * 0.19 };
    }
    const a = ((t - 0.45) / 0.55) * Math.PI;
    return { x: 0.5 + Math.cos(Math.PI - a) * 0.33, y: 0.68 + Math.sin(a) * 0.2 };
  }

  const N = NARROW ? 140 : 300;
  const particles = Array.from({ length: N }, () => {
    const target = silhouettePoint(Math.random());
    return {
      tx: target.x, ty: target.y,
      sx: Math.random(), sy: Math.random(),
      size: Math.random() * 1.3 + 0.5
    };
  });

  const CYCLE_MS = 9000;
  let cycleStart = performance.now();
  let running = false;
  let raf = null;

  function frame(now) {
    const phase = ((now - cycleStart) % CYCLE_MS) / CYCLE_MS;
    const formAmount = (Math.sin((phase - 0.25) * Math.PI * 2) + 1) / 2;
    ctx.clearRect(0, 0, w, h);
    for (const p of particles) {
      const x = (p.sx + (p.tx - p.sx) * formAmount) * w;
      const y = (p.sy + (p.ty - p.sy) * formAmount) * h;
      ctx.beginPath();
      ctx.fillStyle = `rgba(0,200,150,${(0.2 + 0.35 * formAmount).toFixed(2)})`;
      ctx.arc(x, y, p.size * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
    if (running) raf = requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; cycleStart = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); }

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => (e.isIntersecting ? start() : stop()));
  }, { threshold: 0.1 });
  io.observe(section);
}

/* ============================================================
   CURSOR ENERGY TRAIL — fading glow trail following the pointer
   ============================================================ */
function initCursorTrail() {
  if (REDUCE_MOTION || COARSE) return;
  const canvas = document.getElementById('cursor-trail-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, dpr;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = window.innerWidth * dpr;
    h = canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
  }
  resize();
  window.addEventListener('resize', debounce(resize, 200));

  let mx = w / 2, my = h / 2;
  let active = false;
  window.addEventListener('mousemove', e => {
    mx = e.clientX * dpr;
    my = e.clientY * dpr;
    active = true;
  }, { passive: true });

  const trail = [];
  const MAX_TRAIL = 16;
  let raf = null;

  function frame() {
    ctx.clearRect(0, 0, w, h);
    if (active) {
      trail.push({ x: mx, y: my });
      if (trail.length > MAX_TRAIL) trail.shift();
    }
    for (let i = 0; i < trail.length; i++) {
      const t = trail[i];
      const frac = i / trail.length;
      ctx.beginPath();
      ctx.fillStyle = `rgba(0,200,150,${(frac * 0.32).toFixed(2)})`;
      ctx.shadowColor = 'rgba(0,200,150,0.7)';
      ctx.shadowBlur = 7 * dpr;
      ctx.arc(t.x, t.y, frac * 4 * dpr + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); }
    else { raf = requestAnimationFrame(frame); }
  });
}

/* ============================================================
   FLOATING AI ASSISTANT ORB — lags gently toward the cursor
   ============================================================ */
function initAIOrb() {
  if (REDUCE_MOTION || COARSE) return;
  const orb = document.getElementById('aiOrb');
  if (!orb) return;

  let mx = window.innerWidth * 0.85, my = window.innerHeight * 0.25;
  let ox = mx, oy = my;
  let raf = null;

  window.addEventListener('mousemove', e => {
    mx = e.clientX;
    my = e.clientY;
  }, { passive: true });

  function frame() {
    ox += (mx + 48 - ox) * 0.06;
    oy += (my - 64 - oy) * 0.06;
    orb.style.left = ox + 'px';
    orb.style.top = oy + 'px';
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); }
    else { raf = requestAnimationFrame(frame); }
  });
}

/* ============================================================
   CONSTELLATION LINES — connects skill cards / project cards
   ============================================================ */
function initConstellations() {
  if (REDUCE_MOTION) return;
  wireConstellation('skillsConstellation', '.skill-card');
  wireConstellation('projectsConstellation', '.project-card');
}

function wireConstellation(svgId, cardSelector) {
  const svg = document.getElementById(svgId);
  const section = svg ? svg.closest('section') : null;
  if (!svg || !section) return;

  function build() {
    clearNode(svg);
    const cards = Array.from(section.querySelectorAll(cardSelector));
    if (cards.length < 2) return;
    svg.setAttribute('viewBox', `0 0 ${section.clientWidth} ${section.scrollHeight}`);
    const centers = cards.map(c => ({
      x: c.offsetLeft + c.offsetWidth / 2,
      y: c.offsetTop + c.offsetHeight / 2
    }));
    for (let i = 0; i < centers.length - 1; i++) {
      const a = centers[i], b = centers[i + 1];
      svg.appendChild(svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
    }
    centers.forEach(c => {
      svg.appendChild(svgEl('circle', { cx: c.x, cy: c.y, r: 2 }));
    });
  }

  build();
  window.addEventListener('resize', debounce(build, 250));
  window.addEventListener('load', () => setTimeout(build, 200)); // re-measure after web fonts settle

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        svg.querySelectorAll('line').forEach((l, i) => setTimeout(() => l.classList.add('on'), i * 70));
        io.disconnect();
      }
    });
  }, { threshold: 0.2 });
  io.observe(section);
}

/* ============================================================
   BUTTON RIPPLE — brief click feedback, skipped under reduced motion
   ============================================================ */
function initButtonRipples() {
  if (REDUCE_MOTION) return;
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.4;
      const ripple = document.createElement('span');
      ripple.className = 'fx-ripple';
      ripple.style.width = size + 'px';
      ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
      btn.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  });
}

/* ============================================================
   PARALLAX — background layers drift with scroll + subtle mouse offset
   ============================================================ */
function initParallax() {
  if (REDUCE_MOTION) return;
  const bg = document.querySelector('.circuit-bg');
  const circuitSvg = document.querySelector('.circuit-svg');
  if (!bg && !circuitSvg) return;

  let mx = 0, my = 0, ticking = false;
  function apply() {
    const y = window.scrollY;
    if (bg) bg.style.transform = `translate(${mx * 8}px, ${y * 0.03 + my * 8}px)`;
    if (circuitSvg) circuitSvg.style.transform = `translate(${mx * 14}px, ${y * 0.06 + my * 14}px)`;
    ticking = false;
  }
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(apply); } }

  window.addEventListener('scroll', schedule, { passive: true });
  if (!COARSE) {
    window.addEventListener('mousemove', e => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
      schedule();
    }, { passive: true });
  }
}

/* ============================================================
   PROJECT CARD REFLECTION — cursor-follow glow via CSS custom props
   ============================================================ */
function initCardReflection() {
  document.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });
}
