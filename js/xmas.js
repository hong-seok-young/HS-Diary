// ============================================================
// 크리스마스 꾸밈 (앱 메인 화면): 12월 한 달 동안 저절로 켜져요.
// - 켜고 끄기: 주소 뒤에 ?xmas=on / ?xmas=off (이 폰에 기억해요), ?xmas=auto 는 다시 날짜대로
// - 켜지면 html 에 xmas 를 붙이고, 꾸밈은 css/xmas.css 가 맡아요.
// - 여기서 그리는 것: 장면 위 도트 전구 줄, 화면 뒤로 내리는 도트 눈
//   (장면 안의 트리·산타 모자는 js/scene.js 가 그려요)
// - 도트 그림이라 모든 그림은 픽셀 칸에 딱 맞춰 그려요 (번지지 않게).
// - 움직임 줄이기를 켠 폰에서는 눈과 깜빡임을 꺼요.
// ============================================================
(function () {
  "use strict";
  const KEY = "hsd.xmas";
  const root = document.documentElement;
  let mode = "auto";
  try {
    const q = new URLSearchParams(location.search).get("xmas");
    if (q === "on" || q === "off") localStorage.setItem(KEY, q);
    if (q === "auto") localStorage.removeItem(KEY);
    mode = localStorage.getItem(KEY) || "auto";
  } catch (e) { /* 저장 못 하는 곳 */ }
  // 날짜: 주소의 ?day=YYYY-MM-DD 로 미리 볼 수 있어요 (날마다 꾸밈과 같은 규칙)
  let now = new Date();
  try { const q = new URLSearchParams(location.search).get("day"); if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) { const p = q.split("-").map(Number); now = new Date(p[0], p[1] - 1, p[2], 12); } } catch (e) { /* 오늘 */ }
  const season = now.getMonth() === 11 && now.getDate() <= 25; // 12월 1~25일 (26일부터는 날마다 꾸밈의 연말)
  const on = mode === "on" || (mode === "auto" && season);
  window.XMAS = { on };
  if (!on) return;
  root.classList.add("xmas");
  const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute("content", "#121a36");
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 도트 전구 줄 (장면 맨 위) ----------
  // 3px 칸으로 줄이 축 늘어지고, 28px 마다 전구가 매달려요. 전구는 칸 단위로 깜빡여요.
  const P = 3; // 한 칸 크기
  const COLORS = [["#e3504b", "#ff9a8f"], ["#ffd978", "#fff3c4"], ["#5fbf6f", "#b6f0bd"], ["#6c9bd1", "#c4dcf7"], ["#ff86ad", "#ffd0e0"]];
  function lights() {
    const scene = document.getElementById("scene"); if (!scene) return;
    let el = scene.querySelector(".xm-plights");
    if (!el) { el = document.createElement("div"); el.className = "xm-plights"; el.setAttribute("aria-hidden", "true"); scene.appendChild(el); }
    const W = Math.floor((scene.clientWidth || 360) / P), span = 10; // 칸 단위 (전구 사이 10칸 = 30px)
    let r = "", k = 0;
    for (let x = 0; x < W; x++) {
      const t = (x % span) / span, sag = Math.round(Math.sin(t * Math.PI) * 2.4);
      r += `<rect x="${x}" y="${sag}" width="1" height="1" fill="#4a3a2e"/>`;
      if (x % span === Math.floor(span / 2)) {
        const [c, hi] = COLORS[k % COLORS.length], y = sag + 1;
        const d = (-((k * 0.53) % 2.4)).toFixed(2);
        r += `<g class="b" style="animation-delay:${d}s"><rect x="${x}" y="${y}" width="1" height="1" fill="#2e241c"/><rect x="${x - 1}" y="${y + 1}" width="3" height="3" fill="${c}"/><rect x="${x}" y="${y + 4}" width="1" height="1" fill="${c}"/><rect x="${x - 1}" y="${y + 1}" width="1" height="1" fill="${hi}"/></g>`;
        k++;
      }
    }
    el.innerHTML = `<svg width="${W * P}" height="${9 * P}" viewBox="0 0 ${W} 9" shape-rendering="crispEdges">${r}</svg>`;
    // 양 끝에 양말 두 짝 (석영 파랑, 예은 빨강)
    if (window.PIXEL) el.innerHTML += `<span class="sock l">${PIXEL.sprite("sockB", 2)}</span><span class="sock r">${PIXEL.sprite("sock", 2)}</span>`;
  }

  // ---------- 도트 눈 (화면 뒤) ----------
  // 상자들 뒤로 내려서 글을 가리지 않아요. 눈송이는 흰 칸 + 오른쪽 아래 그림자 한 칸.
  function snow() {
    if (still || document.getElementById("xm-psnow")) return;
    const cv = document.createElement("canvas");
    cv.id = "xm-psnow"; cv.setAttribute("aria-hidden", "true");
    document.body.insertBefore(cv, document.body.firstChild);
    const cx = cv.getContext("2d");
    let W = 0, H = 0, R = 1, fl = [], raf = 0, last = 0;
    const mk = (y) => { const big = Math.random() < 0.3; return { x: Math.random() * W, y: y == null ? Math.random() * H : y, s: big ? 3 : 2, vy: big ? 26 + Math.random() * 14 : 16 + Math.random() * 12, ph: Math.random() * 6.28, sw: 8 + Math.random() * 10 }; };
    function size() {
      R = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * R); cv.height = Math.round(H * R);
      cx.setTransform(R, 0, 0, R, 0, 0); cx.imageSmoothingEnabled = false;
      const want = Math.round(Math.min(60, Math.max(18, (W * H) / 12000)));
      while (fl.length < want) fl.push(mk()); fl.length = want;
    }
    function tick(t) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      cx.clearRect(0, 0, W, H);
      for (const f of fl) {
        f.ph += dt * 1.4; f.y += f.vy * dt;
        if (f.y > H + 4) Object.assign(f, mk(-4));
        // 칸에 맞춰 찍어야 도트처럼 또렷해요
        const x = Math.round((f.x + Math.sin(f.ph) * f.sw) / 2) * 2, y = Math.round(f.y / 2) * 2;
        cx.fillStyle = "rgba(0,0,0,.35)"; cx.fillRect(x + 1, y + 1, f.s, f.s);
        cx.fillStyle = "#ffffff"; cx.fillRect(x, y, f.s, f.s);
      }
    }
    const play = () => { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));
    addEventListener("resize", size, { passive: true });
    size(); play();
  }

  // ---------- 상자 위에 쌓인 눈 ----------
  // 상자 바로 위에 높이 0짜리 자리를 끼우고, 그 안에서 눈 더미 그림을 상자 윗선에 얹어요.
  // (상자 안에 넣으면 overflow:hidden 인 상자에서 잘려서 밖에 둬요)
  // 눈 더미 높이는 자리마다 늘 같게(씨앗 고정) 만들어서 다시 그려도 모양이 안 바뀌어요.
  const S2 = 2; // 상자 테두리와 같은 2px 칸
  function heights(n, seed) {
    let s = seed;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const h = new Array(n).fill(0);
    let x = 0;
    while (x < n) {
      const w = 5 + Math.floor(rnd() * 8), top = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < w && x + i < n; i++) {
        const e = Math.min(i, w - 1 - i); // 덩이 가장자리는 낮게
        h[x + i] = Math.max(h[x + i], Math.min(top, 2 + e));
      }
      x += w - 2;
    }
    // 양 끝은 둥글게 낮춰요
    for (let i = 0; i < 3 && i < n; i++) { h[i] = Math.min(h[i], i + 1); h[n - 1 - i] = Math.min(h[n - 1 - i], i + 1); }
    return h;
  }
  function capSvg(px, seed) {
    const n = Math.max(6, Math.floor(px / S2)), h = heights(n, seed), H = 6; // H: 그림 높이 (칸)
    const filled = (x, y) => x >= 0 && x < n && y >= H - h[x] && y < H;
    let r = "";
    for (let x = 0; x < n; x++) for (let y = 0; y < H; y++) {
      if (filled(x, y)) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${y === H - h[x] ? "#ffffff" : y === H - 1 ? "#c9dcec" : "#e8f1f9"}"/>`;
      else if (filled(x, y + 1) || filled(x - 1, y) || filled(x + 1, y)) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="#5b4638"/>`;
    }
    return `<svg width="${n * S2}" height="${H * S2}" viewBox="0 0 ${n} ${H}" shape-rendering="crispEdges">${r}</svg>`;
  }
  const CAPS = [[".view[data-view=home] .hero-inner", 7], [".home-body > .install-bar", 13], [".home-body > .home-cal", 29]];
  function caps() {
    CAPS.forEach(([sel, seed]) => {
      const box = document.querySelector(sel); if (!box) return;
      let c = box.previousElementSibling;
      if (!c || !c.classList.contains("xm-cap")) { c = document.createElement("div"); c.className = "xm-cap"; c.setAttribute("aria-hidden", "true"); box.parentNode.insertBefore(c, box); }
      const w = box.offsetWidth; if (!w) return;
      c.style.setProperty("--ml", getComputedStyle(box).marginLeft);
      c.innerHTML = capSvg(w - 28, seed);
    });
    // 아래 메뉴 막대 위에도 길게
    const nav = document.querySelector(".nav");
    if (nav) {
      let c = nav.querySelector(".xm-navcap");
      if (!c) { c = document.createElement("div"); c.className = "xm-navcap"; c.setAttribute("aria-hidden", "true"); nav.appendChild(c); }
      c.innerHTML = capSvg(nav.offsetWidth + 8, 41);
    }
  }

  // ---------- 장면 안의 눈 (하늘에 흩날리는 3px 도트 눈) ----------
  // 장면 그림이 3px 칸이라 눈도 3px 칸에 맞춰 찍어요. 땅(아래 18%)에 닿으면 위에서 다시 내려요.
  function sceneSnow() {
    const scene = document.getElementById("scene");
    if (still || !scene || scene.querySelector(".xm-ssnow")) return;
    const cv = document.createElement("canvas");
    cv.className = "xm-ssnow"; cv.setAttribute("aria-hidden", "true");
    scene.appendChild(cv);
    const cx = cv.getContext("2d");
    let W = 0, H = 0, R = 1, fl = [], raf = 0, last = 0, vis = true;
    const mk = (y) => ({ x: Math.random() * W, y: y == null ? Math.random() * H * 0.8 : y, vy: 10 + Math.random() * 14, ph: Math.random() * 6.28, sw: 4 + Math.random() * 8, big: Math.random() < 0.2 });
    function size() {
      R = Math.min(2, window.devicePixelRatio || 1); W = scene.clientWidth; H = scene.clientHeight;
      if (!W || !H) return;
      cv.width = Math.round(W * R); cv.height = Math.round(H * R);
      cx.setTransform(R, 0, 0, R, 0, 0); cx.imageSmoothingEnabled = false;
      const want = Math.round(Math.min(34, Math.max(10, W / 14)));
      while (fl.length < want) fl.push(mk()); fl.length = want;
    }
    function tick(t) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      if (!W) { size(); return; }
      cx.clearRect(0, 0, W, H);
      for (const f of fl) {
        f.ph += dt * 1.2; f.y += f.vy * dt;
        if (f.y > H * 0.84) Object.assign(f, mk(-3));
        const x = Math.round((f.x + Math.sin(f.ph) * f.sw) / 3) * 3, y = Math.round(f.y / 3) * 3;
        cx.fillStyle = "#ffffff";
        if (f.big) { cx.fillRect(x, y - 3, 3, 9); cx.fillRect(x - 3, y, 9, 3); } else cx.fillRect(x, y, 3, 3);
      }
    }
    // 장면이 화면 밖이거나 다른 탭이면 멈춰요
    const play = () => { if (!raf && !document.hidden && vis) { last = 0; raf = requestAnimationFrame(tick); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting && es[0].intersectionRatio > 0; vis ? play() : stop(); }).observe(scene);
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(scene);
    size(); play();
  }

  function go() { lights(); snow(); caps(); sceneSnow(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  let rt = 0;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { lights(); caps(); }, 150); }, { passive: true });
  // 장면 크기는 처음 그린 뒤에 자리 잡을 수 있어서, 잠깐 뒤에 한 번 더 맞춰요
  setTimeout(() => { lights(); caps(); }, 600);
})();
