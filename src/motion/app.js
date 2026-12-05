// Mobile Repair Hub — app shell: SPA router + wipe transitions, preloader, cursor, kinetic type,
// pinned/horizontal scroll, WebGL image FX, 3D teardown + equipment showcase, device picker, forms.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { initForms } from "./forms.js";
import * as fx from "./fximg.js";

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const html = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;
const conn = navigator.connection || {};
const wideQ = matchMedia("(min-width: 900px)");
const lite = !fine || !wideQ.matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
const webgl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (_) { return false; } })() && !conn.saveData;
const V = html.dataset.v || "1";
html.classList.add("js-app", reduce ? "no-motion" : "motion", lite ? "is-lite" : "is-full");
const gaEvent = (n, p) => { try { typeof window.gtag === "function" && window.gtag("event", n, p || {}); } catch (_) {} };

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1, touchMultiplier: 1.1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
const scrollTo = (target, opts = {}) => { if (lenis) lenis.scrollTo(target, { offset: -90, duration: 1.2, ...opts }); else { const el = typeof target === "number" ? null : (typeof target === "string" ? $(target) : target); if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); else scrollTo0(target); } };
const scrollTo0 = (y) => window.scrollTo(0, typeof y === "number" ? y : 0);

/* ---------------- header + menu (persistent) ---------------- */
$$("[data-year]").forEach((n) => (n.textContent = new Date().getFullYear()));
const hdr = $("#hdr");
let lastSY = 0;
const onScroll = () => { const y = scrollY; hdr && hdr.classList.toggle("is-scrolled", y > 8); hdr && hdr.classList.toggle("is-hidden", y > 400 && y > lastSY + 2 && !document.body.classList.contains("menu-open")); if (y < lastSY - 2) hdr && hdr.classList.remove("is-hidden"); lastSY = y; const pr = $(".progress i"); if (pr) pr.style.transform = `scaleX(${Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`; };
addEventListener("scroll", onScroll, { passive: true }); onScroll();
const mnav = $("#mnav"), burger = $(".burger");
const INERT = () => $$("main#main, footer.ftr, .wa-fab, #hdr, .progress");
const focusables = () => $$('a[href],button:not([disabled])', mnav).filter((e) => e.offsetParent !== null || e === document.activeElement);
const openMenu = (open) => {
  if (!mnav) return;
  if (open) {
    mnav.hidden = false; lenis && lenis.stop();
    document.body.classList.add("menu-open"); burger && burger.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => { mnav.classList.add("is-open"); INERT().forEach((n) => n.setAttribute("inert", "")); requestAnimationFrame(() => { const c = $(".mnav__close"); c && c.focus({ preventScroll: true }); }); });
  } else {
    mnav.classList.remove("is-open"); INERT().forEach((n) => n.removeAttribute("inert"));
    setTimeout(() => { if (!mnav.classList.contains("is-open")) mnav.hidden = true; }, 420); lenis && lenis.start();
    document.body.classList.remove("menu-open"); burger && burger.setAttribute("aria-expanded", "false");
  }
};
mnav && mnav.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const f = focusables(); if (!f.length) return;
  const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === a || !mnav.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
  else if (!e.shiftKey && (document.activeElement === z || !mnav.contains(document.activeElement))) { e.preventDefault(); a.focus(); }
});
burger && burger.addEventListener("click", () => openMenu(true));
$(".mnav__close") && $(".mnav__close").addEventListener("click", () => { openMenu(false); burger && burger.focus(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && mnav && mnav.classList.contains("is-open")) { openMenu(false); burger && burger.focus(); } });
const closeDrops = () => $$(".nav__drop.is-open").forEach((d) => { d.classList.remove("is-open"); $("button", d).setAttribute("aria-expanded", "false"); });
$$(".nav__drop > button").forEach((b) => b.addEventListener("click", () => { const d = b.parentElement; const o = !d.classList.contains("is-open"); d.classList.toggle("is-open", o); b.setAttribute("aria-expanded", String(o)); }));
document.addEventListener("click", (e) => { $$(".nav__drop.is-open").forEach((d) => { if (!d.contains(e.target)) { d.classList.remove("is-open"); $("button", d).setAttribute("aria-expanded", "false"); } }); });
document.addEventListener("click", (e) => { if (e.target.closest("[data-wa]")) gaEvent("whatsapp_click", { location: location.pathname }); });

