// One fixed WebGL canvas renders every .fx image at its DOM rect: liquid hover ripple,
// scroll-velocity RGB split and a wavy reveal. The DOM <img> stays as the fallback.
const VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS = `precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 res,img,mouse;uniform float hover,time,vel,rev,rad;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 uv=vec2(v.x,1.-v.y);
 float ra=res.x/res.y,ia=img.x/img.y;vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);
 float z=1.-.06*hover-.04*(1.-rev);vec2 c=(uv-.5)*s*z+.5;
 vec2 m=mouse;vec2 d=uv-m;d.x*=ra;float dist=length(d);
 float rip=sin(dist*28.-time*5.)*.012*hover*smoothstep(.55,0.,dist);
 c+=normalize(d+1e-4)*rip;
 c+=(vec2(n(uv*3.+time*.3),n(uv*3.-time*.3))-.5)*.02*hover;
 float sh=clamp(vel,-1.,1.)*.018+hover*.004;
 vec2 o=vec2(sh*.6,sh);
 float r=texture2D(t,c+o).r;vec4 g=texture2D(t,c);float b=texture2D(t,c-o).b;
 vec3 col=vec3(r,g.g,b);
 float edge=rev*1.15-(1.-v.y)*0.;float w=n(vec2(uv.x*4.,time*.4))*.12;
 float a=smoothstep(uv.y-.02,uv.y+.02,rev*1.2-.1+w);
 col+=vec3(.45,.38,1.)*(1.-smoothstep(0.,.08,abs(rev*1.2-.1+w-uv.y)))*.7*(1.-rev);
 vec2 q=abs(v*res-res*.5)-res*.5+rad;float rr=length(max(q,0.))+min(max(q.x,q.y),0.)-rad;a*=1.-smoothstep(-1.,.5,rr);
 gl_FragColor=vec4(col*a,a);}`;

let gl, prog, buf, cv, U = {}, items = [], raf = 0, lastY = 0, vel = 0, started = false, dpr = 1;
const lerp = (a, b, k) => a + (b - a) * k;

function setup() {
  cv = document.createElement("canvas"); cv.className = "fx-canvas"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) { cv.remove(); return false; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.remove(); return false; }
  gl.useProgram(prog);
  buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  ["t", "res", "img", "mouse", "hover", "time", "vel", "rev", "rad"].forEach((k) => (U[k] = gl.getUniformLocation(prog, k)));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const size = () => { dpr = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.25 : 1.5); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  size(); addEventListener("resize", size, { passive: true });
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); stop(); document.documentElement.classList.remove("fx-ready"); items.forEach((i) => i.el.classList.remove("fx-on")); items = []; });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : kick()));
  document.documentElement.classList.add("fx-ready");
  return true;
}
function texFrom(img) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); return t; }

function frame(now) {
  raf = 0;
  const y = scrollY; vel = lerp(vel, (y - lastY) / 60, 0.18); lastY = y;
  gl.viewport(0, 0, cv.width, cv.height); gl.scissor(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  let active = Math.abs(vel) > 0.002;
  const H = innerHeight;
  for (const it of items) {
    const r = it.el.getBoundingClientRect();
    if (r.bottom < -40 || r.top > H + 40 || r.width < 2 || !it.tex) { it.vis = false; continue; }
    it.vis = true; active = true;
    if (it.revT < 1) { it.revT = Math.min(1, it.revT + 0.016); active = true; }
    it.rev = 1 - Math.pow(1 - it.revT, 3);
    it.h = lerp(it.h, it.over ? 1 : 0, 0.08); it.mx = lerp(it.mx, it.tx, 0.15); it.my = lerp(it.my, it.ty, 0.15);
    if (Math.abs(it.h - (it.over ? 1 : 0)) > 0.002 || it.over) active = true;
    const x = r.left * dpr, yb = (H - r.bottom) * dpr, w = r.width * dpr, h = r.height * dpr;
    gl.viewport(x, yb, w, h); gl.scissor(Math.max(0, x), Math.max(0, yb), w, h);
    gl.bindTexture(gl.TEXTURE_2D, it.tex);
    gl.uniform2f(U.res, r.width, r.height); gl.uniform2f(U.img, it.iw, it.ih); gl.uniform2f(U.mouse, it.mx, it.my);
    gl.uniform1f(U.hover, it.h); gl.uniform1f(U.time, now / 1000); gl.uniform1f(U.vel, vel); gl.uniform1f(U.rev, it.rev); gl.uniform1f(U.rad, it.rad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  if (active) raf = requestAnimationFrame(frame); else idleFrames();
}
let idleT = 0;
function idleFrames() { clearTimeout(idleT); idleT = setTimeout(kick, 400); }
function kick() { if (!raf && gl && !document.hidden) raf = requestAnimationFrame(frame); }
function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

export function scan(root, { lite = false } = {}) {
  if (!started) { started = true; if (!setup()) return; addEventListener("scroll", kick, { passive: true }); }
  if (!gl) return;
  root.querySelectorAll(".fx").forEach((el) => {
    const img = el.querySelector("img"); if (!img || el.dataset.fxBound) return; el.dataset.fxBound = "1";
    const it = { el, img, tex: null, iw: 1, ih: 1, h: 0, mx: 0.5, my: 0.5, tx: 0.5, ty: 0.5, over: false, rad: 0, revT: 0, rev: 0, vis: false };
    const load = () => { try { it.rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; it.tex = texFrom(img); it.iw = img.naturalWidth; it.ih = img.naturalHeight; el.classList.add("fx-on"); kick(); } catch (_) {} };
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); if (img.loading === "lazy") img.loading = "eager"; img.complete && img.naturalWidth ? load() : img.addEventListener("load", load, { once: true }); } }, { rootMargin: "200px" });
    io.observe(el); it.io = io;
    if (!lite) {
      el.addEventListener("pointerenter", () => { it.over = true; kick(); });
      el.addEventListener("pointerleave", () => { it.over = false; kick(); });
      el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); it.tx = (e.clientX - r.left) / r.width; it.ty = (e.clientY - r.top) / r.height; kick(); });
    }
    items.push(it);
  });
  kick();
}
export function clear() { if (!gl) return; items.forEach((i) => { i.io && i.io.disconnect(); i.tex && gl.deleteTexture(i.tex); }); items = []; kick(); }
export const tick = kick;
