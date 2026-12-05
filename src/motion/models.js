// Procedural device + equipment models (original, generic designs — no brand shapes or logos).
import {
  Group, Mesh, Shape, Path, ExtrudeGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, InstancedMesh, Object3D,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector3, CatmullRomCurve3, TubeGeometry,
  RepeatWrapping,
} from "three";

export function rrect(w, h, r) {
  const s = new Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
const rpath = (w, h, r) => { const p = new Path(); p.curves = rrect(w, h, r).curves; return p; };
export function slab(w, h, r, depth, mat, seg = 16, bevel = 0.02) {
  const g = new ExtrudeGeometry(rrect(w, h, r), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: seg });
  g.translate(0, 0, -depth / 2); return new Mesh(g, mat);
}
function uvFit(mesh, w, h) { const uv = mesh.geometry.attributes.uv, p = mesh.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h); }
const tex = (c) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; };
function cv(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }

// ---------- shared materials ----------
export function materials(lite) {
  return {
    metal: new MeshPhysicalMaterial({ color: 0x3b3f4b, metalness: 1, roughness: 0.3, clearcoat: lite ? 0 : 0.5 }),
    alu: new MeshPhysicalMaterial({ color: 0x8e93a1, metalness: 1, roughness: 0.34, clearcoat: lite ? 0 : 0.3 }),
    dark: new MeshStandardMaterial({ color: 0x0e1016, roughness: 0.6, metalness: 0.2 }),
    plastic: new MeshStandardMaterial({ color: 0x1b1d26, roughness: 0.5, metalness: 0.1 }),
    lightPlastic: new MeshStandardMaterial({ color: 0xd9dbe2, roughness: 0.45, metalness: 0.05 }),
    backGlass: new MeshPhysicalMaterial({ color: 0x1d1838, metalness: 0.25, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 }),
    glass: new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.1, clearcoat: 1, depthWrite: false }),
    chip: new MeshPhysicalMaterial({ color: 0x0b0c11, roughness: 0.32, metalness: 0.6, clearcoat: 0.7 }),
    shield: new MeshStandardMaterial({ color: 0xa3a8b5, metalness: 1, roughness: 0.32 }),
    batt: new MeshPhysicalMaterial({ color: 0x14161e, roughness: 0.42, metalness: 0.3, clearcoat: 0.5 }),
    mint: new MeshStandardMaterial({ color: 0x3ee0b0, emissive: 0x3ee0b0, emissiveIntensity: 0.7 }),
    iris: new MeshStandardMaterial({ color: 0x7a62ff, emissive: 0x7a62ff, emissiveIntensity: 0.9 }),
    lens: new MeshPhysicalMaterial({ color: 0x050508, roughness: 0.05, metalness: 0.2, clearcoat: 1 }),
    ring: new MeshStandardMaterial({ color: 0xc0c5d1, metalness: 1, roughness: 0.2 }),
    copper: new MeshStandardMaterial({ color: 0xb86b4b, metalness: 1, roughness: 0.35 }),
    pcb: new MeshStandardMaterial({ map: tex(boardCanvas()), roughness: 0.55, metalness: 0.35, emissive: 0x2a1f7a, emissiveIntensity: 0.3 }),
  };
}