/* ---------------- custom cursor ---------------- */
const cursor = (() => {
  if (!fine || reduce) return { reset() {} };
  const c = document.createElement("div"); c.className = "cur"; c.setAttribute("aria-hidden", "true"); c.innerHTML = '<i class="cur__dot"></i><i class="cur__ring"><b></b></i>';
  document.body.appendChild(c); html.classList.add("has-cursor");
  const dot = $(".cur__dot", c), ring = $(".cur__ring", c), lab = $("b", ring);
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, shown = false;
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; x = e.clientX; y = e.clientY; if (!shown) { shown = true; c.classList.add("on"); rx = x; ry = y; } }, { passive: true });
  document.addEventListener("pointerleave", () => { shown = false; c.classList.remove("on"); });
  gsap.ticker.add(() => { rx += (x - rx) * 0.18; ry += (y - ry) * 0.18; dot.style.transform = `translate3d(${x}px,${y}px,0)`; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; });
  const set = (t) => {
    const el = t && t.closest && t.closest("[data-cursor],a,button,label,select,input,textarea,[role=button],.fx,canvas.grab");
    c.classList.remove("is-link", "is-label", "is-text", "is-grab");
    if (!el) return;
    if (el.matches("input,textarea,select")) { c.classList.add("is-text"); return; }
    const l = el.dataset.cursor || (el.matches(".fx") ? "View" : el.matches("canvas.grab") ? "Drag" : "");
    if (l) { lab.textContent = l; c.classList.add("is-label"); if (l === "Drag") c.classList.add("is-grab"); } else c.classList.add("is-link");
  };
  document.addEventListener("pointerover", (e) => set(e.target));
  document.addEventListener("pointerdown", () => c.classList.add("down")); document.addEventListener("pointerup", () => c.classList.remove("down"));
  return { reset: () => set(null) };
})();

/* ---------------- kinetic type ---------------- */
function split(el) {
  if (el.dataset.splitDone) return; el.dataset.splitDone = "1";
  const label = el.textContent.replace(/\s+/g, " ").trim();
  const walk = (node) => {
    Array.from(node.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(" ")); return; }
          const ws = document.createElement("span"); ws.className = "sw";
          for (const ch of w) { const cs = document.createElement("span"); cs.className = "sc"; cs.textContent = ch; ws.appendChild(cs); }
          frag.appendChild(ws);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.matches("svg,br")) walk(n);
    });
  };
  walk(el); el.setAttribute("aria-label", label);
  Array.from(el.children).forEach((c) => c.setAttribute("aria-hidden", "true"));
}

/* ---------------- page lifecycle ---------------- */
const scenes = [];
let ctx = null;
const q = () => new URLSearchParams(location.search);

