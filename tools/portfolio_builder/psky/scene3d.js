/* The 3D background on every page, the scene switch in the top bar, and the tilt on work tiles.
   One fixed canvas sits behind the page. Three scenes: Cyber Mesh, Orbital Rings and Particle Wave.
   Particle Wave is a drawn Nelson Siegel surface, not market data.
   Pointer movement turns the scene a little, and scrolling moves the camera down through it.
   Colours come from tokens.css, so the light and dark switch recolours the scene.
   The motion switch and reduced motion hold one still frame and turn the tilt off.
   Phones draw fewer points and get no tilt. The canvas is released when the page is left.
   If WebGL or the module download fails, the page is exactly what it was without this file. */

const root = document.documentElement;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.getAttribute('data-motion') === 'off';
const token = (name) => getComputedStyle(root).getPropertyValue(name).trim();
const small = () => matchMedia('(max-width: 639px)').matches;

/* ---------- tile tilt and glare, fine pointers only ---------- */
(function tilt() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const max = parseFloat(token('--tilt-max')) || 4;
  document.querySelectorAll('.cards .card').forEach((card) => {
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

/* ---------- background ---------- */
(async function background() {
  const btn = document.getElementById('scene-btn');
  if (navigator.connection?.saveData) return;
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;

  let THREE;
  try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'); }
  catch (e) { return; }

  const canvas = document.createElement('canvas');
  canvas.className = 'bg3d';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { canvas.remove(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  const LITE = small();            // decided once per page: fewer points on phones
  const n = (desk, phone) => (LITE ? phone : desk);

  // a soft round dot. With additive blending on the dark theme it reads as a glow.
  const dotTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,.75)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  function palette() {
    const dark = root.getAttribute('data-theme') === 'dark';
    return {
      dark,
      blend: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
      accent: new THREE.Color(token('--theme-accent')),
      second: new THREE.Color(token('--color-sky')),
      third: new THREE.Color(dark ? token('--color-heather') : token('--color-slate-600')),
      dust: new THREE.Color(dark ? token('--color-slate-400') : token('--color-slate-500')),
    };
  }
  const lineMat = (P, color, opacity) => new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: P.blend, depthWrite: false });
  const dotMat = (P, color, size, opacity) => new THREE.PointsMaterial({ color, size, map: dotTex, transparent: true, opacity, blending: P.blend, depthWrite: false, sizeAttenuation: true });

  /* Shared dust: a few hundred far points so every scene has depth. */
  function dust(P) {
    const count = n(900, 380), pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30 - 6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, dotMat(P, P.dust, 0.09, P.dark ? 0.55 : 0.35));
    return { group: pts, update(t) { pts.rotation.y = t * 0.012; } };
  }

  /* 1. Cyber Mesh: a wireframe icosahedron around a torus knot, with nodes floating around it. */
  function cyberMesh(P) {
    const group = new THREE.Group();
    const ico = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.5, 1)), lineMat(P, P.accent, P.dark ? 0.6 : 0.5));
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.15, 0.3, n(140, 80), n(12, 8)),
      new THREE.MeshBasicMaterial({ color: P.second, wireframe: true, transparent: true, opacity: P.dark ? 0.28 : 0.3, blending: P.blend, depthWrite: false }));
    const count = n(46, 24), base = new Float32Array(count * 3), pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 3.3 + Math.random() * 1.6, s = Math.sqrt(1 - u * u);
      base[i * 3] = r * s * Math.cos(a); base[i * 3 + 1] = r * u; base[i * 3 + 2] = r * s * Math.sin(a);
    }
    pos.set(base);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const nodes = new THREE.Points(geo, dotMat(P, P.third, 0.22, 0.9));
    group.add(ico, knot, nodes);
    group.scale.setScalar(n(1.5, 1));   // big enough on desktop to reach past the reading panels
    return {
      group,
      update(t) {
        ico.rotation.set(t * 0.07, t * 0.15, 0);
        knot.rotation.set(t * 0.2, -t * 0.25, 0);
        for (let i = 0; i < count; i++) pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.9 + i * 1.7) * 0.18;
        geo.attributes.position.needsUpdate = true;
        nodes.rotation.y = -t * 0.05;
      },
    };
  }

  /* 2. Orbital Rings: tilted rings turning at different speeds, each carrying points of light. */
  function orbitalRings(P) {
    const group = new THREE.Group();
    group.scale.setScalar(n(1.45, 1));
    const core = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.55, 0)), lineMat(P, P.accent, 0.9));
    group.add(core);
    const cfg = [
      { r: 2.1, tilt: [1.15, 0.2], speed: 0.5, color: P.accent },
      { r: 2.9, tilt: [-0.85, 0.6], speed: -0.35, color: P.second },
      { r: 3.7, tilt: [0.4, -1.0], speed: 0.25, color: P.third },
      { r: 4.5, tilt: [1.4, 0.9], speed: -0.18, color: P.second },
    ];
    const rings = cfg.map((c) => {
      const pivot = new THREE.Group();
      pivot.rotation.set(c.tilt[0], c.tilt[1], 0);
      pivot.add(new THREE.Mesh(new THREE.TorusGeometry(c.r, 0.012, 6, n(180, 110)),
        new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: P.dark ? 0.55 : 0.5, blending: P.blend, depthWrite: false })));
      const k = n(10, 6), pos = new Float32Array(k * 3), phase = [];
      for (let i = 0; i < k; i++) phase.push(i / k * Math.PI * 2 + Math.random() * 0.4);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      pivot.add(new THREE.Points(geo, dotMat(P, c.color, 0.26, 1)));
      group.add(pivot);
      return { c, pivot, pos, geo, phase };
    });
    return {
      group,
      update(t) {
        core.rotation.set(t * 0.3, t * 0.4, 0);
        rings.forEach(({ c, pivot, pos, geo, phase }) => {
          pivot.rotation.z = t * c.speed * 0.25;
          phase.forEach((p, i) => {
            const a = p + t * c.speed;
            pos[i * 3] = c.r * Math.cos(a); pos[i * 3 + 1] = c.r * Math.sin(a); pos[i * 3 + 2] = 0;
          });
          geo.attributes.position.needsUpdate = true;
        });
      },
    };
  }

  /* 3. Particle Wave: a field of curves. Maturities run left to right on a log scale, older curves recede,
     and the front curve is today's shape in the accent colour. A drawn shape, not market data. */
  function particleWave(P) {
    const group = new THREE.Group();
    const COLS = n(72, 40), ROWS = n(44, 24), W = 18, D = 14, TAU = 2.2;
    const mats = [], xs = [];
    for (let i = 0; i < COLS; i++) {
      mats.push(Math.exp(Math.log(1 / 12) + (Math.log(30) - Math.log(1 / 12)) * i / (COLS - 1)));
      xs.push(-W / 2 + W * i / (COLS - 1));
    }
    const l1 = mats.map((m) => (1 - Math.exp(-m / TAU)) / (m / TAU));
    const l2 = mats.map((m, i) => l1[i] - Math.exp(-m / TAU));
    const pos = new Float32Array(COLS * ROWS * 3), col = new Float32Array(COLS * ROWS * 3), c = new THREE.Color();
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < COLS; i++) {
      const k = (r * COLS + i) * 3;
      pos[k] = xs[i]; pos[k + 2] = D / 2 - D * r / (ROWS - 1);
      c.copy(P.accent).lerp(P.second, Math.min(1, r / (ROWS * 0.5)));
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = dotMat(P, 0xffffff, n(0.11, 0.14), P.dark ? 0.85 : 0.7);
    mat.vertexColors = true;
    const front = new Float32Array(COLS * 3);
    for (let i = 0; i < COLS; i++) { front[i * 3] = xs[i]; front[i * 3 + 2] = D / 2; }
    const fgeo = new THREE.BufferGeometry();
    fgeo.setAttribute('position', new THREE.BufferAttribute(front, 3));
    group.add(new THREE.Points(geo, mat), new THREE.Line(fgeo, lineMat(P, P.accent, 0.9)));
    group.position.set(0, -2.4, -1);
    group.rotation.x = 0.18;
    return {
      group,
      update(t) {
        for (let r = 0; r < ROWS; r++) {
          const ph = t * 0.45 - r * 0.16;
          const b0 = 4.5 + 0.25 * Math.sin(ph * 0.6), b1 = -0.7 + 0.6 * Math.sin(ph * 0.4 + 1.1), b2 = 0.9 * Math.sin(ph * 0.5 + 2.3);
          for (let i = 0; i < COLS; i++) pos[(r * COLS + i) * 3 + 1] = (b0 + b1 * l1[i] + b2 * l2[i] - 4.2) * 1.8;
        }
        for (let i = 0; i < COLS; i++) front[i * 3 + 1] = pos[i * 3 + 1];
        geo.attributes.position.needsUpdate = true;
        fgeo.attributes.position.needsUpdate = true;
        group.rotation.y = 0.3 + Math.sin(t * 0.05) * 0.06;
      },
    };
  }

  const SCENES = [
    { id: 'mesh', name: 'Cyber Mesh', make: cyberMesh },
    { id: 'rings', name: 'Orbital Rings', make: orbitalRings },
    { id: 'wave', name: 'Particle Wave', make: particleWave },
  ];
  let index = 2;
  try { const s = localStorage.getItem('af-scene'); const i = SCENES.findIndex((x) => x.id === s); if (i >= 0) index = i; } catch (e) {}

  // the parts on stage now, and a way to free them
  let parts = [];
  const stage = new THREE.Group();
  scene.add(stage);
  function dispose(obj) {
    obj.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
  }
  function build() {
    parts.forEach((p) => { stage.remove(p.group); dispose(p.group); });
    const P = palette();
    parts = [dust(P), SCENES[index].make(P)];
    parts.forEach((p) => stage.add(p.group));
  }
  function label() {
    if (!btn) return;
    const name = SCENES[index].name, next = SCENES[(index + 1) % SCENES.length].name;
    btn.querySelector('.scene-name').textContent = name;
    btn.setAttribute('aria-label', `3D background: ${name}. Switch to ${next}`);
    btn.title = `Switch 3D background to ${next}`;
  }

  // pointer and scroll targets, eased every frame
  const aim = { x: 0, y: 0 }, now = { x: 0, y: 0, s: 0 };
  let scroll = 0;
  addEventListener('pointermove', (ev) => { aim.x = ev.clientX / innerWidth * 2 - 1; aim.y = -(ev.clientY / innerHeight * 2 - 1); }, { passive: true });
  const onScroll = () => { scroll = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight); };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function frame(t, ease) {
    const k = ease ? 0.06 : 1;
    now.x += (aim.x - now.x) * k; now.y += (aim.y - now.y) * k; now.s += (scroll - now.s) * k;
    // a phone screen is narrow, so stand further back to keep the scene in frame
    const back = camera.aspect < 0.8 ? 4 : 0;
    camera.position.set(now.x * 1.1 + Math.sin(now.s * Math.PI * 2) * 1.6, now.y * 0.8 - now.s * 2.2, 9 + back - now.s * 2.4);
    camera.lookAt(0, -now.s * 0.8, 0);
    stage.rotation.y = now.x * 0.25 + now.s * 1.4;
    stage.rotation.x = -now.y * 0.12;
    parts.forEach((p) => p.update(t));
    renderer.render(scene, camera);
  }

  // run while the tab is open and motion is on, otherwise hold one frame
  const clock = new THREE.Clock();
  let raf = 0;
  function loop() { frame(clock.getElapsedTime(), true); raf = requestAnimationFrame(loop); }
  function sync() {
    cancelAnimationFrame(raf); raf = 0;
    if (document.hidden) return;
    if (still()) { frame(6, false); return; }
    raf = requestAnimationFrame(loop);
  }

  if (btn) {
    btn.addEventListener('click', () => {
      index = (index + 1) % SCENES.length;
      try { localStorage.setItem('af-scene', SCENES[index].id); } catch (e) {}
      build(); label(); sync();
    });
  }
  document.addEventListener('visibilitychange', sync);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', sync);
  new MutationObserver((ms) => { if (ms.some((m) => m.attributeName === 'data-theme')) build(); sync(); })
    .observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });
  new ResizeObserver(() => { size(); if (still()) frame(6, false); }).observe(canvas);

  // release the GPU when the page goes away. A page kept in the back forward cache only stops, and starts again on return.
  addEventListener('pagehide', (ev) => {
    cancelAnimationFrame(raf); raf = 0;
    if (ev.persisted) return;
    parts.forEach((p) => dispose(p.group));
    dotTex.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  });
  addEventListener('pageshow', (ev) => { if (ev.persisted) sync(); });
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); cancelAnimationFrame(raf); raf = 0; });

  build(); label(); size(); sync();
  if (btn) btn.hidden = false;
  requestAnimationFrame(() => canvas.classList.add('on'));
})();