export function screenCanvas(kind = "phone", w = 512, h = 1024) {
  return cv(w, h, (x) => {
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#1c1546"); g.addColorStop(0.6, "#0c0d16"); g.addColorStop(1, "#06070b");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const k = w / 512;
    const glow = x.createRadialGradient(w / 2, h * 0.38, 10, w / 2, h * 0.38, w * 0.62); glow.addColorStop(0, "rgba(122,98,255,.55)"); glow.addColorStop(1, "rgba(122,98,255,0)");
    x.fillStyle = glow; x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(255,255,255,.88)"; x.font = `600 ${26 * k}px system-ui,sans-serif`; x.fillText("Repair Hub", 40 * k, 90 * k);
    x.strokeStyle = "rgba(62,224,176,.8)"; x.lineWidth = 2 * k; x.strokeRect(40 * k, 110 * k, w - 80 * k, 2 * k);
    const cx = w / 2, cy = kind === "laptop" ? h * 0.45 : h * 0.38, R = Math.min(w, h) * (kind === "laptop" ? 0.18 : 0.25);
    x.lineWidth = 20 * k; x.lineCap = "round"; x.strokeStyle = "rgba(255,255,255,.08)"; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
    const ag = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R); ag.addColorStop(0, "#9d8bff"); ag.addColorStop(1, "#3ee0b0");
    x.strokeStyle = ag; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, Math.PI * 1.3); x.stroke();
    x.strokeStyle = "#fff"; x.lineWidth = 14 * k; x.beginPath(); x.moveTo(cx - R * 0.38, cy); x.lineTo(cx - R * 0.08, cy + R * 0.3); x.lineTo(cx + R * 0.42, cy - R * 0.28); x.stroke();
    const by = kind === "laptop" ? h * 0.72 : h * 0.6;
    [[0, 0.82], [1, 0.58], [2, 0.7]].forEach(([i, f]) => { const y = by + i * 46 * k; x.fillStyle = "rgba(255,255,255,.08)"; x.fillRect(40 * k, y, w - 80 * k, 22 * k); x.fillStyle = "rgba(157,139,255,.85)"; x.fillRect(40 * k, y, (w - 80 * k) * f, 22 * k); });
    if (kind === "phone") { x.fillStyle = "#5b3df5"; rr(x, 40 * k, h - 190 * k, w - 80 * k, 74 * k, 37 * k); x.fill(); x.fillStyle = "#fff"; x.font = `600 ${26 * k}px system-ui,sans-serif`; x.textAlign = "center"; x.fillText("Ready for pickup", w / 2, h - 143 * k); }
    // HUD grid
    x.strokeStyle = "rgba(157,139,255,.07)"; x.lineWidth = 1; for (let i = 0; i < w; i += 32 * k) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
  });
}
function boardCanvas() {
  return cv(512, 512, (x) => {
    x.fillStyle = "#11131b"; x.fillRect(0, 0, 512, 512); x.strokeStyle = "rgba(157,139,255,.6)"; x.lineWidth = 2;
    for (let i = 0; i < 60; i++) { const sx = (i * 97) % 512, sy = (i * 61) % 512; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + ((i % 3) - 1) * 80, sy); x.lineTo(sx + ((i % 3) - 1) * 80, sy + (i % 2 ? 70 : -70)); x.stroke(); x.fillStyle = "rgba(62,224,176,.9)"; x.fillRect(sx - 3, sy - 3, 6, 6); }
  });
}
function keyboardCanvas() {
  return cv(1024, 512, (x) => {
    x.fillStyle = "#15171f"; x.fillRect(0, 0, 1024, 512);
    const rows = [14, 14, 13, 12, 11]; let y = 24;
    rows.forEach((n, r) => { const kw = (1024 - 48 - (n - 1) * 8) / n; for (let i = 0; i < n; i++) { x.fillStyle = "#0a0b10"; rr(x, 24 + i * (kw + 8), y, kw, 76, 10); x.fill(); x.fillStyle = "rgba(157,139,255,.18)"; x.fillRect(24 + i * (kw + 8) + kw * 0.3, y + 34, kw * 0.4, 3); } y += 92; });
  });
}