function mountPage(main, first) {
  initForms();
  ctx = gsap.context(() => {}, main);
  const add = (fn) => ctx.add(fn);
  // split headings
  $$("[data-split]", main).forEach(split);
  if (reduce) { $$(".rv", main).forEach((n) => n.classList.add("in")); $$(".process__step", main).forEach((n) => n.classList.add("on")); }
  add(() => {
    if (!reduce) {
      const heroDelay = first ? (html.classList.contains("pl-long") ? 1.55 : 0.5) : 0.35;
      $$("[data-split]", main).forEach((el) => {
        const chars = $$(".sc", el);
        const inHero = !!el.closest(".phero, .hero-copy");
        gsap.fromTo(chars, { yPercent: 115, rotate: 8, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 1.05, ease: "expo.out", stagger: Math.min(0.025, 0.7 / chars.length), delay: inHero ? heroDelay : 0, scrollTrigger: inHero ? undefined : { trigger: el, start: "top 88%", once: true } });
      });
      ScrollTrigger.batch($$(".rv", main), { start: "top 90%", once: true, onEnter: (b) => gsap.fromTo(b, { y: 46, opacity: 0, filter: "blur(6px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 1.1, ease: "expo.out", stagger: 0.08, onComplete: () => b.forEach((n) => { n.classList.add("in"); n.style.filter = ""; }) }) });
      $$(".hero-fade", main).forEach((el, i) => gsap.fromTo(el, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "expo.out", delay: (first ? (html.classList.contains("pl-long") ? 1.9 : 0.8) : 0.6) + i * 0.08 }));
      // parallax
      $$("[data-parallax]", main).forEach((el) => gsap.to(el, { yPercent: Number(el.dataset.parallax) || -12, ease: "none", scrollTrigger: { trigger: el.closest("section") || el, start: "top bottom", end: "bottom top", scrub: true } }));
      // process line
      const proc = $(".process", main);
      if (proc) { const steps = $$(".process__step", proc); ScrollTrigger.create({ trigger: proc, start: "top 75%", end: "bottom 55%", scrub: true, onUpdate: (s) => { proc.style.setProperty("--p", s.progress.toFixed(3)); steps.forEach((st, i) => st.classList.toggle("on", s.progress >= i / steps.length - 0.02)); } }); }
      // marquees with velocity skew
      $$("[data-marquee]", main).forEach((m) => {
        const track = $(".mq__track", m); if (!track) return;
        const rev = m.dataset.marquee === "rev";
        const tl = gsap.fromTo(track, { xPercent: rev ? -50 : 0 }, { xPercent: rev ? 0 : -50, ease: "none", duration: Number(m.dataset.speed) || 28, repeat: -1 });
        const skew = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3" });
        ScrollTrigger.create({ trigger: m, start: "top bottom", end: "bottom top", onUpdate: (s) => { const v = gsap.utils.clamp(-12, 12, s.getVelocity() / -300); skew(v); tl.timeScale(1 + Math.min(4, Math.abs(v) / 2)); } , onLeave: () => tl.pause(), onEnterBack: () => tl.play(), onEnter: () => tl.play(), onLeaveBack: () => tl.pause() });
      });
      // horizontal pinned sections (desktop only; swipe carousel below 900px). matchMedia re-builds on resize/orientation.
      const mm = gsap.matchMedia();
      mm.add("(min-width: 900px)", () => {
        const made = [];
        $$("[data-hscroll]", main).forEach((sec) => {
          const track = $(".hs__track", sec); if (!track) return;
          sec.classList.add("hs--pinned");
          const dist = () => Math.max(0, track.scrollWidth - innerWidth + 48);
          const tw = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: sec, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1, onUpdate: (s) => { sec.style.setProperty("--hp", s.progress.toFixed(3)); fx.tick(); } } });
          $$(".hs__panel", track).forEach((p) => { const inner = $(".hs__media", p); if (inner) gsap.fromTo(inner, { xPercent: 12 }, { xPercent: -12, ease: "none", scrollTrigger: { trigger: p, containerAnimation: tw, start: "left right", end: "right left", scrub: true } }); });
          sec._hs = tw; made.push(sec);
        });
        return () => made.forEach((sec) => { sec.classList.remove("hs--pinned"); sec._hs = null; sec.style.removeProperty("--hp"); const t = $(".hs__track", sec); t && (t.style.transform = ""); });
      });
      mm.add("(max-width: 899px)", () => { $$("[data-hscroll] .hs__track", main).forEach((t) => (t.scrollLeft = 0)); $$("[data-hscroll]", main).forEach((sec) => { const t = $(".hs__track", sec); const f = () => { const m = Math.max(1, t.scrollWidth - t.clientWidth); sec.style.setProperty("--hp", (t.scrollLeft / m).toFixed(3)); }; t.addEventListener("scroll", f, { passive: true }); f(); }); });
      scenes.push({ destroy: () => mm.revert() });
      // magnetic buttons
      if (fine) $$(".btn--mag, .ctas .btn", main).forEach((b) => {
        const xt = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3" }), yt = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3" });
        b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); xt((e.clientX - r.left - r.width / 2) * 0.22); yt((e.clientY - r.top - r.height / 2) * 0.3); });
        b.addEventListener("pointerleave", () => { xt(0); yt(0); });
      });
      // tilt cards
      if (fine) $$("[data-tilt]", main).forEach((c) => {
        c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5; gsap.to(c, { rotateY: px * 8, rotateX: -py * 8, duration: 0.6, ease: "power3", transformPerspective: 900 }); c.style.setProperty("--mx", (px + 0.5) * 100 + "%"); c.style.setProperty("--my", (py + 0.5) * 100 + "%"); });
        c.addEventListener("pointerleave", () => gsap.to(c, { rotateY: 0, rotateX: 0, duration: 0.8, ease: "expo.out" }));
      });
    }
  });
  if (webgl && !reduce) fx.scan(main, { lite });
  mountTeardown(main); mountShowcase(main); mountPicker(main);
  // equipment prefill from showcase links
  const eq = q().get("equip"); const ta = $('form[data-form="rental"] [name=equipment]', main);
  if (eq && ta && !ta.value) ta.value = eq.slice(0, 200);
  // anchor-nav inside horizontal rails
  $$(".anchor-nav a[href^='#']", main).forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); goHash(a.getAttribute("href")); }));
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

