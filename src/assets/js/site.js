(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const WA_NUM = "919652981462";
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const ICON_WA = $(".wa-fab svg") ? $(".wa-fab svg").outerHTML : "";
  const gaEvent = (name, params) => { try { if (typeof window.gtag === "function") window.gtag("event", name, params || {}); } catch (_) {} };

  $$("[data-year]").forEach((n) => (n.textContent = new Date().getFullYear()));

  /* header + menu */
  const hdr = $("#hdr");
  const onScroll = () => hdr && hdr.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const mnav = $("#mnav"), burger = $(".burger");
  const openMenu = (open) => {
    if (!mnav) return;
    if (open) { mnav.hidden = false; requestAnimationFrame(() => mnav.classList.add("is-open")); }
    else { mnav.classList.remove("is-open"); setTimeout(() => { if (!mnav.classList.contains("is-open")) mnav.hidden = true; }, 260); }
    document.body.classList.toggle("menu-open", open);
    burger && burger.setAttribute("aria-expanded", String(open));
    if (open) { const c = $(".mnav__close"); c && c.focus(); } else burger && burger.focus();
  };
  burger && burger.addEventListener("click", () => openMenu(true));
  $(".mnav__close") && $(".mnav__close").addEventListener("click", () => openMenu(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && mnav && mnav.classList.contains("is-open")) openMenu(false); });
  $$(".nav__drop > button").forEach((b) => b.addEventListener("click", () => { const d = b.parentElement; const o = !d.classList.contains("is-open"); d.classList.toggle("is-open", o); b.setAttribute("aria-expanded", String(o)); }));
  document.addEventListener("click", (e) => { $$(".nav__drop.is-open").forEach((d) => { if (!d.contains(e.target)) { d.classList.remove("is-open"); $("button", d).setAttribute("aria-expanded", "false"); } }); });

  /* motion + 3D (progressive enhancement) */
  const V = document.documentElement.dataset.v || "1";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rv = $$(".rv");
  const plainReveal = () => {
    if ("IntersectionObserver" in window && !reduce) {
      const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
      $$(".rv").forEach((n) => io.observe(n));
    } else $$(".rv").forEach((n) => n.classList.add("in"));
    $$(".process__step").forEach((n) => n.classList.add("on"));
    $$(".process__line i").forEach((n) => n.style.setProperty("--p", 1));
  };
  if (reduce) { document.documentElement.classList.add("no-motion"); plainReveal(); }
  else {
    const safety = setTimeout(() => $$(".rv").forEach((n) => n.classList.add("in")), 2500);
    import(`/assets/js/motion.js?v=${V}`).then((m) => { m.start(); clearTimeout(safety); }).catch(() => { clearTimeout(safety); plainReveal(); });
  }

  const stage = $(".h3d-stage");
  if (stage && !reduce) {
    const conn = navigator.connection || {};
    const coarse = matchMedia("(pointer: coarse)").matches;
    const wide = matchMedia("(min-width: 900px)").matches;
    const webgl = (() => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (_) { return false; } })();
    const lite = coarse || !wide || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    if (webgl && !conn.saveData) {
      let started = false;
      const go = () => {
        if (started) return; started = true;
        ["scroll", "touchstart", "pointerdown", "keydown"].forEach((ev) => window.removeEventListener(ev, go));
        import(`/assets/js/hero3d.js?v=${V}`).then((m) => {
          const api = m.init($(".h3d-canvas", stage), { lite, labels: wide ? $(".h3d-labels", stage) : null, offsetRight: wide, onLost: () => stage.classList.remove("h3d-on") });
          if (api) requestAnimationFrame(() => stage.classList.add("h3d-on"));
        }).catch(() => {});
      };
      const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
      const kick = () => { if (wide && !coarse) idle(go, { timeout: 1500 }); else { ["scroll", "touchstart", "pointerdown", "keydown"].forEach((ev) => window.addEventListener(ev, go, { passive: true, once: true })); setTimeout(() => idle(go, { timeout: 2000 }), 3500); } };
      if (document.readyState === "complete") kick(); else window.addEventListener("load", kick, { once: true });
    }
  }

  $$("[data-wa]").forEach((a) => a.addEventListener("click", () => gaEvent("whatsapp_click", { location: location.pathname })));

  /* helpers */
  const mobileOk = (v) => /^[6-9]\d{9}$/.test(String(v || "").replace(/\D/g, "").slice(-10)) && String(v || "").replace(/\D/g, "").length >= 10;
  async function api(path, body) {
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
    let data = {}; try { data = await r.json(); } catch (_) {}
    if (!r.ok) throw new Error(data.error || "Something went wrong. Please try again or WhatsApp us.");
    return data;
  }
  const waLink = (lines) => `https://wa.me/${WA_NUM}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;

  /* photo handling: resize on device before upload */
  async function shrink(file) {
    const max = 1600;
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      let q = 0.82, data = c.toDataURL("image/jpeg", q);
      while (data.length > 1.4e6 && q > 0.45) { q -= 0.12; data = c.toDataURL("image/jpeg", q); }
      return { name: file.name.slice(0, 100), data };
    } finally { URL.revokeObjectURL(url); }
  }
  function photoField(form) {
    const drop = $("[data-drop]", form); if (!drop) return null;
    const input = $("input[type=file]", drop), thumbs = $("[data-thumbs]", form);
    const photos = [];
    const render = () => {
      thumbs.innerHTML = photos.map((p, i) => `<figure><img src="${p.data}" alt="Photo ${i + 1}"><button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6 6 18"/></svg></button></figure>`).join("");
    };
    const add = async (files) => {
      const msg = $(".form__msg", form);
      for (const f of Array.from(files || [])) {
        if (photos.length >= 4) { msg.textContent = "You can add up to 4 photos."; break; }
        if (!/^image\//.test(f.type) && !/\.(heic|heif|jpe?g|png|webp)$/i.test(f.name)) continue;
        try { photos.push(await shrink(f)); } catch (_) { msg.textContent = `Couldn't read ${f.name}. Try a JPEG or PNG.`; }
      }
      render(); input.value = "";
    };
    input.addEventListener("change", () => add(input.files));
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("is-over"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("is-over")));
    drop.addEventListener("drop", (e) => { e.preventDefault(); add(e.dataTransfer.files); });
    thumbs.addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (b) { photos.splice(+b.dataset.rm, 1); render(); } });
    return photos;
  }

  /* prefill from query */
  const q = new URLSearchParams(location.search);
  const rf = $('form[data-form="repair"]');
  if (rf) {
    const models = { Apple: ["iPhone", "MacBook Air", "MacBook Pro", "iPad", "iMac", "Apple Watch", "AirPods"], Samsung: ["Galaxy S series", "Galaxy A series", "Galaxy M series", "Galaxy Z Fold", "Galaxy Z Flip", "Galaxy Tab"], "Google Pixel": ["Pixel"], OnePlus: ["OnePlus", "OnePlus Nord"] };
    const brand = $("[name=brand]", rf), dl = $("#r-models");
    const fill = () => { dl.innerHTML = (models[brand.value] || []).map((m) => `<option value="${esc(m)}">`).join(""); };
    if (q.get("brand")) { const b = Array.from(brand.options).find((o) => o.value === q.get("brand")); if (b) brand.value = b.value; }
    if (q.get("model")) $("[name=model]", rf).value = q.get("model").slice(0, 120);
    if (q.get("problem")) { const p = Array.from($("[name=problemType]", rf).options).find((o) => o.value === q.get("problem")); if (p) $("[name=problemType]", rf).value = p.value; }
    if (q.get("rental") === "1") $("[name=rentalPhone]", rf).checked = true;
    brand.addEventListener("change", fill); fill();
    const d = $("[name=preferredDate]", rf); if (d) d.min = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  }

  /* generic forms */
  const LABEL = { repair: "Repair booking", rental: "Equipment rental enquiry", corporate: "Corporate requirement", sales: "Accessories enquiry", feedback: "Feedback" };
  $$("form[data-form]").forEach((form) => {
    const kind = form.dataset.form;
    const photos = kind === "repair" ? photoField(form) : null;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = $(".form__msg", form), btn = $("button[type=submit]", form);
      msg.className = "form__msg"; msg.textContent = "";
      const fd = new FormData(form);
      const body = {};
      for (const [k, v] of fd.entries()) { if (k === "photos") continue; if (k === "requirements") (body[k] = body[k] || []).push(v); else body[k] = typeof v === "string" ? v.trim() : v; }
      $$("input[type=checkbox]", form).forEach((c) => { if (c.name !== "requirements") body[c.name] = c.checked; });
      let bad = $$("[required]", form).find((el) => !String(el.value || "").trim());
      if (!bad && body.mobile !== undefined && (form.querySelector("[name=mobile][required]") || body.mobile) && !mobileOk(body.mobile)) bad = $("[name=mobile]", form);
      if (!bad && body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.email)) bad = $("[name=email]", form);
      if (bad) {
        msg.classList.add("err");
        const lab = form.querySelector(`label[for="${bad.id}"]`);
        msg.textContent = bad.name === "mobile" ? "Please enter a valid 10-digit mobile number." : bad.name === "email" ? "Please check the email address." : `Please fill in: ${lab ? lab.textContent.replace("(optional)", "").trim() : bad.name}.`;
        bad.focus(); return;
      }
      if (kind === "sales") {
        body.items = cart.items.map((x) => ({ name: x.name, qty: x.qty }));
        if (!body.items.length) { if (!body.notes) { msg.classList.add("err"); msg.textContent = "Add at least one product, or describe what you need."; return; } body.items = body.notes; }
      }
      if (photos) body.photos = photos.slice();
      btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = photos && photos.length ? "Uploading photos…" : "Sending…";
      try {
        const res = await api(`/api/submit/${kind}`, body);
        gaEvent("generate_lead", { form: kind });
        const lines = [`Hello Mobile Repair Hub, I've submitted a ${LABEL[kind].toLowerCase()} on your website.`, `Reference: ${res.ref}`];
        if (kind === "repair") lines.push(`Device: ${body.brand} ${body.model}`, `Problem: ${body.problemType}`, body.pickup ? "Pickup: Yes" : "", body.rentalPhone ? "Temporary rental phone: Yes" : "", body.location ? `Location: ${body.location}` : "");
        if (kind === "rental") lines.push(`Equipment: ${body.equipment}`, body.quantity ? `Quantity: ${body.quantity}` : "", body.startDate ? `From ${body.startDate}${body.endDate ? " to " + body.endDate : ""}` : "");
        if (kind === "corporate") lines.push(`Company: ${body.company}`, (body.requirements || []).length ? `Needs: ${body.requirements.join(", ")}` : "");
        if (kind === "sales" && Array.isArray(body.items)) lines.push(...body.items.map((x) => `• ${x.name} × ${x.qty}`));
        lines.push(`Name: ${body.name || body.orgName || body.contactPerson || ""}`);
        const card = form.closest(".form-card") || form.parentElement;
        const trackBtn = kind === "repair" ? `<a class="btn btn--ghost" href="/track-repair?ref=${encodeURIComponent(res.ref)}">Track this repair</a>` : "";
        form.outerHTML = `<div class="done" tabindex="-1" id="done-${kind}"><div class="done__ico">${ICON_CHECK}</div><h3 style="margin:0">${kind === "feedback" ? "Thank you for your feedback" : "Request received"}</h3><p style="margin:0">Your reference number:</p><span class="ref" data-ref>${esc(res.ref)}</span><p class="muted small" style="margin:0">${kind === "repair" ? "Save this reference. Use it with your mobile number to track your repair." : "Our team will get back to you shortly. Keep this reference for follow-ups."}</p><div class="ctas"><a class="btn btn--wa" href="${waLink(lines)}" target="_blank" rel="noopener">${ICON_WA}<span>Send on WhatsApp</span></a>${trackBtn}</div></div>`;
        const done = $(`#done-${kind}`, card); done && done.focus();
        if (kind === "sales") { cart.clear(); }
      } catch (err) {
        msg.classList.add("err"); msg.textContent = err.message; btn.disabled = false; btn.innerHTML = old;
      }
    });
  });

  /* tracking */
  const tf = $("#track-form");
  if (tf) {
    if (q.get("ref")) $("[name=ref]", tf).value = q.get("ref").slice(0, 40);
    const out = $("#track-res");
    tf.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = $(".form__msg", tf), btn = $("button[type=submit]", tf);
      const ref = $("[name=ref]", tf).value.trim(), mobile = $("[name=mobile]", tf).value.trim();
      msg.className = "form__msg"; msg.textContent = ""; out.hidden = true;
      if (!ref || !mobileOk(mobile)) { msg.classList.add("err"); msg.textContent = "Enter your reference and 10-digit mobile number."; return; }
      btn.disabled = true;
      try {
        const r = await api("/api/track", { ref, mobile });
        const cancelled = r.status === "cancelled";
        const steps = r.steps.map((s, i) => { const cls = cancelled ? "todo" : i < r.step ? "done" : i === r.step ? (r.status === "delivered" ? "done" : "now") : "todo"; return `<li class="${cls}"><i>${cls === "done" ? ICON_CHECK : ""}</i><span>${esc(s)}</span></li>`; }).join("");
        const fmt = (d) => { try { return new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " IST"; } catch (_) { return d; } };
        out.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><div><p class="muted small" style="margin:0">Reference ${esc(r.ref)}</p><h3 style="margin:4px 0 0">${esc(r.device || "Your device")}</h3></div><span class="status-pill" data-status>${esc(r.statusLabel)}</span></div>
          ${r.publicNote ? `<div class="note" style="margin-top:16px;background:var(--iris-soft);border-color:#d9d2ff;color:var(--iris-ink)"><span>${esc(r.publicNote)}</span></div>` : ""}
          <p class="small muted" style="margin:14px 0 0">${esc(r.problemType || "")}${r.estimatedReady ? ` · Estimated ready: ${esc(r.estimatedReady)}` : ""}${r.quoteAmount ? ` · Quotation: ₹${esc(r.quoteAmount)}` : ""}${r.rentalPhone ? " · Rental phone requested" : ""}${r.pickup ? " · Pickup requested" : ""}</p>
          ${cancelled ? '<p style="margin-top:14px"><b>This repair request was cancelled.</b> Contact us if this is unexpected.</p>' : `<ol class="timeline">${steps}</ol>`}
          <p class="small muted" style="margin:6px 0 0">Last updated ${esc(fmt(r.updatedAt))}</p>`;
        out.hidden = false;
      } catch (err) { msg.classList.add("err"); msg.textContent = err.message; }
      finally { btn.disabled = false; }
    });
  }

  /* accessories catalogue + enquiry cart */
  const cart = {
    key: "mrh_enquiry_v1",
    items: (() => { try { return JSON.parse(localStorage.getItem("mrh_enquiry_v1") || "[]"); } catch (_) { return []; } })(),
    save() { try { localStorage.setItem(this.key, JSON.stringify(this.items)); } catch (_) {} renderCart(); },
    add(it) { const x = this.items.find((i) => i.name === it.name); if (x) x.qty++; else this.items.push({ name: it.name, qty: 1 }); this.save(); },
    set(name, qty) { const x = this.items.find((i) => i.name === name); if (!x) return; x.qty = qty; if (qty < 1) this.items = this.items.filter((i) => i !== x); this.save(); },
    clear() { this.items = []; this.save(); },
  };
  const catEl = $("#catalog");
  function renderCart() {
    const list = $("#cart-list"); if (!list) return;
    const n = cart.items.reduce((a, i) => a + i.qty, 0);
    list.innerHTML = cart.items.map((i) => `<li><span>${esc(i.name)}</span><span class="qty"><button type="button" data-q="-1" data-n="${esc(i.name)}" aria-label="Decrease ${esc(i.name)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg></button><output>${i.qty}</output><button type="button" data-q="1" data-n="${esc(i.name)}" aria-label="Increase ${esc(i.name)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg></button></span></li>`).join("");
    $("#cart-empty").hidden = cart.items.length > 0;
    const tray = $("#tray"); if (tray) { tray.classList.toggle("is-on", n > 0); $("#tray-count").textContent = `${n} item${n === 1 ? "" : "s"}`; }
    $$(".prod[data-name]").forEach((p) => p.classList.toggle("in-cart", cart.items.some((i) => i.name === p.dataset.name)));
  }
  if (catEl) {
    let items = []; try { items = JSON.parse($("#cat-seed").textContent); } catch (_) {}
    let group = "", term = "";
    const ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12.5H6z"/><path d="M9 10.5V6.5a3 3 0 0 1 6 0v4"/></svg>';
    const draw = () => {
      const t = term.toLowerCase();
      const vis = items.filter((i) => (!group || i.group === group) && (!t || `${i.name} ${i.group} ${i.description || ""}`.toLowerCase().includes(t)));
      catEl.innerHTML = vis.map((i) => `<article class="prod" data-name="${esc(i.name)}"><span class="prod__ico">${ICO}</span><h3>${esc(i.name)}</h3><p>${esc(i.description || i.group)}</p><div class="prod__foot"><span class="prod__price">${i.price ? (/^\d/.test(i.price) ? "₹" : "") + esc(i.price) : "Contact for price"}${i.inStock === false ? " · Out of stock" : ""}</span><button class="btn btn--ghost" type="button" data-add="${esc(i.name)}">Add</button></div></article>`).join("");
      $("#cat-empty").hidden = vis.length > 0; renderCart();
    };
    fetch("/api/catalog").then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && Array.isArray(d.items) && d.items.length) { items = d.items; draw(); } }).catch(() => {});
    $("#cat-q").addEventListener("input", (e) => { term = e.target.value.trim(); draw(); });
    $$(".seg button").forEach((b) => b.addEventListener("click", () => { $$(".seg button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); group = b.dataset.g; draw(); }));
    catEl.addEventListener("click", (e) => { const b = e.target.closest("[data-add]"); if (b) { cart.add({ name: b.dataset.add }); b.textContent = "Added"; setTimeout(() => (b.textContent = "Add"), 900); gaEvent("add_to_enquiry", { item: b.dataset.add }); } });
    $("#cart-list").addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) { const it = cart.items.find((i) => i.name === b.dataset.n); if (it) cart.set(it.name, it.qty + Number(b.dataset.q)); } });
    draw();
  }
})();
