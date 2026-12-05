// Mobile Repair Hub — procedural exploded device (original geometry; no brand designs).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Shape, Path, ExtrudeGeometry, BoxGeometry, CylinderGeometry,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, PMREMGenerator,
  DirectionalLight, PointLight, AmbientLight, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial,
  AdditiveBlending, Vector3, MathUtils, ACESFilmicToneMapping, Color, TorusGeometry,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const W = 3.0, H = 6.2, R = 0.46;

function rrect(w, h, r) {
  const s = new Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function rpath(w, h, r) { const p = new Path(); const s = rrect(w, h, r); p.curves = s.curves; return p; }
function slab(w, h, r, depth, mat, seg, bevel = 0.02) {
  const g = new ExtrudeGeometry(rrect(w, h, r), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: Math.max(2, seg >> 2), curveSegments: seg });
  g.translate(0, 0, -depth / 2); return new Mesh(g, mat);
}

function screenTexture(lite) {
  const c = document.createElement("canvas"); c.width = lite ? 384 : 512; c.height = c.width * 2; const k = c.width / 512;
  const x = c.getContext("2d"); x.scale(k, k);
  const g = x.createLinearGradient(0, 0, 512, 1024); g.addColorStop(0, "#1a1440"); g.addColorStop(0.55, "#0d0e16"); g.addColorStop(1, "#07080c");
  x.fillStyle = g; x.fillRect(0, 0, 512, 1024);
  const glow = x.createRadialGradient(256, 380, 10, 256, 380, 300); glow.addColorStop(0, "rgba(122,98,255,.55)"); glow.addColorStop(1, "rgba(122,98,255,0)");
  x.fillStyle = glow; x.fillRect(0, 0, 512, 1024);
  x.fillStyle = "rgba(255,255,255,.85)"; x.font = "600 26px system-ui, sans-serif"; x.fillText("Repair Hub", 44, 120);
  x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(44, 140, 150, 8);
  x.lineWidth = 22; x.lineCap = "round"; x.strokeStyle = "rgba(255,255,255,.08)"; x.beginPath(); x.arc(256, 390, 130, 0, Math.PI * 2); x.stroke();
  const ag = x.createLinearGradient(130, 260, 380, 520); ag.addColorStop(0, "#9d8bff"); ag.addColorStop(1, "#3ee0b0");
  x.strokeStyle = ag; x.beginPath(); x.arc(256, 390, 130, -Math.PI / 2, Math.PI * 1.25); x.stroke();
  x.strokeStyle = "#ffffff"; x.lineWidth = 16; x.beginPath(); x.moveTo(206, 392); x.lineTo(242, 428); x.lineTo(310, 356); x.stroke();
  [[600, 0.82], [650, 0.6], [700, 0.72]].forEach(([y, w]) => { x.fillStyle = "rgba(255,255,255,.08)"; x.fillRect(44, y, 424, 26); x.fillStyle = "rgba(157,139,255,.8)"; x.fillRect(44, y, 424 * w, 26); });
  x.fillStyle = "#5b3df5"; roundRect(x, 44, 820, 424, 78, 39); x.fill();
  x.fillStyle = "#fff"; x.font = "600 28px system-ui, sans-serif"; x.textAlign = "center"; x.fillText("Ready for pickup", 256, 868);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
function roundRect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }

function boardTexture() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 448; const x = c.getContext("2d");
  x.fillStyle = "#12141c"; x.fillRect(0, 0, 512, 448);
  x.strokeStyle = "rgba(157,139,255,.55)"; x.lineWidth = 2;
  for (let i = 0; i < 46; i++) { const sx = (i * 97) % 512, sy = (i * 61) % 448; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + ((i % 3) - 1) * 80, sy); x.lineTo(sx + ((i % 3) - 1) * 80, sy + ((i % 2) ? 70 : -70)); x.stroke(); x.fillStyle = "rgba(157,139,255,.9)"; x.fillRect(sx - 3, sy - 3, 6, 6); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

