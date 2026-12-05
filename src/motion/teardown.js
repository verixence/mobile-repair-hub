// Scroll-scrubbed teardown: phone + laptop explode into labelled repair components along a camera path.
import { Group, Vector3, CatmullRomCurve3, MathUtils, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, AdditiveBlending, Color } from "three";
import { createStage } from "./stage.js";
import { materials, buildPhone, buildLaptop } from "./models.js";

const sm = (a, b, x) => { const t = MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function mount(root, { lite = false } = {}) {
  const canvas = root.querySelector("canvas");
  const st = createStage(canvas, { lite, fov: 30 });
  const M = materials(lite);
  const world = new Group(); st.scene.add(world);
  const phone = buildPhone(M, { lite }); const laptop = buildLaptop(M, { lite });
  phone.root.position.set(-3.6, 1.0, 0); phone.root.rotation.set(0.12, 0.55, -0.05); phone.root.scale.setScalar(0.9);
  laptop.root.position.set(4.2, -1.6, -1.5); laptop.root.rotation.set(0.18, -0.5, 0);
  world.add(phone.root, laptop.root);
  for (const p of [...phone.parts, ...laptop.parts]) p.base = p.obj.rotation.clone();
  // particles
  const N = lite ? 180 : 520; const g = new BufferGeometry(); const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { a[i * 3] = (Math.random() - 0.5) * 40; a[i * 3 + 1] = (Math.random() - 0.5) * 22; a[i * 3 + 2] = (Math.random() - 0.5) * 24 - 4; }
  g.setAttribute("position", new Float32BufferAttribute(a, 3));
  const dust = new Points(g, new PointsMaterial({ color: new Color(0xb3a6ff), size: 0.05, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false })); st.scene.add(dust);

  // camera path (world space). p: 0 hero → 0.5 phone → 1 laptop → end
  const camPts = [new Vector3(0, 1.5, 26), new Vector3(-2.6, 1.8, 21), new Vector3(-6.5, 2.4, 19), new Vector3(-1, 5, 21), new Vector3(7.5, 9.5, 19.5), new Vector3(4.5, 12, 17.5), new Vector3(0.5, 2.5, 26)];
  const lookPts = [new Vector3(0.6, 0, 0), new Vector3(-3.4, 1, 0), new Vector3(-3.6, 1, 0), new Vector3(0, 0, -0.5), new Vector3(4.2, -0.2, -1.5), new Vector3(4.2, 0, -1.5), new Vector3(0.4, 0, 0)];
  const camC = new CatmullRomCurve3(camPts), lookC = new CatmullRomCurve3(lookPts);
  const labels = [];
  const lab = root.querySelector(".td-labels");
  const mk = (part, dev) => { if (!part.label || !lab) return; const el = document.createElement("span"); el.className = "td-label"; el.innerHTML = `<i></i><b>${part.label}</b>`; lab.appendChild(el); labels.push({ part, dev, el }); };
  phone.parts.forEach((p) => mk(p, "phone")); laptop.parts.forEach((p) => mk(p, "laptop"));

  let target = 0, prog = 0, mx = 0, my = 0, sx = 0, sy = 0;
  const v = new Vector3(), look = new Vector3();
  const portrait = () => st.w / st.h < 0.9;
  const apply = (parts, k) => { for (const p of parts) { p.obj.position.copy(p.asm).lerp(p.exp, k); p.obj.rotation.set(p.base.x + p.rot.x * k, p.base.y + p.rot.y * k, p.base.z + p.rot.z * k); } };
  st.onFrame = (t, dt) => {
    const k = 1 - Math.exp(-(dt || 0.016) * 7); prog += (target - prog) * k; sx += (mx - sx) * k * 0.6; sy += (my - sy) * k * 0.6;
    const p = MathUtils.clamp(prog, 0, 1);
    const ePhone = sm(0.1, 0.3, p) * (1 - sm(0.46, 0.56, p));
    const eLap = sm(0.58, 0.76, p) * (1 - sm(0.88, 0.97, p));
    apply(phone.parts, ePhone); apply(laptop.parts, eLap);
    phone.root.rotation.y = 0.55 - ePhone * 0.35 + Math.sin(t * 0.5) * 0.05;
    phone.root.position.y = 1.0 + Math.sin(t * 0.9) * 0.12;
    laptop.root.rotation.y = -0.5 + eLap * 0.3 + Math.sin(t * 0.4) * 0.03;
    camC.getPoint(p, v); lookC.getPoint(p, look);
    if (portrait()) { v.z *= 1.55; v.y += 1.2; }
    st.camera.position.set(v.x + sx * 0.9, v.y - sy * 0.6, v.z); st.camera.lookAt(look);
    // hero framing: shift the scene right on wide screens at the very start
    const off = !portrait() ? MathUtils.lerp(-0.2, 0.13, sm(0.02, 0.16, p)) * (1 - sm(0.9, 1, p)) : 0;
    st.camera.setViewOffset(st.w, st.h, off * st.w, portrait() ? (1 - sm(0, 0.12, p)) * -st.h * 0.12 : 0, st.w, st.h);
    dust.rotation.y = t * 0.015;
    for (const L of labels) {
      const e = L.dev === "phone" ? ePhone : eLap; const op = sm(0.55, 0.95, e);
      if (op < 0.01) { if (L.el.style.opacity !== "0") L.el.style.opacity = "0"; continue; }
      L.part.obj.getWorldPosition(v); v.project(st.camera);
      L.el.style.opacity = op.toFixed(2); L.el.style.transform = `translate3d(${((v.x + 1) / 2) * st.w}px,${((1 - v.y) / 2) * st.h}px,0)`;
    }
    root.style.setProperty("--td-p", p.toFixed(4));
  };
  const onMove = (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; };
  if (!lite) addEventListener("pointermove", onMove, { passive: true });
  st.renderNow(); st.start();
  return {
    setProgress: (p) => { target = p; },
    destroy: () => { removeEventListener("pointermove", onMove); st.destroy(); labels.forEach((l) => l.el.remove()); },
  };
}