function unmountPage() {
  scenes.splice(0).forEach((s) => { try { s.destroy(); } catch (_) {} });
  ctx && ctx.revert(); ctx = null;
  ScrollTrigger.getAll().forEach((t) => t.kill());
  fx.clear();
}

function goHash(hash) {
  let el; try { el = $(hash); } catch (_) { el = null; } if (!el) return;
  const sec = el.closest("[data-hscroll]");
  if (sec && sec._hs && sec._hs.scrollTrigger) {
    const st = sec._hs.scrollTrigger; const track = $(".hs__track", sec);
    const max = Math.max(1, track.scrollWidth - innerWidth + 48); const pr = Math.min(1, Math.max(0, (el.offsetLeft - 48) / max));
    const y = st.start + (st.end - st.start) * pr; lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo0(y); return;
  }
  if (sec && !sec._hs) { const track = $(".hs__track", sec); if (track) track.scrollTo({ left: Math.max(0, el.offsetLeft - 16), behavior: reduce ? "auto" : "smooth" }); scrollTo(sec, { offset: -70 }); return; }
  scrollTo(el);
}

/* ---------------- 3D teardown ---------------- */
function mountTeardown(main) {
  const sec = $("[data-teardown]", main); if (!sec) return;
  const caps = $$(".td-cap", sec);
  const setCaps = (p) => { const i = p < 0.1 ? 0 : p < 0.5 ? 1 : p < 0.9 ? 2 : 3; caps.forEach((c, k) => c.classList.toggle("on", k === i)); sec.dataset.ch = i; const bar = $(".td-hud__bar i", sec); bar && (bar.style.transform = `scaleX(${p.toFixed(3)})`); const ct = $(".td-hud__n", sec); ct && (ct.textContent = String(Math.round(p * 100)).padStart(3, "0")); };
  let api = null, prog = 0;
  ctx.add(() => {
    ScrollTrigger.create({ trigger: sec, start: "top top", end: "bottom bottom", scrub: true, onUpdate: (s) => { prog = s.progress; setCaps(prog); api && api.setProgress(prog); const hc = $(".hero-copy", sec); if (hc && !reduce) { const k = Math.min(1, prog / 0.1); hc.style.opacity = String(1 - k); hc.style.transform = `translate3d(0,${-k * 60}px,0)`; hc.style.visibility = k >= 1 ? "hidden" : ""; } } });
  });
  setCaps(0);
  if (!webgl || reduce) return;
  let started = false;
  const go = () => {
    if (started) return; started = true;
    import(`./teardown.js`).then((m) => {
      if (!document.contains(sec)) return;
      api = m.mount($(".td-stage", sec), { lite }); scenes.push(api); api.setProgress(prog);
      requestAnimationFrame(() => sec.classList.add("td-on"));
    }).catch(() => {});
  };
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 150));
  if (!lite) idle(go, { timeout: 1200 });
  else { const evs = ["scroll", "touchstart", "pointerdown"]; const once = () => { evs.forEach((e) => removeEventListener(e, once)); go(); }; evs.forEach((e) => addEventListener(e, once, { passive: true })); setTimeout(() => idle(go, { timeout: 1500 }), 2500); }
}