export function init(canvas, opts = {}) {
  const lite = !!opts.lite;
  const seg = lite ? 10 : 18;
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: "high-performance" }); }
  catch (e) { return null; }
  const maxDpr = lite ? 1.25 : 1.75;
  const setDpr = () => renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  setDpr();
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new AmbientLight(0xffffff, 0.25));
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
  const rim = new PointLight(0x7a62ff, 40, 30); rim.position.set(-5, 2, -4); scene.add(rim);
  const rim2 = new PointLight(0x3ee0b0, 14, 25); rim2.position.set(5, -4, -3); scene.add(rim2);

  // materials
  const metal = new MeshPhysicalMaterial({ color: 0x3a3e4a, metalness: 1, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const backGlass = new MeshPhysicalMaterial({ color: 0x1b1730, metalness: 0.2, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.94 });
  const screenMat = new MeshBasicMaterial({ map: screenTexture(lite), toneMapped: false });
  const glassFront = new MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false });
  const pcb = new MeshStandardMaterial({ map: boardTexture(), roughness: 0.55, metalness: 0.35, emissive: 0x2a1f7a, emissiveIntensity: 0.25 });
  const chip = new MeshPhysicalMaterial({ color: 0x0c0d12, roughness: 0.35, metalness: 0.6, clearcoat: 0.8 });
  const shield = new MeshStandardMaterial({ color: 0x9aa0ad, metalness: 1, roughness: 0.35 });
  const battMat = new MeshPhysicalMaterial({ color: 0x15171f, roughness: 0.4, metalness: 0.3, clearcoat: 0.5 });
  const battBand = new MeshStandardMaterial({ color: 0x3ee0b0, emissive: 0x3ee0b0, emissiveIntensity: 0.6 });
  const lensGlass = new MeshPhysicalMaterial({ color: 0x07070b, roughness: 0.05, metalness: 0.2, clearcoat: 1 });
  const lensRing = new MeshStandardMaterial({ color: 0xb9bfcc, metalness: 1, roughness: 0.22 });
  const lensTint = new MeshBasicMaterial({ color: 0x5b3df5, transparent: true, opacity: 0.55 });

  const device = new Group(); scene.add(device);
  const parts = [];
  const add = (obj, name, asm, exp, rotExp = [0, 0, 0]) => { obj.position.set(...exp); device.add(obj); parts.push({ obj, name, asm: new Vector3(...asm), exp: new Vector3(...exp), rotExp: new Vector3(...rotExp) }); return obj; };

  // frame (ring)
  const fs = rrect(W, H, R); fs.holes.push(rpath(W - 0.16, H - 0.16, R - 0.08));
  const fg = new ExtrudeGeometry(fs, { depth: 0.3, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: seg }); fg.translate(0, 0, -0.15);
  const frame = new Group(); frame.add(new Mesh(fg, metal));
  const btn = new Mesh(new BoxGeometry(0.06, 0.7, 0.12), metal); btn.position.set(W / 2 + 0.04, 1.2, 0); frame.add(btn);
  const btn2 = btn.clone(); btn2.position.set(-W / 2 - 0.04, 1.5, 0); btn2.scale.y = 0.6; frame.add(btn2);
  add(frame, "Frame", [0, 0, 0], [0, 0, 0]);

  // display
  const display = new Group();
  const panel = slab(W - 0.14, H - 0.14, R - 0.07, 0.03, new MeshStandardMaterial({ color: 0x050507, roughness: 0.4 }), seg, 0);
  const lit = slab(W - 0.3, H - 0.3, R - 0.14, 0.005, screenMat, seg, 0);
  // UV fix for screen: ExtrudeGeometry uses world xy as uv; remap to 0..1
  const uv = lit.geometry.attributes.uv, pos = lit.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + (W - 0.3) / 2) / (W - 0.3), (pos.getY(i) + (H - 0.3) / 2) / (H - 0.3));
  lit.position.z = 0.02; display.add(panel, lit);
  const cover = slab(W - 0.1, H - 0.1, R - 0.05, 0.02, glassFront, seg, 0); cover.position.z = 0.045; display.add(cover);
  add(display, "Display", [0, 0, 0.15], [0.1, 0.45, 3.3], [0.08, -0.12, 0.02]);

  // logic board
  const board = new Group();
  const bgeo = new BoxGeometry(2.5, 2.2, 0.04); const bmesh = new Mesh(bgeo, [chip, chip, chip, chip, pcb, pcb]); board.add(bmesh);
  [[-0.55, 0.45, 0.8, 0.8, shield], [0.55, 0.5, 0.6, 0.5, chip], [0.5, -0.35, 0.7, 0.6, chip], [-0.6, -0.55, 0.5, 0.4, chip], [0.05, -0.65, 0.3, 0.25, chip]].forEach(([x, y, w, h, m]) => { const c = new Mesh(new BoxGeometry(w, h, 0.08), m); c.position.set(x, y, 0.06); board.add(c); });
  add(board, "Logic board", [0, 1.65, 0.04], [0.35, 2.55, 1.8], [0.18, 0.25, 0.05]);

  // battery
  const batt = new Group();
  batt.add(slab(2.3, 3.0, 0.14, 0.12, battMat, seg, 0.015));
  const band = new Mesh(new BoxGeometry(2.3, 0.08, 0.13), battBand); band.position.y = 1.1; batt.add(band);
  add(batt, "Battery", [0, -1.15, 0.0], [0.25, -1.9, 0.9], [-0.12, 0.2, -0.04]);

  // back glass
  const back = slab(W - 0.06, H - 0.06, R - 0.03, 0.03, backGlass, seg, 0.01);
  add(back, "Back glass", [0, 0, -0.16], [-0.1, -0.35, -1.7], [-0.06, 0.15, 0]);

  // camera module (generic two-lens + sensor dot)
  const camg = new Group();
  camg.add(slab(1.15, 1.6, 0.26, 0.08, backGlass, seg, 0.015));
  const lensGeo = new CylinderGeometry(0.28, 0.3, 0.14, lite ? 24 : 40);
  [[0, 0.36], [0, -0.36]].forEach(([x, y]) => {
    const l = new Group();
    const ring = new Mesh(lensGeo, lensRing); ring.rotation.x = Math.PI / 2; l.add(ring);
    const gl = new Mesh(new CylinderGeometry(0.21, 0.21, 0.15, lite ? 24 : 40), lensGlass); gl.rotation.x = Math.PI / 2; gl.position.z = -0.005; l.add(gl);
    const tint = new Mesh(new TorusGeometry(0.12, 0.025, 8, 32), lensTint); tint.position.z = -0.085; l.add(tint);
    l.position.set(x, y, -0.06); camg.add(l);
  });
  const dot = new Mesh(new CylinderGeometry(0.07, 0.07, 0.1, 16), lensRing); dot.rotation.x = Math.PI / 2; dot.position.set(0.38, 0.62, -0.05); camg.add(dot);
  add(camg, "Camera module", [-0.75, 2.05, -0.22], [-1.0, 3.1, -2.7], [-0.2, 0.35, 0.1]);

  // particles
  const N = lite ? 160 : 420; const pg = new BufferGeometry(); const arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { arr[i * 3] = (Math.random() - 0.5) * 18; arr[i * 3 + 1] = (Math.random() - 0.5) * 12; arr[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2; }
  pg.setAttribute("position", new Float32BufferAttribute(arr, 3));
  const dots = new Points(pg, new PointsMaterial({ color: new Color(0xb3a6ff), size: lite ? 0.05 : 0.04, transparent: true, opacity: 0.7, blending: AdditiveBlending, depthWrite: false }));
  scene.add(dots);

  // labels
  const labelsEl = opts.labels || null; const labels = [];
  if (labelsEl) for (const p of parts) { if (p.name === "Frame") continue; const d = document.createElement("span"); d.className = "h3d-label"; d.textContent = p.name; labelsEl.appendChild(d); labels.push([p, d]); }

  // layout
  let vw = 1, vh = 1;
  const layout = () => {
    const r = canvas.getBoundingClientRect(); vw = Math.max(1, r.width); vh = Math.max(1, r.height);
    renderer.setSize(vw, vh, false); cam.aspect = vw / vh;
    const wide = vw / vh > 1.2;
    cam.position.set(0, 0, wide ? 16 : 17.5); cam.lookAt(0, 0, 0);
    cam.setViewOffset(vw, vh, wide && opts.offsetRight ? -vw * 0.17 : 0, 0, vw, vh);
    cam.updateProjectionMatrix();
  };
  layout();

  let target = 0, prog = 0, mx = 0, my = 0, sx = 0, sy = 0, running = false, raf = 0, last = 0, t0 = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const tmp = new Vector3();
  const frameStep = (now) => {
    raf = running ? requestAnimationFrame(frameStep) : 0;
    if (lite && now - last < 32) return; last = now;
    const t = (now - t0) / 1000;
    const p = typeof window.__mrhHeroP === "number" ? window.__mrhHeroP : target;
    prog += (p - prog) * 0.09;
    sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05;
    const e = ease(MathUtils.clamp(prog, 0, 1));
    for (const part of parts) {
      tmp.copy(part.exp).lerp(part.asm, e); part.obj.position.copy(tmp);
      part.obj.rotation.set(part.rotExp.x * (1 - e), part.rotExp.y * (1 - e), part.rotExp.z * (1 - e));
      const fl = (1 - e) * 0.08; part.obj.position.y += Math.sin(t * 1.3 + part.exp.x * 2) * fl;
    }
    device.rotation.y = MathUtils.lerp(0.95, 0.32, e) + sx * 0.25 + Math.sin(t * 0.4) * 0.04;
    device.rotation.x = MathUtils.lerp(0.26, 0.08, e) - sy * 0.15;
    device.rotation.z = MathUtils.lerp(-0.08, -0.03, e);
    device.position.y = Math.sin(t * 0.9) * 0.12;
    dots.rotation.y = t * 0.02; dots.position.y = Math.sin(t * 0.3) * 0.2;
    renderer.render(scene, cam);
    if (labels.length) {
      const op = MathUtils.clamp(1 - prog * 3, 0, 1);
      for (const [part, el] of labels) {
        part.obj.getWorldPosition(tmp); tmp.project(cam);
        el.style.transform = `translate3d(${((tmp.x + 1) / 2) * vw}px, ${((1 - tmp.y) / 2) * vh}px, 0)`; el.style.opacity = op.toFixed(3);
      }
    }
  };
  const start = () => { if (!running) { running = true; raf = requestAnimationFrame(frameStep); } };
  const stop = () => { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; };

  const onMove = (e) => { mx = (e.clientX / window.innerWidth) * 2 - 1; my = (e.clientY / window.innerHeight) * 2 - 1; };
  if (!lite) window.addEventListener("pointermove", onMove, { passive: true });
  let visible = true;
  const io = new IntersectionObserver((ents) => { visible = ents[0].isIntersecting; visible && !document.hidden ? start() : stop(); }, { threshold: 0 });
  io.observe(canvas);
  const onVis = () => (document.hidden || !visible ? stop() : start());
  document.addEventListener("visibilitychange", onVis);
  let rt; const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { setDpr(); layout(); }, 120); };
  window.addEventListener("resize", onResize, { passive: true });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); stop(); opts.onLost && opts.onLost(); });

  // first frame synchronously so callers can reveal the canvas
  prog = typeof window.__mrhHeroP === "number" ? window.__mrhHeroP : (opts.initial || 0);
  frameStep(performance.now()); stop(); start();
  return {
    setProgress(p) { target = p; },
    renderOnce(p) { prog = target = p; window.__mrhHeroP = p; running = false; frameStep(performance.now()); },
    destroy() { stop(); io.disconnect(); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("resize", onResize); window.removeEventListener("pointermove", onMove); renderer.dispose(); },
  };
}
