// ============================================================
// 크리스마스 여행 꾸밈 (자료에 theme: "xmas" 가 있는 여행만)
// - tripview.js 가 html 에 th-xmas 를 붙이고 이 파일과 css/trip-xmas.css 를 불러요.
// - 화면(main)은 자주 다시 그려져서, 꾸밈은 다시 그려지지 않는 곳(머리, 화면 전체 위)에 달아요.
//   눈 내리는 캔버스, 머리 아래 전구 줄, 체크할 때 반짝이, 한눈에 맨 위 카드(TripTheme.intro)
// - 움직임 줄이기를 켠 폰에서는 눈과 반짝임을 끄고 가만히 있는 꾸밈만 보여요.
// ============================================================
(function () {
  "use strict";
  const doc = document, root = doc.documentElement;
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // ---------- 글꼴: 제목은 고운바탕, 영어 손글씨는 Great Vibes ----------
  if (!doc.getElementById("xm-font")) {
    const l = doc.createElement("link");
    l.id = "xm-font"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&family=Great+Vibes&display=swap";
    doc.head.appendChild(l);
  }
  const tc = doc.querySelector('meta[name="theme-color"]');
  if (tc) tc.setAttribute("content", "#10301f");

  // ---------- 머리 아래 전구 줄 ----------
  // 폭에 맞춰 줄이 축 늘어지게 그리고, 전구를 줄 위에 달아요. 폭이 바뀌면 다시 그려요.
  const BULB = ["#ff4b4b", "#ffc94a", "#46d17d", "#7cc7ff", "#ff8ad1"];
  function garland() {
    const hd = doc.querySelector(".hd"); if (!hd) return;
    let g = hd.querySelector(".xm-garland");
    if (!g) { g = doc.createElement("div"); g.className = "xm-garland"; g.setAttribute("aria-hidden", "true"); hd.appendChild(g); }
    const W = Math.max(320, Math.round(hd.clientWidth || innerWidth));
    const span = W < 480 ? 64 : 84, n = Math.max(4, Math.round(W / span)), seg = W / n, sag = 11;
    let d = "M0 2", bulbs = "";
    let k = 0;
    for (let i = 0; i < n; i++) {
      const x0 = i * seg, x1 = x0 + seg;
      d += ` Q${(x0 + seg / 2).toFixed(1)} ${2 + sag * 2} ${x1.toFixed(1)} 2`;
      // 한 굽이에 전구 3개 (곡선 위 자리: 2차 베지어 공식)
      [0.22, 0.5, 0.78].forEach((t) => {
        const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + seg / 2) + t * t * x1;
        const y = (1 - t) * (1 - t) * 2 + 2 * (1 - t) * t * (2 + sag * 2) + t * t * 2;
        const c = BULB[k % BULB.length], rot = ((t - 0.5) * -38).toFixed(0);
        const dl = (-(k * 0.37) % 3.2).toFixed(2), du = (2.4 + (k % 4) * 0.45).toFixed(2);
        bulbs += `<g class="b" style="--c:${c};animation-delay:${dl}s;animation-duration:${du}s" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})"><rect x="-2" y="-.6" width="4" height="4" rx=".8" class="cap"/><ellipse cx="0" cy="8.4" rx="4" ry="5.6" fill="${c}" class="gl"/><ellipse cx="-1.3" cy="6.6" rx="1.1" ry="2" fill="#fff" opacity=".6"/></g>`;
        k++;
      });
    }
    g.innerHTML = `<svg width="${W}" height="34" viewBox="0 0 ${W} 34"><path d="${d}" fill="none" stroke="#0b2218" stroke-width="1.4" stroke-linecap="round"/>${bulbs}</svg>`;
  }

  // ---------- 눈 ----------
  // 세 겹(먼 눈·중간·가까운 눈)으로 크기·빠르기·흐림을 달리해 깊이가 느껴지게 해요.
  function snow() {
    if (still || doc.getElementById("xm-snow")) return;
    const cv = doc.createElement("canvas");
    cv.id = "xm-snow"; cv.setAttribute("aria-hidden", "true");
    doc.body.appendChild(cv);
    const cx = cv.getContext("2d");
    let W = 0, H = 0, R = 1, flakes = [], raf = 0, last = 0, wind = 0, windT = 0;
    // 눈송이 그림을 미리 하나 그려 두고 찍어요 (부드러운 가장자리)
    const spr = doc.createElement("canvas"); spr.width = spr.height = 32;
    const sc = spr.getContext("2d"), gr = sc.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.45, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    sc.fillStyle = gr; sc.fillRect(0, 0, 32, 32);
    const mk = (y) => {
      const z = Math.random(); // 0 먼 눈 … 1 가까운 눈
      return { x: Math.random() * W, y: y == null ? Math.random() * H : y, z, r: 1 + z * z * 3.4, vy: 14 + z * 46, ph: Math.random() * 6.28, sw: 6 + Math.random() * 18, a: .35 + z * .5 };
    };
    function size() {
      R = Math.min(2, window.devicePixelRatio || 1);
      W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * R); cv.height = Math.round(H * R);
      cx.setTransform(R, 0, 0, R, 0, 0);
      const want = Math.round(Math.min(90, Math.max(28, (W * H) / 8200)));
      while (flakes.length < want) flakes.push(mk());
      flakes.length = want;
    }
    function tick(t) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      // 바람: 가끔 방향이 천천히 바뀌어요
      windT -= dt; if (windT <= 0) { windT = 4 + Math.random() * 6; wind = (Math.random() - .5) * 26; }
      cx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.ph += dt * (.6 + f.z * .8);
        f.y += f.vy * dt;
        f.x += (Math.sin(f.ph) * f.sw * .6 + wind * (.4 + f.z)) * dt;
        if (f.y - f.r > H) Object.assign(f, mk(-6));
        if (f.x < -10) f.x = W + 8; else if (f.x > W + 10) f.x = -8;
        cx.globalAlpha = f.a;
        const s = f.r * 2.6;
        cx.drawImage(spr, f.x - s / 2, f.y - s / 2, s, s);
      }
      cx.globalAlpha = 1;
    }
    const play = () => { if (!raf && !doc.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    doc.addEventListener("visibilitychange", () => (doc.hidden ? stop() : play()));
    addEventListener("resize", size, { passive: true });
    size(); play();
  }

  // ---------- 반짝이: 체크할 때, 이름을 누를 때 ----------
  const SPK = ["#ffd34d", "#ff5c5c", "#5bd68c", "#ffffff", "#ffb0dc"];
  function sparkle(x, y, n, big) {
    if (still) return;
    for (let i = 0; i < n; i++) {
      const s = doc.createElement("i");
      s.className = "xm-spk" + (i % 3 === 0 ? " st" : "");
      const a = (Math.PI * 2 * i) / n + Math.random() * .6, d = (big ? 60 : 26) + Math.random() * (big ? 70 : 22);
      s.style.cssText = `left:${x}px;top:${y}px;--dx:${(Math.cos(a) * d).toFixed(1)}px;--dy:${(Math.sin(a) * d - (big ? 20 : 8)).toFixed(1)}px;--c:${SPK[i % SPK.length]};--r:${Math.round(Math.random() * 300)}deg;animation-duration:${(big ? 1 : .7) + Math.random() * .4}s`;
      doc.body.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    }
  }
  // tripview 가 화면을 다시 그리기 전에 자리를 재야 해서 먼저(capture) 들어요
  doc.addEventListener("change", (e) => {
    const t = e.target;
    if (t && t.type === "checkbox" && t.checked) { const r = t.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 12); }
  }, true);
  doc.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".brand, .xm-card .xm-tree");
    if (!b) return;
    const r = b.getBoundingClientRect();
    sparkle(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, 22, true);
  });

  // ---------- 한눈에 맨 위 카드 ----------
  // 여행 날짜(앱에서 정한 날짜, 없으면 자료의 xmasDate)로 남은 날을 세요.
  const WD = ["일", "월", "화", "수", "목", "금", "토"];
  function countdown(from, to) {
    if (!from) return null;
    const day = (iso) => { const d = new Date(iso + "T00:00:00"); return d; };
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const a = day(from), b = day(to || from);
    const dd = Math.round((a - today) / 864e5);
    const nth = Math.round((today - a) / 864e5) + 1, len = Math.round((b - a) / 864e5) + 1;
    const when = `${a.getMonth() + 1}.${a.getDate()} (${WD[a.getDay()]})`;
    if (dd > 1) return { big: `D-${dd}`, small: `${when} 출발까지` };
    if (dd === 1) return { big: "D-1", small: `내일 떠나요 · ${when}` };
    if (dd === 0) return { big: "오늘!", small: "출발하는 날 · 조심히 다녀와요" };
    if (nth <= len) return { big: `${nth}일째`, small: `${len}일 중 ${nth}일째 여행` };
    return { big: "♥", small: "함께라서 즐거웠던 크리스마스" };
  }
  // 작은 트리 그림 (SVG): 층마다 장식 구슬, 꼭대기에 별
  const TREE = `<svg class="xm-tree" viewBox="0 0 80 96" role="img" aria-label="크리스마스 트리"><defs><linearGradient id="xmg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fae6b"/><stop offset="1" stop-color="#16603a"/></linearGradient></defs>
<rect x="35" y="80" width="10" height="11" rx="2" fill="#7a4a2a"/>
<path d="M40 14 L64 50 H52 L70 80 H10 L28 50 H16 Z" fill="url(#xmg)"/>
<path d="M22 47 Q40 56 58 45" stroke="#ffd34d" stroke-width="1.6" fill="none" stroke-dasharray="2 3" class="xm-tin"/>
<path d="M17 74 Q40 86 63 72" stroke="#ffd34d" stroke-width="1.6" fill="none" stroke-dasharray="2 3" class="xm-tin"/>
<circle cx="33" cy="38" r="2.6" fill="#ff4b4b" class="xm-orn"/><circle cx="49" cy="58" r="2.8" fill="#ffc94a" class="xm-orn" style="animation-delay:-.6s"/><circle cx="28" cy="64" r="2.6" fill="#7cc7ff" class="xm-orn" style="animation-delay:-1.1s"/><circle cx="54" cy="74" r="2.6" fill="#ff4b4b" class="xm-orn" style="animation-delay:-1.7s"/><circle cx="40" cy="70" r="2.3" fill="#fff" class="xm-orn" style="animation-delay:-.3s"/><circle cx="45" cy="34" r="2.2" fill="#ff8ad1" class="xm-orn" style="animation-delay:-2s"/>
<path class="xm-star" d="M40 2 l3.2 6.6 7.2 1 -5.2 5 1.3 7.2 -6.5-3.4 -6.5 3.4 1.3-7.2 -5.2-5 7.2-1 z" fill="#ffd34d"/></svg>`;
  window.TripTheme = {
    intro(ctx) {
      const p = (ctx && ctx.plan) || {}, D = (ctx && ctx.D) || {}, who = (ctx && ctx.who) || {};
      const from = p.from || D.xmasFrom || "", to = p.to || D.xmasTo || "";
      const cd = countdown(from, to);
      const names = who.him && who.her ? `${esc(who.him)} <i>♥</i> ${esc(who.her)}의` : "우리의";
      return `<section class="xm-card" aria-label="크리스마스 여행">` +
        `<div class="xm-tx"><div class="xm-script">Merry Christmas</div><div class="xm-k">${names} 크리스마스 여행</div>` +
        (cd ? `<div class="xm-cd"><b>${esc(cd.big)}</b><span>${esc(cd.small)}</span></div>` : "") +
        `</div>${TREE}</section>`;
    },
  };

  // ---------- 시작 ----------
  function go() { garland(); snow(); }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", go); else go();
  let rt = 0;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(garland, 150); }, { passive: true });
  root.classList.add("xm-ready");
})();