/* ---------------- 3D equipment showcase ---------------- */
function mountShowcase(main) {
  const sec = $("[data-showcase]", main); if (!sec) return;
  const items = JSON.parse(sec.dataset.items || "[]");
  const name = $(".sc-name", sec), idxEl = $(".sc-idx", sec), link = $(".sc-enquire", sec);
  let api = null;
  const show = (i) => {
    const it = items[i]; if (!it) return;
    if (name) { name.textContent = it[1]; if (!reduce) gsap.fromTo(name, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: "expo.out" }); }
    if (idxEl) idxEl.textContent = `${String(i + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
    if (link) { link.dataset.equip = it[2]; link.href = `/it-equipment-rentals?equip=${encodeURIComponent(it[2])}#enquiry`; }
    $$(".sc-dots button", sec).forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  };
  let cur = 0; const go = (i) => { cur = (i + items.length) % items.length; api ? api.go(cur) : show(cur); };
  $(".sc-prev", sec) && $(".sc-prev", sec).addEventListener("click", () => go(cur - 1));
  $(".sc-next", sec) && $(".sc-next", sec).addEventListener("click", () => go(cur + 1));
  $$(".sc-dots button", sec).forEach((b, k) => b.addEventListener("click", () => go(k)));
  link && link.addEventListener("click", (e) => {
    const ta = $('form[data-form="rental"] [name=equipment]');
    if (ta) { e.preventDefault(); ta.value = link.dataset.equip; ta.dispatchEvent(new Event("input", { bubbles: true })); goHash("#enquiry"); setTimeout(() => ta.focus({ preventScroll: true }), 900); }
  });
  show(0);
  if (!webgl || reduce) return;
  const io = new IntersectionObserver((e) => {
    if (!e[0].isIntersecting) return; io.disconnect();
    import(`./showcase.js`).then((m) => {
      if (!document.contains(sec)) return;
      api = m.mount($(".sc-stage", sec), { lite, onChange: (i) => { cur = i; show(i); } }); scenes.push(api);
      $(".sc-stage canvas", sec).classList.add("grab"); sec.classList.add("sc-on");
    }).catch(() => {});
  }, { rootMargin: "300px" });
  io.observe(sec); scenes.push({ destroy: () => io.disconnect() });
}

