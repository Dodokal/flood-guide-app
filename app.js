/* Flood & Water Guide – mobile app for the Eastern Ethiopia Flood Hazard Explorer.
   Reads the dashboard's own data from ../data/ so both always agree. */
(function () {
"use strict";
const DATA = new URL("data/", location.href).href;
const VERSION = "1.1.1";
const LS = { lang: "fwg_lang", reporter: "fwg_reporter", last: "fwg_last" };
let LANG = localStorage.getItem(LS.lang) || "";
let WOR = null, STATS = null, RB = null, REC = null, CENT = {};
const view = document.getElementById("view");
const barTitle = document.getElementById("bartitle");
const backBtn = document.getElementById("back");
const langBtn = document.getElementById("langbtn");
const brand = document.getElementById("brand");
const nav = document.getElementById("nav");

/* ---------- helpers ---------- */
function t(k, vars) {
  let s = (I18N[LANG] && I18N[LANG][k]) || I18N.en[k] || k;
  if (vars) for (const v in vars) s = s.split("{" + v + "}").join(vars[v]);
  return s;
}
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function fmt(n, d) { if (n == null || isNaN(n)) return "–"; const x = Number(n); return d ? x.toFixed(d) : String(Math.round(x)); }
function sgn(n) { return (n >= 0 ? "+" : "") + fmt(n); }
function km(n) { if (n == null) return "–"; return n >= 10 ? String(Math.round(n)) : (Math.round(n * 10) / 10).toString(); }
function toast(msg, ms) { const el = document.getElementById("toast"); el.textContent = msg; el.style.display = "block"; clearTimeout(toast._t); toast._t = setTimeout(() => el.style.display = "none", ms || 3200); }
const ICON = {
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg>',
  flood: '<svg viewBox="0 0 24 24"><path d="M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2.5-1.5 4.5-1.5S19 15 21 15"/><path d="M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2.5-1.5 4.5-1.5S19 19 21 19"/><path d="M12 3s-4 4.4-4 7a4 4 0 0 0 8 0c0-2.6-4-7-4-7z"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  gps: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  rain: '<svg viewBox="0 0 24 24"><path d="M7 15a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.3 1.6A3.8 3.8 0 0 1 17.5 15z"/><path d="M8 18.5 7 21M12 18.5 11 21M16 18.5 15 21"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><rect x="4" y="7.5" width="16" height="13" rx="2"/><path d="M9 7.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2.5M4 12.5h16"/></svg>'
};
/* National emergency short numbers (police 991, Red Cross ambulance 907, fire 939). */
const EMERGENCY = [["991", "emerg_police"], ["907", "emerg_amb"], ["939", "emerg_fire"]];

/* ---------- data ---------- */
async function loadData() {
  const names = ["woredas", "woreda_stats", "raster_bounds", "recommendations"];
  const res = await Promise.all(names.map(n => fetch(DATA + n + ".json").then(r => { if (!r.ok) throw new Error(n); return r.json(); })));
  [WOR, STATS, RB, REC] = res;
  for (const f of WOR.features) CENT[f.properties.ADMIN3] = centroid(f.geometry);
}
function rings(geom) { return geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates; }
function centroid(geom) {
  let A = 0, X = 0, Y = 0;
  for (const poly of rings(geom)) {
    const r = poly[0];
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const f = r[j][0] * r[i][1] - r[i][0] * r[j][1];
      A += f; X += (r[j][0] + r[i][0]) * f; Y += (r[j][1] + r[i][1]) * f;
    }
  }
  if (Math.abs(A) < 1e-12) { const r = rings(geom)[0][0]; return [r[0][1], r[0][0]]; }
  return [Y / (3 * A), X / (3 * A)]; // [lat, lon]
}
function inRing(x, y, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    if (((r[i][1] > y) !== (r[j][1] > y)) && (x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0])) c = !c;
  }
  return c;
}
function inGeom(lon, lat, geom) {
  for (const poly of rings(geom)) {
    if (inRing(lon, lat, poly[0])) { let hole = false; for (let k = 1; k < poly.length; k++) if (inRing(lon, lat, poly[k])) hole = true; if (!hole) return true; }
  }
  return false;
}
function woredaAt(lat, lon) {
  for (const f of WOR.features) if (inGeom(lon, lat, f.geometry)) return { name: f.properties.ADMIN3, inside: true };
  let best = null, bd = 1e9;
  for (const n in CENT) { const d = dist(lat, lon, CENT[n][0], CENT[n][1]); if (d < bd) { bd = d; best = n; } }
  return { name: best, inside: false };
}
function dist(a, b, c, d) { const R = 6371, p = Math.PI / 180; const x = (d - b) * p * Math.cos((a + c) / 2 * p), y = (c - a) * p; return R * Math.sqrt(x * x + y * y); }
const CITY_STATION = { "Dire Dawa": "DD", "Harar": "HR", "Jijiga": "JJ", "Maya": "MY", "Babile": "BS" };
function nearestStation(name) { const cf = cityFor(name); if (cf && CITY_STATION[cf[0]]) return STATIONS.find(s => s.id === CITY_STATION[cf[0]]); const c = CENT[name]; let best = STATIONS[0], bd = 1e9; for (const s of STATIONS) { const d = dist(c[0], c[1], s.lat, s.lon); if (d < bd) { bd = d; best = s; } } return best; }
function featureProps(name) { const f = WOR.features.find(x => x.properties.ADMIN3 === name); return f ? f.properties : {}; }
function displayName(n) { return n === "Malka Jabti /M.Jebdu)" ? "Malka Jabti (Melka Jebdu)" : n; }
function hvhOf(name) { const c = (STATS.stats[name] || {}).Current || {}; return (c["High"] || 0) + (c["Very High"] || 0); }
function tierOf(v) { for (const tr of TIERS) if (v >= tr.min) return tr; return TIERS[TIERS.length - 1]; }
function cityFor(name) {
  if (!REC || !REC.cities) return null;
  const z = (STATS.meta[name] || {}).zone || "";
  for (const [c, v] of Object.entries(REC.cities)) if ((v.match || []).some(m => m === name || m === z)) return [c, v];
  return null;
}
function seasonNow(d) { const m = (d || new Date()).getMonth() + 1; return (m >= 2 && m <= 5) ? "belg" : (m >= 6 && m <= 9) ? "kiremt" : "bega"; }

