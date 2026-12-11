// ============================================================
// 우리 지도: 도트 세계지도와 우리나라 지도에 가 본 곳을 핀으로 꽂아요.
// - 가 본 곳: "기록"의 장소나 제목에 그곳 이름이 들어 있으면 저절로 빨간 핀. 여행 계획 화면에서 손으로 찍을 수도 있어요.
// - 갈 곳: 여행 날짜를 정해 두면 노란 핀에 며칠 남았는지 떠요.
// - 아직: 회색 핀에 이름만 흐리게.
// - 지도나 아래 목록에서 핀을 누르면 그곳의 여행 계획 화면(js/trip.js)이 열려요.
// 지형과 여행지 목록은 js/geo.js 에 있어요.
// ============================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const G = window.GEO;
  if (!G) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let mode = "korea";
  try { mode = sessionStorage.getItem("hsd.map") === "world" ? "world" : "korea"; } catch (e) { /* 괜찮아요 */ }
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const dots = (s) => String(s || "").replace(/-/g, ".");
  const daysTo = (k) => { const p = k.split("-").map(Number), t = today().split("-").map(Number); return Math.round((new Date(p[0], p[1] - 1, p[2]) - new Date(t[0], t[1] - 1, t[2])) / 86400000); };

  // ---------- 그곳의 상태 ----------
  // 둘 중 나중에 바꾼 쪽 값
  function latest(key) {
    let v = null, t = -1;
    ["him", "her"].forEach((w) => { const x = Store.pair(key, w), at = Store.pairTime(key, w); if (x != null && at > t) { v = x; t = at; } });
    return v;
  }
  function records(p) {
    const keys = p.keys.map((k) => k.toLowerCase());
    return Store.list("entries").filter((e) => { const s = ((e.place || "") + " " + (e.title || "") + " " + (e.tags || []).join(" ")).toLowerCase(); return keys.some((k) => s.indexOf(k) >= 0); })
      .sort((a, b) => (a.date < b.date ? -1 : 1));
  }
  // 따로 만든 누리집으로 이미 계획을 다 짜 둔 여행
  const FIXED = { sapporo: { from: "2026-12-03", to: "2026-12-06" }, gwtrip: { from: "2026-12-25", to: "2026-12-27" } };
  // 핀 여러 개가 같은 여행 계획 하나를 열어요 (p.trip). 대관령·태백산 → gwtrip
  const COMBO = { gwtrip: "대관령·태백산" };
  const tid = (p) => (p && p.trip) || (p && p.id);
  function planOf(id) {
    const v = latest("tp:" + id + ":plan");
    const base = FIXED[id] || null; // 미리 짜 둔 여행이 있는 곳 (삿포로)
    const o = v && typeof v === "object" ? v : {};
    return { from: o.from !== undefined ? o.from : base ? base.from : "", to: o.to !== undefined ? o.to : base ? base.to : "", items: Array.isArray(o.items) ? o.items : null };
  }
  // 돌려주는 값: { st: "been" 가 봤어요 | "soon" 갈 거예요 | "none" 아직, when 날짜 글, recs 그곳 기록들, d 남은 날 }
  function state(p) {
    const recs = records(p), mark = latest("mv:" + tid(p)), plan = planOf(tid(p));
    const marked = mark && typeof mark === "object" && mark.v;
    if (plan.from && plan.to && today() > plan.to) return { st: "been", when: dots(plan.from), recs, plan };
    if (recs.length) return { st: "been", when: dots(recs[0].date), recs, plan };
    if (marked) return { st: "been", when: mark.d ? dots(mark.d) : "가 봤어요", recs, plan };
    if (plan.from) { const d = daysTo(plan.from); return { st: "soon", when: d > 0 ? `D-${d}` : d === 0 ? "오늘 출발" : "여행 중", recs, plan, d }; }
    return { st: "none", when: "아직", recs, plan };
  }
  // 자료를 아직 조사 중인 곳(wip)은 지도에 안 보여요
  const placesOf = (m) => G.places[m].filter((p) => !p.wip);
  function find(id) {
    const all = G.places.korea.concat(G.places.world);
    const p = all.find((x) => x.id === id);
    if (p) return p;
    const ps = all.filter((x) => x.trip === id);
    if (!ps.length) return null;
    // 묶음 여행: 핀들의 이름표를 합쳐서 하나의 곳처럼
    return Object.assign({}, ps[0], { id, name: COMBO[id] || ps[0].name, keys: [].concat.apply([], ps.map((x) => x.keys)), trip: "" });
  }

  // ---------- 지도 그리기 ----------
  const PIN = { been: [".ooo.", "oRRRo", "oRWRo", "oRRRo", ".oRo.", "..o.."], soon: [".ooo.", "oYYYo", "oYWYo", "oYYYo", ".oYo.", "..o.."], none: [".ooo.", "oGGGo", "oGgGo", ".ooo."] };
  const PAL = { o: "#3b2a20", R: "#e8504f", Y: "#ffc83a", W: "#ffffff", G: "#a09aa8", g: "#6a6472", B: "#2f8fe0" };
  const PIN_SEL = ["..ooo..", ".oBBBo.", "oBBWBBo", "oBWWWBo", "oBBWBBo", ".oBBBo.", "..oBo..", "...o..."];
  let spots = []; // 눌렀을 때 찾으려고: [{ id, x, y }]
  // 한 번 누르면 고른 곳(sel)이 파랗게 표시되고 이름이 떠요. 같은 곳을 한 번 더 누르면 여행 화면이 열려요.
  let sel = null;
  // 확대·이동: 두 손가락으로 오므리고 벌리고, 한 손가락으로 끌어요. view = 화면 배율과 이동량
  const view = { s: 1, tx: 0, ty: 0 };
  let base = null, baseKey = "", geom = null, anim = 0;
  const CS = 8; // 바탕 지도 한 칸의 크기 (확대해도 도트가 또렷하게)
  // 바탕(땅과 바다)은 한 번만 그려 두고, 확대할 때는 그림만 키워요
  function paintBase(W, list) {
    const beenCc = {};
    if (mode === "world") {
      list.forEach(({ p, s }) => { if (s.st === "been") beenCc[p.cc] = 1; });
      beenCc.KOR = 1; // 우리가 사는 곳
    }
    const key = mode + "|" + Object.keys(beenCc).sort().join(",");
    if (base && baseKey === key) return base;
    const w = W.cols * CS, h = W.rows * CS, PX = CS;
    const b = document.createElement("canvas"); b.width = w; b.height = h;
    const c = b.getContext("2d");
    const g = W.grid, at = (r, q) => (r >= 0 && r < W.rows && q >= 0 && q < W.cols && g[r][q] !== "." ? g[r][q] : "");
    c.fillStyle = "#a9dcf7"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#c4e8fb";
    for (let r = 0; r < W.rows; r += 3) for (let q = (r * 5) % 7; q < W.cols; q += 7) if (!at(r, q) && !at(r, q + 1)) c.fillRect(q * PX, r * PX, PX * 2, PX / 2);
    const col = (ch) => (mode === "world" ? (beenCc[W.codes[ch]] ? ["#ffb3c9", "#e9879f"] : ["#efe2bd", "#cdbb8c"]) : ch === "K" ? ["#bfe59a", "#8fc46a"] : ["#e3dcc8", "#c9c0a8"]);
    for (let r = 0; r < W.rows; r++) for (let q = 0; q < W.cols; q++) { const k = at(r, q); if (!k) continue; const cc = col(k); c.fillStyle = at(r + 1, q) ? cc[0] : cc[1]; c.fillRect(q * PX, r * PX, PX, PX); }
    c.fillStyle = "rgba(59,42,32,.55)";
    for (let r = 0; r < W.rows; r++) for (let q = 0; q < W.cols; q++) {
      if (!at(r, q)) continue;
      if (!at(r - 1, q)) c.fillRect(q * PX, r * PX, PX, 2);
      if (!at(r + 1, q)) c.fillRect(q * PX, (r + 1) * PX - 2, PX, 2);
      if (!at(r, q - 1)) c.fillRect(q * PX, r * PX, 2, PX);
      if (!at(r, q + 1)) c.fillRect((q + 1) * PX - 2, r * PX, 2, PX);
    }
    base = b; baseKey = key;
    return b;
  }
  // 지도 위 한 점(배율 1 기준 화면 좌표)
  function mapXY(p) {
    const W = G[mode], w = geom.w, h = geom.mh;
    return mode === "world"
      ? [(((p.lon - W.lon0) % 360) + 360) % 360 / 360 * w, (W.lat0 - p.lat) / (W.lat0 - W.lat1) * h]
      : [(p.lon - W.lon0) / (W.lon1 - W.lon0) * w, (W.lat0 - p.lat) / (W.lat0 - W.lat1) * h];
  }
  function clampView() {
    if (!geom) return;
    view.s = Math.max(geom.smin, Math.min(mode === "world" ? 10 : 6, view.s));
    // 지도가 칸보다 작으면 가운데, 크면 칸 밖으로 안 나가게
    const mw = geom.w * view.s, mhh = geom.mh * view.s;
    view.tx = mw <= geom.w ? (geom.w - mw) / 2 : Math.min(0, Math.max(geom.w - mw, view.tx));
    view.ty = mhh <= geom.h ? (geom.h - mhh) / 2 : Math.min(0, Math.max(geom.h - mhh, view.ty));
    // 처음 크기보다 크게 보고 있을 때는 손가락 끌기가 지도를 옮겨요 (아니면 화면이 위아래로 움직여요)
    const cv = $("mapCv"); if (cv) cv.style.touchAction = mode === "world" || view.s > geom.smin + 0.01 ? "none" : "pan-y";
  }
  // 크기를 다시 재고 그려요 (화면 크기가 바뀌었을 때, 처음 열 때)
  function draw() {
    const cv = $("mapCv");
    if (!cv) return;
    const W = G[mode], box = Math.max(200, cv.parentNode.clientWidth);
    // 세계 지도는 화면 폭을 꽉 채우고 키를 키워요 (처음엔 우리나라 쪽이 가운데, 옆으로 끌어서 다른 곳)
    // 지도 칸 높이: 아래 목록이 넉넉히 보이게 화면의 40~45%쯤
    const vh = window.innerHeight || 700;
    const w = Math.floor(box), mh = box * W.rows / W.cols, h = mode === "world" ? Math.round(Math.min(box * 0.7, vh * 0.4)) : Math.round(Math.min(mh, vh * 0.45));
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (!geom || geom.w !== w || geom.mode !== mode) {
      geom = { w, h, mh, mode, smin: mode === "world" ? Math.max(1, h / mh) : Math.min(1, h / mh) };
      view.s = geom.smin; view.tx = (w - w * view.s) / 2; view.ty = 0;
      if (mode === "world") { const k = mapXY({ lon: 127, lat: 37 }); view.tx = w * 0.62 - k[0] * view.s; view.ty = h / 2 - k[1] * view.s; }
    }
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + "px"; cv.style.height = h + "px";
    geom.dpr = dpr;
    clampView();
    frame();
  }
  function frame() {
    const cv = $("mapCv");
    if (!cv || !geom) return;
    const W = G[mode], { w, h, dpr } = geom, c = cv.getContext("2d");
    const list = placesOf(mode).map((p) => ({ p, s: state(p) }));
    const b = paintBase(W, list);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingEnabled = false;
    c.fillStyle = "#a9dcf7"; c.fillRect(0, 0, w, h);
    c.drawImage(b, view.tx, view.ty, w * view.s, geom.mh * view.s);
    const at = (p) => { const [x, y] = mapXY(p); return [x * view.s + view.tx, y * view.s + view.ty]; };
    // 핀은 확대해도 너무 커지지 않게 (조금만 커져요)
    const s = Math.round((mode === "world" ? 2 : 3) * Math.min(1.8, 1 + (view.s - 1) * 0.15));
    const stamp = (rows, x, y, k) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === ".") continue; c.fillStyle = PAL[ch]; c.fillRect(Math.round(x - (row.length * k) / 2) + i * k, Math.round(y - rows.length * k) + j * k, k, k); } });
    spots = [];
    ["none", "soon", "been"].forEach((st) => list.filter((x) => x.s.st === st && x.p.id !== sel).forEach(({ p }) => { const [x, y] = at(p); if (x < -20 || y < -20 || x > w + 20 || y > h + 30) return; stamp(PIN[st], x, st === "none" ? y + s * 2 : y, s); spots.push({ id: p.id, x, y: y - s * 3 }); }));
    c.font = "10px NeoDunggeunmo, monospace"; c.textBaseline = "middle";
    const tag = (x, y, t, bg, fg, bd) => {
      const tw = c.measureText(t).width + 6;
      let lx = x + 7 + tw + 4 > w ? x - 10 - tw : x + 7, ly = y - 18;
      lx = Math.max(2, Math.min(w - tw - 6, lx)); ly = Math.max(2, Math.min(h - 18, ly));
      c.fillStyle = bd; c.fillRect(lx, ly, tw + 4, 15);
      c.fillStyle = bg; c.fillRect(lx + 2, ly + 2, tw, 11);
      c.fillStyle = fg; c.fillText(t, lx + 5, ly + 8);
    };
    // 이름표: 우리나라는 가 본 곳·갈 곳, 많이 확대하면 모든 곳
    const showAll = view.s >= (mode === "world" ? 3.4 : 2.2);
    list.filter((x) => x.p.id !== sel && (showAll || (mode === "korea" && x.s.st !== "none"))).forEach(({ p, s: st }) => {
      const [x, y] = at(p); if (x < 0 || y < 0 || x > w || y > h) return;
      tag(x, y, st.st === "soon" ? `${p.name} ${st.when}` : p.name, st.st === "soon" ? "#ffe9a8" : st.st === "been" ? "#fff8e6" : "#f3efe6", "#3b2a20", st.st === "none" ? "#8a7f8f" : "#3b2a20");
    });
    // 고른 곳: 파란 핀을 맨 위에, 이름과 "한 번 더" 안내
    const hit = sel && list.find((x) => x.p.id === sel);
    if (hit) {
      const [x, y] = at(hit.p), ss = s + 1;
      c.fillStyle = "rgba(47,143,224,.25)"; c.beginPath(); c.arc(x, y - ss * 3, ss * 6, 0, Math.PI * 2); c.fill();
      stamp(PIN_SEL, x, y, ss);
      spots.push({ id: hit.p.id, x, y: y - ss * 3 });
      tag(x, y - ss * 2, `${hit.p.name} · 한 번 더 누르면 열려요`, "#e3f1ff", "#14466e", "#2f8fe0");
    }
  }
  // 부드럽게 그곳으로 확대 (살짝 튕기듯 멈춰요)
  function flyTo(id) {
    const p = find(id); if (!p || !geom) return;
    const [mx, my] = mapXY(p);
    const s1 = Math.max(view.s, mode === "world" ? 4 : 2.2);
    const from = { s: view.s, tx: view.tx, ty: view.ty };
    const to = { s: s1, tx: geom.w / 2 - mx * s1, ty: geom.h / 2 - my * s1 };
    // 끝 위치도 지도 밖으로 안 나가게
    const keep = { s: view.s, tx: view.tx, ty: view.ty };
    Object.assign(view, to); clampView(); Object.assign(to, { tx: view.tx, ty: view.ty, s: view.s }); Object.assign(view, keep);
    const t0 = performance.now(), dur = 620;
    const ease = (t) => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }; // easeOutBack 살짝
    cancelAnimationFrame(anim);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      view.s = from.s + (to.s - from.s) * e; view.tx = from.tx + (to.tx - from.tx) * e; view.ty = from.ty + (to.ty - from.ty) * e;
      if (t >= 1) Object.assign(view, to);
      frame();
      if (t < 1) anim = requestAnimationFrame(step); else clampView();
    };
    anim = requestAnimationFrame(step);
  }
  function zoomAt(f, cx, cy) {
    const s0 = view.s, mx = (cx - view.tx) / s0, my = (cy - view.ty) / s0;
    view.s = s0 * f; clampView();
    view.tx = cx - mx * view.s; view.ty = cy - my * view.s; clampView(); frame();
  }
  function homeView() {
    if (!geom) return { s: 1, tx: 0, ty: 0 };
    const v = { s: geom.smin, tx: (geom.w - geom.w * geom.smin) / 2, ty: 0 };
    if (mode === "world") { const k = mapXY({ lon: 127, lat: 37 }); v.tx = geom.w * 0.62 - k[0] * v.s; v.ty = geom.h / 2 - k[1] * v.s; }
    return v;
  }
  function resetView(smooth) {
    if (!smooth) { geom = null; return; } // 다음 draw() 때 처음 크기로
    const from = { ...view }, to = homeView(), t0 = performance.now();
    const keep = { ...view }; Object.assign(view, to); clampView(); Object.assign(to, view); Object.assign(view, keep);
    cancelAnimationFrame(anim);
    const step = (now) => { const t = Math.min(1, (now - t0) / 420), e = 1 - Math.pow(1 - t, 3); view.s = from.s + (to.s - from.s) * e; view.tx = from.tx + (to.tx - from.tx) * e; view.ty = from.ty + (to.ty - from.ty) * e; frame(); if (t < 1) anim = requestAnimationFrame(step); else clampView(); };
    anim = requestAnimationFrame(step);
  }
  // 손가락: 한 손가락 끌기, 두 손가락 오므리기·벌리기, 살짝 누르기(탭)는 고르기
  function bindGestures(cv) {
    const pts = new Map();
    let pan = null, pinch = null, moved = false, downAt = 0;
    const pos = (ev) => { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
    cv.style.touchAction = "pan-y";
    cv.addEventListener("pointerdown", (ev) => {
      try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 손가락을 못 잡는 브라우저 */ }
      pts.set(ev.pointerId, pos(ev));
      cancelAnimationFrame(anim);
      if (pts.size === 1) { const p = pos(ev); pan = { x: p.x, y: p.y, tx: view.tx, ty: view.ty }; moved = false; downAt = performance.now(); }
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: view.s, mx: ((a.x + b.x) / 2 - view.tx) / view.s, my: ((a.y + b.y) / 2 - view.ty) / view.s };
        moved = true; pan = null;
      }
    });
    cv.addEventListener("pointermove", (ev) => {
      if (!pts.has(ev.pointerId)) return;
      pts.set(ev.pointerId, pos(ev));
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        view.s = pinch.s * d / pinch.d; clampView();
        view.tx = cx - pinch.mx * view.s; view.ty = cy - pinch.my * view.s; clampView(); frame();
      } else if (pan) {
        const p = pos(ev), dx = p.x - pan.x, dy = p.y - pan.y;
        if (Math.hypot(dx, dy) > 6) moved = true;
        if (moved && (mode === "world" || view.s > geom.smin + 0.01)) { view.tx = pan.tx + dx; view.ty = pan.ty + dy; clampView(); frame(); }
      }
    });
    const up = (ev) => {
      if (!pts.has(ev.pointerId)) return;
      const p = pos(ev);
      pts.delete(ev.pointerId);
      if (pts.size < 2) pinch = null;
      if (pts.size === 1) { const q = [...pts.values()][0]; pan = { x: q.x, y: q.y, tx: view.tx, ty: view.ty }; return; }
      if (pts.size === 0) {
        if (!moved && ev.type === "pointerup" && performance.now() - downAt < 600) tapAt(p.x, p.y);
        pan = null;
      }
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    // 컴퓨터: 마우스 휠로 확대
    cv.addEventListener("wheel", (ev) => { ev.preventDefault(); const p = pos(ev); zoomAt(ev.deltaY < 0 ? 1.25 : 0.8, p.x, p.y); }, { passive: false });
  }
  function tapAt(x, y) {
    let best = null, bd = 22;
    const cur = sel && spots.find((s) => s.id === sel);
    if (cur && Math.hypot(cur.x - x, cur.y - y) < 24) best = cur;
    else spots.forEach((s) => { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s; } });
    pick(best ? best.id : null, "map");
  }
  const pinSvg = (st) => {
    const rows = st === "none" ? [".ooo.", "ooooo", "ooooo", "ooooo", ".ooo.", "..o.."] : st === "sel" ? [".ooo.", "oBBBo", "oBWBo", "oBBBo", ".oBo.", "..o.."] : PIN[st];
    let r = "";
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== ".") r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${st === "none" ? "#2a2630" : PAL[row[x]]}"/>`; });
    return `<svg class="map-pin" width="25" height="30" viewBox="0 0 5 6" shape-rendering="crispEdges">${r}</svg>`;
  };

  function render() {
    const view = document.querySelector('.view[data-view="map"]');
    if (!view || !window.Store) return;
    const list = placesOf(mode).map((p) => ({ p, s: state(p) }));
    const been = list.filter((x) => x.s.st === "been").length;
    $("mapTabs").innerHTML = `<button class="chip${mode === "korea" ? " active" : ""}" data-map="korea">우리나라</button><button class="chip${mode === "world" ? " active" : ""}" data-map="world">세계</button>`;
    $("mapCount").textContent = `가 본 곳 ${been} / ${list.length}`;
    const order = { soon: 0, been: 1, none: 2 };
    const html = list.slice().sort((a, b) => order[a.s.st] - order[b.s.st] || (a.s.st === "soon" ? (a.s.d || 0) - (b.s.d || 0) : 0))
      .map(({ p, s }) => `<button class="deco-it map-it ${s.st}${p.id === sel ? " sel" : ""}" data-place="${esc(p.id)}">${pinSvg(p.id === sel ? "sel" : s.st)}<small class="nm">${esc(p.name)}</small><small class="wh">${esc(p.id === sel ? "한 번 더 ▶" : s.when)}</small></button>`).join("");
    if (window.MORPH) MORPH($("mapList"), html); else $("mapList").innerHTML = html;
    draw();
  }
  function open(id) { const p = find(id); if (window.Trip && p) Trip.open(p.trip ? find(p.trip) : p); }
  // 고르기: 처음 누르면 표시만, 같은 곳을 또 누르면 열기
  function pick(id, from) {
    if (id && id === sel) { open(id); return; }
    sel = id || null;
    render();
    if (!sel) return;
    flyTo(sel);
    // 지도는 늘 화면에 붙어 있어요. 지도에서 고르면 아래 목록 안에서만 그 칸이 보이게 살짝 굴려요 (화면은 그대로)
    if (from !== "list") { const L = $("mapList"), b = L && L.querySelector(`[data-place="${sel}"]`); if (b) { const top = b.offsetTop - L.offsetTop; if (top < L.scrollTop || top + b.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTo({ top: Math.max(0, top - 8), behavior: "smooth" }); } }
  }
  function bind() {
    const view = document.querySelector('.view[data-view="map"]');
    if (!view || view.dataset.bound) return;
    view.dataset.bound = "1";
    $("mapTabs").addEventListener("click", (ev) => { const b = ev.target.closest("[data-map]"); if (!b) return; mode = b.dataset.map; sel = null; geom = null; resetView(false); $("mapList").scrollTop = 0; try { sessionStorage.setItem("hsd.map", mode); } catch (e) { /* 괜찮아요 */ } render(); });
    $("mapList").addEventListener("click", (ev) => { const b = ev.target.closest("[data-place]"); if (b) pick(b.dataset.place, "list"); });
    // 지도: 한 번 누르면 고르고(그곳으로 확대), 두 손가락으로 확대·축소, 끌어서 옮기기
    bindGestures($("mapCv"));
    const zb = document.createElement("div"); zb.className = "map-zoom";
    zb.innerHTML = `<button data-z="in" aria-label="확대">+</button><button data-z="out" aria-label="축소">−</button><button data-z="home" aria-label="처음 크기">⟲</button>`;
    $("mapCv").parentNode.appendChild(zb);
    zb.addEventListener("click", (ev) => { const b = ev.target.closest("[data-z]"); if (!b || !geom) return; const k = b.dataset.z; if (k === "home") resetView(true); else zoomAt(k === "in" ? 1.6 : 1 / 1.6, geom.w / 2, geom.h / 2); });
    window.addEventListener("resize", () => { if (view.classList.contains("is-active")) draw(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (view.classList.contains("is-active")) draw(); });
  }
  if (window.Store) Store.onChange(() => { const v = document.querySelector('.view[data-view="map"]'); if (v && v.classList.contains("is-active")) render(); });
  document.addEventListener("DOMContentLoaded", bind);
  window.MapView = { view: () => ({ ...view }), render: () => { bind(); render(); }, state, find, latest, planOf, records, today, dots, daysTo, pinSvg };
})();
