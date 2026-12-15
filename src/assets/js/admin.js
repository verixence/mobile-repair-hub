(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let schema = null, statuses = {}, cache = {}, current = "overview";

  async function api(path, opts = {}) {
    const r = await fetch(path, { credentials: "same-origin", headers: opts.body ? { "Content-Type": "application/json" } : {}, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
    let d = {}; try { d = await r.json(); } catch (_) {}
    if (r.status === 401 && !path.includes("/auth/")) { showLogin(); throw new Error("Session expired. Sign in again."); }
    if (!r.ok) throw Object.assign(new Error(d.error || `Request failed (${r.status})`), { status: r.status });
    return d;
  }
  const toast = (m) => { const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };
  const fmt = (iso) => { if (!iso) return ""; try { return new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }); } catch (_) { return iso; } };

  function showLogin() { $("#app").hidden = true; $("#login").hidden = false; setTimeout(() => $("#pin").focus(), 50); }
  async function boot() {
    const s = await api("/api/auth/session").catch(() => ({ authenticated: false }));
    if (!s.authenticated) return showLogin();
    let sc; try { sc = await api("/api/admin/schema"); } catch (e) { $("#login").hidden = true; $("#app").hidden = false; $("#view").innerHTML = '<p class="form__msg err" role="alert">Storage is temporarily unavailable. Your data is safe; please try again later.</p>'; return; }
    schema = sc.collections; statuses = Object.fromEntries(sc.repairStatuses);
    $("#login").hidden = true; $("#app").hidden = false;
    buildNav(); route();
  }
  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("#login-msg"); msg.textContent = "";
    const btn = $("button[type=submit]", e.target); btn.disabled = true;
    try { await api("/api/auth/login", { method: "POST", body: { pin: $("#pin").value } }); $("#pin").value = ""; await boot(); }
    catch (err) { msg.textContent = err.status >= 500 ? "Storage is temporarily unavailable. Your data is safe; please try again later." : err.message; $("#pin").select(); }
    finally { btn.disabled = false; }
  });
  $("#logout").addEventListener("click", async () => { await api("/api/auth/logout", { method: "POST" }).catch(() => {}); cache = {}; showLogin(); });
  $("#side-toggle").addEventListener("click", () => { const o = !$("#side").classList.contains("is-open"); $("#side").classList.toggle("is-open", o); $("#side-toggle").setAttribute("aria-expanded", String(o)); });

  function buildNav() {
    const groups = {};
    for (const [k, c] of Object.entries(schema)) (groups[c.group] = groups[c.group] || []).push([k, c]);
    $("#side-nav").innerHTML = `<a href="#overview" data-v="overview">Overview</a>` + Object.entries(groups).map(([g, items]) => `<h3>${esc(g)}</h3>${items.map(([k, c]) => `<a href="#${k}" data-v="${k}">${esc(c.label)}</a>`).join("")}`).join("");
  }
  window.addEventListener("hashchange", route);
  function route() {
    current = (location.hash.slice(1) || "overview").split("/")[0];
    if (current !== "overview" && !schema[current]) current = "overview";
    $$("#side-nav a").forEach((a) => (a.dataset.v === current ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    $("#side").classList.remove("is-open");
    if (current === "overview") overview(); else list(current);
  }

  async function overview() {
    $("#view-title").textContent = "Overview"; $("#top-act").innerHTML = `<a class="btn btn--iris btn--sm" href="#repairs">Repairs</a>`;
    const v = $("#view"); v.innerHTML = '<p class="muted">Loading…</p>';
    try {
      const o = await api("/api/admin/overview");
      const max = Math.max(1, ...o.repairsByStatus.map((x) => x.count));
      v.innerHTML = `<div class="kpis">
        ${[["Active repairs", o.activeRepairs, "#repairs"], ["New enquiries", o.newEnquiries, "#rentals"], ["Rental phone requests", o.rentalPhoneRequests, "#repairs"], ["Pickups to arrange", o.pickupRequests, "#repairs"], ["Returns due (3 days)", o.returnsDue.length, "#rentals"], ["Customers", o.counts.customers, "#customers"], ["Outstanding (₹)", Math.round(o.outstanding).toLocaleString("en-IN"), "#invoices"], ["New feedback", o.newFeedback, "#feedback"]]
          .map(([l, n, h]) => `<a class="kpi-card" href="${h}" style="text-decoration:none"><b>${esc(n)}</b><span>${esc(l)}</span></a>`).join("")}</div>
        <div class="grid g2">
          <div class="panelx"><h2>Repairs by status</h2><div class="bars">${o.repairsByStatus.map((s) => `<div class="bar"><span>${esc(s.label)}</span><i><em style="width:${(s.count / max) * 100}%"></em></i><b>${s.count}</b></div>`).join("")}</div></div>
          <div class="panelx"><h2>Recent repairs</h2>${o.recentRepairs.length ? `<ul class="hist">${o.recentRepairs.map((r) => `<li><a class="link" href="#repairs/${esc(r.id)}">${esc(r.id)}</a><span>${esc(r.name)} · ${esc(r.device)}</span><span class="pill">${esc(r.status)}</span></li>`).join("")}</ul>` : '<p class="muted">No repairs yet.</p>'}</div>
          <div class="panelx"><h2>Rental returns due</h2>${o.returnsDue.length ? `<ul class="hist">${o.returnsDue.map((r) => `<li><span>${esc(r.orgName)}</span><span>${esc(r.endDate)}</span>${r.overdue ? '<span class="pill" style="background:#fde8e6;color:#b42318">Overdue</span>' : ""}</li>`).join("")}</ul>` : '<p class="muted">Nothing due in the next 3 days.</p>'}</div>
          <div class="panelx"><h2>Low accessory stock</h2>${o.lowStock.length ? `<ul class="hist">${o.lowStock.map((a) => `<li><span>${esc(a.name)}</span><b>${esc(a.stock)}</b></li>`).join("")}</ul>` : '<p class="muted">No items at 2 or fewer (items without a stock number are ignored).</p>'}<p class="small muted">Rental units available: ${esc(o.equipmentAvailable)}</p></div>
        </div>`;
    } catch (e) { v.innerHTML = `<p class="form__msg err">${esc(e.message)}</p>`; }
  }

  const cell = (col, key, val) => {
    if (key === "status" && col === "repairs") return `<span class="pill${val === "delivered" ? " pill--ok" : val === "cancelled" ? " pill--off" : ""}">${esc(statuses[val] || val)}</span>`;
    if (key === "status") return `<span class="pill">${esc(val)}</span>`;
    if (typeof val === "boolean") return val ? '<span class="pill pill--ok">Yes</span>' : '<span class="pill pill--off">No</span>';
    if (key === "createdAt" || key === "lastSeen") return esc(fmt(val));
    return esc(val);
  };

  async function list(col, openId) {
    const def = schema[col];
    $("#view-title").textContent = def.label;
    $("#top-act").innerHTML = `<a class="btn btn--ghost btn--sm" href="/api/admin/export/${col}">Export CSV</a><button class="btn btn--iris btn--sm" type="button" id="new-rec">New ${esc(def.singular.toLowerCase())}</button>`;
    $("#new-rec").onclick = () => openRec(col, null);
    const v = $("#view"); v.innerHTML = '<p class="muted">Loading…</p>';
    try { cache[col] = (await api(`/api/admin/c/${col}`)).items; } catch (e) { v.innerHTML = `<p class="form__msg err">${esc(e.message)}</p>`; return; }
    const statusField = def.fields.find((f) => f.key === "status" || f.key === "group" || f.key === "category");
    v.innerHTML = `<div class="tools"><label class="sr-only" for="q">Search</label><input id="q" type="search" placeholder="Search ${esc(def.label.toLowerCase())}…">${statusField ? `<label class="sr-only" for="fs">Filter</label><select id="fs"><option value="">All ${esc(statusField.label.toLowerCase())}</option>${statusField.options.map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join("")}</select>` : ""}</div><div class="tbl-wrap"><table class="tbl"><thead><tr>${def.columns.map((c) => `<th>${esc(c === "id" ? "Ref" : (def.fields.find((f) => f.key === c) || { label: c === "createdAt" ? "Created" : c === "lastSeen" ? "Last seen" : c }).label)}</th>`).join("")}</tr></thead><tbody id="rows"></tbody></table></div>`;
    const labelOf = (c) => (c === "id" ? "Ref" : (def.fields.find((f) => f.key === c) || { label: c === "createdAt" ? "Created" : c }).label);
    const draw = () => {
      const t = $("#q").value.trim().toLowerCase(), fs = $("#fs") ? $("#fs").value : "";
      const rows = cache[col].filter((r) => (!fs || r[statusField.key] === fs) && (!t || JSON.stringify(r).toLowerCase().includes(t)));
      $("#rows").innerHTML = rows.length ? rows.map((r) => `<tr data-id="${esc(r.id)}" tabindex="0">${def.columns.map((c) => `<td data-l="${esc(labelOf(c))}"${c === "id" ? ' class="mono"' : ""}>${cell(col, c, r[c])}</td>`).join("")}</tr>`).join("") : `<tr><td class="empty" colspan="${def.columns.length}">No records.</td></tr>`;
    };
    $("#q").addEventListener("input", draw); $("#fs") && $("#fs").addEventListener("change", draw); draw();
    $("#rows").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) openRec(col, tr.dataset.id); });
    $("#rows").addEventListener("keydown", (e) => { if (e.key === "Enter") { const tr = e.target.closest("tr[data-id]"); if (tr) openRec(col, tr.dataset.id); } });
    const want = openId || location.hash.split("/")[1];
    if (want && cache[col].some((r) => r.id === want)) openRec(col, want);
  }

  async function technicianOptions() {
    if (!cache.technicians) { try { cache.technicians = (await api("/api/admin/c/technicians")).items; } catch (_) { cache.technicians = []; } }
    return cache.technicians.filter((t) => t.active !== false).map((t) => t.name);
  }

  async function openRec(col, id) {
    const def = schema[col];
    const rec = id ? cache[col].find((r) => r.id === id) : {};
    const techs = def.fields.some((f) => f.type === "technician") ? await technicianOptions() : [];
    $("#drawer-title").textContent = id ? `${def.singular} · ${id}` : `New ${def.singular.toLowerCase()}`;
    const field = (f) => {
      const v = rec[f.key]; const nm = `f-${f.key}`;
      if (f.type === "photos") return (v && v.length) ? `<div class="fld"><span class="lbl">${esc(f.label)}</span><div class="photos">${v.map((p, i) => `<a href="/api/admin/photo?p=${encodeURIComponent(p.pathname)}" target="_blank" rel="noopener"><img src="/api/admin/photo?p=${encodeURIComponent(p.pathname)}" alt="Device photo ${i + 1}" loading="lazy"></a>`).join("")}</div></div>` : (id ? `<div class="fld"><span class="lbl">${esc(f.label)}</span><span class="muted small">No photos uploaded.</span></div>` : "");
      if (f.type === "history") return v && v.length ? `<div class="fld"><span class="lbl">${esc(f.label)}</span><ul class="hist">${v.map((h) => `<li><span>${esc(statuses[h.status] || h.status)}</span><span class="muted">${esc(fmt(h.at))} · ${esc(h.by)}</span></li>`).join("")}</ul></div>` : "";
      if (f.readonly) return v ? `<div class="fld"><span class="lbl">${esc(f.label)}</span><div class="ro">${esc(v)}</div></div>` : "";
      if (f.type === "bool") return `<label class="chk"><input type="checkbox" name="${f.key}" ${v === true || (!id && f.key === "visible") || (!id && f.key === "active") ? "checked" : ""}>${esc(f.label)}</label>`;
      if (f.type === "select") return `<div class="fld"><label for="${nm}">${esc(f.label)}</label><select id="${nm}" name="${f.key}">${f.options.map(([k, l]) => `<option value="${esc(k)}"${v === k ? " selected" : ""}>${esc(l || "—")}</option>`).join("")}</select></div>`;
      if (f.type === "technician") return `<div class="fld"><label for="${nm}">${esc(f.label)}</label><select id="${nm}" name="${f.key}"><option value="">Unassigned</option>${[...new Set([...techs, v].filter(Boolean))].map((t) => `<option${t === v ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>${techs.length ? "" : '<span class="hint">Add technicians under Team → Technicians.</span>'}</div>`;
      if (f.type === "textarea") return `<div class="fld"><label for="${nm}">${esc(f.label)}</label><textarea id="${nm}" name="${f.key}">${esc(v)}</textarea></div>`;
      const type = { tel: "tel", email: "email", date: "date", number: "number" }[f.type] || "text";
      return `<div class="fld"><label for="${nm}">${esc(f.label)}${f.required ? " *" : ""}</label><input id="${nm}" name="${f.key}" type="${type}" value="${esc(v)}"${type === "number" ? ' step="any"' : ""}></div>`;
    };
    const meta = id ? `<p class="small muted" style="margin:0">Created ${esc(fmt(rec.createdAt))}${rec.source ? ` via ${esc(rec.source)}` : ""} · Updated ${esc(fmt(rec.updatedAt))}</p>` : "";
    $("#drawer-body").innerHTML = `${meta}<form id="rec-form" class="form" novalidate>${def.fields.map(field).join("")}
      <div class="drawer__actions"><div style="display:flex;gap:8px;flex-wrap:wrap">${id ? '<button class="btn btn--danger btn--sm" type="button" id="del">Delete</button><button class="btn btn--ghost btn--sm" type="button" id="print">Print</button>' : ""}</div><button class="btn btn--iris" type="submit">${id ? "Save changes" : "Create"}</button></div></form>`;
    const dr = $("#drawer"); dr.hidden = false; document.body.style.overflow = "hidden";
    setTimeout(() => { const first = $("#drawer-body input, #drawer-body select, #drawer-body textarea"); first && first.focus(); }, 30);
    $("#rec-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const body = {};
      for (const f of def.fields) {
        if (f.readonly || f.type === "photos" || f.type === "history") continue;
        const el = e.target.elements[f.key]; if (!el) continue;
        body[f.key] = f.type === "bool" ? el.checked : el.value;
      }
      const btn = $("button[type=submit]", e.target); btn.disabled = true;
      try {
        const r = id ? await api(`/api/admin/c/${col}/${encodeURIComponent(id)}`, { method: "PATCH", body }) : await api(`/api/admin/c/${col}`, { method: "POST", body });
        toast(id ? "Saved" : "Created"); closeDrawer();
        if (col === "technicians") delete cache.technicians;
        await list(col); history.replaceState(null, "", `#${col}`);
        return r;
      } catch (err) { toast(err.message); btn.disabled = false; }
    });
    const del = $("#del");
    del && del.addEventListener("click", async () => {
      if (!confirm(`Delete ${id}? This also removes any uploaded photos and cannot be undone.`)) return;
      try { await api(`/api/admin/c/${col}/${encodeURIComponent(id)}`, { method: "DELETE" }); toast("Deleted"); closeDrawer(); if (col === "technicians") delete cache.technicians; await list(col); history.replaceState(null, "", `#${col}`); }
      catch (err) { toast(err.message); }
    });
    const pr = $("#print"); pr && pr.addEventListener("click", () => window.print());
  }
  function closeDrawer() { $("#drawer").hidden = true; document.body.style.overflow = ""; if (location.hash.includes("/")) history.replaceState(null, "", `#${current}`); }
  $$("#drawer [data-close]").forEach((b) => b.addEventListener("click", closeDrawer));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#drawer").hidden) closeDrawer(); });

  boot();
})();
