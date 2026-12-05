// Shared renderer/scene lifecycle: DPR cap, off-screen + hidden-tab pause, resize.
import { WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace, AmbientLight, DirectionalLight, PointLight } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export function createStage(canvas, { lite = false, fov = 32, fps30 = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: "high-performance" });
  const maxDpr = lite ? 1.3 : 1.8;
  const setDpr = () => renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  setDpr();
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = SRGBColorSpace; renderer.setClearColor(0, 0);
  const scene = new Scene();
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  scene.add(new AmbientLight(0xffffff, 0.25));
  const key = new DirectionalLight(0xffffff, 1.5); key.position.set(4, 8, 8); scene.add(key);
  const rim = new PointLight(0x7a62ff, 60, 40); rim.position.set(-6, 3, -5); scene.add(rim);
  const rim2 = new PointLight(0x3ee0b0, 20, 30); rim2.position.set(6, -3, -4); scene.add(rim2);
  const camera = new PerspectiveCamera(fov, 1, 0.1, 200);
  const st = { renderer, scene, camera, w: 1, h: 1, running: false, visible: true, raf: 0, last: 0, onFrame: null, onResize: null };
  const resize = () => { const r = canvas.getBoundingClientRect(); st.w = Math.max(1, r.width); st.h = Math.max(1, r.height); renderer.setSize(st.w, st.h, false); camera.aspect = st.w / st.h; camera.updateProjectionMatrix(); st.onResize && st.onResize(st); };
  const loop = (now) => { st.raf = st.running ? requestAnimationFrame(loop) : 0; if ((lite || fps30) && now - st.last < 31) return; const dt = Math.min(0.1, (now - (st.last || now)) / 1000); st.last = now; st.onFrame && st.onFrame(now / 1000, dt); renderer.render(scene, camera); };
  st.start = () => { if (!st.running && st.visible && !document.hidden) { st.running = true; st.raf = requestAnimationFrame(loop); } };
  st.stop = () => { st.running = false; if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0; };
  st.renderNow = () => { st.onFrame && st.onFrame(performance.now() / 1000, 0.016); renderer.render(scene, camera); };
  const io = new IntersectionObserver((e) => { st.visible = e[0].isIntersecting; st.visible ? st.start() : st.stop(); }, { rootMargin: "100px" });
  io.observe(canvas);
  const vis = () => (document.hidden ? st.stop() : st.start());
  document.addEventListener("visibilitychange", vis);
  let rt; const onR = () => { clearTimeout(rt); rt = setTimeout(() => { setDpr(); resize(); }, 120); };
  window.addEventListener("resize", onR, { passive: true });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); st.stop(); canvas.dispatchEvent(new CustomEvent("mrh:lost", { bubbles: true })); });
  st.resize = resize;
  st.destroy = () => { st.stop(); io.disconnect(); document.removeEventListener("visibilitychange", vis); window.removeEventListener("resize", onR); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map && m.map.dispose(); m.dispose(); }); }); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); };
  resize();
  return st;
}