// ---------- phone ----------
export function buildPhone(M, { lite = false, variant = "a" } = {}) {
  const seg = lite ? 10 : 18; const W = 3.0, H = 6.2, R = 0.46;
  const root = new Group(); const parts = [];
  const add = (obj, label, asm, exp, rot = [0, 0, 0]) => { obj.position.set(...asm); root.add(obj); parts.push({ obj, label, asm: new Vector3(...asm), exp: new Vector3(...exp), rot: new Vector3(...rot) }); return obj; };
  const fs = rrect(W, H, R); fs.holes.push(rpath(W - 0.16, H - 0.16, R - 0.08));
  const fg = new ExtrudeGeometry(fs, { depth: 0.3, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: seg }); fg.translate(0, 0, -0.15);
  const frame = new Group(); frame.add(new Mesh(fg, variant === "b" ? M.alu : M.metal));
  const b1 = new Mesh(new BoxGeometry(0.06, 0.7, 0.12), M.metal); b1.position.set(W / 2 + 0.04, 1.2, 0); frame.add(b1);
  add(frame, null, [0, 0, 0], [0, 0, 0]);
  const disp = new Group();
  disp.add(slab(W - 0.14, H - 0.14, R - 0.07, 0.03, M.dark, seg, 0));
  const lit = slab(W - 0.3, H - 0.3, R - 0.14, 0.005, new MeshBasicMaterial({ map: tex(screenCanvas("phone", lite ? 384 : 512, lite ? 768 : 1024)), toneMapped: false }), seg, 0);
  uvFit(lit, W - 0.3, H - 0.3); lit.position.z = 0.02; disp.add(lit);
  const cover = slab(W - 0.1, H - 0.1, R - 0.05, 0.02, M.glass, seg, 0); cover.position.z = 0.045; disp.add(cover);
  add(disp, "Screen & display", [0, 0, 0.15], [0.1, 0.5, 3.4], [0.08, -0.12, 0.02]);
  const board = new Group(); board.add(new Mesh(new BoxGeometry(2.5, 2.2, 0.04), [M.chip, M.chip, M.chip, M.chip, M.pcb, M.pcb]));
  [[-0.55, 0.45, 0.8, 0.8, M.shield], [0.55, 0.5, 0.6, 0.5, M.chip], [0.5, -0.35, 0.7, 0.6, M.chip], [-0.6, -0.55, 0.5, 0.4, M.chip]].forEach(([x, y, w, h, m]) => { const c = new Mesh(new BoxGeometry(w, h, 0.08), m); c.position.set(x, y, 0.06); board.add(c); });
  add(board, "Logic board / motherboard", [0, 1.65, 0.04], [0.4, 2.6, 2.0], [0.18, 0.25, 0.05]);
  const batt = new Group(); batt.add(slab(2.3, 2.9, 0.14, 0.12, M.batt, seg, 0.015)); const band = new Mesh(new BoxGeometry(2.3, 0.08, 0.13), M.mint); band.position.y = 1.05; batt.add(band);
  add(batt, "Battery", [0, -1.1, 0], [0.3, -1.9, 1.0], [-0.12, 0.2, -0.04]);
  const port = new Group(); const pb = new Mesh(new BoxGeometry(1.4, 0.42, 0.12), M.chip); port.add(pb); const pc = new Mesh(new BoxGeometry(0.5, 0.14, 0.2), M.ring); pc.position.set(0, -0.2, 0); port.add(pc);
  const spk = new Mesh(new BoxGeometry(0.5, 0.28, 0.14), M.plastic); spk.position.set(0.85, 0, 0); port.add(spk);
  add(port, "Charging port & speaker", [0, -2.8, 0.02], [-0.2, -4.2, 1.4], [0.2, 0.1, 0]);
  const back = slab(W - 0.06, H - 0.06, R - 0.03, 0.03, M.backGlass, seg, 0.01);
  add(back, null, [0, 0, -0.16], [-0.1, -0.35, -1.8], [-0.06, 0.15, 0]);
  const camg = new Group(); camg.add(slab(1.15, 1.6, 0.26, 0.08, M.backGlass, seg, 0.015));
  const lens = (x, y, r) => { const l = new Group(); const ring = new Mesh(new CylinderGeometry(r, r * 1.06, 0.14, lite ? 20 : 36), M.ring); ring.rotation.x = Math.PI / 2; l.add(ring); const gl = new Mesh(new CylinderGeometry(r * 0.75, r * 0.75, 0.15, lite ? 20 : 36), M.lens); gl.rotation.x = Math.PI / 2; gl.position.z = -0.005; l.add(gl); const t = new Mesh(new TorusGeometry(r * 0.42, r * 0.08, 6, 28), M.iris); t.position.z = -0.085; l.add(t); l.position.set(x, y, -0.06); camg.add(l); };
  if (variant === "b") { lens(0, 0.4, 0.26); lens(0, -0.25, 0.22); } else { lens(0, 0.36, 0.28); lens(0, -0.36, 0.28); }
  add(camg, "Camera", [-0.75, 2.05, -0.22], [-1.1, 3.2, -2.9], [-0.2, 0.35, 0.1]);
  return { root, parts };
}