/* ---------------- device picker → booking form ---------------- */
function flyGhost(from, to, done) {
  if (reduce || !from || !to) { done && done(); return; }
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const g = from.cloneNode(true); g.classList.add("ghost"); g.removeAttribute("id");
  Object.assign(g.style, { position: "fixed", left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", margin: 0, zIndex: 120, pointerEvents: "none" });
  document.body.appendChild(g);
  gsap.timeline({ onComplete: () => { g.remove(); done && done(); } })
    .to(g, { scale: 1.08, duration: 0.18, ease: "power2.out" })
    .to(g, { left: b.left, top: b.top, width: b.width, height: b.height, scale: 1, duration: 0.75, ease: "expo.inOut", borderRadius: 18 })
    .to(g, { opacity: 0, duration: 0.25 }, "-=0.1");
}
function mountPicker(main) {
  const pk = $("[data-picker]", main); if (!pk) return;
  const form = $('form[data-form="repair"]', main);
  const apply = (btn) => {
    if (!form) return;
    const brand = $("[name=brand]", form), model = $("[name=model]", form);
    const b = Array.from(brand.options).find((o) => o.value === btn.dataset.brand); if (b) { brand.value = b.value; brand.dispatchEvent(new Event("change", { bubbles: true })); }
    model.value = btn.dataset.model || ""; 
    $$("[data-pick]", pk).forEach((x) => x.setAttribute("aria-pressed", String(x === btn)));
    const chip = $(".picked", main); if (chip) { chip.hidden = false; $(".picked__ico", chip).innerHTML = $(".pick__ico", btn).innerHTML; $(".picked__name", chip).textContent = btn.dataset.label; }
  };
  $$("[data-pick]", pk).forEach((btn) => btn.addEventListener("click", () => {
    gaEvent("device_pick", { device: btn.dataset.label });
    if (!form) { // home: fly then SPA-navigate to booking
      const p = new URLSearchParams({ brand: btn.dataset.brand, model: btn.dataset.model || "", pick: btn.dataset.id });
      const ico = $(".pick__ico", btn);
      const target = { getBoundingClientRect: () => ({ left: innerWidth / 2 - 60, top: innerHeight / 2 - 60, width: 120, height: 120 }) };
      flyGhost(ico, target, () => navigate(new URL(`/book-repair?${p}`, location.origin), true));
      return;
    }
    apply(btn);
    const chip = $(".picked", main);
    flyGhost($(".pick__ico", btn), chip ? $(".picked__ico", chip) : null, () => { if (chip && !reduce) gsap.fromTo(chip, { scale: 0.92 }, { scale: 1, duration: 0.6, ease: "elastic.out(1,0.5)" }); });
    const card = $(".form-card", main); card && setTimeout(() => scrollTo(card, { duration: 1.1 }), reduce ? 0 : 120);
    setTimeout(() => { const t = $("[name=problemType]", form); t && t.focus({ preventScroll: true }); }, reduce ? 50 : 1100);
  }));
  const id = q().get("pick"); if (id && form) { const btn = $(`[data-pick][data-id="${CSS.escape(id)}"]`, pk); if (btn) { apply(btn); } }
}

/* ---------------- router + transitions ---------------- */
const pt = $(".pt");
let busy = false, pending = null;
const isSpa = (url) => url.origin === location.origin && !/^\/(admin|api)(\/|$|\.)/.test(url.pathname) && !/\.(\w{2,5})$/.test(url.pathname.replace(/\.html$/, ""));
async function wipe(dir, label) {
  if (!pt || reduce) return;
  if (dir === "in") {
    pt.hidden = false; const l = $(".pt__label", pt); if (l) l.textContent = label || "";
    pt.classList.remove("out"); void pt.offsetWidth;
    await gsap.timeline().set(pt, { "--a": 0 }).fromTo($$(".pt__layer", pt), { clipPath: "polygon(0 100%,100% 100%,100% 100%,0 100%)" }, { clipPath: "polygon(0 0%,100% -12%,100% 100%,0 100%)", duration: 0.62, ease: "expo.inOut", stagger: 0.08 })
      .fromTo($$(".pt__brand .sc, .pt__label", pt), { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: "expo.out", stagger: 0.015 }, "-=0.3")
      .to(".pt__brand", { "--rgb": 1, duration: 0.25, yoyo: true, repeat: 1 }, "<");
  } else {
    await gsap.timeline().to($$(".pt__brand .sc, .pt__label", pt), { yPercent: -110, opacity: 0, duration: 0.35, ease: "power3.in", stagger: 0.008 })
      .to($$(".pt__layer", pt).reverse(), { clipPath: "polygon(0 0,100% 0,100% 0%,0 12%)", duration: 0.7, ease: "expo.inOut", stagger: 0.07 }, "-=0.1");
    pt.hidden = true; $$(".pt__layer", pt).forEach((l) => (l.style.clipPath = ""));
  }
}
function syncHead(doc) {
  document.title = doc.title;
  const sel = ['meta[name="description"]', 'link[rel="canonical"]', 'meta[name="robots"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[property="og:url"]', 'meta[name="twitter:title"]', 'meta[name="twitter:description"]', 'script[type="application/ld+json"]'];
  sel.forEach((s) => { const a = $(s), b = doc.querySelector(s); if (a && b) a.replaceWith(b.cloneNode(true)); });
  const n1 = doc.querySelector("#hdr .nav"), n2 = doc.querySelector("#mnav ul"); if (n1 && $("#hdr .nav")) $("#hdr .nav").innerHTML = n1.innerHTML;
  if (n2 && $("#mnav ul")) $("#mnav ul").innerHTML = n2.innerHTML;
  $$(".nav__drop > button").forEach((b) => b.addEventListener("click", () => { const d = b.parentElement; const o = !d.classList.contains("is-open"); d.classList.toggle("is-open", o); b.setAttribute("aria-expanded", String(o)); }));
}
async function navigate(url, push) {
  if (busy) { pending = [url, push]; return; } busy = true;
  closeDrops(); if (mnav && mnav.classList.contains("is-open")) openMenu(false);
  const label = (Array.from(document.querySelectorAll(`a[href="${url.pathname}"]`)).map((a) => a.textContent.trim()).find((t) => t && t.length < 40)) || "";
  const req = fetch(url.pathname + url.search, { credentials: "same-origin" }).then((r) => (r.ok || r.status === 404 ? r.text() : Promise.reject(r.status)));
  try {
    await wipe("in", label);
    const text = await req;
    const doc = new DOMParser().parseFromString(text, "text/html");
    const next = doc.querySelector("main#main");
    if (!next) throw new Error("no main");
    unmountPage();
    if (push) history.pushState({ spa: 1 }, "", url.href);
    const cur = $("main#main"); const imported = document.importNode(next, true);
    cur.replaceWith(imported);
    syncHead(doc);
    lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo0(0); window.scrollTo(0, 0);
    html.dataset.page = imported.dataset.page || ""; imported.dataset.path = url.pathname + url.search;
    mountPage(imported, false);
    cursor.reset();
    gaEvent("page_view", { page_location: location.href, page_path: location.pathname, page_title: document.title });
    await wipe("out");
    if (url.hash) setTimeout(() => goHash(url.hash), 60);
    imported.focus({ preventScroll: true });
  } catch (e) { location.href = url.href; return; }
  finally { busy = false; if (pending) { const [u, pu] = pending; pending = null; navigate(u, pu); } }
}
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest("a[href]"); if (!a) return;
  if ((a.target && a.target !== "_self") || a.hasAttribute("download") || a.hasAttribute("data-no-spa")) return;
  const href = a.getAttribute("href"); if (!href || /^(tel:|mailto:|https?:\/\/wa\.me)/.test(href)) return;
  const url = new URL(a.href, location.href);
  if (!isSpa(url)) return;
  if (url.pathname === location.pathname && url.search === location.search) {
    if (url.hash) { e.preventDefault(); history.pushState({ spa: 1 }, "", url.href); goHash(url.hash); }
    else if (href.startsWith("#")) return;
    else { e.preventDefault(); scrollTo(0); }
    return;
  }
  e.preventDefault(); navigate(url, true);
});
addEventListener("popstate", () => { const u = new URL(location.href); if ($("main#main") && $("main#main").dataset.path === u.pathname + u.search) { if (u.hash) goHash(u.hash); return; } navigate(u, false); });
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

