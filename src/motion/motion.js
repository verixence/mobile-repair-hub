// Mobile Repair Hub — scroll & micro-interaction layer (GSAP + ScrollTrigger, Lenis on desktop only).
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const desktop = matchMedia("(min-width: 900px) and (pointer: fine)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

export function start() {
  document.documentElement.classList.add("motion");
  let lenis = null;
  if (desktop) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true, wheelMultiplier: 0.95 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => { const id = a.getAttribute("href"); if (id.length > 1 && document.querySelector(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -80 }); } }));
    window.__mrhLenis = lenis;
  }

  /* hero: pin + assemble progress (desktop) / scrub progress (mobile) */
  const hero = document.querySelector(".hero3d");
  if (hero) {
    const stage = hero.querySelector(".h3d-stage");
    if (desktop) {
      ScrollTrigger.create({ trigger: hero, start: "top top", end: "+=85%", pin: true, pinSpacing: true, scrub: true, onUpdate: (s) => { window.__mrhHeroP = s.progress; } });
      gsap.to(hero.querySelector(".hero3d__copy"), { yPercent: -6, opacity: 0.9, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "+=85%", scrub: true } });
    } else if (stage) {
      ScrollTrigger.create({ trigger: stage, start: "top 95%", end: "bottom 25%", scrub: true, onUpdate: (s) => { window.__mrhHeroP = s.progress; } });
    }
    gsap.from(hero.querySelectorAll(".hero3d__copy > *"), { y: 26, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.07, delay: 0.05, clearProps: "transform,opacity" });
  }

  /* split headings into words */
  $$(".sec__head h2, .split-h").forEach((h) => {
    if (h.dataset.split) return; h.dataset.split = "1";
    const walk = (node) => { [...node.childNodes].forEach((n) => { if (n.nodeType === 3) { const frag = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach((w) => { if (!w) return; if (/^\s+$/.test(w)) frag.appendChild(document.createTextNode(w)); else { const o = document.createElement("span"); o.className = "w"; const i = document.createElement("span"); i.textContent = w; o.appendChild(i); frag.appendChild(o); } }); n.replaceWith(frag); } else if (n.nodeType === 1) walk(n); }); };
    walk(h);
    gsap.from(h.querySelectorAll(".w > span"), { yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.04, scrollTrigger: { trigger: h, start: "top 88%" } });
  });

  /* generic reveals handled by GSAP (remove CSS transition class) */
  const groups = new Map();
  $$(".rv").forEach((el) => { const parent = el.parentElement; if (!groups.has(parent)) groups.set(parent, []); groups.get(parent).push(el); });
  groups.forEach((els, parent) => {
    els.forEach((el) => { el.classList.remove("rv"); });
    gsap.fromTo(els, { y: 40, opacity: 0, rotateX: desktop ? 8 : 0, transformPerspective: 900 }, { y: 0, opacity: 1, rotateX: 0, duration: 1, ease: "power3.out", stagger: 0.08, clearProps: "transform", scrollTrigger: { trigger: parent, start: "top 86%" } });
  });

  /* parallax depth on card grids */
  if (desktop) {
    $$(".grid.g3, .grid.g4, .devgrid").forEach((g) => {
      const kids = [...g.children]; const cols = g.classList.contains("devgrid") ? 4 : g.classList.contains("g4") ? 4 : 3;
      kids.forEach((k, i) => { const depth = [0, 34, 14, 48][i % cols] || 0; if (!depth) return; gsap.fromTo(k, { y: depth }, { y: -depth * 0.4, ease: "none", scrollTrigger: { trigger: g, start: "top bottom", end: "bottom top", scrub: true } }); });
    });
    $$("[data-parallax]").forEach((el) => gsap.to(el, { yPercent: Number(el.dataset.parallax) || -15, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } }));
  }

  /* apple band: glow orbs + device cards flip in */
  const apple = document.querySelector(".apple");
  if (apple) {
    gsap.fromTo(apple.querySelectorAll(".orb"), { yPercent: 30 }, { yPercent: -30, ease: "none", scrollTrigger: { trigger: apple, start: "top bottom", end: "bottom top", scrub: true } });
    gsap.from(apple.querySelectorAll(".devcard svg"), { scale: 0.6, rotate: -12, opacity: 0, duration: 0.9, ease: "back.out(1.8)", stagger: 0.06, scrollTrigger: { trigger: apple.querySelector(".devgrid"), start: "top 80%" } });
  }

  /* process steps: draw line + light steps */
  $$(".process").forEach((p) => {
    const line = p.querySelector(".process__line i"); const steps = p.querySelectorAll(".process__step");
    if (line) gsap.fromTo(line, { "--p": 0 }, { "--p": 1, ease: "none", scrollTrigger: { trigger: p, start: "top 75%", end: "bottom 55%", scrub: desktop ? 0.6 : true } });
    ScrollTrigger.create({ trigger: p, start: "top 75%", end: "bottom 55%", onUpdate: (st) => { const n = Math.ceil(st.progress * steps.length); steps.forEach((s, i) => s.classList.toggle("on", i < n)); } });
  });

  /* rentals: slide from sides */
  $$(".rent-card").forEach((c, i) => gsap.from(c, { x: (i % 2 ? 1 : -1) * (desktop ? 60 : 20), duration: 1, ease: "power3.out", scrollTrigger: { trigger: c, start: "top 90%" } }));

  /* tilt + glare cards, magnetic CTAs */
  if (finePointer) {
    $$(".card, .devcard, .prod, .tilt").forEach((c) => {
      c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty("--mx", `${x * 100}%`); c.style.setProperty("--my", `${y * 100}%`); gsap.to(c, { rotateY: (x - 0.5) * 8, rotateX: (0.5 - y) * 8, transformPerspective: 800, duration: 0.4, ease: "power2.out" }); });
      c.addEventListener("pointerleave", () => gsap.to(c, { rotateY: 0, rotateX: 0, duration: 0.6, ease: "power3.out" }));
    });
    $$(".btn").forEach((b) => {
      b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.18, y: (e.clientY - r.top - r.height / 2) * 0.25, duration: 0.3, ease: "power2.out" }); });
      b.addEventListener("pointerleave", () => gsap.to(b, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1,0.5)" }));
    });
  }

  /* inner page hero glow follows scroll */
  $$(".phero .phero__orb").forEach((o) => gsap.to(o, { yPercent: 40, ease: "none", scrollTrigger: { trigger: o.closest(".phero"), start: "top top", end: "bottom top", scrub: true } }));

  window.addEventListener("load", () => ScrollTrigger.refresh());
  return { lenis };
}
