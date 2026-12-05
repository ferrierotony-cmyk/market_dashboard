/* Home page only. A 3D yield surface behind the hero, and a light tilt on the work tiles.
   The surface is drawn, not data: maturities run left to right on a log scale, older curves recede,
   and the front curve is today's shape in the accent colour. Nothing here is a market level.
   Every colour comes from tokens.css at run time, so the light and dark switch recolours it.
   The motion switch and reduced motion hold it on one still frame and turn the tilt off.
   On phones the surface gets its own band under the hero text, so it never sits behind words.
   If WebGL or the module download fails, the page is exactly what it was without this file. */

const root = document.documentElement;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.getAttribute('data-motion') === 'off';
const token = (name, el) => getComputedStyle(el || root).getPropertyValue(name).trim();

/* ---------- tile tilt ---------- */
(function tilt() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const max = parseFloat(token('--tilt-max')) || 4;
  document.querySelectorAll('.home .cards .card').forEach((card) => {
    let raf = 0;
    const reset = () => { cancelAnimationFrame(raf); card.classList.remove('tilt'); card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); };
    card.addEventListener('pointermove', (ev) => {
      if (still()) return reset();
      const r = card.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        card.classList.add('tilt');
        card.style.setProperty('--rx', ((0.5 - y) * 2 * max).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((x - 0.5) * 2 * max).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
    });
    card.addEventListener('pointerleave', reset);
    /* flat before the page change, so the picture that travels to the next page starts square */
    card.addEventListener('click', reset);
  });
})();