/* ---------------- preloader ---------------- */
async function preload() {
  const pl = $(".pl"); if (!pl) return;
  if (reduce) { pl.remove(); return; }
  const longIntro = !sessionStorage.getItem("mrh_pl");
  try { sessionStorage.setItem("mrh_pl", "1"); } catch (_) {}
  html.classList.add(longIntro ? "pl-long" : "pl-short");
  const n = $(".pl__n", pl), bar = $(".pl__bar i", pl);
  const obj = { v: 0 };
  const tl = gsap.timeline();
  if (longIntro) {
    tl.fromTo($$(".pl__word .sc", pl), { yPercent: 120 }, { yPercent: 0, duration: 0.7, ease: "expo.out", stagger: 0.03 })
      .to(obj, { v: 100, duration: 0.9, ease: "power2.inOut", onUpdate: () => { n.textContent = String(Math.round(obj.v)).padStart(3, "0"); bar.style.transform = `scaleX(${obj.v / 100})`; } }, 0.1)
      .to($$(".pl__word .sc", pl), { yPercent: -120, duration: 0.45, ease: "power3.in", stagger: 0.012 }, ">-0.05")
      .to(pl, { clipPath: "inset(0 0 100% 0)", duration: 0.75, ease: "expo.inOut" }, "-=0.2");
  } else tl.to(pl, { clipPath: "inset(0 0 100% 0)", duration: 0.55, ease: "expo.inOut", delay: 0.05 });
  await tl; pl.remove();
}

/* ---------------- boot ---------------- */
$$(".pl__word").forEach(split);
$$(".pt__brand").forEach(split);
const main0 = $("main#main");
if (main0) { main0.dataset.path = location.pathname + location.search; mountPage(main0, true); }
preload();
if (location.hash) setTimeout(() => goHash(location.hash), 600);
document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener("load", () => ScrollTrigger.refresh());
window.__mrh = { navigate: (p) => navigate(new URL(p, location.origin), true), spa: true };