/* ---------- shell ---------- */
function setBar(title, sub, back) {
  barTitle.innerHTML = esc(title) + (sub ? "<small>" + esc(sub) + "</small>" : "");
  backBtn.classList.toggle("hidden", !back);
  brand.classList.toggle("hidden", !!back);
  document.getElementById("langcode").textContent = t("_short");
  backBtn.setAttribute("aria-label", t("back"));
  langBtn.setAttribute("aria-label", t("lang"));
  document.documentElement.lang = LANG || "en";
}
backBtn.onclick = () => { if (history.length > 1) history.back(); else go("#/"); };
nav.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
function setNav(p) {
  nav.classList.toggle("hidden", !LANG || p === "lang" || !WOR);
  for (const k of ["home", "area", "maps", "safety", "report"]) document.getElementById("nv_" + k).textContent = t("nav_" + k);
  const on = { "": "home", area: "area", maps: "maps", safety: "safety", report: "report", saved: "report" }[p] || "";
  nav.querySelectorAll("[data-nav]").forEach(b => { const a = b.dataset.nav === on; b.classList.toggle("on", a); if (a) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
}
langBtn.onclick = () => go("#/lang");
function go(h) { if (location.hash === h) route(); else location.hash = h; }
window.addEventListener("hashchange", route);
let MAP = null;
function killMap() { if (MAP) { MAP.remove(); MAP = null; } }

function route() {
  killMap();
  view.classList.remove("full");
  window.scrollTo(0, 0);
  const raw = location.hash.replace(/^#\/?/, "");
  const pathPart = raw.split("?")[0];
  const cut = pathPart.indexOf("/");
  const p = cut < 0 ? pathPart : pathPart.slice(0, cut);
  const arg = cut < 0 ? "" : decodeURIComponent(pathPart.slice(cut + 1));
  setNav(p);
  if (!LANG || p === "lang") return viewLang();
  if (!WOR) return;
  const q = new URLSearchParams(raw.split("?")[1] || "");
  if (p === "area" && arg) return viewWoreda(arg);
  if (p === "area") return viewAreaList();
  if (p === "maps") return viewMaps(q.get("w"));
  if (p === "report") return viewReport();
  if (p === "saved") return viewSaved();
  if (p === "safety") return viewSafety();
  if (p === "about") return viewAbout();
  return viewHome();
}

/* ---------- language ---------- */
function viewLang() {
  setBar("Language · Afaan · ቋንቋ · Luqadda", "", !!LANG);
  view.innerHTML = '<div class="langs">' + Object.keys(I18N).map(k =>
    '<button class="btn ' + (k === LANG ? "" : "ghost") + '" data-l="' + k + '">' + esc(I18N[k]._name) + "</button>").join("") +
    '</div><p class="note" style="margin-top:16px">' + esc(I18N[LANG || "en"].translation_note) + "</p>";
  view.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { LANG = b.dataset.l; localStorage.setItem(LS.lang, LANG); go("#/"); });
}

/* ---------- home ---------- */
function viewHome() {
  setBar(t("app_name"), t("app_sub"), false);
  const s = seasonNow();
  const last = localStorage.getItem(LS.last);
  let h = '<div class="hero"><p>' + esc(t("home_tag")) + "</p></div>";
  // 1. My area – primary entry
  if (last && STATS.stats[last]) {
    const meta = STATS.meta[last] || {}, hv = hvhOf(last), tr = tierOf(hv);
    h += '<div class="card areacard"><span class="eyebrow">' + esc(t("home_your_area")) + '</span><p class="aname">' + esc(displayName(last)) + '</p><p class="areg">' + esc(t(REGION_KEY[meta.region] || meta.region || "")) + "</p>" +
      '<p><span class="badge" style="background:' + tr.color + '">' + esc(t("tier_" + tr.id)) + "</span></p><p>" + esc(t("hvh_line", { p: fmt(hv), a: km((STATS.stats[last] || {}).hvh_km2) })) + "</p>" +
      '<p class="note" style="margin:0">' + esc(t("home_area_note")) + "</p>" +
      '<div class="row"><button class="btn" data-go="#/area/' + esc(encodeURIComponent(last)) + '">' + esc(t("open")) + '</button><button class="btn ghost" data-go="#/area">' + esc(t("change")) + "</button></div></div>";
  } else {
    h += '<div class="card areacard"><div class="cardhead"><span class="ic">' + ICON.pin + '</span><h3>' + esc(t("home_area")) + "</h3></div><p>" + esc(t("home_area_none")) + "</p>" +
      '<button class="btn" id="gps">' + ICON.gps.replace("<svg", '<svg style="width:24px;height:24px;stroke:#fff;fill:none;stroke-width:2.2"') + esc(t("use_location")) + "</button>" +
      '<p id="gpsmsg" class="muted" style="margin:8px 0 0"></p><button class="btn ghost" data-go="#/area" style="margin-top:10px">' + esc(t("choose_list")) + "</button></div>";
  }
  // 2. Season with a simple year strip (Ethiopian seasons, October to September)
  const order = ["bega", "belg", "kiremt"];
  const mon = new Date().getMonth() + 1, idx = (mon - 10 + 12) % 12;
  const range = (k) => { const m = t("season_" + k).match(/\(([^)]+)\)/); return m ? m[1] : ""; };
  h += '<div class="card season"><div class="cardhead"><span class="ic">' + ICON.cal + "</span><h3>" + esc(t("season_now")) + ": " + esc(t("season_" + s).replace(/\s*\([^)]*\)/, "")) + "</h3></div>" +
    '<p class="muted" style="margin:0">' + esc(t("season_tip_" + s)) + "</p>" +
    '<div class="strip" aria-hidden="true">' + order.map(k => '<div class="s-' + k + (k === s ? " cur" : "") + '">' + esc(t("ss_" + k)) + "</div>").join("") +
    '<div class="nowmk" style="left:' + ((idx + 0.5) / 12 * 100).toFixed(1) + '%"></div></div>' +
    '<div class="stripl" aria-hidden="true">' + order.map(k => "<span>" + esc(range(k)).replace(/–/g, "–\u200b") + "</span>").join("") + "</div></div>";
  // 3. Maps and reporting
  h += '<div class="grid2">' + tile2("#/maps", ICON.map, t("home_maps"), t("home_maps_d")) + tile2("#/report", ICON.flood, t("home_report"), t("home_report_d"), "red") + "</div>";
  // 4. Flood safety with emergency numbers
  h += '<div class="card"><div class="cardhead"><span class="ic" style="background:#A33A2A">' + ICON.shield + "</span><h3>" + esc(t("home_safety")) + '</h3></div><p class="muted" style="margin:0 0 2px">' + esc(t("home_safety_d")) + "</p>" +
    '<button class="btn ghost" data-go="#/safety" style="margin-top:10px">' + esc(t("open")) + "</button>" +
    '<div class="calls">' + EMERGENCY.map(e => '<a class="call" href="tel:' + e[0] + '"><b>' + e[0] + "</b><span>" + esc(t(e[1]).split(" (")[0]) + "</span></a>").join("") + "</div></div>";
  // 5. Less frequent
  h += '<ul class="minor"><li><button data-go="#/saved">' + ICON.list + '<span class="grow">' + esc(t("home_saved")) + '</span><span class="cnt hidden" id="cnt"></span>' + ICON.chev.replace("<svg", '<svg class="chev"') + "</button></li>" +
    '<li><button data-go="#/about">' + ICON.info + '<span class="grow">' + esc(t("home_about")) + "</span>" + ICON.chev.replace("<svg", '<svg class="chev"') + "</button></li></ul>";
  view.innerHTML = h;
  view.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  const g = view.querySelector("#gps"); if (g) g.onclick = () => locate(view.querySelector("#gpsmsg"));
  dbAll().then(rs => { const c = view.querySelector("#cnt"); if (c && rs.length) { c.textContent = rs.length; c.classList.remove("hidden"); } }).catch(() => {});
}
function tile2(href, icon, title, desc, cls) {
  return '<button class="tile2 ' + (cls || "") + '" data-go="' + href + '"><span class="ic">' + icon + '</span><span><span class="tt">' + esc(title) + "</span>" + (desc ? '<span class="td">' + esc(desc) + "</span>" : "") + "</span></button>";
}
function locate(m) {
  m.textContent = t("locating");
  if (!navigator.geolocation) { m.textContent = t("loc_fail"); return; }
  navigator.geolocation.getCurrentPosition(p => {
    const w = woredaAt(p.coords.latitude, p.coords.longitude);
    sessionStorage.setItem("fwg_outside", w.inside ? "" : "1");
    go("#/area/" + encodeURIComponent(w.name));
  }, () => { m.textContent = t("loc_fail"); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
}

/* ---------- flood safety ---------- */
function viewSafety() {
  setBar(t("home_safety"), "", true);
  const sec = (icon, title, keys, col) => '<div class="card"><div class="cardhead"><span class="ic"' + (col ? ' style="background:' + col + '"' : "") + ">" + icon + "</span><h3>" + esc(title) + '</h3></div><ul class="acts">' + keys.map(k => "<li>" + esc(t(k)) + "</li>").join("") + "</ul></div>";
  view.innerHTML =
    '<div class="card"><div class="cardhead"><span class="ic" style="background:#A33A2A">' + ICON.phone + "</span><h3>" + esc(t("emerg_h")) + "</h3></div>" +
    EMERGENCY.map(e => '<a class="callrow" href="tel:' + e[0] + '"><span class="ic">' + ICON.phone + '</span><span class="grow">' + esc(t(e[1])) + "</span><b>" + e[0] + "</b></a>").join("") +
    '<p class="muted" style="margin:10px 0 0">' + esc(t("emerg_note")) + "</p></div>" +
    sec(ICON.sun, t("safe_before"), ["act_route", "sb_bag", "act_drain", "act_raise", "act_warn"]) +
    sec(ICON.rain, t("safe_during"), ["sw_move", "sw_help", "sw_dry", "act_cross", "sw_power", "sw_listen"], "#A33A2A") +
    sec(ICON.shield, t("safe_after"), ["sa_return", "sa_water", "sa_kids", "sa_walls", "act_report"]) +
    '<button class="btn" data-go="#/report">' + ICON.flood.replace("<svg", '<svg style="width:24px;height:24px;stroke:#fff;fill:none;stroke-width:2"') + esc(t("home_report")) + "</button>" +
    '<p class="note" style="margin-top:14px">' + esc(t("safe_note")) + "</p>";
  view.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
}

/* ---------- area list ---------- */
function viewAreaList() {
  setBar(t("choose_woreda"), "", true);
  const groups = {};
  for (const f of WOR.features) { const r = f.properties.ADMIN1; (groups[r] = groups[r] || []).push(f.properties.ADMIN3); }
  const order = ["Dire Dawa", "Harari", "Oromia", "Somali"];
  view.innerHTML = '<button class="btn" id="gps">' + ICON.gps.replace("<svg", '<svg style="width:24px;height:24px;stroke:#fff;fill:none;stroke-width:2.2"') + esc(t("use_location")) + "</button>" +
    '<p id="gpsmsg" class="muted" style="margin:8px 0 0"></p>' +
    '<input type="search" id="q" placeholder="' + esc(t("search_ph")) + '" style="margin-top:12px" aria-label="' + esc(t("search_ph")) + '">' +
    '<div id="lst"></div>';
  const draw = (q) => {
    q = (q || "").toLowerCase();
    view.querySelector("#lst").innerHTML = order.filter(r => groups[r]).map(r => {
      const items = groups[r].filter(n => displayName(n).toLowerCase().includes(q)).sort();
      if (!items.length) return "";
      return '<div class="regh">' + esc(t(REGION_KEY[r] || r)) + '</div><ul class="list">' + items.map(n => {
        const tr = tierOf(hvhOf(n));
        return '<li><button data-w="' + esc(n) + '"><span>' + esc(displayName(n)) + '</span><span class="dot" style="background:' + tr.color + '" title="' + esc(t("tier_" + tr.id)) + '"></span></button></li>';
      }).join("") + "</ul>";
    }).join("");
    view.querySelectorAll("[data-w]").forEach(b => b.onclick = () => go("#/area/" + encodeURIComponent(b.dataset.w)));
  };
  draw("");
  view.querySelector("#q").oninput = (e) => draw(e.target.value);
  view.querySelector("#gps").onclick = () => locate(view.querySelector("#gpsmsg"));
}

/* ---------- woreda guide ---------- */
function viewWoreda(name) {
  const s = STATS.stats[name];
  if (!s) return viewAreaList();
  const meta = STATS.meta[name] || {};
  setBar(displayName(name), t(REGION_KEY[meta.region] || meta.region || "") + (meta.zone && meta.zone !== meta.region ? " · " + meta.zone : ""), true);
  const outside = sessionStorage.getItem("fwg_outside") === "1"; sessionStorage.removeItem("fwg_outside");
  try { localStorage.setItem(LS.last, name); } catch (e) {}
  const c = s.Current || {}, hvh = hvhOf(name), tr = tierOf(hvh);
  const vals = [c["Very Low"], c["Low"], c["Moderate"], c["High"], c["Very High"]].map(v => v || 0);
  const st = nearestStation(name);
  const season = st.belg >= 60 ? "rs_belg" : st.kiremt >= 60 ? "rs_kiremt" : "rs_both";
  const r245 = (s.rain || {}).ssp245_2060 || {}, r585 = (s.rain || {}).ssp585_2060 || {};
  const agree = (r245.min > 0) && (r585.min > 0);
  const g = s.gw || null;
  let html = "";
  if (outside) html += '<div class="warnbox">' + esc(t("outside")) + "</div>";
  html += '<p class="muted">' + esc(t("mapped_area", { a: km(s.area_km2) })) + "</p>";
  // risk
  html += '<div class="card"><h3>' + esc(t("risk_h")) + '</h3><p><span class="badge" style="background:' + tr.color + '">' + esc(t("tier_" + tr.id)) + "</span></p>" +
    "<p><b>" + esc(t("tierh_" + tr.id)) + "</b></p><p>" + esc(t("hvh_line", { p: fmt(hvh), a: km(s.hvh_km2) })) + "</p>" +
    '<div class="bar5" role="img" aria-label="' + esc(FLOOD_CLASSES.map((fc, i) => t(fc[0]) + " " + fmt(vals[i]) + "%").join(", ")) + '">' +
    FLOOD_CLASSES.map((fc, i) => '<div style="width:' + vals[i] + "%;background:" + fc[1] + '"></div>').join("") + "</div>" +
    '<div class="lg">' + FLOOD_CLASSES.map((fc, i) => '<span><i style="background:' + fc[1] + '"></i>' + esc(t(fc[0])) + " " + fmt(vals[i]) + "%</span>").join("") + "</div></div>";
  // rain
  html += '<div class="card"><h3>' + esc(t("rain_h")) + "</h3><p class=\"muted\">" + esc(t("rain_station", { s: t(st.key) })) + "</p>" +
    '<p><span class="big">' + st.rl25 + " mm</span></p><p>" + esc(t("rain_25", { mm: st.rl25 })) + "</p>" +
    "<p>" + esc(t("rain_100", { p: st.p100 })) + "</p><p>" + esc(t("rain_30", { n: st.d30 })) + "</p><p><b>" + esc(t(season)) + "</b></p>" +
    (st.note ? '<p class="note">' + esc(t(st.note)) + "</p>" : "") + "</div>";
  // future
  if (r245.ens != null && r585.ens != null) {
    html += '<div class="card"><h3>' + esc(t("future_h")) + "</h3><p>" + esc(t("future_line", { a: sgn(r245.ens), b: sgn(r585.ens) })) + "</p><p class=\"muted\">" + esc(t(agree ? "future_agree" : "future_mixed")) + "</p></div>";
  }
  // groundwater
  html += '<div class="card"><h3>' + esc(t("gw_h")) + "</h3>";
  if (g && g.gwp_hvh_pct >= 1) {
    html += "<p>" + esc(t("gw_hvh", { p: fmt(g.gwp_hvh_pct) })) + "</p><p>" + esc(t("gw_split", { safe: km(g.gw_safe_km2), flood: km(g.gw_flood_km2) })) + "</p>";
  } else html += "<p>" + esc(t("gw_none")) + "</p>";
  if (g && g.suit_hvh_pct != null) html += "<p>" + esc(t("gw_suit", { p: fmt(g.suit_hvh_pct) })) + "</p>";
  if (g && ((g.persistent_km2 || 0) + (g.conditional_km2 || 0) + (g.fragile_km2 || 0)) >= 0.5)
    html += "<p>" + esc(t("gw_conf", { per: km(g.persistent_km2), con: km(g.conditional_km2), fra: km(g.fragile_km2) })) + "</p>";
  if (g && g.outside_aoa_pct >= 20) html += '<div class="warnbox">' + esc(t("gw_aoa", { p: fmt(g.outside_aoa_pct) })) + "</div>";
  html += '<p class="note">' + esc(t("gw_note")) + "</p></div>";
  // what to do
  const sn = seasonNow();
  html += '<div class="card"><h3>' + esc(t("todo_h")) + "</h3><p><b>" + esc(t("todo_household")) + '</b></p><ul class="acts">' +
    TIER_ACTIONS[tr.id].map(k => "<li>" + esc(t(k)) + "</li>").join("") + "</ul>" +
    '<p class="muted"><b>' + esc(t("season_now")) + ":</b> " + esc(t("season_tip_" + sn)) + "</p>" + techAdvice(name, tr, st) + "</div>";
  html += '<button class="btn ghost" id="onmap">' + ICON.map.replace("<svg", '<svg style="width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:2"') + esc(t("home_maps")) + "</button>";
  html += '<p class="note" style="margin-top:14px">' + esc(t("disclaimer")) + "</p>";
  view.innerHTML = html;
  view.querySelector("#onmap").onclick = () => go("#/maps?w=" + encodeURIComponent(name));
}
function techAdvice(name, tr, st) {
  if (!REC || !REC.tiers) return "";
  const tiers = Array.isArray(REC.tiers) ? REC.tiers : Object.values(REC.tiers);
  const T = tiers.find(x => x.id === tr.id); if (!T) return "";
  const ul = (a) => "<ul>" + (a || []).map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>";
  let h = '<details lang="en"><summary>' + esc(t("tech_h")) + "</summary>" +
    "<p><b>" + esc(T.headline || "") + "</b></p>" +
    "<h4>" + esc(I18N.en.tech_urban) + "</h4>" + ul(T.urban) + "<h4>" + esc(I18N.en.tech_agri) + "</h4>" + ul(T.agri) + "<h4>" + esc(I18N.en.tech_warn) + "</h4>" + ul(T.warning);
  const cf = cityFor(name);
  if (cf) h += "<h4>" + esc(I18N.en.tech_city.replace("{c}", cf[0])) + "</h4>" + (cf[1].context ? "<p style=\"font-size:16px\">" + esc(cf[1].context) + "</p>" : "") + ul([].concat(cf[1].urban || [], cf[1].agri || []));
  const sr = REC.stations && REC.stations[st.rec];
  if (sr) h += "<h4>" + esc(I18N.en.tech_station) + " (" + esc(I18N.en[st.key]) + ")</h4>" + (sr.note ? "<p style=\"font-size:16px\">" + esc(sr.note) + "</p>" : "") + ul(sr.actions);
  if (REC._disclaimer) h += '<p class="note">' + esc(REC._disclaimer) + "</p>";
  return h + "</details>";
}

/* ---------- maps ---------- */
const MAPSTATE = { layer: "flood", scen: "ssp245", period: "2060" };
function bounds(key) { const b = (RB.per_layer && RB.per_layer[key]) || RB.bounds; return [[b[0], b[1]], [b[2], b[3]]]; }
function baseLayer(map) {
  const esri = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16, attribution: "Tiles &copy; Esri" });
  let failed = false;
  esri.on("tileerror", () => { if (failed || !navigator.onLine) return; failed = true; map.removeLayer(esri); L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map).bringToBack(); });
  esri.addTo(map);
}
function viewMaps(focus) {
  setBar(t("home_maps"), "", true);
  view.classList.add("full");
  view.innerHTML = '<div class="mapwrap"><div id="map"></div><div class="mapctl">' +
    '<select id="lyr" aria-label="' + esc(t("maps_layer")) + '">' + LAYERS.map(l => '<option value="' + l.id + '"' + (l.id === MAPSTATE.layer ? " selected" : "") + ">" + esc(t(l.key)) + "</option>").join("") + "</select>" +
    '<select id="scen" aria-label="' + esc(t("scen")) + '"><option value="ssp245">' + esc(t("ssp245").split(" (")[0]) + '</option><option value="ssp585">' + esc(t("ssp585").split(" (")[0]) + "</option></select>" +
    '<select id="per" aria-label="' + esc(t("period")) + '"><option value="2040">2021–2040</option><option value="2060">2041–2060</option></select></div>' +
    '<div class="maplgd" id="lgd"></div></div>';
  const map = MAP = L.map("map", { zoomControl: false, attributionControl: true, zoomSnap: 0.25 }).fitBounds(bounds("current"), { padding: [4, 4] });
  L.control.zoom({ position: "topright" }).addTo(map);
  map.createPane("rast"); map.getPane("rast").style.zIndex = 350;
  baseLayer(map);
  let img = null;
  const sel = view.querySelector("#lyr"), sc = view.querySelector("#scen"), pe = view.querySelector("#per");
  sc.value = MAPSTATE.scen; pe.value = MAPSTATE.period;
  const draw = () => {
    MAPSTATE.layer = sel.value; MAPSTATE.scen = sc.value; MAPSTATE.period = pe.value;
    const L0 = LAYERS.find(l => l.id === MAPSTATE.layer);
    sc.classList.toggle("hidden", L0.id !== "rain"); pe.classList.toggle("hidden", L0.id !== "rain");
    if (img) map.removeLayer(img);
    const file = L0.file(MAPSTATE);
    img = L.imageOverlay(DATA + file + ".png", bounds(RB.per_layer && RB.per_layer[file] ? file : L0.bounds), { opacity: 0.85, pane: "rast", interactive: false }).addTo(map);
    legend(L0);
  };
  const wl = L.geoJSON(WOR, {
    style: { color: "#1B2433", weight: 1, fillOpacity: 0.01, fillColor: "#fff" },
    onEachFeature: (f, layer) => layer.on("click", () => {
      const n = f.properties.ADMIN3, tr = tierOf(hvhOf(n));
      L.popup().setLatLng(layer.getBounds().getCenter()).setContent("<h4>" + esc(displayName(n)) + '</h4><p><span class="badge" style="background:' + tr.color + ';font-size:15px">' + esc(t("tier_" + tr.id)) + "</span></p><p>" + esc(t("hvh_line", { p: fmt(hvhOf(n)), a: km((STATS.stats[n] || {}).hvh_km2) })) + '</p><a class="btn small" href="#/area/' + encodeURIComponent(n) + '">' + esc(t("open_area")) + "</a>").openOn(map);
    })
  }).addTo(map);
  STATIONS.forEach(s => L.circleMarker([s.lat, s.lon], { radius: 7, color: "#fff", weight: 2, fillColor: "#1F3B5C", fillOpacity: 1 }).bindTooltip(t(s.key), { permanent: false }).addTo(map));
  [sel, sc, pe].forEach(x => x.onchange = draw);
  draw();
  if (focus && WOR) { const f = WOR.features.find(x => x.properties.ADMIN3 === focus); if (f) { const gl = L.geoJSON(f); map.fitBounds(gl.getBounds(), { maxZoom: 12, padding: [30, 30] }); L.geoJSON(f, { style: { color: "#F2B33D", weight: 4, fill: false } }).addTo(map); } }
  setTimeout(() => map.invalidateSize(), 50);
}
function legend(L0) {
  const el = view.querySelector("#lgd");
  let h = "<b>" + esc(t(L0.key)) + "</b>";
  if (L0.id === "flood") h += '<div class="lg" style="margin-top:6px">' + FLOOD_CLASSES.map(c => '<span><i style="background:' + c[1] + '"></i>' + esc(t(c[0])) + "</span>").join("") + "</div>";
  else if (L0.id === "rain") h += '<div class="muted" style="font-size:14px">' + esc(t("leg_rain")) + '</div><div class="ramp" style="background:linear-gradient(90deg,' + RAIN_RAMP.join(",") + ')"></div><div class="rl"><span>0%</span><span>+15%</span><span>+30%</span><span>+45%</span><span>+60%</span></div>';
  else h += '<div class="lg" style="margin-top:6px">' + L0.legend.map(c => '<span><i style="' + (c[0] === "hatch" ? "background:repeating-linear-gradient(45deg,#fff 0 3px,#5a5a5a 3px 4px)" : "background:" + c[0]) + '"></i>' + esc(t(c[1])) + "</span>").join("") + "</div>";
  h += '<div class="muted" style="font-size:13px;margin-top:6px">' + esc(t("map_tap")) + "</div>";
  el.innerHTML = h;
}

