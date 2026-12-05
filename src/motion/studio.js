// Offline render studio: builds a shot from the procedural models for the media slots.
// Used only by scripts/render-media.mjs (never shipped to visitors).
import { Group, Mesh, CircleGeometry, MeshBasicMaterial, Color, Fog, PlaneGeometry, MeshStandardMaterial } from "three";
import { createStage } from "./stage.js";
import { materials, buildPhone, buildLaptop, buildEquipment } from "./models.js";

const explode = (parts, k) => parts.forEach((p) => { p.obj.position.copy(p.asm).lerp(p.exp, k); const b = p.obj.rotation.clone(); p.obj.rotation.set(b.x + p.rot.x * k, b.y + p.rot.y * k, b.z + p.rot.z * k); });
export function render(shot) {
  const canvas = document.querySelector("canvas");
  const st = createStage(canvas, { lite: false, fov: 28 });
  st.renderer.setClearColor(new Color(shot.bg || "#0d0e14"), 1);
  st.renderer.setPixelRatio(1);
  const M = materials(false);
  const g = new Group(); st.scene.add(g);
  const floor = new Mesh(new CircleGeometry(30, 64), new MeshStandardMaterial({ color: 0x090a10, roughness: 0.55, metalness: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.position.y = shot.floorY ?? -3.2; st.scene.add(floor);
  const glow = new Mesh(new CircleGeometry(6, 48), new MeshBasicMaterial({ color: new Color(shot.glow || "#5b3df5"), transparent: true, opacity: 0.18 })); glow.rotation.x = -Math.PI / 2; glow.position.y = (shot.floorY ?? -3.2) + 0.01; st.scene.add(glow);
  st.scene.fog = new Fog(new Color(shot.bg || "#0d0e14"), 14, 34);
  for (const o of shot.objects) {
    let obj;
    if (o.kind === "phone") { const p = buildPhone(M, { variant: o.variant || 0 }); explode(p.parts, o.explode || 0); obj = p.root; }
    else if (o.kind === "laptop") { const l = buildLaptop(M, {}); explode(l.parts, o.explode || 0); obj = l.root; }
    else obj = buildEquipment(M, o.kind, {});
    obj.position.set(...(o.pos || [0, 0, 0])); obj.rotation.set(...(o.rot || [0, 0, 0])); obj.scale.setScalar(o.scale || 1);
    g.add(obj);
  }
  st.camera.position.set(...shot.cam); st.camera.lookAt(...(shot.look || [0, 0, 0]));
  st.stop(); st.renderer.render(st.scene, st.camera);
  return true;
}
window.__render = render;
