// ============================================================
// 크리스마스 밤 마을 (홈 화면 장면): js/xmas.js 가 켜졌을 때만 (12월)
// - 장면 위에 겹을 더해 그려요. 원래 장면(js/scene.js)은 그대로 두고, 하늘·언덕·땅 색은 css/xmas.css 가 덮어요.
//   · xm-village : 지평선의 눈 덮인 집들 (창문 불빛) 과 눈 쌓인 전나무
//   · xm-front   : 큰 트리 (깜빡이는 전구, 꼭대기 별), 트리 밑 선물, 가로등
//   · xm-stars   : 반짝이는 별
//   · xm-santa   : 순록 썰매를 탄 산타가 하늘을 가로질러요. 누르면 "호호호!" 하고 선물 반짝이를 뿌려요.
// - 모든 그림은 3px(썰매는 2px) 칸에 맞춘 도트예요. 집·나무 모양은 씨앗을 정해 두어 늘 같은 마을이에요.
// - 크기가 바뀌면 다시 그려요. 움직임 줄이기를 켠 폰에서는 썰매·깜빡임이 멈춰요.
// ============================================================
(function () {
  "use strict";
  if (!window.XMAS || !window.XMAS.on) return;
  const scene = document.getElementById("scene");
  if (!scene) return;
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = 3; // 한 칸 (px)

  // 작은 도구: 칸 그림 → SVG
  function svg(w, h, body, cls) { return `<svg class="${cls || ""}" width="${w * C}" height="${h * C}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${body}</svg>`; }
  const px = (x, y, c, w, h, extra) => `<rect x="${x}" y="${y}" width="${w || 1}" height="${h || 1}" fill="${c}"${extra || ""}/>`;
  function rnd(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
  function layer(cls, before) {
    let el = scene.querySelector("." + cls);
    if (!el) { el = document.createElement("div"); el.className = cls; el.setAttribute("aria-hidden", "true"); if (before) scene.insertBefore(el, before); else scene.appendChild(el); }
    return el;
  }

  // ---------- 별 ----------
  function stars() {
    const W = Math.ceil(scene.clientWidth / C), H = Math.ceil(scene.clientHeight * 0.62 / C);
    const r = rnd(11); let b = "";
    const n = Math.round(W * H / 70);
    for (let i = 0; i < n; i++) {
      const x = Math.floor(r() * W), y = Math.floor(r() * H), big = r() < 0.12, tw = r() < 0.45;
      const c = r() < 0.2 ? "#ffe9a8" : r() < 0.3 ? "#cfe3ff" : "#ffffff";
      const cls = tw ? ` class="tw t${i % 3}"` : "";
      if (big) b += `<g${cls}>${px(x, y - 1, c)}${px(x - 1, y, c, 3, 1)}${px(x, y + 1, c)}</g>`;
      else b += px(x, y, c, 1, 1, cls + (r() < 0.5 ? ' opacity=".6"' : ""));
    }
    layer("xm-stars", scene.querySelector(".sc-mountains")).innerHTML = svg(W, H, b);
  }

  // ---------- 지평선 마을 ----------
  const WALL = ["#9b3f37", "#6e4b3a", "#2f5f4c", "#3d4f80", "#8a5a2b", "#a14a62"];
  function house(x0, base, w, wh, rr, color, lr) {
    // 벽
    let b = px(x0, base - wh, color, w, wh);
    // 벽 그늘 (오른쪽 한 줄)
    b += px(x0 + w - 1, base - wh, "rgba(0,0,0,.22)", 1, wh);
    // 지붕: 눈 덮인 세모 (한 줄 올라갈 때마다 양쪽으로 한 칸씩 좁아져요)
    const roofH = Math.ceil((w + 2) / 2);
    for (let i = 0; i < roofH; i++) {
      const l = x0 - 1 + i, ww = w + 2 - i * 2; if (ww <= 0) break;
      const y = base - wh - 1 - i;
      b += px(l, y, i === roofH - 1 || i === 0 ? "#ffffff" : "#eef4fb", ww, 1);
      b += px(l, y, "#c4d3e6"); // 왼쪽 그늘
    }
    // 처마 밑 눈 그늘
    b += px(x0 - 1, base - wh, "#b5c6dd", w + 2, 1);
    // 굴뚝 (가끔)
    if (rr() < 0.55) { const cx = x0 + Math.floor(w * 0.7); b += px(cx, base - wh - roofH + 1, "#5a3a2e", 2, 3) + px(cx, base - wh - roofH, "#ffffff", 2, 1); }
    // 창문 불빛 (2칸×2칸), 문
    const door = x0 + Math.floor(w / 2) - 1;
    for (let x = x0 + 1; x < x0 + w - 2; x += 3) {
      if (Math.abs(x - door) < 2) continue;
      const lit = (lr || rr)() < 0.85;
      b += px(x, base - wh + 2, lit ? "#ffd978" : "#2b2f4a", 2, 2) + (lit ? px(x, base - wh + 2, "#fff3c4") : "");
    }
    b += px(door, base - 3, "#4a2d22", 2, 3) + px(door - 1, base - 4, "#3f8a4f", 4, 1); // 문 + 화환
    return b;
  }
  function pine(x, base, h) {
    let b = "";
    for (let i = 0; i < h; i++) {
      const half = Math.floor((i + 1) / 2), y = base - h - 1 + i;
      b += px(x - half, y, i % 3 === 0 ? "#2f6b4a" : "#245a3e", half * 2 + 1, 1);
      if (i % 3 === 0 && i) b += px(x - half, y, "#ffffff", Math.max(1, half), 1); // 가지 위 눈
    }
    b += px(x, base - 1, "#4a2d22", 1, 1) + px(x, base - h - 1, "#ffffff");
    return b;
  }
  let villageSeed = 5;
  function village() {
    const W = Math.ceil(scene.clientWidth / C), H = 24, base = H;
    const r = rnd(5), lr = rnd(villageSeed); let b = "", x = -2, k = 0;
    while (x < W) {
      if (r() < 0.32) { b += pine(x + 2, base, 6 + Math.floor(r() * 5)); x += 5; continue; }
      const w = 7 + Math.floor(r() * 6), wh = 5 + Math.floor(r() * 4);
      b += house(x + 1, base, w, wh, r, WALL[k++ % WALL.length], lr);
      x += w + 2 + Math.floor(r() * 2);
    }
    layer("xm-village", scene.querySelector("#home") || scene.querySelector(".sc-hills")).innerHTML = svg(W, H, b);
  }

  // ---------- 큰 트리 ----------
  const LIGHT = ["#ff4b4b", "#ffd34d", "#5fd47a", "#6cb8ff", "#ff86d0", "#ffffff"];
  function bigTree() {
    const w = 21, h = 31, cx = 10;
    let b = "", lights = "";
    // 꼭대기 별
    const star = px(cx, 0, "#ffd34d") + px(cx - 1, 1, "#ffd34d", 3, 1) + px(cx - 2, 2, "#ffd34d", 5, 1) + px(cx - 1, 3, "#ffd34d", 3, 1) + px(cx - 1, 4, "#ffd34d") + px(cx + 1, 4, "#ffd34d") + px(cx, 1, "#fff8d0");
    // 네 층 (위에서 아래로 넓어져요)
    const tiers = [[5, 1, 5], [9, 3, 7], [14, 5, 8], [20, 6, 9]]; // [시작 줄, 시작 반폭, 높이]
    const r = rnd(3);
    tiers.forEach(([y0, s, th]) => {
      for (let i = 0; i < th; i++) {
        const half = Math.min(cx, s + Math.floor(i * 0.9)), y = y0 + i;
        b += px(cx - half, y, "#2b7a48", half * 2 + 1, 1);
        b += px(cx - half, y, "#1f5e37", 1, 1) + px(cx + half, y, "#1f5e37", 1, 1); // 가장자리 짙게
        b += px(cx + 1, y, "#1f5e37", Math.max(0, half - 1), 1, ' opacity=".35"'); // 오른쪽 그늘
        if (i === 0) b += px(cx - half + 1, y, "#ffffff", Math.max(1, half), 1); // 층 위 눈
        if (i === th - 1) b += px(cx - half, y, "#e9f3fb", 2, 1) + px(cx + half - 3, y, "#e9f3fb", 3, 1); // 층 끝에 걸린 눈
        // 전구
        for (let xx = cx - half + 1; xx < cx + half; xx++) if (r() < 0.16 && i > 0) lights += `<rect class="lt l${Math.floor(r() * 3)}" x="${xx}" y="${y}" width="1" height="1" fill="${LIGHT[Math.floor(r() * LIGHT.length)]}"/>`;
      }
      // 금빛 줄 (사선)
      for (let i = 1; i < th; i += 2) { const half = Math.min(cx, s + Math.floor(i * 0.9)); b += px(cx - half + i, y0 + i, "#e2b04a"); }
    });
    b += px(cx - 1, 26, "#6b4426", 3, 3) + px(cx + 1, 26, "#4a2d18", 1, 3); // 줄기
    return svg(w, h, b + `<g class="xm-star">${star}</g>` + lights, "xm-bigtree");
  }
  function gifts() {
    const box = (x, y, w, hh, c, rb) => px(x, y, c, w, hh) + px(x + Math.floor(w / 2), y, rb, 1, hh) + px(x, y + 1, rb, w, 1) + px(x + Math.floor(w / 2) - 1, y - 1, rb) + px(x + Math.floor(w / 2) + 1, y - 1, rb) + px(x + w - 1, y, "rgba(0,0,0,.2)", 1, hh);
    const b = box(0, 4, 5, 4, "#d9403a", "#ffd34d") + box(6, 2, 6, 6, "#2f8a4e", "#ff5c5c") + box(13, 5, 4, 3, "#4f86c0", "#ffffff") + box(18, 3, 5, 5, "#ffcf4a", "#d9403a");
    return svg(23, 8, b, "xm-gifts");
  }
  function lamp() {
    let b = "";
    // 빛 번짐 (칸 단위로 겹친 네모)
    // 둥근 빛 번짐: 줄마다 폭을 달리한 칸 세 겹
    const ring = (cxx, cyy, rad, c) => { for (let yy = -rad; yy <= rad; yy++) { const hw = Math.round(Math.sqrt(rad * rad - yy * yy)); b += px(cxx - hw, cyy + yy, c, hw * 2 + 1, 1); } };
    ring(5, 5, 5, "rgba(255,217,120,.08)"); ring(5, 5, 4, "rgba(255,217,120,.10)"); ring(5, 5, 2, "rgba(255,235,160,.18)");
    b += px(4, 3, "#2b1d16", 3, 1) + px(4, 4, "#ffe9a0", 3, 3) + px(5, 5, "#fffbe8") + px(4, 7, "#2b1d16", 3, 1) + px(5, 8, "#2b1d16", 1, 18) + px(4, 25, "#2b1d16", 3, 1);
    b += px(4, 2, "#ffffff", 3, 1); // 갓 위 눈
    b += px(6, 12, "#d9403a", 2, 1) + px(6, 13, "#d9403a", 1, 2); // 빨간 리본
    return svg(11, 26, b, "xm-lampsvg");
  }
  function front() {
    const el = layer("xm-front", scene.querySelector(".sc-tint") ? scene.querySelector(".sc-tint").nextSibling : null);
    el.innerHTML = `<span class="xm-tree">${bigTree()}</span><span class="xm-giftpile">${gifts()}</span><span class="xm-lamp">${lamp()}</span>`;
  }

  // ---------- 산타 썰매 ----------
  // 2px 칸. 순록 두 마리(다리 두 장면이 번갈아), 고삐, 썰매에 탄 산타와 선물 자루
  function sleigh() {
    const R = "#d9403a", W = "#ffffff", N = "#8d5a34", n = "#b9824f", Y = "#ffcf4a", K = "#2b1d16", S = "#f2c7a5", G = "#3f8a4f";
    const deer = (x, legA) => {
      let b = px(x + 8, 0, N) + px(x + 10, 0, N) + px(x + 9, 1, N) + px(x + 11, 1, N) // 뿔
        + px(x + 8, 2, n, 3, 2) + px(x + 11, 3, R) + px(x + 9, 2, K) // 머리, 빨간 코, 눈
        + px(x + 7, 4, n, 2, 1) + px(x + 1, 4, n, 7, 3) + px(x, 4, W) // 목, 몸, 꼬리
        + px(x + 2, 4, "#d8a56f", 5, 1); // 등 빛
      b += legA ? px(x + 1, 7, n) + px(x, 8, n) + px(x + 6, 7, n) + px(x + 7, 8, n) : px(x + 2, 7, n) + px(x + 2, 8, n) + px(x + 5, 7, n) + px(x + 5, 8, n);
      return b;
    };
    const santa = px(4, 0, W) + px(2, 1, R, 3, 1) + px(1, 2, R, 4, 1) + px(1, 3, W, 5, 1) // 모자
      + px(2, 4, S, 3, 2) + px(3, 4, K) + px(1, 6, W, 5, 2) // 얼굴, 수염
      + px(0, 6, R, 1, 3) + px(6, 6, R, 1, 2) + px(1, 8, R, 5, 1) // 옷
      + px(-3, 3, N, 4, 5) + px(-2, 2, n, 2, 1) + px(-2, 4, G, 1, 1); // 선물 자루
    const body = px(-4, 9, R, 14, 3) + px(-4, 9, Y, 14, 1) + px(9, 8, R, 2, 2) + px(10, 7, Y) // 썰매
      + px(-3, 12, K, 1, 1) + px(7, 12, K, 1, 1) + px(-4, 13, Y, 15, 1) + px(11, 12, Y) + px(12, 11, Y); // 다리, 날
    const reins = px(11, 8, "#e2b04a", 3, 1) + px(14, 7, "#e2b04a", 4, 1) + px(18, 6, "#e2b04a", 4, 1) + px(30, 6, "#e2b04a", 3, 1);
    const sx = 4, w = 50, h = 15;
    const shift = (s) => `<g transform="translate(${sx} 0)">${s}</g>`;
    const a = shift(santa + body + reins + deer(20, true) + deer(33, false));
    const b2 = shift(santa + body + reins + deer(20, false) + deer(33, true));
    return `<svg width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges"><g class="fa">${a}</g><g class="fb">${b2}</g></svg>`;
  }
  function santa() {
    let el = scene.querySelector(".xm-santa");
    if (!el) {
      el = document.createElement("button");
      el.className = "xm-santa"; el.type = "button"; el.setAttribute("aria-label", "산타 썰매");
      el.innerHTML = `<span class="xm-sl">${sleigh()}</span><i class="xm-trail"></i><b class="xm-ho" hidden>호호호! 메리 크리스마스</b>`;
      scene.appendChild(el);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const ho = el.querySelector(".xm-ho");
        ho.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { ho.hidden = true; }, 2200);
        // 선물 반짝이를 아래로 뿌려요
        const r = el.getBoundingClientRect(), sr = scene.getBoundingClientRect();
        for (let i = 0; i < 14; i++) {
          const s = document.createElement("i");
          s.className = "xm-drop";
          s.style.cssText = `left:${Math.round((r.left - sr.left + 20 + Math.random() * 50) / 3) * 3}px;top:${Math.round((r.top - sr.top + 24) / 3) * 3}px;--c:${LIGHT[i % LIGHT.length]};animation-delay:${(i * 0.05).toFixed(2)}s`;
          scene.appendChild(s);
          s.addEventListener("animationend", () => s.remove());
        }
      });
    }
  }

  function draw() {
    if (!scene.clientWidth) return;
    stars(); village(); front(); santa();
  }
  draw();
  // js/joy.js 가 마을 불빛을 바꿀 때 불러요
  window.XmasScene = { relight() { villageSeed = 5 + Math.floor(Math.random() * 900); village(); } };
  let rt = 0;
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(draw, 120); }).observe(scene);
  else addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 120); });
  if (still) scene.classList.add("xm-still");
})();