/* ---------- reports: storage ---------- */
const DB = { name: "fwg", ver: 1, store: "reports" };
function idb() { return new Promise((res, rej) => { const r = indexedDB.open(DB.name, DB.ver); r.onupgradeneeded = () => r.result.createObjectStore(DB.store, { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function dbAll() { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction(DB.store).objectStore(DB.store).getAll(); q.onsuccess = () => res(q.result.sort((a, b) => b.created.localeCompare(a.created))); q.onerror = () => rej(q.error); }); }
async function dbPut(o) { const d = await idb(); return new Promise((res, rej) => { const tx = d.transaction(DB.store, "readwrite"); tx.objectStore(DB.store).put(o); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); }
async function dbDel(id) { const d = await idb(); return new Promise((res, rej) => { const tx = d.transaction(DB.store, "readwrite"); tx.objectStore(DB.store).delete(id); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); }
function compress(file) {
  return new Promise((res) => {
    const url = URL.createObjectURL(file); const im = new Image();
    im.onload = () => { const s = Math.min(1, 1280 / Math.max(im.width, im.height)); const c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => res(b || file), "image/jpeg", 0.72); };
    im.onerror = () => { URL.revokeObjectURL(url); res(file); };
    im.src = url;
  });
}
function localDT(d) { const p = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()); }

/* ---------- report form ---------- */
function chips(name, opts, type) { return '<div class="chips">' + opts.map((o, i) => '<label class="chip"><input type="' + (type || "radio") + '" name="' + name + '" value="' + o + '"' + (i === 0 && type !== "checkbox" ? "" : "") + "><span>" + esc(t(o)) + "</span></label>").join("") + "</div>"; }
function viewReport() {
  setBar(t("rep_h"), "", true);
  const rp = JSON.parse(localStorage.getItem(LS.reporter) || "{}");
  const loc = { lat: null, lon: null, acc: null, woreda: "" };
  const photos = [];
  view.innerHTML =
    '<form id="rf" novalidate>' +
    '<label class="f" for="when">' + esc(t("rep_when")) + '</label><input type="datetime-local" id="when" value="' + localDT(new Date()) + '">' +
    '<label class="f">' + esc(t("rep_where")) + "</label>" +
    '<button type="button" class="btn" id="gps">' + esc(t("rep_gps")) + '</button><p id="locmsg" class="muted" style="margin:8px 0 0"></p>' +
    '<p class="muted" style="margin:10px 0 0">' + esc(t("rep_pick")) + '</p><div id="mini" class="minimap"></div>' +
    '<label class="f" for="place">' + esc(t("rep_place")) + '</label><input type="text" id="place" autocomplete="off">' +
    '<label class="f">' + esc(t("rep_type")) + "</label>" + chips("type", ["type_flash", "type_river", "type_urban", "type_other"]) +
    '<label class="f">' + esc(t("rep_depth")) + "</label>" + chips("depth", ["depth_ankle", "depth_knee", "depth_waist", "depth_above"]) +
    '<label class="f">' + esc(t("rep_dur")) + "</label>" + chips("dur", ["dur_1", "dur_6", "dur_24", "dur_day"]) +
    '<label class="f">' + esc(t("rep_impacts")) + '</label><div class="imps">' +
    ["imp_houses", "imp_displaced", "imp_injured", "imp_deaths", "imp_livestock"].map(k => '<label for="' + k + '">' + esc(t(k)) + '</label><input type="number" inputmode="numeric" min="0" id="' + k + '" placeholder="0">').join("") + "</div>" +
    '<div style="margin-top:10px">' + chips("dmg", ["imp_roads", "imp_crops", "imp_wells"], "checkbox") + "</div>" +
    '<label class="f">' + esc(t("rep_photos")) + '</label><label class="btn ghost" for="ph" style="cursor:pointer">' + esc(t("rep_addphoto")) + '</label><input type="file" id="ph" accept="image/*" capture="environment" multiple class="hidden"><div class="thumbs" id="thumbs"></div>' +
    '<label class="f" for="notes">' + esc(t("rep_notes")) + '</label><textarea id="notes"></textarea>' +
    '<h3 style="margin-top:18px">' + esc(t("rep_reporter")) + "</h3>" +
    '<label class="f" for="rn">' + esc(t("rep_name")) + '</label><input type="text" id="rn" autocomplete="name" value="' + esc(rp.name || "") + '">' +
    '<label class="f" for="rph">' + esc(t("rep_phone")) + '</label><input type="tel" id="rph" autocomplete="tel" value="' + esc(rp.phone || "") + '">' +
    '<label class="f" for="ro">' + esc(t("rep_office")) + '</label><input type="text" id="ro" value="' + esc(rp.office || "") + '">' +
    '<button type="submit" class="btn" style="margin-top:20px">' + esc(t("rep_save")) + "</button></form>";
  const map = MAP = L.map("mini", { zoomControl: true, attributionControl: true, zoomSnap: 0.25 }).fitBounds(bounds("current"), { padding: [4, 4] });
  baseLayer(map);
  L.geoJSON(WOR, { style: { color: "#1B2433", weight: 1, fill: false }, interactive: false }).addTo(map);
  let mk = null;
  const setLoc = (lat, lon, acc) => {
    loc.lat = +lat.toFixed(6); loc.lon = +lon.toFixed(6); loc.acc = acc != null ? Math.round(acc) : null;
    const w = woredaAt(lat, lon); loc.woreda = w.inside ? w.name : "";
    if (mk) mk.setLatLng([lat, lon]); else mk = L.marker([lat, lon]).addTo(map);
    view.querySelector("#locmsg").textContent = (acc != null ? t("rep_gps_ok", { m: loc.acc }) : loc.lat + ", " + loc.lon) + (loc.woreda ? " · " + displayName(loc.woreda) : "");
  };
  map.on("click", e => setLoc(e.latlng.lat, e.latlng.lng, null));
  view.querySelector("#gps").onclick = () => {
    const m = view.querySelector("#locmsg"); m.textContent = t("locating");
    if (!navigator.geolocation) { m.textContent = t("loc_fail"); return; }
    navigator.geolocation.getCurrentPosition(p => { setLoc(p.coords.latitude, p.coords.longitude, p.coords.accuracy); map.setView([p.coords.latitude, p.coords.longitude], 13); },
      () => { m.textContent = t("loc_fail"); }, { enableHighAccuracy: true, timeout: 25000, maximumAge: 0 });
  };
  view.querySelector("#ph").onchange = async (e) => {
    for (const f of Array.from(e.target.files || [])) { if (photos.length >= 3) break; photos.push(await compress(f)); }
    e.target.value = "";
    view.querySelector("#thumbs").innerHTML = photos.map(b => '<img alt="" src="' + URL.createObjectURL(b) + '">').join("");
  };
  view.querySelector("#rf").onsubmit = async (e) => {
    e.preventDefault();
    if (loc.lat == null) { toast(t("rep_need_loc")); view.querySelector("#gps").scrollIntoView({ block: "center" }); return; }
    const val = (n) => { const x = view.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : ""; };
    const num = (id) => { const v = view.querySelector("#" + id).value; return v === "" ? null : Math.max(0, parseInt(v, 10) || 0); };
    const dmg = Array.from(view.querySelectorAll('input[name="dmg"]:checked')).map(x => x.value);
    const reporter = { name: view.querySelector("#rn").value.trim(), phone: view.querySelector("#rph").value.trim(), office: view.querySelector("#ro").value.trim() };
    localStorage.setItem(LS.reporter, JSON.stringify(reporter));
    const now = new Date();
    const r = {
      id: "FR-" + now.toISOString().replace(/[-:TZ.]/g, "").slice(0, 14) + "-" + Math.random().toString(36).slice(2, 6),
      created: now.toISOString(), when: view.querySelector("#when").value, lat: loc.lat, lon: loc.lon, acc: loc.acc, woreda: loc.woreda,
      region: loc.woreda ? (STATS.meta[loc.woreda] || {}).region || "" : "",
      place: view.querySelector("#place").value.trim(), type: val("type"), depth: val("depth"), dur: val("dur"),
      houses: num("imp_houses"), displaced: num("imp_displaced"), injured: num("imp_injured"), deaths: num("imp_deaths"), livestock: num("imp_livestock"),
      roads: dmg.includes("imp_roads"), crops: dmg.includes("imp_crops"), wells: dmg.includes("imp_wells"),
      notes: view.querySelector("#notes").value.trim(), reporter, photos, shared: false, app: VERSION
    };
    await dbPut(r);
    toast(t("rep_saved"));
    go("#/saved");
  };
  setTimeout(() => map.invalidateSize(), 50);
}

/* ---------- saved reports & sharing ---------- */
const EN = (k) => I18N.en[k] || k;
function reportText(r) {
  const L_ = [];
  L_.push("FLOOD REPORT " + r.id);
  L_.push("Time: " + (r.when || "").replace("T", " "));
  L_.push("Location: " + r.lat + ", " + r.lon + (r.acc != null ? " (±" + r.acc + " m)" : "") + " https://maps.google.com/?q=" + r.lat + "," + r.lon);
  if (r.woreda) L_.push("Woreda: " + displayName(r.woreda) + (r.region ? ", " + r.region : ""));
  if (r.place) L_.push("Place: " + r.place);
  if (r.type) L_.push("Type: " + EN(r.type));
  if (r.depth) L_.push("Deepest water: " + EN(r.depth));
  if (r.dur) L_.push("Duration: " + EN(r.dur));
  const imp = [["houses", "imp_houses"], ["displaced", "imp_displaced"], ["injured", "imp_injured"], ["deaths", "imp_deaths"], ["livestock", "imp_livestock"]].filter(([k]) => r[k] != null).map(([k, l]) => EN(l) + " " + r[k]);
  ["roads", "crops", "wells"].forEach(k => { if (r[k]) imp.push(EN("imp_" + k)); });
  if (imp.length) L_.push("Impacts: " + imp.join("; "));
  if (r.notes) L_.push("Notes: " + r.notes);
  const rp = r.reporter || {}; if (rp.name || rp.phone || rp.office) L_.push("Reporter: " + [rp.name, rp.phone, rp.office].filter(Boolean).join(", "));
  L_.push("Photos: " + (r.photos || []).length + " · Sent from the Flood & Water Guide app");
  return L_.join("\n");
}
const CSV_COLS = ["id", "reported_at", "event_time", "lat", "lon", "accuracy_m", "woreda", "region", "place", "type", "deepest_water", "duration", "houses_flooded", "people_displaced", "people_injured", "deaths", "livestock_lost", "roads_bridges_damaged", "crops_flooded", "wells_damaged", "notes", "reporter_name", "reporter_phone", "reporter_office", "photos", "map_link"];
function csvRow(r) {
  const rp = r.reporter || {};
  const v = [r.id, r.created, r.when, r.lat, r.lon, r.acc, displayName(r.woreda || ""), r.region, r.place, r.type ? EN(r.type) : "", r.depth ? EN(r.depth) : "", r.dur ? EN(r.dur) : "", r.houses, r.displaced, r.injured, r.deaths, r.livestock, r.roads ? "yes" : "no", r.crops ? "yes" : "no", r.wells ? "yes" : "no", r.notes, rp.name, rp.phone, rp.office, (r.photos || []).length, "https://maps.google.com/?q=" + r.lat + "," + r.lon];
  return v.map(x => { const s = x == null ? "" : String(x); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(",");
}
function csvOf(rs) { return "﻿" + CSV_COLS.join(",") + "\n" + rs.map(csvRow).join("\n") + "\n"; }
function photoFiles(r) { return (r.photos || []).map((b, i) => new File([b], r.id + "_" + (i + 1) + ".jpg", { type: "image/jpeg" })); }
function download(name, blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
async function shareFiles(title, text, files) {
  try {
    if (files.length && navigator.canShare && navigator.canShare({ files })) { await navigator.share({ title, text, files }); return true; }
    if (navigator.share) { await navigator.share({ title, text }); return true; }
  } catch (e) { if (e && e.name === "AbortError") return false; }
  window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
  return true;
}
async function viewSaved() {
  setBar(t("saved_h"), "", true);
  view.innerHTML = '<p class="muted">' + esc(t("loading")) + "</p>";
  const rs = await dbAll();
  if (!rs.length) { view.innerHTML = '<div class="card center"><p>' + esc(t("saved_none")) + '</p><button class="btn" id="new">' + esc(t("home_report")) + "</button></div>"; view.querySelector("#new").onclick = () => go("#/report"); return; }
  const fresh = rs.filter(r => !r.shared);
  let h = '<div class="row" style="margin-bottom:14px">' + (fresh.length ? '<button class="btn" id="all">' + esc(t("share_all")) + " (" + fresh.length + ")</button>" : "") + '<button class="btn ghost" id="csv">' + esc(t("export_csv")) + "</button></div>";
  h += rs.map(r => '<div class="card rep"><div class="row" style="align-items:center;justify-content:space-between"><b style="flex:1 1 auto">' + esc((r.when || "").replace("T", " ")) + "</b>" +
    '<span class="tag ' + (r.shared ? "done" : "new") + '" style="flex:none">' + esc(t(r.shared ? "shared_mark" : "new_mark")) + "</span></div>" +
    '<p class="meta">' + esc([r.woreda ? displayName(r.woreda) : r.lat + ", " + r.lon, r.place, r.type ? t(r.type) : ""].filter(Boolean).join(" · ")) + "</p>" +
    ((r.photos || []).length ? '<div class="thumbs">' + r.photos.map(b => '<img alt="" src="' + URL.createObjectURL(b) + '">').join("") + "</div>" : "") +
    '<div class="row" style="margin-top:10px"><button class="btn small" data-s="' + r.id + '">' + esc(t("share")) + '</button><button class="btn small ghost" data-m="' + r.id + '">' + esc(t("share_text")) + '</button><button class="btn small danger" data-d="' + r.id + '">' + esc(t("delete")) + "</button></div></div>").join("");
  view.innerHTML = h;
  const byId = (id) => rs.find(r => r.id === id);
  const mark = async (list) => { for (const r of list) { r.shared = true; await dbPut(r); } viewSaved(); };
  view.querySelectorAll("[data-s]").forEach(b => b.onclick = async () => { const r = byId(b.dataset.s); if (await shareFiles("Flood report", reportText(r), photoFiles(r))) mark([r]); });
  view.querySelectorAll("[data-m]").forEach(b => b.onclick = async () => { const r = byId(b.dataset.m); if (await shareFiles("Flood report", reportText(r), [])) mark([r]); });
  view.querySelectorAll("[data-d]").forEach(b => b.onclick = async () => { if (confirm(t("confirm_del"))) { await dbDel(b.dataset.d); viewSaved(); } });
  const stamp = new Date().toISOString().slice(0, 10);
  view.querySelector("#csv").onclick = () => download("flood_reports_" + stamp + ".csv", new Blob([csvOf(rs)], { type: "text/csv" }));
  const all = view.querySelector("#all");
  if (all) all.onclick = async () => {
    const csv = new File([csvOf(fresh)], "flood_reports_" + stamp + ".csv", { type: "text/csv" });
    const files = [csv].concat(...fresh.map(photoFiles));
    const text = fresh.length + " flood report(s) from the Flood & Water Guide app.\n\n" + fresh.map(reportText).join("\n\n");
    if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ title: "Flood reports", text, files }); mark(fresh); } catch (e) { /* cancelled */ } }
    else { download(csv.name, csv); mark(fresh); }
  };
}

/* ---------- about & offline ---------- */
function viewAbout() {
  setBar(t("about_h"), "", true);
  view.innerHTML =
    '<div class="card"><h3>' + esc(t("lang")) + '</h3><select id="lg">' + Object.keys(I18N).map(k => '<option value="' + k + '"' + (k === LANG ? " selected" : "") + ">" + esc(I18N[k]._name) + "</option>").join("") + '</select><p class="note" style="margin-top:8px">' + esc(t("translation_note")) + "</p></div>" +
    '<div class="card"><h3>' + esc(t("offline_maps")) + '</h3><button class="btn" id="off">' + esc(t("offline_maps")) + '</button><p id="offmsg" class="muted" style="margin:8px 0 0">' + esc(t("online_only")) + "</p></div>" +
    '<div class="card"><h3>' + esc(t("install_h")) + "</h3><p>" + esc(t("install_android")) + "</p><p>" + esc(t("install_ios")) + "</p></div>" +
    '<div class="card"><p>' + esc(t("about_text")) + "</p><h3>" + esc(t("about_team_h")) + '</h3><p style="font-size:16px">Dr Beyan Ahmed Yuya · Kalid Hassen Yasin · Freya Muir · Sophie Hebden · Abdi Mohammed Hussen</p><p class="muted">' + esc(t("about_fund")) + '</p><a class="btn ghost" href="' + DASHBOARD_URL + '">' + esc(t("about_dash")) + '</a><p class="note" style="margin-top:12px">' + esc(t("disclaimer")) + '</p><p class="note"><a href="privacy.html">Privacy policy</a> · v' + VERSION + "</p></div>";
  view.querySelector("#lg").onchange = (e) => { LANG = e.target.value; localStorage.setItem(LS.lang, LANG); viewAbout(); };
  view.querySelector("#off").onclick = async () => {
    const msg = view.querySelector("#offmsg");
    if (!("caches" in window)) { msg.textContent = t("offline_fail"); return; }
    const c = await caches.open("fwg-data-v1"); let n = 0, bad = 0;
    for (const f of ALL_PNGS) {
      msg.textContent = t("offline_busy", { n: n, t: ALL_PNGS.length });
      try { const r = await fetch(DATA + f + ".png", { cache: "reload" }); if (r.ok) await c.put(DATA + f + ".png", r); else bad++; } catch (e) { bad++; }
      n++;
    }
    msg.textContent = bad ? t("offline_fail") : t("offline_done");
  };
}

/* ---------- start ---------- */
async function start() {
  if (!LANG) { route(); }
  try { await loadData(); }
  catch (e) { setBar(t("app_name"), t("app_sub"), false); view.innerHTML = '<div class="card"><p>' + esc(t("data_fail")) + "</p></div>"; return; }
  route();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    // When a new version is published, show it straight away (but never in the middle of a report form)
    const hadController = !!navigator.serviceWorker.controller;
    let done = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || done) return; done = true;
      if (location.hash.startsWith("#/report")) toast(t("update_ready"), 6000); else location.reload();
    });
    navigator.serviceWorker.register("sw.js").then((reg) => {
      reg.update().catch(() => {});
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
    }).catch(() => {});
  }
}
start();
})();
