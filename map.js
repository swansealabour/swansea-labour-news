/* Swansea Labour delivery map
 *
 * Squarespace Code Block:
 *   <div id="sl-map"></div>
 *   <script src="https://news.swansealabour.org/map.js" defer></script>
 *
 * Optional attributes on #sl-map:
 *   data-height="560"       map height in pixels
 *   data-ward="Gowerton"    start filtered to one ward (a ?ward= in the page address also works)
 *   data-list="off"         hide the list of projects under the map
 *   data-imprint="off"      hide the imprint line
 *
 * Projects come from delivery.json, edited in the review page's Map tab.
 * The capital investment panel comes from capital.json (council figures by ward, 2022-26).
 * Map data © OpenStreetMap contributors.
 */
(function () {
  var script = document.currentScript;
  var base = script ? script.src.replace(/map\.js(\?.*)?$/, "") : "https://news.swansealabour.org/";
  var root = document.getElementById("sl-map");
  if (!root || root.hasAttribute("data-sl-done")) return;
  root.setAttribute("data-sl-done", "");

  var LEAFLET = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";
  // Fingerprints of those two files: the browser refuses to run them if they ever differ
  var LEAFLET_JS_HASH = "sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==";
  var LEAFLET_CSS_HASH = "sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw==";
  var height = parseInt(root.getAttribute("data-height") || "560", 10);
  var showList = root.getAttribute("data-list") !== "off";
  var showImprint = root.getAttribute("data-imprint") !== "off";
  var startWard = new URL(location.href).searchParams.get("ward") || root.getAttribute("data-ward") || "";
  var THEMES = {
    "Play": "#E4003B",
    "Sport and leisure": "#E07B00",
    "Homes": "#7B3FA0",
    "Active travel": "#1A8A4A",
    "Regeneration": "#1F5FBF",
    "Coast and countryside": "#0E8C8C",
    "Community": "#C2185B",
    "Schools": "#8B5A2B",
    "Roads": "#555555"
  };

  var css = document.createElement("style");
  css.textContent =
    "#sl-map{display:block;width:100%;color:inherit;font-family:inherit;font-size:inherit;line-height:1.55}" +
    "#sl-map *{box-sizing:border-box}" +
    "#sl-map .slm-bar{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:0 0 14px}" +
    "#sl-map .slm-chips{display:flex;flex-wrap:wrap;gap:6px}" +
    "#sl-map .slm-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(128,128,128,.45);background:transparent;color:inherit;border-radius:999px;padding:4px 12px;font:inherit;font-size:.85em;cursor:pointer}" +
    "#sl-map .slm-chip[aria-pressed=false]{opacity:.45}" +
    "#sl-map .slm-dot{width:10px;height:10px;border-radius:50%;display:inline-block;flex:none}" +
    "#sl-map select{font:inherit;font-size:.9em;padding:5px 8px;border:1px solid rgba(128,128,128,.45);border-radius:6px;background:transparent;color:inherit}" +
    "#sl-map .slm-count{font-size:.9em;opacity:.75}" +
    "#sl-map .slm-canvas{width:100%;border-radius:8px;overflow:hidden;background:#e8e8e8;z-index:0}" +
    "#sl-map .leaflet-popup-content{font-family:inherit;font-size:14px;line-height:1.45;margin:12px 14px}" +
    "#sl-map .slm-pop h3{font-size:15px;margin:0 0 4px;font-weight:600;line-height:1.3}" +
    "#sl-map .slm-pop p{margin:0 0 6px}" +
    "#sl-map .slm-pop .slm-meta{font-size:12px;opacity:.75;text-transform:uppercase;letter-spacing:.05em}" +
    "#sl-map .slm-pop a{color:#E4003B;font-weight:600}" +
    "#sl-map .slm-list{list-style:none;margin:24px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:18px 28px}" +
    "#sl-map .slm-item{border-left:4px solid #999;padding:2px 0 2px 14px}" +
    "#sl-map .slm-item h3{font-size:1.05em;font-weight:600;margin:0 0 2px;line-height:1.3}" +
    "#sl-map .slm-item p{margin:0 0 4px;font-size:.93em}" +
    "#sl-map .slm-item .slm-meta{font-size:.75em;letter-spacing:.06em;text-transform:uppercase;opacity:.7}" +
    "#sl-map .slm-actions{font-size:.9em}" +
    "#sl-map .slm-actions button{background:none;border:0;padding:0;font:inherit;color:#E4003B;font-weight:600;cursor:pointer;text-decoration:underline;text-underline-offset:3px}" +
    "#sl-map .slm-actions a{color:inherit}" +
    "#sl-map .slm-more{display:block;margin:22px auto 0;padding:10px 22px;border:0;border-radius:999px;background:#E4003B;color:#fff;font:inherit;font-weight:600;cursor:pointer}" +
    "#sl-map .slm-more[hidden]{display:none}" +
    "#sl-map .slm-imprint{margin-top:2em;font-size:.85em;opacity:.75}" +
    "#sl-map .slm-invest{background:#E4003B;color:#fff;border-radius:8px;border-bottom:6px solid #FBE70D;padding:18px 22px;margin:0 0 16px}" +
    "#sl-map .slm-invest[hidden]{display:none}" +
    "#sl-map .slm-invest-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 16px;margin:0 0 12px}" +
    "#sl-map .slm-invest-total{font-family:Anton,'Bebas Neue',sans-serif;font-size:clamp(36px,5vw,54px);line-height:1;color:#FBE70D}" +
    "#sl-map .slm-invest-lead{flex:1 1 240px;font-size:1em;font-weight:600;line-height:1.35}" +
    "#sl-map .slm-invest-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr));gap:10px}" +
    "#sl-map .slm-invest-grid li{margin:0;padding:10px 12px;background:rgba(255,255,255,.12);border-radius:6px;font-size:.88em;line-height:1.35}" +
    "#sl-map .slm-invest-grid li::before{content:none;display:none}" +
    "#sl-map .slm-invest-grid b{display:block;font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:1.75em;letter-spacing:.02em;line-height:1.1;color:#FBE70D}" +
    "#sl-map .slm-invest-note{margin:12px 0 0;font-size:.78em}";
  document.head.appendChild(css);

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null && text !== "") e.textContent = text;
    return e;
  }
  function monthYear(s) {
    // "FY2022-23" (resurfacing list, financial year only) -> "2022–23"
    var fy = /^FY(\d{4})-(\d{2})$/.exec(s || "");
    if (fy) return fy[1] + "–" + fy[2];
    var d = new Date(s && s.length === 7 ? s + "-01" : s);
    return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  }
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\band\b/g, "&").replace(/[^a-z&]/g, "");
  }
  function colour(theme) { return THEMES[theme] || "#666666"; }
  // 690946 -> "£691,000": £10,000 and over to the nearest thousand, smaller sums in full
  function money(n) { return "£" + (n >= 1e4 ? Math.round(n / 1e3) * 1e3 : Math.round(n)).toLocaleString("en-GB"); }
  // 1288681 -> "£1.3 million"
  function bigMoney(n) {
    if (n >= 999500) return "£" + (Math.round(n / 1e5) / 10) + "m";
    if (n >= 1e4) return "£" + Math.round(n / 1e3) + "k";
    return money(n);
  }
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (!document.querySelector('link[href*="leaflet"]')) {
      var l = document.createElement("link");
      l.rel = "stylesheet"; l.integrity = LEAFLET_CSS_HASH; l.crossOrigin = "anonymous"; l.href = LEAFLET + "leaflet.min.css";
      document.head.appendChild(l);
    }
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.integrity = LEAFLET_JS_HASH; s.crossOrigin = "anonymous";
      s.src = LEAFLET + "leaflet.min.js";
      s.onload = function () { res(window.L); };
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function getJson(name) {
    return fetch(base + name + "?t=" + Math.floor(Date.now() / 300000), { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  root.textContent = "Loading map…";
  // (the news file is only needed for the imprint line, which the website's own page switches off)
  Promise.all([getJson("delivery.json"), showImprint ? getJson("articles.json") : Promise.resolve(null), loadLeaflet(), getJson("capital.json")]).then(function (res) {
    var data = res[0], news = res[1], L = res[2], capital = res[3];
    var capWards = (capital && capital.wards) || [];
    var projects = ((data && data.projects) || []).filter(function (p) { return isFinite(p.lat) && isFinite(p.lng); });
    root.textContent = "";
    if (!projects.length) { root.appendChild(el("p", null, "The delivery map is not available right now.")); return; }

    // ---- Filters ----
    var themesInUse = Object.keys(THEMES).filter(function (t) { return projects.some(function (p) { return p.theme === t; }); });
    var activeThemes = {};
    themesInUse.forEach(function (t) { activeThemes[t] = true; });
    var bar = el("div", "slm-bar");
    var chips = el("div", "slm-chips");
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", "Show projects by type");
    themesInUse.forEach(function (t) {
      var b = el("button", "slm-chip");
      b.type = "button";
      b.setAttribute("aria-pressed", "true");
      var dot = el("span", "slm-dot"); dot.style.background = colour(t);
      b.appendChild(dot); b.appendChild(document.createTextNode(t));
      b.onclick = function () {
        activeThemes[t] = !activeThemes[t];
        b.setAttribute("aria-pressed", String(activeThemes[t]));
        apply(true);
      };
      chips.appendChild(b);
    });
    var wardSel = el("select");
    wardSel.setAttribute("aria-label", "Show projects in a ward");
    var opt = el("option", null, "All of Swansea"); opt.value = ""; wardSel.appendChild(opt);
    // every ward with projects or capital figures, once each ("Gorseinon & Penyrheol" = "Gorseinon and Penyrheol")
    var wardNames = projects.map(function (p) { return p.ward || p.councilWard; })
      .concat(capWards.map(function (c) { return c.name; })).filter(Boolean)
      .filter(function (w, i, a) { return a.findIndex(function (x) { return norm(x) === norm(w); }) === i; })
      .sort(function (a, b) { return a.localeCompare(b); });
    wardNames.forEach(function (w) { var o = el("option", null, w); o.value = w; wardSel.appendChild(o); });
    var match = wardNames.filter(function (w) { return norm(w) === norm(startWard); })[0];
    if (match) wardSel.value = match;
    wardSel.onchange = function () { apply(true); };
    var count = el("span", "slm-count");
    count.setAttribute("aria-live", "polite");
    bar.appendChild(chips); bar.appendChild(wardSel); bar.appendChild(count);
    root.appendChild(bar);

    // ---- Capital investment, for the chosen ward or all of Swansea ----
    var invest = el("div", "slm-invest");
    invest.hidden = true;
    if (capWards.length) root.appendChild(invest);
    var KEYS = ["roads", "schools", "schoolBuildings", "play", "communityFund"];
    var WORDS = {
      roads: "roads and pavements resurfaced and repaired",
      schools: "school improvements",
      schoolBuildings: "school buildings",
      play: "new and improved play areas",
      communityFund: "Community Investment Fund projects"
    };
    function showInvest(w) {
      invest.textContent = "";
      var c = w ? capWards.filter(function (x) { return norm(x.name) === norm(w); })[0] : null;
      if (w && !c) { invest.hidden = true; return; }
      var sums = {};
      KEYS.concat("potholes").forEach(function (k) {
        sums[k] = c ? (c[k] || 0) : capWards.reduce(function (s, x) { return s + (x[k] || 0); }, 0);
      });
      var total = KEYS.reduce(function (s, k) { return s + sums[k]; }, 0);
      var head = el("div", "slm-invest-head");
      head.appendChild(el("span", "slm-invest-total", bigMoney(total)));
      head.appendChild(el("span", "slm-invest-lead", "invested by Swansea's Labour council " + (w ? "in " + w : "across Swansea") + " since 2022"));
      invest.appendChild(head);
      var grid = el("ul", "slm-invest-grid");
      KEYS.forEach(function (k) {
        if (!sums[k]) return;
        var li = el("li");
        li.appendChild(el("b", null, bigMoney(sums[k])));
        li.appendChild(document.createTextNode(WORDS[k]));
        grid.appendChild(li);
      });
      if (sums.potholes) {
        var ph = el("li");
        ph.appendChild(el("b", null, sums.potholes.toLocaleString("en-GB")));
        ph.appendChild(document.createTextNode("pothole repairs since January 2022"));
        grid.appendChild(ph);
      }
      invest.appendChild(grid);
      invest.appendChild(el("p", "slm-invest-note", "Swansea Council capital figures, May 2022 to May 2026."));
      invest.hidden = false;
    }

    // ---- Map ----
    var canvas = el("div", "slm-canvas");
    canvas.style.height = height + "px";
    root.appendChild(canvas);
    // zoomSnap .25: fitting all of Swansea into a phone-width map can use an in-between zoom level
    // instead of rounding right down to a view of half of south Wales
    var map = L.map(canvas, { scrollWheelZoom: false, tap: true, zoomSnap: 0.25 });
    var fitPad = canvas.offsetWidth < 500 ? [8, 8] : [30, 30];
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    map.on("focus", function () { map.scrollWheelZoom.enable(); });
    map.on("blur", function () { map.scrollWheelZoom.disable(); });

    var list = showList ? el("ul", "slm-list") : null;
    if (list) root.appendChild(list);
    // The list shows PAGE items at a time (255+ pins makes a very long page on a phone)
    var PAGE = 24, shown = PAGE, lastVisible = [];
    var more = el("button", "slm-more");
    more.type = "button";
    more.onclick = function () { shown += PAGE; drawList(); };
    if (list) root.appendChild(more);
    function drawList() {
      if (!list) return;
      lastVisible.forEach(function (it, i) {
        if (i < shown) list.appendChild(it.li); else if (it.li.parentNode) it.li.parentNode.removeChild(it.li);
      });
      var left = lastVisible.length - shown;
      more.hidden = left <= 0;
      more.textContent = "Show more (" + Math.max(left, 0) + " left)";
    }

    function popup(p) {
      var d = el("div", "slm-pop");
      d.appendChild(el("p", "slm-meta", [p.theme, monthYear(p.date), p.status === "Completed" ? "" : p.status].filter(Boolean).join(" · ")));
      d.appendChild(el("h3", null, p.title));
      d.appendChild(el("p", null, p.summary));
      if (p.source && p.source.url) {
        var a = el("a", null, "Source: " + (p.source.name || "read more"));
        a.href = p.source.url; a.target = "_blank"; a.rel = "noopener";
        d.appendChild(a);
      }
      return d;
    }

    var items = projects.map(function (p) {
      var c = colour(p.theme);
      var marker = L.circleMarker([p.lat, p.lng], {
        radius: 9, color: "#ffffff", weight: 2, fillColor: c, fillOpacity: p.status === "Completed" ? 0.95 : 0.55
      }).bindPopup(popup(p), { maxWidth: 300 });
      marker.bindTooltip(p.title, { direction: "top", offset: [0, -8] });
      var li = null;
      if (list) {
        li = el("li", "slm-item");
        li.style.borderLeftColor = c;
        li.appendChild(el("p", "slm-meta", [p.theme, monthYear(p.date), p.ward || p.councilWard].filter(Boolean).join(" · ")));
        li.appendChild(el("h3", null, p.title));
        li.appendChild(el("p", null, p.summary));
        var act = el("p", "slm-actions");
        var show = el("button", null, "Show on map");
        show.type = "button";
        show.onclick = function () {
          map.setView([p.lat, p.lng], 15);
          marker.openPopup();
          canvas.scrollIntoView({ behavior: "smooth", block: "center" });
        };
        act.appendChild(show);
        if (p.source && p.source.url) {
          act.appendChild(document.createTextNode(" · "));
          var a = el("a", null, "Source");
          a.href = p.source.url; a.target = "_blank"; a.rel = "noopener";
          act.appendChild(a);
        }
        li.appendChild(act);
      }
      return { p: p, marker: marker, li: li };
    });

    function apply(fit) {
      var w = wardSel.value;
      var visible = [];
      items.forEach(function (it) {
        var ok = activeThemes[it.p.theme] !== false && (!w || norm(it.p.ward || it.p.councilWard) === norm(w));
        if (ok) { it.marker.addTo(map); visible.push(it); } else { it.marker.remove(); }
        if (it.li && !ok && it.li.parentNode) it.li.parentNode.removeChild(it.li);
      });
      lastVisible = visible; shown = PAGE; drawList();
      count.textContent = visible.length + (visible.length === 1 ? " project" : " projects") + " on the map" + (w ? " in " + w : " across Swansea");
      if (capWards.length) showInvest(w);
      if (fit && visible.length) {
        var b = L.latLngBounds(visible.map(function (it) { return [it.p.lat, it.p.lng]; }));
        map.fitBounds(b, { padding: fitPad, maxZoom: 15 });
      }
    }
    apply(false);
    var start = items.filter(function (it) { return !wardSel.value || norm(it.p.ward || it.p.councilWard) === norm(wardSel.value); });
    if (!start.length) start = items; // a ward with figures but no pins yet
    map.fitBounds(L.latLngBounds(start.map(function (it) { return [it.p.lat, it.p.lng]; })), { padding: fitPad, maxZoom: 15 });

    if (showImprint && news && news.imprint) root.appendChild(el("p", "slm-imprint", news.imprint));
  }).catch(function () {
    root.textContent = "The delivery map could not be loaded.";
  });
})();