/* ---------- yield surface ---------- */
(async function surface() {
  const hero = document.querySelector('.hero');
  if (!hero || navigator.connection?.saveData) return;
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;

  let THREE;
  try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'); }
  catch (e) { return; }

  // phones draw fewer points, and the surface sits in a band under the text instead of behind it
  const phone = () => matchMedia('(max-width: 639px)').matches;
  const COLS = phone() ? 32 : 48;   // maturities, 1 month to 30 years
  const ROWS = phone() ? 18 : 30;   // curves, today at the front
  const W = 12, D = 7;      // width and depth of the surface in scene units

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-3d';
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);
  hero.classList.add('has-3d');

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch (e) { canvas.remove(); hero.classList.remove('has-3d'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  const group = new THREE.Group();
  scene.add(group);
  scene.fog = new THREE.Fog(0x000000, 9, 17);

  // x positions on a log maturity axis, so the front end gets the room it gets on a real curve chart
  const mats = [], xs = [];
  for (let i = 0; i < COLS; i++) {
    const m = Math.exp(Math.log(1 / 12) + (Math.log(30) - Math.log(1 / 12)) * i / (COLS - 1));
    mats.push(m);
    xs.push(-W / 2 + W * i / (COLS - 1));
  }

  // Nelson Siegel shape. The factors drift slowly, and each older row is the same curve a little earlier.
  const TAU = 2.2;
  const load1 = mats.map((m) => (1 - Math.exp(-m / TAU)) / (m / TAU));
  const load2 = mats.map((m, i) => load1[i] - Math.exp(-m / TAU));
  function curve(phase, out, off) {
    const b0 = 4.5 + 0.25 * Math.sin(phase * 0.6);
    const b1 = -0.7 + 0.6 * Math.sin(phase * 0.4 + 1.1);
    const b2 = 0.9 * Math.sin(phase * 0.5 + 2.3);
    for (let i = 0; i < COLS; i++) out[off + i * 3 + 1] = (b0 + b1 * load1[i] + b2 * load2[i] - 4.2) * 1.8;
  }

  // dots for every point on every curve
  const pts = new Float32Array(COLS * ROWS * 3);
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < COLS; i++) {
    const k = (r * COLS + i) * 3;
    pts[k] = xs[i];
    pts[k + 2] = D / 2 - D * r / (ROWS - 1);
  }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const sprite = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'); g.beginPath(); g.arc(16, 16, 14, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const dotMat = new THREE.PointsMaterial({ size: 0.05, map: sprite, alphaTest: 0.5, transparent: true });
  group.add(new THREE.Points(dotGeo, dotMat));

  // a thin line along each older curve
  const seg = new Float32Array((ROWS - 1) * (COLS - 1) * 6);
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.BufferAttribute(seg, 3));
  const ribMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5 });
  group.add(new THREE.LineSegments(ribGeo, ribMat));

  // today's curve, in the accent colour
  const front = new Float32Array(COLS * 3);
  for (let i = 0; i < COLS; i++) { front[i * 3] = xs[i]; front[i * 3 + 2] = D / 2; }
  const frontGeo = new THREE.BufferGeometry();
  frontGeo.setAttribute('position', new THREE.BufferAttribute(front, 3));
  const frontMat = new THREE.LineBasicMaterial();
  group.add(new THREE.Line(frontGeo, frontMat));

  function shape(t) {
    for (let r = 0; r < ROWS; r++) curve(t - r * 0.18, pts, r * COLS * 3);
    let s = 0;
    for (let r = 1; r < ROWS; r++) for (let i = 0; i < COLS - 1; i++) {
      const a = (r * COLS + i) * 3, b = a + 3;
      seg[s++] = pts[a]; seg[s++] = pts[a + 1]; seg[s++] = pts[a + 2];
      seg[s++] = pts[b]; seg[s++] = pts[b + 1]; seg[s++] = pts[b + 2];
    }
    for (let i = 0; i < COLS; i++) front[i * 3 + 1] = pts[i * 3 + 1] + 0.004;
    dotGeo.attributes.position.needsUpdate = true;
    ribGeo.attributes.position.needsUpdate = true;
    frontGeo.attributes.position.needsUpdate = true;
  }

  function paint() {
    scene.fog.color.set(token('--theme-background-primary', document.body));
    dotMat.color.set(token('--theme-foreground-quaternary', document.body));
    ribMat.color.set(token('--theme-foreground-tertiary', document.body));
    frontMat.color.set(token('--theme-accent', document.body));
  }

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole width of the surface in frame on narrow screens
    // looking down on the surface, which sits in the lower part of the hero under the text
    const small = phone();
    const dist = small ? 8.5 : 11;
    camera.position.set(0, small ? 4.4 : 5.5, dist);
    camera.lookAt(0, small ? 0.1 : 1.4, 0);
    group.position.set(small ? 0.4 : -1.2, small ? -0.7 : -0.9, 0);
    // the back curves fade into the page colour
    scene.fog.near = dist - 1; scene.fog.far = dist + 9;
    camera.updateProjectionMatrix();
  }

  // pointer and scroll only nudge the angle
  const aim = { x: 0, y: 0 }, now = { x: 0, y: 0 };
  addEventListener('pointermove', (ev) => { aim.x = ev.clientX / innerWidth - 0.5; aim.y = ev.clientY / innerHeight - 0.5; }, { passive: true });
  function frame(t) {
    const scrolled = Math.min(1, scrollY / Math.max(1, hero.offsetHeight));
    now.x += (aim.x - now.x) * 0.05;
    now.y += (aim.y - now.y) * 0.05;
    group.rotation.y = 0.32 + now.x * 0.2;
    group.rotation.x = now.y * 0.08 + scrolled * 0.2;
    shape(t);
    renderer.render(scene, camera);
  }

  // run only while the hero is on screen, the tab is open and motion is on
  let raf = 0, seen = true, t0 = performance.now();
  function loop(n) { frame((n - t0) / 1000 * 0.45); raf = requestAnimationFrame(loop); }
  function sync() {
    cancelAnimationFrame(raf); raf = 0;
    if (still() || !seen || document.hidden) { frame(2.0); return; }
    raf = requestAnimationFrame(loop);
  }
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; sync(); }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', sync);
  new MutationObserver(() => { paint(); sync(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });
  new ResizeObserver(() => { size(); frame(still() ? 2.0 : (performance.now() - t0) / 1000 * 0.45); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); canvas.remove(); hero.classList.remove('has-3d'); });

  paint(); size(); sync();
  requestAnimationFrame(() => canvas.classList.add('on'));
})();