// ---------- laptop (y-up, keyboard in xz plane) ----------
export function buildLaptop(M, { lite = false } = {}) {
  const seg = lite ? 8 : 14; const W = 7.0, D = 4.8;
  const root = new Group(); const parts = [];
  const add = (obj, label, asm, exp, rot = [0, 0, 0]) => { obj.position.set(...asm); root.add(obj); parts.push({ obj, label, asm: new Vector3(...asm), exp: new Vector3(...exp), rot: new Vector3(...rot), baseRot: obj.rotation.clone() }); return obj; };
  const flat = (w, d, t, mat, r = 0.3) => { const m = slab(w, d, r, t, mat, seg, 0.02); m.rotation.x = -Math.PI / 2; const g = new Group(); g.add(m); return g; };
  add(flat(W, D, 0.12, M.alu), null, [0, 0, 0], [0, -2.6, 0]); // bottom case
  const board = new Group(); const bm = new Mesh(new BoxGeometry(3.2, 0.04, 1.6), [M.chip, M.chip, M.pcb, M.chip, M.chip, M.chip]); board.add(bm);
  [[-0.8, 0.5, 0.7, M.shield], [0.4, 0.45, 0.5, M.chip], [1.1, 0.4, 0.4, M.chip]].forEach(([x, w, d, m]) => { const c = new Mesh(new BoxGeometry(w, 0.08, d), m); c.position.set(x, 0.06, 0); board.add(c); });
  const fan = new Mesh(new CylinderGeometry(0.45, 0.45, 0.08, lite ? 16 : 28), M.plastic); fan.position.set(-2.4, 0.04, 0.1); board.add(fan);
  add(board, "Logic board / motherboard", [0, 0.12, -1.3], [0.2, 1.1, -2.4]);
  const ssd = new Group(); const s1 = new Mesh(new BoxGeometry(1.1, 0.05, 0.36), M.chip); ssd.add(s1); const s2 = new Mesh(new BoxGeometry(0.3, 0.07, 0.26), M.iris); s2.position.set(-0.25, 0.04, 0); ssd.add(s2);
  add(ssd, "Storage upgrade (SSD)", [1.6, 0.17, -0.7], [3.9, 1.7, -1.4]);
  const batt = new Group(); [-2.1, -0.7, 0.7, 2.1].forEach((x) => { const c = flat(1.25, 1.7, 0.1, M.batt, 0.1); c.position.x = x; batt.add(c); const s = new Mesh(new BoxGeometry(1.25, 0.11, 0.06), M.mint); s.position.set(x, 0, -0.7); batt.add(s); });
  add(batt, "Battery", [0, 0.14, 0.95], [0, 0.6, 3.0]);
  const spk = new Group(); [-3.05, 3.05].forEach((x) => { const s = new Mesh(new BoxGeometry(0.45, 0.1, 2.4), M.plastic); s.position.x = x; spk.add(s); });
  add(spk, "Speakers", [0, 0.16, 0.2], [0, 1.4, 0.9]);
  const port = new Group(); const p1 = new Mesh(new BoxGeometry(0.16, 0.1, 0.5), M.ring); port.add(p1); const p2 = p1.clone(); p2.position.z = 0.7; port.add(p2);
  add(port, "Charging port", [-3.42, 0.14, -0.6], [-5.2, 0.9, -0.4]);
  // top case + keyboard + trackpad
  const top = flat(W, D, 0.08, M.alu); add(top, null, [0, 0.3, 0], [0, 2.2, 0]);
  const kb = new Group(); const plate = flat(5.8, 2.2, 0.03, new MeshStandardMaterial({ map: tex(keyboardCanvas()), roughness: 0.6 }), 0.08); kb.add(plate);
  if (!lite) { const keys = new InstancedMesh(new BoxGeometry(0.34, 0.06, 0.3), M.dark, 64); const d = new Object3D(); let n = 0; for (let r = 0; r < 5; r++) for (let i = 0; i < 13 && n < 64; i++) { d.position.set(-2.62 + i * 0.437, 0.05, -0.85 + r * 0.43); d.updateMatrix(); keys.setMatrixAt(n++, d.matrix); } keys.count = n; kb.add(keys); }
  // keyboard plate texture uv fix
  const pm = plate.children[0]; uvFit(pm, 5.8, 2.2);
  add(kb, "Keyboard & trackpad", [0, 0.36, -0.75], [0, 3.6, -0.9]);
  const tp = flat(2.3, 1.4, 0.03, new MeshPhysicalMaterial({ color: 0x9aa0ad, metalness: 0.9, roughness: 0.22, clearcoat: 1 }), 0.12);
  add(tp, null, [0, 0.36, 1.45], [0, 3.1, 1.9]);
  // lid (hinged at back edge)
  const lid = new Group(); const shell = slab(W, D * 0.98, 0.3, 0.1, M.alu, seg, 0.02); shell.position.y = D * 0.49; lid.add(shell);
  lid.position.set(0, 0.36, -D / 2); lid.rotation.x = -0.22; // ~103° open
  add(lid, null, [0, 0.36, -D / 2], [0, 3.6, -D / 2 - 2.4]);
  const screen = new Group(); const bez = slab(W - 0.1, D * 0.96, 0.26, 0.02, M.dark, seg, 0); screen.add(bez);
  const sw = W - 0.5, sh = D * 0.86; const lit = slab(sw, sh, 0.08, 0.005, new MeshBasicMaterial({ map: tex(screenCanvas("laptop", lite ? 768 : 1024, lite ? 512 : 640)), toneMapped: false }), seg, 0);
  uvFit(lit, sw, sh); lit.position.set(0, 0.06, 0.015); screen.add(lit);
  screen.position.set(0, D * 0.49, 0.07); lid.add(screen);
  // the display separates from the lid in explode: track via a proxy part
  parts.push({ obj: screen, label: "Screen & display", asm: new Vector3(0, D * 0.49, 0.07), exp: new Vector3(0, D * 0.49 + 0.4, 1.9), rot: new Vector3(0, 0, 0), child: true });
  return { root, parts, lid };
}

