// 3D rental-equipment carousel. Rotate with scroll progress, drag, or prev/next.
import { Group, MathUtils } from "three";
import { createStage } from "./stage.js";
import { materials, buildEquipment, buildLaptop } from "./models.js";

export const ITEMS = [
  ["laptop", "Laptops & MacBooks", "Laptops"], ["monitor", "Computer monitors", "Computer monitors"], ["projector", "Projectors", "Projectors"],
  ["scanner", "High-speed document scanners", "High-speed document scanners"], ["printer", "Printers", "Printers"], ["ssd", "External SSDs & hard disks", "External SSDs"],
  ["router", "Network equipment", "Network equipment"], ["tablet", "Tablets", "Tablets"],
];
export function mount(root, { lite = false, onChange } = {}) {
  const canvas = root.querySelector("canvas");
  const st = createStage(canvas, { lite, fov: 30 });
  const M = materials(lite);
  const ring = new Group(); st.scene.add(ring);
  const R = 9, n = ITEMS.length;
  const objs = ITEMS.map(([k], i) => {
    let o;
    if (k === "laptop") { const l = buildLaptop(M, { lite: true }); o = new Group(); l.root.scale.setScalar(0.62); l.root.position.y = 0.2; o.add(l.root); }
    else o = buildEquipment(M, k, { lite });
    const holder = new Group(); holder.add(o);
    const ang = (i / n) * Math.PI * 2; holder.position.set(Math.sin(ang) * R, -1.4, Math.cos(ang) * R); holder.rotation.y = ang;
    ring.add(holder); return holder;
  });
  // podium glow discs
    st.onResize = () => { const portrait = st.w / st.h < 0.9; st.camera.position.set(0, portrait ? 5 : 4.2, R + (portrait ? 19 : 14.5)); st.camera.lookAt(0, 0.6, R - 2); };
  st.onResize(st);
  let idx = 0, rot = 0, target = 0, drag = null;
  const setIdx = (i) => { idx = ((i % n) + n) % n; target = -idx * (Math.PI * 2 / n) + Math.round((rot - (-idx * Math.PI * 2 / n)) / (Math.PI * 2)) * Math.PI * 2; onChange && onChange(idx, ITEMS[idx]); };
  st.onFrame = (t, dt) => {
    rot += (target - rot) * (1 - Math.exp(-(dt || 0.016) * 5)); ring.rotation.y = rot;
    objs.forEach((o, i) => { const front = Math.cos(o.rotation.y + rot); o.children[0].rotation.y = t * 0.35 + i; o.children[0].position.y = Math.sin(t * 1.2 + i) * 0.12 + Math.max(0, front) * 0.4; const s = 0.75 + Math.max(0, front) * 0.35; o.children[0].scale.setScalar(s); });
  };
  const down = (e) => { drag = { x: e.clientX, r: target }; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); };
  const move = (e) => { if (drag) target = drag.r + (e.clientX - drag.x) * 0.006; };
  const up = () => { if (!drag) return; drag = null; const step = Math.PI * 2 / n; setIdx(Math.round(-target / step)); };
  canvas.addEventListener("pointerdown", down); addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", up);
  setIdx(0); st.renderNow(); st.start();
  return {
    next: () => setIdx(idx + 1), prev: () => setIdx(idx - 1), go: setIdx,
    setProgress: (p) => { const i = Math.min(n - 1, Math.floor(p * n)); if (i !== idx) setIdx(i); },
    destroy: () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); st.destroy(); },
  };
}
