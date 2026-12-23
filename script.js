/* Put a PDF at assets/resume.pdf, then set RESUME_URL = 'assets/resume.pdf' */
const RESUME_URL = '';
const EMAIL = 'joshuakaufman3827@gmail.com';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const css = n => getComputedStyle(root).getPropertyValue(n).trim();

if (RESUME_URL) Object.assign($('#resume'), { href: RESUME_URL, textContent: 'Download résumé', target: '_blank' });
$('#year').textContent = new Date().getFullYear();

/* reveal on scroll, with count-up numbers */
const fmt = n => n.toLocaleString('en-US');
function countUp(el) {
  const end = +el.dataset.count, t0 = performance.now();
  if (calm.matches) return;
  (function step(t) {
    const k = Math.min(1, Math.max(0, (t - t0) / 1600));
    el.textContent = fmt(Math.round(end * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  $$('[data-count]', e.target).forEach(countUp);
  io.unobserve(e.target);
}), { threshold: 0.08 });
$$('.reveal').forEach(el => io.observe(el));

/* typing prompts */
const typer = new IntersectionObserver(es => es.forEach(e => {
  const el = e.target, text = el.dataset.text;
  clearInterval(el.timer);
  if (!e.isIntersecting || calm.matches) { el.textContent = text; return; }
  let n = 0;
  el.timer = setInterval(() => {
    n = (n + 1) % (text.length + 30);
    el.textContent = text.slice(0, n);
  }, 70);
}));
$$('.typed').forEach(el => typer.observe(el));

/* filters and layout */
function press(btn) { $$('button', btn.parentElement).forEach(b => b.setAttribute('aria-pressed', b === btn)); }
const matches = (w, f) => f === 'all' || w.dataset.tags.split(' ').includes(f);
$$('[data-f]').forEach(b => {
  const f = b.dataset.f;
  b.append(` ${$$('.work').filter(w => matches(w, f)).length}`); /* count on the button, e.g. "React 3" */
  b.addEventListener('click', () => {
    press(b);
    $$('.work').forEach(w => {
      w.hidden = !matches(w, f);
      w.style.order = b.dataset.lead && w.querySelector('.shot--' + b.dataset.lead) ? -1 : 0; /* lead project goes first */
      w.classList.add('in');
    });
  });
});
$$('[data-v]').forEach(b => b.addEventListener('click', () => {
  press(b);
  $('.works').dataset.view = b.dataset.v;
  $$('.work').forEach(w => w.classList.add('in'));
}));

/* ask me anything */
const answers = {
  lead: 'I managed a team of 20 quality and compliance specialists at Alameda Alliance, led a move from paper records to Epic EMR at UCSF, and cleared an 800+ ticket governance backlog at Amazon in 30 days.',
  security: 'Quality, privacy and security governance across regulated healthcare and Amazon: 1,000+ data-driven security reviews, and government audit preparation with zero critical findings.',
  code: 'Yes. React, Next.js and TypeScript up front, with Node, Express and Firebase behind. I’ve built live client sites and ship through pull requests.',
  role: 'Software engineering, technical program or security governance work, ideally in healthcare tech, where knowing both the code and the compliance side helps.'
};
let talking;
$$('[data-q]').forEach(b => b.addEventListener('click', () => {
  press(b);
  const out = $('.ask__a'), text = answers[b.dataset.q];
  clearInterval(talking);
  if (calm.matches) { out.textContent = text; return; }
  const words = text.split(' '); let n = 0;
  out.textContent = '';
  talking = setInterval(() => {
    out.textContent = words.slice(0, ++n).join(' ');
    if (n >= words.length) clearInterval(talking);
  }, 45);
}));

/* theme */
$('.theme').addEventListener('click', () => {
  const light = root.classList.toggle('light');
  try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
  redraw();
});

/* active dock icon */
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) $$('.dock a:not(.dock__cta)').forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['home', 'works', 'about', 'journey', 'contact'].forEach(id => spy.observe($('#' + id)));

/* eyes follow the pointer, cards tilt */
addEventListener('pointermove', e => {
  if (calm.matches) return;
  const eyes = $('.avatar .eyes'), r = eyes.getBoundingClientRect();
  const dx = e.clientX - (r.x + r.width / 2), dy = e.clientY - (r.y + r.height / 2), d = Math.hypot(dx, dy) || 1;
  const k = Math.min(1, d / 200);
  eyes.style.translate = `${dx / d * 5 * k}px ${dy / d * 3 * k}px`;
});
$$('.tilt').forEach(el => {
  el.addEventListener('pointermove', e => {
    if (calm.matches || e.pointerType !== 'mouse' || $('.works').dataset.view === 'list') return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.x) / r.width - .5, y = (e.clientY - r.y) / r.height - .5;
    el.style.transform = `perspective(900px) rotateX(${-y * 5}deg) rotateY(${x * 5}deg)`;
  });
  el.addEventListener('pointerleave', () => el.style.transform = '');
});

/* canvases: draw only while on screen */
const scenes = [];
function scene(canvas, draw) {
  const s = { canvas, draw, on: false, ctx: canvas.getContext('2d'), w: 0, h: 0 };
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    s.w = canvas.clientWidth; s.h = canvas.clientHeight;
    canvas.width = s.w * dpr; canvas.height = s.h * dpr;
    s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(s, performance.now());
  };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => s.on = e.isIntersecting).observe(canvas);
  scenes.push(s);
  return s;
}
function paint(s, t) { if (!s.w) return; s.ctx.clearRect(0, 0, s.w, s.h); s.draw(s.ctx, s.w, s.h, calm.matches ? 0 : t / 1000); }
function redraw() { scenes.forEach(s => paint(s, performance.now())); }
(function loop(t) { if (!calm.matches) scenes.forEach(s => s.on && paint(s, t)); requestAnimationFrame(loop); })(0);
calm.addEventListener('change', redraw);
const dot = (c, x, y, r, color, a = 1) => { c.globalAlpha = a; c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; };

