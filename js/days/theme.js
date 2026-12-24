// ============================================================
// 날마다 꾸밈을 화면에 입혀요  window.DayTheme
// - 오늘(또는 주소의 ?day=YYYY-MM-DD)의 꾸밈(DayLooks.of)을 골라서:
//   · 색: html 에 --dt-* 값, 아래 메뉴·이름표·바탕 무늬
//   · 장면: 맨 위 장식 줄(전구·깃발·청사초롱·연등·꽃·잎·태극기…), 날리는 것(꽃잎·눈·비·단풍·반딧불…),
//           땅 소품 두 개, 하늘에 지나가는 것(제비·나비·연·풍선·까치·박쥐·불꽃놀이…), 사람 모자
//   · 상자 위: 눈 더미, 꽃잎, 낙엽, 풀, 서리
//   · 홈: "오늘" 띠(그날 이름, 한 줄 이야기, 오늘의 전통색, 다음 절기까지)
//   · 달력: 기념일·절기 칸에 작은 그림
// - 12월 1~25일은 크리스마스 꾸밈(js/xmas.js)이 맡아서, 여기서는 달력 그림만 그려요.
// - 모든 그림은 3px(장면)·2px(상자·달력) 칸에 맞춘 도트예요. 움직임 줄이기를 켠 폰에서는 멈춰 있어요.
// ============================================================
(function () {
  "use strict";
  const C = window.DayCal, A = window.DayArt, LK = window.DayLooks;
  if (!C || !A || !LK) return;
  const root = document.documentElement;
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 어느 날? ----------
  let today = new Date();
  try {
    const q = new URLSearchParams(location.search).get("day");
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) { const p = q.split("-").map(Number); today = new Date(p[0], p[1] - 1, p[2], 12); }
  } catch (e) { /* 그대로 오늘 */ }
  const look = LK.of(today);
  const xmasOn = !!(window.XMAS && window.XMAS.on);
  const on = !xmasOn;

  // 모자 그림을 PIXEL 에 넣어 둬요 (scene.js 가 PIXEL.sprite 로 그려요)
  if (window.PIXEL && PIXEL.add) ["hatBokgeon", "hatJobawi", "hatWitch"].forEach((id) => {
    const d = A.DEF[id]; if (!d) return;
    const used = [...new Set(d.r.join("").replace(/\./g, ""))], colors = {};
    used.forEach((ch) => { colors[ch] = d.c[ch] || A.PAL[ch]; });
    PIXEL.add(id, { colors, rows: d.r });
  });

  window.DayTheme = {
    look, today, on,
    // scene.js 가 모자를 정할 때 물어봐요 (잘 때는 잠옷 모자 그대로)
    hat(act) { if (!on || !look.hat || act === "sleep" || act === "bedtime") return null; return { him: look.hat.him, her: look.hat.her }; },
  };

  // ---------- 작은 도구 ----------
  const U = 3; // 장면 칸
  const px = (x, y, c, w, h, extra) => `<rect x="${x}" y="${y}" width="${w || 1}" height="${h || 1}" fill="${c}"${extra || ""}/>`;
  const svgBox = (w, h, s, body, cls) => `<svg class="${cls || ""}" width="${w * s}" height="${h * s}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${body}</svg>`;
  function rnd(seed) { let s = seed >>> 0 || 7; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const seed = (() => { let h = 0; const k = look.key; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return h; })();
  function layer(scene, cls, z) {
    let el = scene.querySelector("." + cls);
    if (!el) { el = document.createElement("div"); el.className = cls; el.setAttribute("aria-hidden", "true"); if (z != null) el.style.zIndex = z; scene.appendChild(el); }
    return el;
  }

  // ---------- 색 ----------
  function paint() {
    if (!on) return;
    const P = look.palette;
    root.classList.add("dt");
    root.classList.toggle("dt-dark", look.dark);
    root.classList.toggle("dt-solemn", look.solemn);
    root.classList.toggle("dt-fool", look.fool);
    const st = root.style;
    st.setProperty("--dt-bg", P.bg);
    st.setProperty("--dt-pattern", look.pattern);
    st.setProperty("--dt-nav", P.nav);
    st.setProperty("--dt-navink", P.navInk);
    st.setProperty("--dt-b1", P.b1);
    st.setProperty("--dt-b2", P.b2);
    st.setProperty("--dt-b3", P.b3);
    st.setProperty("--dt-accent", P.accent);
    // 바탕이 밝으면 짙은 글자, 어두우면 밝은 글자
    const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    st.setProperty("--dt-navink", lum(P.nav) > 0.6 ? "#2b1d16" : "#fff8ec");
    st.setProperty("--dt-b1ink", lum(P.b1) > 0.55 ? "#2b1d16" : "#fff8ec");
    const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute("content", P.bg);
  }

  // ---------- 장식 줄 (장면 맨 위) ----------
  function garland(scene) {
    const g = look.garland, el = layer(scene, "dt-garland");
    if (!g || g.kind === "none") { el.innerHTML = ""; return; }
    const W = Math.floor(scene.clientWidth / U), cols = g.colors, r = rnd(seed + 11);
    let b = "", k = 0;
    const wire = g.kind !== "icicles";
    const span = { bunting: 6, flags: 9, lanterns: 10, yeondeung: 9, hearts: 8, stars: 8 }[g.kind] || 7;
    const sagOf = (x) => Math.round(Math.sin(((x % (span * 2)) / (span * 2)) * Math.PI) * 2.2);
    if (wire) for (let x = 0; x < W; x++) b += px(x, sagOf(x), look.dark ? "#d8cfc0" : "#4a3a2e");
    for (let x = Math.floor(span / 2); x < W - 1; x += span) {
      const y = sagOf(x) + 1, c = cols[k % cols.length], c2 = cols[(k + 1) % cols.length], d = (-((k * 0.47) % 2)).toFixed(2);
      let it = "";
      switch (g.kind) {
        case "bunting": it = px(x - 2, y, c, 5, 1) + px(x - 1, y + 1, c, 3, 1) + px(x - 1, y + 2, c, 3, 1) + px(x, y + 3, c) + px(x - 2, y, "rgba(255,255,255,.35)"); break;
        case "lanterns": { const top = k % 2 ? "#2f5f9e" : "#cd2e3a", bot = k % 2 ? "#cd2e3a" : "#2f5f9e"; it = px(x, y, "#2b1d16") + px(x - 1, y + 1, "#2b1d16", 3, 1) + px(x - 2, y + 2, top, 5, 2) + px(x - 2, y + 4, bot, 5, 2) + px(x - 1, y + 6, bot, 3, 1) + px(x - 1, y + 3, "#ffe9a0") + px(x, y + 7, "#ffcf4a"); break; }
        case "yeondeung": { const lc = ["#ff86ad", "#ffd34d", "#8fd3f4", "#b5e08a", "#ff9a5a", "#d7c8f6"][k % 6]; it = px(x, y, "#2b1d16") + px(x - 1, y + 1, lc, 3, 1) + px(x - 2, y + 2, lc, 5, 2) + px(x - 1, y + 4, lc, 3, 1) + px(x - 1, y + 2, "#ffffff", 1, 1, ' opacity=".6"') + px(x - 1, y + 5, "#4e9a5c", 3, 1) + px(x, y + 6, "#ffd34d"); break; }
        case "flowers": case "flowersY": { const fc = g.kind === "flowersY" ? ["#ffd34d", "#ffe680"][k % 2] : [c, "#ffffff", "#ffc7d9"][k % 3]; it = px(x, y, fc) + px(x - 1, y + 1, fc, 3, 1) + px(x, y + 2, fc) + px(x, y + 1, "#ffd34d") + (k % 2 ? px(x + 2, y + 1, "#4e9a5c") : px(x - 2, y, "#4e9a5c")); break; }
        case "leaves": case "leavesG": { const lc = g.kind === "leavesG" ? ["#4e9a5c", "#9bd46a", "#2f6b3b"][k % 3] : ["#e3504b", "#f59b42", "#ffd34d", "#b83a36"][k % 4]; it = px(x, y + 1, lc, 3, 1) + px(x + 1, y, lc) + px(x + 1, y + 2, lc) + px(x - 1, y + 1, lc); break; }
        case "flags": it = px(x, y, "#2b1d16", 1, 5) + px(x + 1, y, "#ffffff", 5, 4) + px(x + 3, y + 1, "#cd2e3a", 1, 1) + px(x + 3, y + 2, "#0047a0", 1, 1) + px(x + 2, y + 1, "#cd2e3a") + px(x + 4, y + 2, "#0047a0") + px(x + 1, y, "#2b1d16") + px(x + 5, y + 3, "#2b1d16"); break;
        case "hearts": { const hc = [c, "#ff86ad", "#e3504b"][k % 3]; it = px(x - 2, y + 1, hc, 2, 1) + px(x + 1, y + 1, hc, 2, 1) + px(x - 2, y + 2, hc, 5, 1) + px(x - 1, y + 3, hc, 3, 1) + px(x, y + 4, hc); break; }
        case "stars": { const sc = ["#ffd34d", "#fff0a8", "#ffffff"][k % 3]; it = px(x, y + 1, sc) + px(x - 1, y + 2, sc, 3, 1) + px(x, y + 3, sc) + px(x, y, "#4a3a2e"); break; }
        case "icicles": break;
        default: { // 전구
          it = px(x, y, "#2e241c") + px(x - 1, y + 1, c, 3, 3) + px(x, y + 4, c) + px(x - 1, y + 1, "#ffffff", 1, 1, ' opacity=".55"');
        }
      }
      if (it) b += `<g class="it" style="animation-delay:${d}s">${it}</g>`;
      k++;
    }
    if (g.kind === "icicles") { // 처마 고드름: 줄 없이 위에서 매달려요
      for (let x = 0; x < W; x++) { const h = Math.floor(r() * 4); if (h) b += px(x, 0, "#e7f4ff", 1, h) + px(x, h, "#bfe3fb"); }
      b = px(0, 0, "#ffffff", W, 1) + b;
    }
    el.className = "dt-garland g-" + g.kind;
    el.innerHTML = svgBox(W, 10, U, b);
  }

  // ---------- 날리는 것 (장면 캔버스) ----------
  // 칸 단위로 찍는 작은 그림들. [dx, dy, 색] 목록
  const SH = {
    snow1: [[0, 0, "#fff"]], snow2: [[0, 0, "#fff"], [1, 0, "#fff"], [0, 1, "#fff"], [1, 1, "#eaf4ff"]],
    petal: (c, h) => [[0, 0, c], [1, 0, c], [0, 1, c], [1, 1, h]],
    leaf: (c) => [[1, 0, c], [0, 1, c], [1, 1, c], [2, 1, c], [1, 2, c]],
    ginkgo: (c) => [[0, 0, c], [1, 0, c], [2, 0, c], [1, 1, c], [1, 2, "#c98a2a"]],
    heart: (c) => [[0, 0, c], [2, 0, c], [0, 1, c], [1, 1, c], [2, 1, c], [1, 2, c]],
    plus: (c) => [[1, 0, c], [0, 1, c], [1, 1, c], [2, 1, c], [1, 2, c]],
    stick: (c) => [[0, 0, "#5a321f"], [0, 1, "#5a321f"], [0, 2, c], [0, 3, c]],
    lantern: (c) => [[1, 0, "#2b1d16"], [0, 1, c], [1, 1, c], [2, 1, c], [0, 2, c], [1, 2, "#fff6c8"], [2, 2, c], [1, 3, "#4e9a5c"]],
    bubble: () => [[1, 0, "#d9f1fb"], [0, 1, "#d9f1fb"], [2, 1, "#8fd3f4"], [1, 2, "#8fd3f4"]],
  };
  const JAMO = ["j-g", "j-n", "j-d", "j-r", "j-m", "j-b", "j-s", "j-o", "j-j", "j-h"];
  function kindSpec(kind) {
    // n: 장면 폭 100칸당 개수, vy: 떨어지는 빠르기(칸/초, 음수면 올라가요), sway: 흔들림, mk(r): 그림 고르기
    const pk = (r, a) => a[Math.floor(r() * a.length)];
    switch (kind) {
      case "snow": return { n: 22, vy: [5, 11], sway: 3, mk: (r) => (r() < 0.3 ? SH.snow2 : SH.snow1) };
      case "snow2": return { n: 36, vy: [6, 13], sway: 4, mk: (r) => (r() < 0.4 ? SH.snow2 : SH.snow1) };
      case "snowLight": return { n: 12, vy: [4, 8], sway: 3, mk: () => SH.snow1 };
      case "rain": return { n: 26, vy: [40, 55], sway: 0, slant: 6, mk: () => [[0, 0, "#9cc8ec"], [0, 1, "#9cc8ec"], [0, 2, "#cfe6f8"]] };
      case "rain2": return { n: 40, vy: [48, 62], sway: 0, slant: 8, mk: () => [[0, 0, "#86b6e0"], [0, 1, "#86b6e0"], [0, 2, "#cfe6f8"]] };
      case "rainpetal": return { n: 18, vy: [8, 14], sway: 4, mk: (r) => (r() < 0.5 ? [[0, 0, "#9cc8ec"], [0, 1, "#cfe6f8"]] : SH.petal("#ffc7d9", "#ff9fc0")) };
      case "plum": return { n: 16, vy: [4, 8], sway: 5, spin: true, mk: (r) => SH.petal(r() < 0.5 ? "#fff0f3" : "#ffd6df", "#f2a6b8") };
      case "cherry": return { n: 30, vy: [5, 10], sway: 6, spin: true, mk: (r) => SH.petal(r() < 0.6 ? "#ffc7d9" : "#ffe2ec", "#ff9fc0") };
      case "azalea": return { n: 18, vy: [5, 9], sway: 5, spin: true, mk: () => SH.petal("#ff86ad", "#d64f8c") };
      case "forsythia": return { n: 16, vy: [5, 9], sway: 5, spin: true, mk: () => SH.petal("#ffd34d", "#f0b020") };
      case "rosepetal": return { n: 18, vy: [5, 9], sway: 5, spin: true, mk: () => SH.petal("#e3504b", "#b83a36") };
      case "dandelion": return { n: 10, vy: [-3, -1], sway: 8, mk: () => SH.plus("#f4f6fb") };
      case "sparkle": return { n: 12, vy: [0, 0], blink: true, mk: (r) => SH.plus(pk(r, ["#ffffff", "#fff0a8"])) };
      case "dew": return { n: 10, vy: [0, 0], blink: true, low: true, mk: () => [[0, 0, "#ffffff"]] };
      case "firefly": return { n: 10, vy: [-1, 1], sway: 6, wander: true, glow: true, mk: () => [[0, 0, "#e8ff8a"]] };
      case "leaves": return { n: 16, vy: [6, 11], sway: 7, spin: true, mk: (r) => SH.leaf(pk(r, ["#e3504b", "#f59b42", "#b83a36", "#ffb03a"])) };
      case "leaves2": return { n: 26, vy: [6, 12], sway: 8, spin: true, mk: (r) => (r() < 0.35 ? SH.ginkgo("#ffd34d") : SH.leaf(pk(r, ["#e3504b", "#f59b42", "#b83a36"]))) };
      case "leafFew": return { n: 7, vy: [6, 10], sway: 7, spin: true, mk: (r) => SH.leaf(pk(r, ["#f59b42", "#e3504b", "#ffd34d"])) };
      case "ginkgo": return { n: 14, vy: [6, 10], sway: 6, spin: true, mk: () => SH.ginkgo("#ffd34d") };
      case "confetti": return { n: 24, vy: [10, 16], sway: 4, spin: true, mk: (r) => { const c = pk(r, ["#e3504b", "#ffd34d", "#5b9bd5", "#4e9a5c", "#ff86ad", "#ffffff"]); return [[0, 0, c], [0, 1, c]]; } };
      case "hearts": return { n: 12, vy: [-7, -4], sway: 5, mk: (r) => SH.heart(pk(r, ["#ff86ad", "#e3504b", "#ffc7d9"])) };
      case "stars": return { n: 26, vy: [0, 0], blink: true, high: true, mk: (r) => (r() < 0.3 ? SH.plus("#fff0a8") : [[0, 0, "#ffffff"]]) };
      case "lanternUp": return { n: 7, vy: [-6, -3], sway: 3, glow: true, mk: (r) => SH.lantern(pk(r, ["#ff86ad", "#ffd34d", "#8fd3f4", "#b5e08a"])) };
      case "bubbles": return { n: 10, vy: [-8, -4], sway: 3, mk: () => SH.bubble() };
      case "hangeul": return { n: 7, vy: [4, 7], sway: 3, jamo: true, mk: (r) => pk(r, JAMO) };
      case "pepero": return { n: 10, vy: [8, 12], sway: 3, spin: true, mk: (r) => SH.stick(pk(r, ["#e9c08a", "#d9a467"])) };
      case "bats": return { n: 0 };
      case "flash": return { n: 0, flash: true };
      default: return null;
    }
  }
  // 한글 자모는 5×5 그림을 칸 목록으로 바꿔 둬요
  const jamoCells = {};
  JAMO.forEach((id) => { const d = A.DEF[id]; const out = []; d.r.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") out.push([x, y, "#3a2a20"]); })); jamoCells[id] = out; });

  function particles(scene) {
    const kind = look.particles && look.particles.kind, spec = kind && kindSpec(kind);
    let cv = scene.querySelector(".dt-fx");
    if (!spec || still) { if (cv) cv.remove(); return; }
    if (!cv) { cv = document.createElement("canvas"); cv.className = "dt-fx"; cv.setAttribute("aria-hidden", "true"); scene.appendChild(cv); }
    const cx = cv.getContext("2d"), r = rnd(seed + 5);
    let W = 0, H = 0, R = 1, list = [], raf = 0, last = 0, vis = true, flashT = 3;
    const make = (fresh) => {
      const vy = spec.vy[0] + r() * (spec.vy[1] - spec.vy[0]);
      return { x: r() * W, y: fresh ? (vy < 0 ? H + 6 : -6) : spec.high ? r() * H * 0.55 : spec.low ? H * (0.72 + r() * 0.12) : r() * H, vy, ph: r() * 6.28, sw: (spec.sway || 0) * (0.5 + r()), shape: spec.mk(r), flip: 0, life: r() * 3 };
    };
    function size() {
      R = Math.min(2, window.devicePixelRatio || 1); W = scene.clientWidth; H = scene.clientHeight;
      if (!W) return;
      cv.width = Math.round(W * R); cv.height = Math.round(H * R); cx.setTransform(R, 0, 0, R, 0, 0); cx.imageSmoothingEnabled = false;
      const want = Math.round(spec.n * (W / U / 100) * (look.particles.density || 1));
      while (list.length < want) list.push(make(false)); list.length = want;
    }
    function draw(p, t) {
      const gx = Math.round(p.x / U) * U, gy = Math.round(p.y / U) * U;
      let a = 1;
      if (spec.blink) a = 0.5 + 0.5 * Math.sin(t * 2 + p.ph) > 0.55 ? 1 : 0.15;
      if (spec.glow) { cx.globalAlpha = 0.25 * a; cx.fillStyle = "#fff6a8"; cx.fillRect(gx - U, gy - U, U * 3, U * 3); }
      cx.globalAlpha = a;
      if (spec.jamo) { (jamoCells[p.shape] || []).forEach(([dx, dy, c]) => { cx.fillStyle = c; cx.fillRect(gx + dx * 2, gy + dy * 2, 2, 2); }); cx.globalAlpha = 1; return; }
      const flip = spec.spin && Math.sin(p.ph * 2) < 0;
      p.shape.forEach(([dx, dy, c]) => { cx.fillStyle = c; cx.fillRect(gx + (flip ? -dx : dx) * U, gy + dy * U, U, U); });
      cx.globalAlpha = 1;
    }
    function tick(t) {
      raf = requestAnimationFrame(tick);
      const now = t / 1000, dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      if (!W) { size(); return; }
      cx.clearRect(0, 0, W, H);
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.ph += dt * (spec.spin ? 2.2 : 1.1);
        p.y += p.vy * U * dt * 0.33;
        p.x += (Math.sin(p.ph) * p.sw * 0.4 + (spec.slant || 0)) * dt * U * 0.33;
        if (spec.wander) p.x += Math.cos(p.ph * 0.7) * dt * 6;
        if (p.vy > 0 && p.y > H * 0.86) list[i] = make(true);
        else if (p.vy < 0 && p.y < -8) list[i] = make(true);
        if (p.x < -10) p.x = W + 6; else if (p.x > W + 10) p.x = -6;
        draw(list[i], now);
      }
      if (spec.flash) { flashT -= dt; if (flashT < 0) { flashT = 4 + r() * 5; cv.parentNode && cv.parentNode.classList.add("dt-flash"); setTimeout(() => scene.classList.remove("dt-flash"), 160); } }
    }
    const play = () => { if (!raf && !document.hidden && vis) { last = 0; raf = requestAnimationFrame(tick); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting; vis ? play() : stop(); }).observe(scene);
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(scene);
    size(); play();
  }

  // ---------- 땅 소품 · 하늘에 지나가는 것 ----------
  function props(scene) {
    const el = layer(scene, "dt-props");
    let h = "";
    (look.props || []).forEach((p, i) => {
      const [w] = A.size(p.id); if (!w) return;
      const sc = w > 14 ? 2 : 3;
      h += `<button class="dt-prop ${p.slot}" type="button" data-prop="${p.id}" aria-label="소품">${A.svg(p.id, sc)}</button>`;
    });
    el.innerHTML = h;
    const sky = layer(scene, "dt-sky");
    const s = look.sky ? look.sky.id : "";
    sky.className = "dt-sky s-" + (s || "none");
    let sh = "";
    const one = (id, cls, sc) => `<span class="dt-m ${cls || ""}">${A.svg(id, sc || 2)}</span>`;
    switch (s) {
      case "swallows": sh = one("swallow", "a1") + one("swallow", "a2") + one("swallow", "a3"); break;
      case "butterflies": sh = one("butterfly", "b1") + one("butterflyY", "b2"); break;
      case "dragonflies": sh = one("dragonfly", "b1") + one("dragonfly", "b2"); break;
      case "kite": sh = `<span class="dt-m kite">${A.svg("kite", 2)}<i class="dt-string"></i></span>`; break;
      case "balloons": sh = one("balloon", "c1") + `<span class="dt-m c2">${A.svg("balloon", 2, { R: "#5b9bd5" })}</span>` + `<span class="dt-m c3">${A.svg("balloon", 2, { R: "#ffd34d" })}</span>`; break;
      case "plane": sh = one("plane", "p1", 3); break;
      case "magpies": sh = one("magpie", "a1") + one("magpie", "a2") + one("magpie", "a3") + one("magpie", "a4"); break;
      case "bats": sh = one("bat", "a1") + one("bat", "a2") + one("bat", "a3"); break;
      case "birds": sh = `<span class="dt-m a1">${A.svg("swallow", 1)}</span><span class="dt-m a2">${A.svg("swallow", 1)}</span>`; break;
      case "fullmoon": sh = `<span class="dt-m moon">${A.svg("fullmoon", 3)}</span>`; break;
      case "fireworks": sh = ""; fireworks(scene); break;
      default: sh = "";
    }
    sky.innerHTML = sh;
  }
  // 불꽃놀이: 밤에 더 자주, 낮에도 가끔. 칸 단위로 퍼지는 불꽃
  function fireworks(scene) {
    if (still || scene.querySelector(".dt-fw")) return;
    const cv = document.createElement("canvas"); cv.className = "dt-fw"; cv.setAttribute("aria-hidden", "true"); scene.appendChild(cv);
    const cx = cv.getContext("2d"); let W = 0, H = 0, R = 1, sparks = [], last = 0, next = 0.5;
    const size = () => { R = Math.min(2, devicePixelRatio || 1); W = scene.clientWidth; H = scene.clientHeight; cv.width = W * R; cv.height = H * R; cx.setTransform(R, 0, 0, R, 0, 0); };
    const COL = ["#ffd34d", "#ff86ad", "#8fd3f4", "#b5e08a", "#ffffff", "#ff9a5a"];
    function burst() {
      const x = W * (0.15 + Math.random() * 0.7), y = H * (0.18 + Math.random() * 0.3), c = COL[Math.floor(Math.random() * COL.length)], n = 18;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, v = 26 + Math.random() * 14; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c }); }
    }
    function tick(t) {
      requestAnimationFrame(tick);
      if (document.hidden) return;
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      next -= dt; if (next < 0) { burst(); next = (document.body.classList.contains("night") ? 1.4 : 3.5) + Math.random() * 2; }
      cx.clearRect(0, 0, W, H);
      sparks = sparks.filter((s) => (s.life -= dt * 0.8) > 0);
      sparks.forEach((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 18 * dt; cx.globalAlpha = Math.min(1, s.life * 1.6); cx.fillStyle = s.c; cx.fillRect(Math.round(s.x / U) * U, Math.round(s.y / U) * U, U, U); });
      cx.globalAlpha = 1;
    }
    size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(scene);
    requestAnimationFrame(tick);
  }

  // ---------- 상자 위 꾸밈 ----------
  const S2 = 2;
  function capSvg(kind, px_, sd) {
    const n = Math.max(6, Math.floor(px_ / S2)), H = 6, r = rnd(sd);
    let b = "";
    if (kind === "snow") {
      const h = new Array(n).fill(0); let x = 0;
      while (x < n) { const w = 5 + Math.floor(r() * 8), top = 2 + Math.floor(r() * 3); for (let i = 0; i < w && x + i < n; i++) { const e = Math.min(i, w - 1 - i); h[x + i] = Math.max(h[x + i], Math.min(top, 2 + e)); } x += w - 2; }
      for (let i = 0; i < 3 && i < n; i++) { h[i] = Math.min(h[i], i + 1); h[n - 1 - i] = Math.min(h[n - 1 - i], i + 1); }
      const filled = (xx, yy) => xx >= 0 && xx < n && yy >= H - h[xx] && yy < H;
      for (let xx = 0; xx < n; xx++) for (let yy = 0; yy < H; yy++) {
        if (filled(xx, yy)) b += px(xx, yy, yy === H - h[xx] ? "#ffffff" : yy === H - 1 ? "#c9dcec" : "#e8f1f9");
        else if (filled(xx, yy + 1) || filled(xx - 1, yy) || filled(xx + 1, yy)) b += px(xx, yy, "#5b4638");
      }
    } else if (kind === "petals" || kind === "petalsW" || kind === "petalsY") {
      const pc = kind === "petalsW" ? ["#fff0f3", "#ffd6df"] : kind === "petalsY" ? ["#ffd34d", "#ffe680"] : ["#ffc7d9", "#ff9fc0"];
      for (let x = 3; x < n - 3; x += 4 + Math.floor(r() * 6)) {
        if (r() < 0.55) { const c = pc[Math.floor(r() * 2)]; b += px(x, H - 2, c) + px(x - 1, H - 1, c, 3, 1) + px(x, H - 1, "#ffd34d") + px(x, H - 3, c); }
        else b += px(x, H - 1, pc[Math.floor(r() * 2)], 2, 1);
        if (r() < 0.3) b += px(x + 2, H - 1, "#6aa84f");
      }
    } else if (kind === "leaves") {
      const lc = ["#e3504b", "#f59b42", "#ffd34d", "#b83a36", "#c9662e"];
      for (let x = 3; x < n - 3; x += 3 + Math.floor(r() * 6)) {
        const c = lc[Math.floor(r() * lc.length)];
        if (r() < 0.6) b += px(x, H - 2, c) + px(x - 1, H - 1, c, 3, 1); else b += px(x, H - 1, c, 2, 1);
      }
    } else if (kind === "grass") {
      for (let x = 2; x < n - 2; x++) {
        if (r() < 0.45) { const hh = 1 + Math.floor(r() * 3); b += px(x, H - hh, r() < 0.5 ? "#6aa84f" : "#8cc66a", 1, hh); }
        if (r() < 0.04) b += px(x, H - 4, ["#ffffff", "#ffd34d", "#ff86ad"][Math.floor(r() * 3)]);
      }
    } else if (kind === "frost") {
      b += px(2, H - 1, "#eef6ff", n - 4, 1);
      for (let x = 4; x < n - 4; x += 5 + Math.floor(r() * 8)) b += px(x, H - 2, "#ffffff") + px(x - 1, H - 1, "#ffffff", 3, 1);
    } else return "";
    return `<svg width="${n * S2}" height="${H * S2}" viewBox="0 0 ${n} ${H}" shape-rendering="crispEdges">${b}</svg>`;
  }
  const CAPS = [[".view[data-view=home] .hero-inner", 7], [".home-body > .install-bar", 13], [".home-body > .dt-today", 19], [".home-body > .home-cal", 29]];
  function caps() {
    const kind = look.topper;
    CAPS.forEach(([sel, sd]) => {
      const box = document.querySelector(sel); if (!box) return;
      let c = box.previousElementSibling;
      if (!c || !c.classList.contains("dt-cap")) { c = document.createElement("div"); c.className = "dt-cap"; c.setAttribute("aria-hidden", "true"); box.parentNode.insertBefore(c, box); }
      const w = box.offsetWidth;
      c.style.setProperty("--ml", getComputedStyle(box).marginLeft);
      c.innerHTML = kind && kind !== "none" && w ? capSvg(kind, w - 28, sd + seed % 97) : "";
    });
    const nav = document.querySelector(".nav");
    if (nav) {
      let c = nav.querySelector(".dt-navcap");
      if (!c) { c = document.createElement("div"); c.className = "dt-navcap"; c.setAttribute("aria-hidden", "true"); nav.appendChild(c); }
      c.innerHTML = kind && kind !== "none" ? capSvg(kind, nav.offsetWidth + 8, 41 + seed % 89) : "";
    }
  }

  // ---------- 홈의 "오늘" 띠 ----------
  const WD = ["일", "월", "화", "수", "목", "금", "토"];
  function todayStrip() {
    const body = document.querySelector(".home-body"), cal = document.querySelector(".home-body > .home-cal");
    if (!body || !cal) return;
    let el = body.querySelector(".dt-today");
    if (!el) { el = document.createElement("button"); el.type = "button"; el.className = "dt-today box"; body.insertBefore(el, cal); el.addEventListener("click", () => el.classList.toggle("open")); }
    const L = look, d = today;
    const others = (L.events || []).slice(1).filter((e) => e.prio >= 25).map((e) => e.name);
    const nx = L.next && L.next.days > 0 ? `다음 절기 ${L.next.name}(${L.next.han})까지 ${L.next.days}일` : "";
    el.style.setProperty("--tc", L.color.hex);
    el.innerHTML = `<span class="ic">${A.svg(L.icon || "star", 2)}</span>` +
      `<span class="tx"><b>${L.title}${L.han ? ` <small>${L.han}</small>` : ""}</b><span class="ln">${L.line || ""}</span>` +
      `<span class="more">${[`${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`, others.length ? "함께: " + others.join(", ") : "", nx].filter(Boolean).join(" · ")}</span></span>` +
      `<span class="col" title="오늘의 색"><i></i><small>${L.color.name}</small></span>`;
  }

  // ---------- 달력 칸 그림 ----------
  const icCache = {};
  function iconOfDay(k) {
    if (icCache[k] !== undefined) return icCache[k];
    const p = k.split("-").map(Number), dd = new Date(p[0], p[1] - 1, p[2]);
    const evs = C.events(dd), e = evs.find((x) => x.prio >= 30 && x.id !== "advent" && x.id !== "yearend2" && x.id !== "substitute");
    if (!e) return (icCache[k] = null);
    return (icCache[k] = LK.iconOf(e) || null);
  }
  function decorateCal() {
    const cells = document.querySelectorAll(".home-cal .cal-d[data-d]");
    cells.forEach((c) => {
      const k = c.dataset.d;
      if (c.dataset.dtk === k) return;
      c.dataset.dtk = k;
      const old = c.querySelector(".dt-cic"); if (old) old.remove();
      if (xmasOn && /-12-2[45]$/.test(k)) return; // 크리스마스 꾸밈이 이미 그려요
      const id = iconOfDay(k); if (!id) return;
      const [w, h] = A.size(id), sc = w <= 11 && h <= 11 ? 2 : 1;
      const i = document.createElement("i");
      i.className = "dt-cic";
      i.style.cssText = `width:${w * sc}px;height:${h * sc}px;background-image:${A.uri(id, sc)}`;
      c.appendChild(i);
    });
  }

  // ---------- 시작 ----------
  function go() {
    const scene = document.getElementById("scene");
    if (on) {
      paint();
      if (scene) { garland(scene); particles(scene); props(scene); }
      todayStrip();
      caps();
    }
    decorateCal();
    const grid = document.querySelector(".home-cal");
    if (grid && "MutationObserver" in window) new MutationObserver(() => decorateCal()).observe(grid, { childList: true, subtree: true });
    let rt = 0;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (on) { if (scene) garland(scene); caps(); } }, 150); }, { passive: true });
    setTimeout(() => { if (on) { if (scene) garland(scene); caps(); } }, 600);
  }
  if (on) paint(); // 첫 그림부터 색이 맞게 바로
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