// ---------- rental equipment ----------
export function buildEquipment(M, kind, { lite = false } = {}) {
  const g = new Group(); const seg = lite ? 8 : 14;
  if (kind === "monitor") {
    const scr = slab(5.2, 3.1, 0.12, 0.12, M.dark, seg, 0.02); scr.position.y = 2.6; g.add(scr);
    const lit = slab(4.95, 2.8, 0.05, 0.005, new MeshBasicMaterial({ map: tex(screenCanvas("laptop", 768, 432)), toneMapped: false }), seg, 0); uvFit(lit, 4.95, 2.8); lit.position.set(0, 2.6, 0.07); g.add(lit);
    const neck = new Mesh(new BoxGeometry(0.4, 1.5, 0.2), M.alu); neck.position.set(0, 0.9, -0.2); g.add(neck);
    const base = slab(2.0, 1.2, 0.3, 0.1, M.alu, seg); base.rotation.x = -Math.PI / 2; base.position.y = 0.06; g.add(base);
  } else if (kind === "projector") {
    const body = slab(3.2, 2.2, 0.4, 1.0, M.lightPlastic, seg, 0.08); body.rotation.x = -Math.PI / 2; body.position.y = 0.6; g.add(body);
    const lens = new Mesh(new CylinderGeometry(0.55, 0.6, 0.3, lite ? 20 : 36), M.ring); lens.rotation.x = Math.PI / 2; lens.position.set(0.7, 0.6, 1.2); g.add(lens);
    const gl = new Mesh(new CylinderGeometry(0.4, 0.4, 0.32, lite ? 20 : 36), M.lens); gl.rotation.x = Math.PI / 2; gl.position.set(0.7, 0.6, 1.22); g.add(gl);
    const led = new Mesh(new BoxGeometry(0.4, 0.05, 0.05), M.iris); led.position.set(-0.9, 1.12, 0.9); g.add(led);
  } else if (kind === "scanner") {
    const base = slab(3.0, 1.8, 0.3, 1.0, M.plastic, seg, 0.06); base.rotation.x = -Math.PI / 2; base.position.y = 0.5; g.add(base);
    const tray = new Mesh(new BoxGeometry(2.4, 0.06, 1.6), M.lightPlastic); tray.position.set(0, 1.35, -0.5); tray.rotation.x = -0.75; g.add(tray);
    for (let i = 0; i < 4; i++) { const p = new Mesh(new BoxGeometry(2.0, 0.015, 1.4), new MeshStandardMaterial({ color: 0xf2f3f7, roughness: 0.9 })); p.position.set(0, 1.4 + i * 0.03, -0.48 - i * 0.02); p.rotation.x = -0.75; g.add(p); }
    const out = new Mesh(new BoxGeometry(2.2, 0.05, 1.0), M.lightPlastic); out.position.set(0, 0.35, 1.2); out.rotation.x = 0.12; g.add(out);
    const scan = new Mesh(new BoxGeometry(2.6, 0.04, 0.04), M.mint); scan.position.set(0, 1.02, 0.6); g.add(scan);
  } else if (kind === "printer") {
    const body = slab(3.4, 2.6, 0.25, 1.5, M.lightPlastic, seg, 0.06); body.rotation.x = -Math.PI / 2; body.position.y = 0.8; g.add(body);
    const slot = new Mesh(new BoxGeometry(2.6, 0.08, 0.3), M.plastic); slot.position.set(0, 1.2, 1.25); g.add(slot);
    const paper = new Mesh(new BoxGeometry(2.1, 0.02, 1.3), new MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); paper.position.set(0, 1.05, 1.8); paper.rotation.x = 0.1; g.add(paper);
    const panel = new Mesh(new BoxGeometry(0.8, 0.05, 0.4), M.iris); panel.position.set(1.1, 1.56, 0.8); g.add(panel);
  } else if (kind === "ssd") {
    const b = slab(1.6, 2.6, 0.35, 0.45, M.alu, seg, 0.08); b.rotation.x = -0.2; b.position.y = 1.4; g.add(b);
    const l = new Mesh(new BoxGeometry(0.5, 0.06, 0.08), M.mint); l.position.set(0, 2.55, 0.12); g.add(l);
    const cable = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.1, 0), new Vector3(0.6, 0.05, 1.0), new Vector3(1.6, 0.05, 1.2), new Vector3(2.2, 0.3, 0.4)]), 40, 0.06, 8), M.plastic); g.add(cable);
  } else if (kind === "router") {
    const b = slab(3.0, 1.8, 0.3, 0.4, M.plastic, seg, 0.06); b.rotation.x = -Math.PI / 2; b.position.y = 0.25; g.add(b);
    [-1.1, -0.4, 0.4, 1.1].forEach((x, i) => { const a = new Mesh(new CylinderGeometry(0.07, 0.09, 2.0, 10), M.plastic); a.position.set(x, 1.3, -0.7); a.rotation.z = (i - 1.5) * 0.12; g.add(a); });
    for (let i = 0; i < 6; i++) { const l = new Mesh(new BoxGeometry(0.12, 0.05, 0.05), i % 2 ? M.mint : M.iris); l.position.set(-0.9 + i * 0.36, 0.48, 0.9); g.add(l); }
  } else if (kind === "tablet") {
    const t = new Group(); const b = slab(3.4, 4.8, 0.3, 0.12, M.alu, seg, 0.02); t.add(b);
    const lit = slab(3.1, 4.5, 0.18, 0.005, new MeshBasicMaterial({ map: tex(screenCanvas("phone", 384, 560)), toneMapped: false }), seg, 0); uvFit(lit, 3.1, 4.5); lit.position.z = 0.07; t.add(lit);
    t.position.y = 2.5; t.rotation.x = -0.25; g.add(t);
    const stand = new Mesh(new BoxGeometry(1.4, 0.1, 1.6), M.plastic); stand.position.set(0, 0.05, 0.3); g.add(stand);
  } else if (kind === "charger") {
    const brick = slab(1.2, 1.2, 0.25, 0.9, M.lightPlastic, seg, 0.08); brick.position.set(0, 0.7, 0); g.add(brick);
    const usb = new Mesh(new BoxGeometry(0.4, 0.14, 0.1), M.dark); usb.position.set(0, 0.7, 0.52); g.add(usb);
    const cable = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.7, 0.55), new Vector3(0.4, 0.4, 1.6), new Vector3(1.8, 0.1, 1.8), new Vector3(2.6, 0.1, 0.6), new Vector3(1.8, 0.1, -0.6), new Vector3(2.8, 0.15, -1.0)]), 64, 0.07, 8), M.lightPlastic); g.add(cable);
    const bank = slab(1.6, 3.0, 0.3, 0.5, M.metal, seg, 0.06); bank.rotation.x = -Math.PI / 2; bank.position.set(-2.0, 0.28, 0.4); g.add(bank);
    const dots = new Mesh(new BoxGeometry(0.6, 0.02, 0.06), M.mint); dots.position.set(-2.0, 0.56, 1.3); g.add(dots);
  }
  return g;
}