/* starfield */
const stars = Array.from({ length: 140 }, () => [Math.random(), Math.random(), Math.random()]);
scene($('.stars'), (c, w, h, t) => {
  const col = css('--text');
  stars.forEach(([x, y, z]) => dot(c, x * w, ((y * h - t * (3 + z * 9)) % h + h) % h, .5 + z, col, .15 + .4 * Math.abs(Math.sin(t * z + x * 9))));
});

/* dotted globe */
const sphere = Array.from({ length: 260 }, (_, i) => {
  const y = 1 - (i / 259) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});
scene($('.globe'), (c, w, h, t) => {
  const R = Math.min(w, h) * .46, col = css('--text'), a = t * .4;
  sphere.forEach(([x, y, z]) => {
    const X = x * Math.cos(a) + z * Math.sin(a), Z = z * Math.cos(a) - x * Math.sin(a);
    dot(c, w / 2 + X * R, h / 2 + y * R, 1.2 + (Z + 1) * .6, col, .15 + (Z + 1) * .4);
  });
});

/* skill constellation */
const nodes = [], links = [];
[['Leadership', .5, .2, ['Team building', 'Programs', 'Mentoring', 'Delivery']],
 ['Governance', .22, .65, ['Privacy', 'Security', 'Audits', 'Healthcare', 'Quality']],
 ['Engineering', .78, .65, ['React', 'Next.js', 'TypeScript', 'Node', 'AI APIs', 'Firebase']]].forEach(([name, x, y, kids]) => {
  const hub = nodes.push({ name, x, y, hub: true }) - 1;
  kids.forEach((k, i) => {
    const a = i / kids.length * Math.PI * 2 + .4;
    links.push([hub, nodes.push({ name: k, x: x + Math.cos(a) * .15, y: y + Math.sin(a) * .2 }) - 1]);
  });
});
const hubs = nodes.map((n, i) => n.hub ? i : -1).filter(i => i >= 0);
links.push([hubs[0], hubs[1]], [hubs[1], hubs[2]], [hubs[2], hubs[0]]);
const graph = $('.graph');
let held = null;
scene(graph, (c, w, h, t) => {
  const pos = nodes.map((n, i) => [
    Math.min(w - 40, Math.max(40, n.x * w + (n === held ? 0 : Math.sin(t * .7 + i) * 6))),
    Math.min(h - 16, Math.max(20, n.y * h + (n === held ? 0 : Math.cos(t * .6 + i * 2) * 6)))]);
  const col = css('--text'), muted = css('--muted');
  c.strokeStyle = muted; c.globalAlpha = .35;
  links.forEach(([a, b]) => { c.beginPath(); c.moveTo(...pos[a]); c.lineTo(...pos[b]); c.stroke(); });
  c.globalAlpha = 1; c.textAlign = 'center';
  nodes.forEach((n, i) => {
    const [x, y] = pos[i];
    dot(c, x, y, n.hub ? 7 : 3, n.hub ? css('--accent') : col);
    c.fillStyle = n.hub ? col : muted; c.font = `${n.hub ? 600 : 400} ${n.hub ? 14 : 11}px "Inter Tight",sans-serif`;
    c.fillText(n.name, x, y - (n.hub ? 13 : 8));
  });
});
const at = e => { const r = graph.getBoundingClientRect(); return [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height]; };
graph.addEventListener('pointerdown', e => {
  const [x, y] = at(e);
  held = nodes.find(n => Math.hypot((n.x - x) * graph.clientWidth, (n.y - y) * graph.clientHeight) < 28) || null;
  if (held) graph.setPointerCapture(e.pointerId);
});
graph.addEventListener('pointermove', e => { if (held) { [held.x, held.y] = at(e); redraw(); } });
['pointerup', 'pointercancel'].forEach(n => graph.addEventListener(n, () => held = null));

/* dotted world map with Austin marker (grid: 2.6° from 170°W, 75°N) */
scene($('.map canvas'), (c, w, h, t) => {
  const rows = window.WORLD, cols = rows[0].length, sx = w / cols, sy = h / rows.length, col = css('--muted');
  rows.forEach((row, j) => { for (let i = 0; i < cols; i++) if (row[i] === '1') dot(c, (i + .5) * sx, (j + .5) * sy, Math.min(sx, sy) * .28, col, .6); });
  const x = ((-97.7 + 170) / 2.6 + .5) * sx, y = ((75 - 30.3) / 2.6 + .5) * sy, p = (t * .6) % 1, acc = css('--accent');
  dot(c, x, y, 4 + p * 16, acc, .35 * (1 - p));
  dot(c, x, y, 4, acc);
});

/* copy email */
$('#copy').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(EMAIL); b.textContent = 'Copied ✓'; }
  catch (err) { b.textContent = 'Press and hold the address to copy'; }
  setTimeout(() => b.textContent = 'Copy email', 2500);
});

/* contact form (EmailJS, same account as your current site) */
$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target, status = $('.form__status'), btn = $('button', form);
  btn.disabled = true; status.textContent = 'Sending…';
  try {
    await emailjs.sendForm('service_3wyzj2h', 'template_hs55b8', form, { publicKey: 'user_hEvFFvKV8WJkG9qTY' });
    status.textContent = 'Thanks! I’ll get back to you soon.';
    form.reset();
  } catch (err) {
    status.textContent = `That didn’t send. Please email ${EMAIL} directly.`;
  }
  btn.disabled = false;
});
