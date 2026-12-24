// ============================================================
// 여행 화면 (trip.html?id=<곳>): 삿포로 여행 누리집과 같은 디자인으로 그려요.
// - 자료: data/trips/<곳>.js (조사해 둔 맛집, 볼거리, 쇼핑, 추천 코스, 가는 법, 비용, 알아 둘 것)
// - 둘이 같이 쓰는 값(여행 날짜, 찜, 체크, 우리가 더한 할 일)은 앱의 기록(parent.Store)에 써요.
//   앱 밖에서 이 화면만 열면 이 폰에만 저장돼요.
// - 화면: 아래 탭 [일정 · 가는 길 · 체크 · 더보기], 위 칸은 그 탭의 작은 탭이에요.
// - 뒤로 가기: 자세히 보기 창을 열 때만 방문 기록을 하나 쌓아요. 그래서 뒤로 가면 창 → 여행 화면 순서로 닫혀요.
// ============================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ID = (new URLSearchParams(location.search).get("id") || "").replace(/[^a-z]/g, "");

  // ---------- 앱과 이어 쓰기 ----------
  let H = null;
  try { if (window.parent !== window && window.parent.Store && window.parent.MapView) H = window.parent; } catch (e) { H = null; }
  // 앱 밖에서 열었을 때: 이 폰에만 저장
  const LS = {
    get(k) { try { return JSON.parse(localStorage.getItem("hsd.tv." + k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem("hsd.tv." + k, JSON.stringify(v)); } catch (e) { /* 저장 못 하는 곳 */ } },
  };
  const S = H ? H.Store : {
    me: () => "him",
    pair: (k, w) => (w === "him" ? LS.get(k) : null),
    pairTime: (k, w) => (w === "him" && LS.get(k) != null ? 1 : -1),
    setPair: (k, w, v) => LS.set(k, v),
    list: () => [],
  };
  const me = () => (S.me && S.me()) || "him";
  const latest = (k) => (H ? H.MapView.latest(k) : S.pair(k, "him"));
  const P = (H && H.MapView.find(ID)) || { id: ID, name: "", cc: "", keys: [] };
  const key = (k) => `tp:${ID}:${k}`;
  let D = null;
  // 안(A안·B안 …): 자료에 variants 가 있으면 머리에 전환 단추가 떠요.
  // 항목에 v: "A" 처럼 적어 두면 그 안을 골랐을 때만 보이고, v 가 없으면 늘 보여요.
  // 글로만 된 목록(할 일, 짐, 다니기)은 "A안: …" 처럼 시작하는 줄을 그 안의 것으로 봐요.
  // D0 = 받아 온 자료 그대로, D = 고른 안으로 거른 자료. 고른 안은 이 폰에만 기억해요.
  let D0 = null, vsel = "";
  const VKEY = "variant." + ID;
  function applyVariant() {
    D = D0;
    const vs = D0 && D0.variants;
    if (!vs || !vs.length || !vsel) return;
    const keep = (x) => {
      if (typeof x === "string") { const m = /^([A-Z])안/.exec(x.trim()); return !m || m[1] === vsel; }
      return !x || !x.v || x.v === vsel;
    };
    const f = (a) => (Array.isArray(a) ? a.filter(keep) : a);
    const o = Object.assign({}, D0);
    ["sights", "food", "shop", "cost", "info", "getting", "areas", "phones", "around", "todo", "pack", "courses"].forEach((k) => { if (D0[k]) o[k] = f(D0[k]); });
    if (D0.route) o.route = Object.assign({}, D0.route, { days: f(D0.route.days), extra: f(D0.route.extra || []) });
    if (D0.picks) o.picks = Object.assign({}, D0.picks, { groups: f(D0.picks.groups) });
    const cur = vs.find((x) => x.id === vsel);
    if (cur) ["tagline", "best", "stay"].forEach((k) => { if (cur[k]) o[k] = cur[k]; });
    D = o;
  }

  function plan() {
    if (H) return H.MapView.planOf(ID);
    const v = latest(key("plan")) || {};
    return { from: v.from || "", to: v.to || "", items: v.items || null };
  }
  function savePlan(patch) { const p = plan(); S.setPair(key("plan"), me(), Object.assign({ from: p.from, to: p.to, items: p.items || [] }, patch)); }
  function state() {
    if (H) return H.MapView.state(P);
    const p = plan();
    return p.from ? { st: "soon", when: "", recs: [], plan: p } : { st: "none", when: "", recs: [], plan: p };
  }
  // 찜: 둘 중 한 사람이라도 찜하면 별
  function stars() {
    const o = {};
    ["him", "her"].forEach((w) => { const v = S.pair(key("star"), w); if (v && typeof v === "object") Object.keys(v).forEach((n) => { if (v[n]) o[n] = 1; }); });
    return o;
  }
  function toggleStar(name) {
    const mine = Object.assign({}, S.pair(key("star"), me()) || {});
    const on = !!stars()[name];
    if (on) {
      delete mine[name];
      // 상대가 찜한 것을 끄면 상대 쪽 것도 꺼요 (둘이 같이 보는 별이에요)
      const other = me() === "him" ? "her" : "him", ov = S.pair(key("star"), other);
      if (H && ov && typeof ov === "object" && ov[name]) { const o2 = Object.assign({}, ov); delete o2[name]; S.setPair(key("star"), other, o2); }
    } else mine[name] = 1;
    S.setPair(key("star"), me(), mine);
    toast(on ? "찜을 뺐어요" : "찜했어요 · 같이 보여요");
  }
  // 고르기: 묶음(숙소, 배, 산행 코스 …)마다 사람마다 하나씩 골라요 { <묶음 id>: <고른 것 id> }
  const WHO = { him: "석영", her: "예은" };
  function picks() { const o = {}; ["him", "her"].forEach((w) => { const v = S.pair(key("pick"), w); o[w] = v && typeof v === "object" ? v : {}; }); return o; }
  function togglePick(g, id) {
    const v = Object.assign({}, S.pair(key("pick"), me()) || {});
    if (v[g] === id) delete v[g]; else v[g] = id;
    S.setPair(key("pick"), me(), v);
    toast(v[g] === id ? "골랐어요 · 같이 보여요" : "고른 걸 뺐어요");
  }
  // 체크: 항목마다 나중에 누른 쪽
  function checks() {
    const o = {};
    ["him", "her"].forEach((w) => { const v = S.pair(key("chk"), w); if (v && typeof v === "object") Object.keys(v).forEach((k) => { const x = v[k]; if (Array.isArray(x) && (!o[k] || x[1] > o[k][1])) o[k] = x; }); });
    return o;
  }
  function setCheck(k, on) { const v = Object.assign({}, S.pair(key("chk"), me()) || {}); v[k] = [on ? 1 : 0, Date.now()]; S.setPair(key("chk"), me(), v); }
  function own() { const v = latest(key("own")); return v && typeof v === "object" ? { todo: (v.todo || []).slice(), pack: (v.pack || []).slice() } : { todo: [], pack: [] }; }
  function saveOwn(o) { S.setPair(key("own"), me(), o); }

  // ---------- 작은 도구 ----------
  const abroad = () => !!P.cc;
  const mapUrl = (q) => (abroad() ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q) : "https://map.naver.com/p/search/" + encodeURIComponent(q));
  // 사진: 위키미디어 공용 파일 이름이면 그 주소로 바꾸고, 이미 주소(http…)면 그대로 써요
  const wimg = (f, w) => (/^https?:\/\//.test(f) ? f : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${w || 500}`);
  const won = (n) => Number(n || 0).toLocaleString("ko-KR");
  const telHref = (t) => "tel:" + String(t).replace(/[^0-9+]/g, "");
  const WD = ["일", "월", "화", "수", "목", "금", "토"];
  const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return d; };
  const md = (d) => `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  const dots = (iso) => (iso ? iso.replace(/-/g, ".") : "");
  let toastT = 0;
  function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 1800); }
  function copy(text) {
    const done = () => toast("복사했어요");
    try { navigator.clipboard.writeText(text).then(done, () => toast(text)); } catch (e) { toast(text); }
  }

  // 종류마다 그림과 색
  const FOODK = { "식사": { k: "meal", e: "🍚" }, "술": { k: "drink", e: "🍶" }, "디저트·카페": { k: "sweet", e: "🍰" } };
  const CATE = { "바다": "🌊", "산": "⛰️", "야경": "🌃", "역사": "🏯", "거리": "🚶", "체험": "🎡", "전망": "🔭", "섬": "🏝️", "사찰": "🛕", "시장": "🧺", "자연": "🌿", "미술관·박물관": "🖼️", "테마파크": "🎢" };
  const kindOf = (kind, x) => (kind === "food" ? FOODK[x.kind] || { k: "meal", e: "🍽️" } : kind === "sight" ? { k: "sight", e: CATE[x.cat] || "📍" } : { k: "shop", e: "🛍️" });
  const tagOf = (kind, x) => (kind === "food" ? `${kindOf(kind, x).e} ${x.kind || "맛집"}` : kind === "sight" ? `${kindOf(kind, x).e} ${x.cat || "볼거리"}` : "🛍️ 쇼핑");
  const list = (kind) => (D ? (kind === "food" ? D.food : kind === "sight" ? D.sights : D.shop) || [] : []);
  // 코스에 나온 이름으로 볼거리·맛집 찾기
  function findItem(name) {
    if (!D || !name) return null;
    const n = String(name).trim();
    for (const kind of ["sight", "food", "shop"]) { const i = list(kind).findIndex((x) => x.name === n); if (i >= 0) return { kind, i, x: list(kind)[i] }; }
    const base = (s) => String(s).replace(/\s*\(.*?\)\s*/g, "").trim();
    for (const kind of ["sight", "food", "shop"]) { const i = list(kind).findIndex((x) => base(x.name) && (base(x.name) === base(n) || (base(n).length > 2 && base(x.name).indexOf(base(n)) === 0))); if (i >= 0) return { kind, i, x: list(kind)[i] }; }
    return null;
  }
  // 사진을 못 받으면 종류 그림으로 바꿔요
  const imgTag = (f, w, cls, e) => `<img ${cls ? `class="${cls}" ` : ""}src="${esc(wimg(f, w))}" loading="lazy" referrerpolicy="no-referrer" alt="" onerror="this.outerHTML='<div class=&quot;ph&quot;>${e || "📍"}</div>'">`;

  // ---------- 화면 상태 ----------
  const ui = { view: "day", sub: { day: "intro", way: "getting", check: "todo", more: "" }, course: 0, day: 0, kf: "" };
  function views() {
    const more = [];
    if (D && D.info && D.info.length) more.push(["info", "ℹ️ 알아 둘 것"]);
    if (D && D.phrases && D.phrases.length) more.push(["say", "🗣️ 현지 말"]);
    if (D && D.cost && D.cost.length) more.push(["cost", "💴 비용"]);
    if (D && D.phones && D.phones.length) more.push(["tel", "☎️ 연락처"]);
    more.push(["when", "🗓️ 언제 갈까"], ["us", "💑 우리"]);
    return {
      day: [["intro", "✨ 한눈에"], ["plan", "📅 일정"]].concat(D && D.packGroups ? [["pack", "🎒 준비물"]] : []).concat([ ["food", "🍽️ 맛집"], ["shop", "🛍️ 쇼핑"], ["sight", "📍 볼거리"]]),
      way: (D && D.route ? [["route", "🗺️ 동선 지도"]] : []).concat(D && D.picks ? [["pick", D.picks.label || "🏨🎣 숙소·배 고르기"]] : []).concat([["getting", abroad() ? "✈️ 가는 법" : "🚄 가는 법"], ["around", "🚌 다니기"], ["areas", "🏨 숙소 동네"]]),
      check: [["todo", "✅ 할 일"], ["pack", "🎒 준비물"]],
      more,
    };
  }

  // ---------- 그리기 ----------
  function head() {
    const st = state(), p = plan();
    $("ttl").textContent = P.name ? `${P.name} 여행` : "여행";
    document.title = `${P.name} 여행`;
    $("sub").textContent = p.from ? `${dots(p.from)}${p.to && p.to !== p.from ? " – " + dots(p.to).slice(5) : ""}` : (D && D.tagline) || "";
    const vs = (D0 && D0.variants) || [];
    let vw = $("vsw");
    // 예전 trip.html 이 남아 있는 폰에서도 단추가 뜨게, 자리가 없으면 만들어요
    if (!vw && vs.length) { vw = document.createElement("nav"); vw.className = "vsw"; vw.id = "vsw"; $("seg").parentNode.insertBefore(vw, $("seg")); }
    if (vw) vw.innerHTML = vs.length ? vs.map((x) => `<button data-var="${esc(x.id)}" aria-pressed="${vsel === x.id}">${esc(x.label)}</button>`).join("") + `<button data-var="" aria-pressed="${!vsel}">전체</button>` : "";
    const dd = $("dday");
    dd.className = "dday" + (st.st === "soon" ? "" : " dim");
    dd.textContent = st.st === "soon" ? st.when : st.st === "been" ? "가 봤어요" : "";
  }
  function seg() {
    const v = views()[ui.view];
    if (!v.some((x) => x[0] === ui.sub[ui.view])) ui.sub[ui.view] = v[0][0];
    $("seg").innerHTML = v.map(([k, n]) => `<button data-sub="${k}" aria-selected="${ui.sub[ui.view] === k}">${esc(n)}</button>`).join("");
    document.querySelectorAll("#bn button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.v === ui.view)));
  }
  // anim: 탭을 바꿀 때만 살짝 올라오는 움직임 (찜·체크 때는 가만히)
  function render(anim) {
    head(); seg();
    const sub = ui.sub[ui.view];
    const fn = {
      intro: vIntro, plan: vPlan, food: () => vCards("food"), shop: () => vCards("shop"), sight: () => vCards("sight"),
      getting: vGetting, around: vAround, areas: vAreas, pick: vPick, todo: () => vCheck("todo"), pack: () => vCheck("pack"),
      info: vInfo, say: vSay, cost: vCost, tel: vTel, when: vWhen, us: vUs, route: vRoute,
    }[sub];
    $("main").innerHTML = `<section class="view"><div class="sub${sub === "plan" ? " plan" : ""}${anim ? "" : " still"}" data-sub="${sub}">${D ? fn() : `<p class="empty">${loadFail ? "이곳 자료는 아직 준비 중이에요" : "불러오는 중…"}</p>`}</div></section>`;
    if (sub === "intro") bindIntro();
    if (sub === "route" && D) initRoute();
  }

  // 동선 지도 (D.route): 날짜마다 다른 색 선으로 장소를 이어요. 선은 곧게 이은 그림이고, 실제 길은 지도 앱으로 봐요.
  // 지도 그림은 Leaflet + OpenStreetMap 을 쓰고, 못 불러오면 아래 글 목록만 보여요.
  let rmap = null, rday = "all";
  function vRoute() {
    const R = D.route, pl = R.places;
    const nm = (k) => (pl[k] ? pl[k][2] : k);
    let h = `<div class="rchips" id="rchips"><button data-rday="all" aria-pressed="${rday === "all"}">전체</button>` +
      R.days.map((d, i) => `<button data-rday="${i}" aria-pressed="${String(rday) === String(i)}" style="--rc:${esc(d.color)}">${esc(d.label)}</button>`).join("") + `</div>`;
    h += `<div class="rmap" id="rmap"><p class="empty">지도 불러오는 중…</p></div>`;
    if (R.note) h += `<p class="hint">${esc(R.note)}</p>`;
    h += `<ul class="gas">` + R.days.map((d) => `<li><span class="tg ic rdot" style="background:${esc(d.color)}"></span><div><b>${esc(d.label)}</b><span class="sn">${d.path.map((k) => esc(nm(k))).join(" → ")}</span></div></li>`).join("");
    (R.extra || []).forEach((x) => { h += `<li><span class="tg ic rdot gray"></span><div><b>${esc(nm(x.id))}</b><span class="sn">${esc(x.note || "")}</span></div></li>`; });
    return h + `</ul>`;
  }
  let lfWait = null;
  function leaflet() {
    if (window.L) return Promise.resolve();
    if (lfWait) return lfWait;
    lfWait = new Promise((ok, no) => {
      // 그림 규칙(css)과 코드(js)가 둘 다 와야 이름표 자리가 맞아요
      let n = 0; const one = () => { if (++n === 2) ok(); };
      const c = document.createElement("link"); c.rel = "stylesheet"; c.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"; c.onload = one; c.onerror = one; document.head.appendChild(c);
      const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"; s.onload = one; s.onerror = () => { lfWait = null; no(); }; document.head.appendChild(s);
    });
    return lfWait;
  }
  function initRoute() {
    const box = $("rmap"); if (!box) return;
    leaflet().then(() => {
      if (!document.body.contains(box)) return;
      box.innerHTML = "";
      if (rmap) { try { rmap.remove(); } catch (e) { /* 이미 지워졌어요 */ } }
      const R = D.route, pl = R.places, far = R.far || [];
      rmap = L.map(box, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, tap: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap" }).addTo(rmap);
      const sel = rday === "all" ? R.days.map((_, i) => i) : [Number(rday)];
      const shown = {}, fit = [];
      sel.forEach((i) => {
        const d = R.days[i], pts = d.path.map((k) => pl[k]).filter(Boolean).map((p) => [p[0], p[1]]);
        L.polyline(pts, { color: d.color, weight: 4, opacity: 0.85, dashArray: rday === "all" ? "8 6" : null }).addTo(rmap);
        d.path.forEach((k, n) => {
          const p = pl[k]; if (!p) return;
          if (far.indexOf(k) < 0 || rday !== "all") fit.push([p[0], p[1]]);
          (shown[k] = shown[k] || { c: d.color, steps: [] }).steps.push(d.label + " " + (n + 1) + "번째");
        });
      });
      // 회색 점(선택지)은 전체 보기, 또는 x.day 날짜를 볼 때만 보여요. 그날 보기에서는 지도 범위를 넓히지 않아요.
      (R.extra || []).forEach((x) => { const p = pl[x.id]; if (!p || shown[x.id]) return; if (rday !== "all" && String(x.day) !== rday) return; shown[x.id] = { c: "#8a94a3", steps: [x.note || ""], gray: 1 }; if (rday === "all") fit.push([p[0], p[1]]); });
      Object.keys(shown).forEach((k) => {
        const p = pl[k], o = shown[k];
        const mk = L.circleMarker([p[0], p[1]], { radius: o.gray ? 6 : 8, color: "#fff", weight: 2, fillColor: o.c, fillOpacity: 1 }).addTo(rmap);
        // 전체 보기에서는 붙어 있는 곳(p[4])의 이름표를 숨겨요. 그날만 보면 다 보여요.
        // p[5]: 전체 보기에서만 쓰는 이름표 방향(겹칠 때)
        const dir = (rday === "all" && p[5]) || p[3] || "right";
        if (!(p[4] && rday === "all")) mk.bindTooltip(esc(p[2]), { permanent: true, direction: dir, offset: [dir === "left" ? -8 : dir === "right" ? 8 : 0, dir === "top" ? -8 : dir === "bottom" ? 8 : 0], className: "rtip" + (o.gray ? " gray" : "") });
        mk.bindPopup(`<b>${esc(p[2])}</b><br>${o.steps.map(esc).join("<br>")}`);
      });
      // 멀리 있는 곳(서울)이 없는 날은 옆 여백을 넓혀서 이름표가 안 잘리게 해요.
      const wide = !Object.keys(shown).some((k) => far.indexOf(k) >= 0);
      if (fit.length) rmap.fitBounds(fit, { padding: [wide ? 100 : 56, 36] });
    }).catch(() => { box.innerHTML = `<p class="empty">지도를 못 불러왔어요. 아래 목록을 봐 주세요.</p>`; });
  }
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-rday]"); if (!b) return;
    rday = b.dataset.rday;
    document.querySelectorAll("#rchips [data-rday]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.rday === rday)));
    initRoute();
  });

  // 한눈에: 큰 사진을 옆으로 넘기며 "이런 곳이고, 이런 걸 보고, 이런 걸 먹는구나" 감 잡기
  function vIntro() {
    const slides = [];
    const sights = list("sight").map((x, i) => ({ x, i })), foods = list("food").map((x, i) => ({ x, i }));
    sights.filter((o) => o.x.img).slice(0, 6).forEach((o) => slides.push({ k: "sight", i: o.i, img: o.x.img, tag: `📍 이런 걸 봐요 · ${o.x.cat || "볼거리"}`, name: o.x.name, desc: o.x.desc || "", e: CATE[o.x.cat] || "📍" }));
    foods.filter((o) => o.x.img && o.x.kind === "식사").slice(0, 3).concat(foods.filter((o) => o.x.img && o.x.kind !== "식사").slice(0, 1))
      .forEach((o) => slides.push({ k: "food", i: o.i, img: o.x.img, tag: `🍽️ 이런 걸 먹어요 · ${(o.x.menu && o.x.menu[0]) || o.x.kind || ""}`, name: o.x.name, desc: o.x.what || "", e: kindOf("food", o.x).e, ref: 1 }));
    // 사진이 적은 곳은 사진 없는 볼거리도 그림 카드로 채워요
    if (slides.length < 5) sights.filter((o) => !o.x.img).slice(0, 5 - slides.length).forEach((o) => slides.push({ k: "sight", i: o.i, img: "", tag: `📍 이런 걸 봐요 · ${o.x.cat || "볼거리"}`, name: o.x.name, desc: o.x.desc || "", e: CATE[o.x.cat] || "📍" }));
    let h = "";
    if (slides.length) {
      h += `<div class="ic-wrap"><div class="ic" id="ic">` + slides.map((sl, n) => `<button class="ic-s" data-open="${sl.k}:${sl.i}">${sl.img ? imgTag(sl.img, 960, "", sl.e) : `<div class="ph">${sl.e}</div>`}<div class="ic-t"><span class="mood">${esc(sl.tag)}</span><h2>${esc(sl.name)}</h2>${sl.desc ? `<p>${esc(sl.desc)}</p>` : ""}${sl.ref ? `<small>참고 사진 · 이 집 사진은 아니에요</small>` : ""}</div></button>`).join("") + `</div>` +
        `<div class="ic-n"><b id="icN">1</b> / ${slides.length}</div><div class="ic-dots" id="icDots">${slides.map((_, n) => `<i${n ? "" : ` class="on"`}></i>`).join("")}</div></div>`;
      h += `<p class="hint ic-hint">← 옆으로 넘겨 보세요 · 누르면 자세히 →</p>`;
    }
    // 아래: 간단한 소개
    const meals = foods.filter((o) => o.x.kind === "식사").map((o) => (o.x.menu && o.x.menu[0] ? String(o.x.menu[0]).replace(/\s*\(.*?\)\s*/g, "") : "")).filter(Boolean);
    const eat = [...new Set(meals)].slice(0, 5);
    const see = sights.slice(0, 5).map((o) => String(o.x.name).replace(/\s*\(.*?\)\s*/g, ""));
    const g0 = (D.getting || [])[0];
    const sum = (D.cost || []).reduce((a, x) => a + (Number(x.won) || 0), 0);
    h += `<div class="sub-in"><h3 class="ic-tl">${esc(D.tagline || P.name)}</h3>`;
    if (D.best) h += `<p class="ic-p">${esc(D.best)}</p>`;
    h += `<ul class="gas ic-facts">`;
    if (see.length) h += `<li><span class="tg ic">📍</span><div><b>이런 걸 봐요</b><span class="sn">${esc(see.join(" · "))}</span></div></li>`;
    if (eat.length) h += `<li><span class="tg ic">🍽️</span><div><b>이런 걸 먹어요</b><span class="sn">${esc(eat.join(" · "))}</span></div></li>`;
    if (D.stay) h += `<li><span class="tg ic">🗓️</span><div><b>며칠이 좋을까</b><span class="sn">${esc(D.stay)}</span></div></li>`;
    if (g0) h += `<li><span class="tg ic">${modeIc(g0.mode || "")}</span><div><b>가는 길</b><span class="sn">${esc([g0.mode, g0.time].filter(Boolean).join(" · "))}</span></div></li>`;
    if (sum) h += `<li><span class="tg ic">💴</span><div><b>둘이서 대략</b><span class="sn">약 ${won(Math.round(sum / 10000))}만 원 · ${esc(D.costNote || "1박 2일쯤")} (어림)</span></div></li>`;
    h += `</ul><div class="strow ic-go"><button data-go="plan">📅 추천 코스 보기</button><button data-go="food">🍽️ 맛집 보기</button><button data-go="sight">📍 볼거리 보기</button></div></div>`;
    const TH = window.TripTheme;
    if (TH && TH.intro) h = TH.intro({ D, plan: plan(), who: WHO }) + h;
    return h;
  }
  // 넘길 때 몇 번째인지 표시
  function bindIntro() {
    const ic = $("ic"); if (!ic) return;
    ic.addEventListener("scroll", () => {
      const n = Math.round(ic.scrollLeft / Math.max(1, ic.clientWidth));
      const nb = $("icN"); if (nb) nb.textContent = String(n + 1);
      document.querySelectorAll("#icDots i").forEach((d, k) => d.classList.toggle("on", k === n));
    }, { passive: true });
  }

  // 일정: 추천 코스를 날마다 타임라인으로
  function vPlan() {
    const cs = D.courses || [];
    if (!cs.length) return `<p class="empty">추천 코스가 아직 없어요</p>`;
    const ci = Math.min(ui.course, cs.length - 1), c = cs[ci], days = c.days || [];
    const di = Math.min(ui.day, Math.max(0, days.length - 1)), day = days[di] || { stops: [] };
    const p = plan();
    const firstImg = (dy) => { for (const s of (dy && dy.stops) || []) { const it = findItem(s.name); if (it && it.x.img) return it.x.img; } return ""; };
    const anyImg = (list("sight").find((x) => x.img) || {}).img || "";
    const heroImg = firstImg(day) || anyImg;
    const parts = (t, i) => { const m = String(t || "").match(/^(\d+\s*일차|하루|당일)\s*[(:·\-–]?\s*(.*?)\)?\s*$/); return m ? [m[1].replace(/\s+/g, ""), m[2]] : [`${i + 1}일차`, t || ""]; };
    const short = (t) => { const s = String(t).replace(/\s*\(.*?\)\s*/g, "").replace(/\s*코스\s*/g, " ").trim(); return s.length > 14 ? s.slice(0, 13) + "…" : s; };
    let h = `<div class="hero" ${heroImg ? `data-lb="${esc(heroImg)}" data-cap="${esc(c.title)}"` : ""}>${heroImg ? imgTag(heroImg, 960, "on") : ""}<div class="hero-t re"><span class="mood">${esc(D.tagline || "추천 코스")}</span><h1>${esc(c.title)}</h1>${D.stay ? `<p>${esc(D.stay)}</p>` : ""}</div></div>`;
    if (cs.length > 1) h += `<div class="schips cchips">${cs.map((x, i) => `<button data-course="${i}" aria-pressed="${i === ci}">${esc(short(x.title))}</button>`).join("")}</div>`;
    if (days.length > 1) {
      h += `<div class="days${days.length > 4 ? " many" : ""}" style="grid-template-columns:repeat(${Math.min(days.length, 4)},1fr)">` + days.map((dy, i) => {
        const [a, b] = parts(dy.title, i), im = firstImg(dy) || anyImg;
        const top = p.from ? md(addDays(p.from, i)) : a, bot = p.from ? `${WD[addDays(p.from, i).getDay()]}${b ? " · " + b : ""}` : b;
        return `<button data-day="${i}" aria-pressed="${i === di}" ${im ? `style="--im:url('${esc(wimg(im, 500))}')"` : ""}><b>${esc(top)}</b><span>${esc(bot)}</span></button>`;
      }).join("") + `</div>`;
    }
    h += `<ol class="tl">` + (day.stops || []).map((s, i) => {
      const it = findItem(s.name), ic = it ? kindOf(it.kind, it.x).e : /공항|역|항|터미널|이동|출발|도착|돌아/.test(s.name) ? "🚉" : "📍";
      return `<li class="in" style="--i:${i}"><time>${esc(s.t || "")}</time><div class="sb"><div class="sh"><span class="ic">${ic}</span>${esc(s.name)}</div>${s.note ? `<div class="sn">${esc(s.note)}</div>` : ""}${it ? `<div class="strip">${tile(it)}</div>` : ""}</div></li>`;
    }).join("") + `</ol>`;
    h += `<p class="hint" style="padding:0 16px 18px">조사해서 짜 본 코스예요. 카드를 누르면 자세히 볼 수 있어요. 여행 날짜는 더보기 › 우리에서 정해요.</p>`;
    return h;
  }
  function tile(it) {
    const x = it.x, k = kindOf(it.kind, x);
    const pic = x.img ? `<button class="ti" tabindex="-1">${imgTag(x.img, 200, "", k.e)}</button>` : `<span class="ph">${k.e}</span>`;
    return `<div class="tile" data-open="${it.kind}:${it.i}">${pic}<div class="tn">${esc(x.name)}</div><div class="ta"><a class="map" href="${esc(mapUrl(x.map || x.name))}" target="_blank" rel="noopener">지도</a>${x.phone ? `<a class="tel" href="${esc(telHref(x.phone))}">${esc(x.phone)}</a>` : ""}</div></div>`;
  }
  // 맛집·쇼핑·볼거리: 카드 두 줄
  function card(kind, x, i, st) {
    const k = kindOf(kind, x), on = !!st[x.name];
    // 맛집·쇼핑 사진은 그 집 사진이 아니라 대표 메뉴를 보여 주는 참고 사진이에요
    const pic = x.img ? imgTag(x.img, 500, "", k.e) + (x.imgRef ? `<div class="fcn3">참고 사진</div>` : "") : `<div class="ph">${k.e}</div>`;
    const line1 = kind === "food" ? (x.menu && x.menu[0]) || x.what || "" : kind === "sight" ? x.desc || "" : x.what || "";
    const line2 = kind === "shop" ? x.tip || "" : x.hours ? `🕐 ${x.hours}${x.closed ? " · " + x.closed : ""}` : kind === "sight" && x.fee ? `💴 ${x.fee}` : x.area ? `📍 ${x.area}` : "";
    return `<button class="fc k-${k.k}" data-k="${k.k}" data-open="${kind}:${i}"><div class="fci">${pic}<span class="ktag">${esc(tagOf(kind, x))}</span><span class="stb" role="button" aria-label="찜" data-star="${esc(x.name)}"><span class="${on ? "y" : "e"}">${on ? "★" : "☆"}</span></span></div><div class="fcn">${esc(x.name)}</div>${line1 ? `<div class="fcm">${esc(line1)}</div>` : ""}${line2 ? `<div class="fch">${esc(line2)}</div>` : ""}</button>`;
  }
  function vCards(kind) {
    const items = list(kind).map((x, i) => ({ x, i })), st = stars();
    if (!items.length) return `<p class="empty">아직 자료가 없어요</p>`;
    let h = "";
    let shown = items;
    if (kind === "food") {
      h += `<div class="kchips" role="group" aria-label="종류">${[["", "k-all", "전체"], ["meal", "k-meal", "🍚 식사"], ["drink", "k-drink", "🍶 술"], ["sweet", "k-sweet", "🍰 디저트·카페"]].map(([k, c, t]) => `<button data-kf="${k}" class="${c}" aria-pressed="${ui.kf === k}">${t}</button>`).join("")}</div>`;
      if (ui.kf) shown = items.filter((o) => kindOf("food", o.x).k === ui.kf);
    }
    const starred = shown.filter((o) => st[o.x.name]);
    h += `<div class="fa">`;
    if (starred.length) h += `<h3 class="sec stsec">⭐ 찜한 곳 <small>둘이 같이 보여요</small></h3><div class="fgrid stgrid">${starred.map((o) => card(kind, o.x, o.i, st)).join("")}</div>`;
    // 무리 짓기: 맛집은 종류, 볼거리는 분류
    const groups = [];
    const gkey = (o) => (kind === "food" ? o.x.kind || "맛집" : kind === "sight" ? o.x.cat || "볼거리" : "쇼핑");
    shown.forEach((o) => { const g = gkey(o); let G = groups.find((z) => z.g === g); if (!G) groups.push(G = { g, l: [] }); G.l.push(o); });
    groups.forEach((G) => {
      const e = kind === "food" ? (FOODK[G.g] || { e: "🍽️" }).e : kind === "sight" ? CATE[G.g] || "📍" : "🛍️";
      h += `<h3 class="sec">${e} ${esc(G.g)} <small>${G.l.length}곳</small></h3><div class="fgrid">${G.l.map((o) => card(kind, o.x, o.i, st)).join("")}</div>`;
    });
    h += `</div>`;
    return h;
  }

  // 가는 길
  const modeIc = (m) => (/비행|항공/.test(m) ? "✈️" : /KTX|SRT|ITX|기차|열차|철도|레일/.test(m) ? "🚄" : /배|여객선|페리|쾌속선|카페리|보트/.test(m) ? "⛴️" : /지하철|전철|MRT|메트로|BTS/.test(m) ? "🚇" : /버스/.test(m) ? "🚌" : /택시|그랩|공항/.test(m) ? "🚕" : /차|렌터카|자동차/.test(m) ? "🚗" : "🧭");
  function vGetting() {
    const g = D.getting || [];
    if (!g.length) return `<p class="empty">아직 자료가 없어요</p>`;
    return `<h3 class="sec">${abroad() ? "인천공항에서" : P.id === "seoul" ? "서울 안에서" : "서울에서"}</h3><ul class="gas">` + g.map((x) => {
      const route = x.from && x.to ? `${x.from} → ${x.to}` : x.from || x.to || "";
      const meta = [x.time, x.cost].filter(Boolean).join(" · ");
      return `<li><span class="tg ic">${modeIc(x.mode || "")}</span><div><b>${esc(x.mode || "")}${route ? ` · ${esc(route)}` : ""}</b>${meta ? `<span class="sn">${esc(meta)}</span>` : ""}${x.note ? `<span class="sn">${esc(x.note)}</span>` : ""}</div></li>`;
    }).join("") + `</ul>`;
  }
  const vAround = () => ((D.around || []).length ? `<ul class="steps">${D.around.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="empty">아직 자료가 없어요</p>`);
  // 고르기 화면: 사진, 좋은 점·아쉬운 점, 후기, 둘이 고른 표시. 묶음마다 icon(사진 없을 때 그림), link(바깥 링크 이름)를 줄 수 있어요
  function vPick() {
    const K = D.picks, pk = picks(), mine = me();
    let h = `<p class="hint">${esc(K.note || "")}</p>`;
    K.groups.forEach((g) => {
      const name = (id) => { const x = g.items.find((y) => y.id === id); return x ? x.name : ""; };
      const a = pk.him[g.id], b = pk.her[g.id];
      const same = a && a === b;
      h += `<h3 class="sec">${esc(g.title)} <small>${g.items.length}곳</small></h3><p class="hint">${esc(g.sub || "")}</p>`;
      h += `<div class="pksum${same ? " same" : ""}">${same ? `💞 둘 다 <b>${esc(name(a))}</b>` : `<span>💙 석영 <b>${a ? esc(name(a)) : "아직"}</b></span><span>💗 예은 <b>${b ? esc(name(b)) : "아직"}</b></span>`}</div>`;
      g.items.forEach((x, i) => {
        const who = ["him", "her"].filter((w) => pk[w][g.id] === x.id);
        const on = pk[mine][g.id] === x.id;
        const imgs = (x.imgs || []).map((u) => `<img src="${esc(u)}" data-ph="${esc(u)}" data-cap="${esc(x.name)}" loading="lazy" referrerpolicy="no-referrer" alt="" onerror="this.remove()">`).join("");
        const ul = (arr, cls) => (arr && arr.length ? `<ul class="${cls}">${arr.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "");
        h += `<article class="pk${who.length ? " picked" : ""}${who.length === 2 ? " both" : ""}" id="pk-${esc(g.id)}-${esc(x.id)}">` +
          `<div class="pkwrap"><div class="pkimgs" data-pkimg="${esc(g.id + ":" + x.id)}">${imgs || `<div class="ph">${esc(g.icon || (g.id === "boat" ? "🎣" : "🏨"))}</div>`}</div>` +
          (x.imgs && x.imgs.length > 1 ? `<span class="pkcnt">1 / ${x.imgs.length}</span><span class="pknext" aria-hidden="true">›</span></div><div class="pkdots">${x.imgs.map((_, n) => `<button data-pkdot="${n}" aria-label="${n + 1}번째 사진"${n ? "" : ' class="on"'}></button>`).join("")}</div>` : "</div>") +
          `<div class="pkb"><div class="pkh"><b>${i + 1}. ${esc(x.name)}</b>${x.tag ? `<span class="pktag">${esc(x.tag)}</span>` : ""}${who.map((w) => `<span class="pkwho ${w}">${w === "him" ? "💙" : "💗"} ${WHO[w]}</span>`).join("")}</div>` +
          `<div class="pkm"><span class="pkscore">${esc(x.score)}${x.count ? ` <small>(${esc(x.count)})</small>` : ""}</span><span class="pkprice">${esc(x.price)}</span></div>` +
          (x.priceNote ? `<div class="pksub">${esc(x.priceNote)}</div>` : "") +
          `<div class="pkline">📍 ${esc(x.where || "")}</div>` +
          (x.bbq ? `<div class="pkline">🔥 ${esc(x.bbq)}</div>` : "") +
          (x.cancel ? `<div class="pkline">ℹ️ ${esc(x.cancel)}</div>` : "") +
          `<div class="pkgb">${ul(x.good, "good")}${ul(x.bad, "bad")}</div>` +
          (x.said && x.said.length ? `<div class="pksaid">${x.said.map((t) => `<q>${esc(t)}</q>`).join("")}</div>` : "") +
          `<div class="pkbtn"><button class="pkgo${on ? " on" : ""}" data-pick="${esc(g.id + ":" + x.id)}">${on ? "✓ 내가 고른 곳" : "여기로!"}</button>` +
          (x.tel ? `<a class="tel" href="${esc(telHref(x.tel))}">📞 전화</a>` : "") +
          (x.url ? `<a class="lk" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(/yanolja/.test(x.url) ? "야놀자에서 보기" : /yeogi/.test(x.url) ? "여기어때에서 보기" : g.link || (g.id === "stay" ? "예약 페이지" : "카카오맵"))}</a>` : "") +
          (x.map ? `<a class="lk" href="${esc(mapUrl(x.map))}" target="_blank" rel="noopener">지도</a>` : "") + `</div>` +
          (x.tel2 ? `<div class="pksub">다른 번호: <a class="tel" href="${esc(telHref(x.tel2))}">${esc(x.tel2)}</a></div>` : "") +
          (x.src ? `<div class="pksrc">사진·후기: ${esc(x.src)}</div>` : "") + `</div></article>`;
      });
    });
    return h;
  }
  const vAreas = () => ((D.areas || []).length ? `<ul class="gas">${D.areas.map((a) => `<li><span class="tg ic">🏨</span><div><b>${esc(a.name)}</b><span class="sn">${esc(a.desc || "")}</span></div></li>`).join("")}</ul>` : `<p class="empty">아직 자료가 없어요</p>`);

  // 체크: 할 일과 짐. 둘이 같이 체크해요.
  const BASE = {
    todo: ["숙소 예약", "교통편 예매", "가고 싶은 맛집 예약과 쉬는 날 확인", "떠나기 전날 날씨 확인"],
    pack: ["신분증", "충전기와 보조 배터리", "세면도구", "상비약", "우산", "편한 신발"],
  };
  function vCheck(kind) {
    const ck = checks(), o = own();
    const baseList = abroad() && kind === "pack" ? ["여권 (남은 기간 6개월 넘게)"].concat(BASE.pack.slice(1)) : BASE[kind];
    // 준비물을 묶음으로 나눠 둔 여행(packGroups)은 묶음마다 보여 주고, 기본 목록은 겹치니 빼요
    const grouped = kind === "pack" && Array.isArray(D.packGroups) && D.packGroups.length;
    const blocks = (grouped
      ? D.packGroups.map((g) => [g.title, (g.items || []).map((t) => ({ t })), false, g.note || ""])
      : [["📌 이곳에서 챙길 것", (D[kind] || []).map((t) => ({ t })), false], ["🧩 기본", baseList.map((t) => ({ t })), false]]
    ).concat([["✍️ 우리가 더한 것", o[kind].map((t) => ({ t })), true]]);
    const all = blocks.reduce((a, b) => a.concat(b[1]), []);
    const isOn = (t) => !!(ck[kind + ":" + t] && ck[kind + ":" + t][0]);
    const done = all.filter((x) => isOn(x.t)).length, total = all.length || 1;
    let h = `<div class="ring-wrap"><svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"></circle><circle cx="18" cy="18" r="15.5" class="fg" style="stroke-dashoffset:${(97.4 * (1 - done / total)).toFixed(1)}"></circle></svg><div><b>${done}/${all.length}</b><span>${kind === "todo" ? "할 일" : "준비물"} · 둘이 같이 체크해요</span></div></div>`;
    blocks.forEach(([title, items, mine, note]) => {
      if (!items.length && !mine) return;
      h += `<h3 class="sec">${esc(title)}</h3>` + (note ? `<p class="hint">${esc(note)}</p>` : "");
      if (items.length) h += `<ul class="checks">${items.map((x) => `<li${mine ? ` class="own"` : ""}><label><input type="checkbox" data-ck="${esc(kind + ":" + x.t)}"${isOn(x.t) ? " checked" : ""}><span>${esc(x.t)}</span></label>${mine ? `<button class="del" data-del="${kind}" data-t="${esc(x.t)}" aria-label="빼기">×</button>` : ""}</li>`).join("")}</ul>`;
      if (mine) h += `<form class="addrow" data-add="${kind}"><input type="text" maxlength="40" placeholder="${kind === "todo" ? "할 일 더하기" : "챙길 것 더하기"}" autocomplete="off"><button type="submit">더하기</button></form>`;
    });
    return h;
  }

  // 더보기
  const vInfo = () => `<p class="hint">입국 규정과 요금은 자주 바뀌어요. 가기 전에 꼭 다시 확인해요.</p><ul class="steps info">${(D.info || []).map((x) => `<li><b>${esc(x.title)}</b>${esc(x.text || "")}${x.url ? `<a class="lk infolk" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.urlLabel || "열기")} ↗</a>` : ""}</li>`).join("")}</ul>`;
  const vSay = () => `<div class="jpl">${(D.phrases || []).map((x) => `<div class="jp"><b>${esc(x.local || "")}</b>${x.say ? `<i>${esc(x.say)}</i>` : ""}<span>${esc(x.ko || "")}</span><button data-cp="${esc(x.local || "")}">복사</button></div>`).join("")}</div>`;
  function vCost() {
    const c = D.cost || [], sum = c.reduce((s, x) => s + (Number(x.won) || 0), 0), max = Math.max(1, ...c.map((x) => Number(x.won) || 0));
    return `<div class="sum" style="grid-template-columns:1fr 1fr"><div><span>둘이서 모두 (어림)</span><b>${won(Math.round(sum / 10000))}<small>만 원</small></b><em>${esc(D.costNote || "둘이서 1박 2일쯤")}</em></div><div><span>한 사람</span><b>${won(Math.round(sum / 20000))}<small>만 원</small></b><em>항공·숙박은 때에 따라 크게 달라요</em></div></div>` +
      `<h3 class="sec">💳 항목 <small>원</small></h3><div class="bars">${c.map((x) => `<div style="--p:${((Number(x.won) || 0) / max * 100).toFixed(1)}"><span>${esc(x.item)}</span><b>${x.won ? won(x.won) : "—"}</b><i></i>${x.note ? `<em>${esc(x.note)}</em>` : ""}</div>`).join("")}</div>`;
  }
  const vTel = () => `<ul class="gas">${(D.phones || []).map((x) => `<li class="telrow"><span class="tg ic">☎️</span><div><b>${esc(x.name)}</b></div><a class="tel" href="${esc(telHref(x.tel))}">${esc(x.tel)}</a></li>`).join("")}</ul><p class="hint">누르면 바로 전화를 걸어요.</p>`;
  function vWhen() {
    let h = `<ul class="steps">`;
    if (D.best) h += `<li><b style="display:block;font-size:13px;color:var(--ice)">가기 좋은 때</b>${esc(D.best)}</li>`;
    if (D.stay) h += `<li><b style="display:block;font-size:13px;color:var(--ice)">며칠이 좋을까</b>${esc(D.stay)}</li>`;
    return h + `</ul>`;
  }
  function vUs() {
    const p = plan(), st = state(), mark = latest("mv:" + ID), marked = !!(mark && typeof mark === "object" && mark.v);
    let h = `<div class="datebox"><b>여행 날짜</b><div class="dr"><input type="date" data-date="from" value="${esc(p.from || "")}" aria-label="가는 날"><span>~</span><input type="date" data-date="to" value="${esc(p.to || "")}" aria-label="오는 날"></div><small>정하면 지도에 노란 핀이 꽂히고, 일정의 날짜 칸에 날짜가 나와요.${p.from ? ` <a href="#" data-nodate class="lk" style="font-size:12px">날짜 지우기</a>` : ""}</small></div>`;
    h += `<h3 class="sec">📍 지금</h3><ul class="steps"><li>${st.st === "been" ? `가 봤어요 · ${esc(st.when)}` : st.st === "soon" ? `갈 거예요 · ${esc(st.when)}` : "아직 안 가 봤어요"}</li></ul>`;
    h += `<div class="strow"><button class="${marked ? "on" : ""}" data-mark>${marked ? "★ 가 봤다고 찍어 뒀어요 (누르면 취소)" : "☆ 여긴 가 봤어요 (손으로 찍기)"}</button></div>`;
    const recs = st.recs || [];
    h += `<h3 class="sec">📒 우리 기록 <small>${recs.length ? recs.length + "개" : ""}</small></h3>`;
    h += recs.length ? `<ul class="steps">${recs.map((e) => `<li><b style="font-family:var(--m);font-size:12px;color:var(--mut);margin-right:8px">${esc(dots(e.date))}</b>${esc(e.title || e.place || "")}</li>`).join("")}</ul>` : `<p class="hint">여기서 남긴 기록이 아직 없어요. 기록의 장소에 "${esc(P.name)}"을(를) 적으면 저절로 핀이 꽂혀요.</p>`;
    h += `<p class="src">조사한 날 ${esc(dots(D.checked || ""))} · 가게 시간과 값은 바뀔 수 있어요. 가기 전에 한 번 더 확인해요.</p>`;
    return h;
  }

  // ---------- 자세히 보기 ----------
  let sheetAt = null;
  function sheetHtml(kind, i) {
    const x = list(kind)[i]; if (!x) return "";
    const k = kindOf(kind, x), on = !!stars()[x.name];
    const pic = x.img ? `<img alt="" referrerpolicy="no-referrer" src="${esc(wimg(x.img, 960))}" onerror="this.outerHTML='<div class=&quot;ph&quot;>${k.e}</div>'">${x.imgRef ? `<span class="ref">참고 사진 · 이 집 사진은 아니에요</span>` : ""}` : `<div class="ph">${k.e}</div>`;
    const rows = [];
    if (kind === "food" && x.menu && x.menu.length) rows.push(["🍽️", x.menu.join(" · ")]);
    if (x.hours) rows.push(["🕐", x.hours]);
    if (x.closed) rows.push(["🚫", `쉬는 날 ${x.closed}`]);
    if (x.fee) rows.push(["💴", x.fee]);
    if (x.area) rows.push(["📍", x.area]);
    if (x.tip) rows.push(["💡", x.tip]);
    return `<div class="sh-img">${pic}<button class="x" data-x aria-label="닫기">✕</button></div><div class="sh-b"><h4>${esc(x.name)}<span class="mi loc">${esc(tagOf(kind, x))}</span></h4><div class="fj">${esc(kind === "sight" ? x.desc || "" : x.what || "")}</div>` +
      (x.imgs && x.imgs.length ? `<div class="shgal">${x.imgs.map((u) => `<img loading="lazy" referrerpolicy="no-referrer" alt="" src="${esc(wimg(u, 500))}" data-ph="${esc(u)}" data-cap="${esc(x.name)}" onerror="this.remove()">`).join("")}</div>` : "") +
      `<div class="strow"><button class="${on ? "on" : ""}" data-star="${esc(x.name)}">${on ? "★ 찜함 (같이 보임)" : "☆ 찜하기"}</button></div>` +
      (rows.length ? `<div class="kv2">${rows.map(([a, b]) => `<span>${a}</span><span>${esc(b)}</span>`).join("")}</div>` : "") +
      ((x.links || []).length ? `<div class="shlinks">${x.links.map((l) => `<a class="lk infolk" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("")}</div>` : "") +
      (x.todo && x.todo.length ? `<ul class="todo">${x.todo.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "") +
      `<div class="ta"><a class="map" href="${esc(mapUrl(x.map || x.name))}" target="_blank" rel="noopener">${abroad() ? "구글 지도 열기" : "네이버 지도 열기"}</a>${x.phone ? `<a class="tel" href="${esc(telHref(x.phone))}">📞 ${esc(x.phone)}</a>` : ""}${/^https?:\/\//.test(x.src || "") ? `<a href="${esc(x.src)}" target="_blank" rel="noopener">알아본 곳 ↗</a>` : ""}</div>` +
      `<div class="cr">시간과 값은 바뀔 수 있어요 · 조사한 날 ${esc(dots(D.checked || ""))}</div></div>`;
  }
  function openSheet(kind, i) {
    sheetAt = { kind, i };
    $("shc").innerHTML = sheetHtml(kind, i);
    $("shc").scrollTop = 0;
    const wasOpen = !$("sheet").hidden;
    $("sheet").hidden = false;
    document.body.style.overflow = "hidden";
    if (!wasOpen) { try { history.pushState({ tv: "sheet" }, ""); } catch (e) { /* 기록 못 쓰는 곳 */ } }
  }
  function closeSheetNow() { $("sheet").hidden = true; sheetAt = null; document.body.style.overflow = ""; }
  const closeSheet = () => { if ($("sheet").hidden) return; if (history.state && history.state.tv === "sheet") history.back(); else closeSheetNow(); };
  window.addEventListener("popstate", () => { $("lb").classList.remove("on"); if (!$("sheet").hidden) closeSheetNow(); });

  function openPhoto(f, cap) {
    const lb = $("lb");
    lb.querySelector("img").src = wimg(f, 1280);
    lb.querySelector("figcaption").textContent = cap || "";
    lb.classList.add("on");
  }

  // ---------- 누르기 ----------
  document.addEventListener("click", (ev) => {
    const t = ev.target;
    const bn = t.closest("#bn button");
    if (bn) { ui.view = bn.dataset.v; render(true); scrollTo(0, 0); return; }
    const sg = t.closest("#seg button");
    if (sg) { ui.sub[ui.view] = sg.dataset.sub; render(true); scrollTo(0, 0); return; }
    if (t.closest("#lb")) { $("lb").classList.remove("on"); return; }
    if (t.closest("[data-x]") || t.classList.contains("sh-bg")) { closeSheet(); return; }
    const pkb = t.closest("[data-pick]");
    if (pkb) { const [g, id] = pkb.dataset.pick.split(":"); togglePick(g, id); keepPkScroll(render); return; }
    const star = t.closest("[data-star]");
    if (star) { ev.preventDefault(); toggleStar(star.dataset.star); render(); if (sheetAt) $("shc").innerHTML = sheetHtml(sheetAt.kind, sheetAt.i); return; }
    if (t.closest(".ta a, a.tel, a.lk:not([data-nodate])")) return; // 지도, 전화, 출처는 그대로 열려요
    const op = t.closest("[data-open]");
    if (op) { const [k, i] = op.dataset.open.split(":"); openSheet(k, Number(i)); return; }
    const ph = t.closest("[data-ph]");
    if (ph) { openPhoto(ph.dataset.ph, ph.dataset.cap); return; }
    const hero = t.closest(".hero[data-lb]");
    if (hero) { openPhoto(hero.dataset.lb, hero.dataset.cap); return; }
    const go = t.closest("[data-go]");
    if (go) { ui.sub.day = go.dataset.go; render(true); scrollTo(0, 0); return; }
    const vb = t.closest("[data-var]");
    if (vb) { vsel = vb.dataset.var; LS.set(VKEY, vsel); ui.course = 0; ui.day = 0; rday = "all"; applyVariant(); render(true); scrollTo(0, 0); return; }
    const cr = t.closest("[data-course]");
    if (cr) { ui.course = Number(cr.dataset.course); ui.day = 0; render(); return; }
    const dy = t.closest("[data-day]");
    if (dy) { ui.day = Number(dy.dataset.day); render(); return; }
    const kf = t.closest("[data-kf]");
    if (kf) { ui.kf = kf.dataset.kf; render(); return; }
    const sn = t.closest(".tl .sn");
    if (sn) { sn.classList.toggle("open"); return; }
    const cp = t.closest("[data-cp]");
    if (cp) { copy(cp.dataset.cp); return; }
    const del = t.closest("[data-del]");
    if (del) { const o = own(); o[del.dataset.del] = o[del.dataset.del].filter((x) => x !== del.dataset.t); saveOwn(o); render(); return; }
    if (t.closest("[data-nodate]")) { ev.preventDefault(); savePlan({ from: "", to: "" }); render(); return; }
    if (t.closest("[data-mark]")) { const m = latest("mv:" + ID); S.setPair("mv:" + ID, me(), m && m.v ? { v: 0 } : { v: 1, d: new Date().toISOString().slice(0, 10) }); render(); return; }
  });
  document.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.dataset.ck) { setCheck(t.dataset.ck, t.checked); render(); return; }
    if (t.dataset.date) {
      const box = t.closest(".datebox");
      let from = box.querySelector('[data-date="from"]').value, to = box.querySelector('[data-date="to"]').value;
      if (from && (!to || to < from)) to = from;
      savePlan({ from, to }); render();
    }
  });
  document.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const f = ev.target, kind = f.dataset.add, inp = f.querySelector("input"), v = inp.value.trim();
    if (!kind || !v) return;
    const o = own(); if (o[kind].indexOf(v) < 0) o[kind].push(v); saveOwn(o); render();
  });

  // 사진 띠를 넘기면 아래 점과 "몇 / 몇"을 맞춰요
  function pkSync(el) {
    const w = el.clientWidth || 1, n = el.querySelectorAll("img").length, i = Math.min(n - 1, Math.max(0, Math.round(el.scrollLeft / w)));
    const wrap = el.parentNode, cnt = wrap.querySelector(".pkcnt"), nx = wrap.querySelector(".pknext"), dots = wrap.nextElementSibling;
    if (cnt) cnt.textContent = `${i + 1} / ${n}`;
    if (nx) nx.hidden = i >= n - 1;
    if (dots && dots.classList.contains("pkdots")) dots.querySelectorAll("button").forEach((d, k) => d.classList.toggle("on", k === i));
  }
  document.addEventListener("scroll", (ev) => { const el = ev.target; if (el && el.dataset && el.dataset.pkimg) pkSync(el); }, true);
  document.addEventListener("click", (ev) => {
    const d = ev.target.closest("[data-pkdot]"), nx = ev.target.closest(".pknext");
    if (!d && !nx) return;
    const el = d ? d.parentNode.previousElementSibling.querySelector(".pkimgs") : nx.parentNode.querySelector(".pkimgs");
    const i = d ? Number(d.dataset.pkdot) : Math.round(el.scrollLeft / el.clientWidth) + 1;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  });
  function keepPkScroll(fn) {
    const y = scrollY, m = {};
    document.querySelectorAll("[data-pkimg]").forEach((el) => { m[el.dataset.pkimg] = el.scrollLeft; });
    fn(); scrollTo(0, y);
    document.querySelectorAll("[data-pkimg]").forEach((el) => { if (m[el.dataset.pkimg]) { el.scrollLeft = m[el.dataset.pkimg]; pkSync(el); } });
  }

  // ---------- 꾸밈 테마 ----------
  // 자료에 theme: "xmas" 처럼 적힌 여행은 css/trip-<테마>.css 와 js/trip-<테마>.js 를 더 불러요.
  // 테마 파일이 window.TripTheme.intro(...) 를 주면 한눈에 맨 위에 그 카드를 넣어요.
  function applyTheme(th) {
    th = String(th || "").replace(/[^a-z]/g, "");
    if (!th || document.getElementById("th-css")) return;
    document.documentElement.classList.add("th-" + th);
    const l = document.createElement("link"); l.id = "th-css"; l.rel = "stylesheet"; l.href = `css/trip-${th}.css`;
    document.head.appendChild(l);
    const s = document.createElement("script"); s.src = `js/trip-${th}.js`;
    s.onload = () => { if (ui.view === "day" && ui.sub.day === "intro") render(); };
    document.head.appendChild(s);
  }

  // ---------- 자료 불러오기 ----------
  let loadFail = false;
  window.TRIPS = window.TRIPS || {};
  function start() {
    D0 = window.TRIPS[ID] || null;
    if (D0 && D0.theme) applyTheme(D0.theme);
    const vs = (D0 && D0.variants) || [], saved = LS.get(VKEY);
    vsel = vs.length ? (saved === "" || vs.some((x) => x.id === saved) ? saved : vs[0].id) : "";
    applyVariant(); loadFail = !D; if (D && !P.name) P.name = D.name || ID; if (D && D.route) ui.sub.way = "route"; render(true); }
  if (!ID) { loadFail = true; render(); }
  else {
    render();
    const s = document.createElement("script");
    s.src = `data/trips/${ID}.js`;
    s.onload = start;
    s.onerror = () => { loadFail = true; render(); };
    document.head.appendChild(s);
  }
  // 앱이 상대 쪽 바뀐 값을 받으면 불러요 (입력 중이면 기다려요)
  window.TV = {
    refresh() {
      const a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== "checkbox" && a.type !== "date") return;
      const ic = $("ic"), x = ic ? ic.scrollLeft : 0; keepPkScroll(render);
      if (x && $("ic")) { $("ic").scrollLeft = x; $("ic").dispatchEvent(new Event("scroll")); }
      if (sheetAt) $("shc").innerHTML = sheetHtml(sheetAt.kind, sheetAt.i);
    },
  };
})();
