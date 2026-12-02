// ============================================================
// 그림 속 꽃게들 (영종도 갯벌에서 꽃게 잡은 날 기념)
// - 손톱만 한 꽃게부터 큰 꽃게까지 열 마리가 바닥을 옆으로 사삭사삭 걸어 다녀요.
// - 두 폰이 같은 시계를 보고 같은 길을 걸어요. 그래서 따로 신호를 안 보내도 둘 화면에서 같은 자리에 있어요.
// - 누르면: 한 번 집게 번쩍, 두 번 딱딱, 서너 번 후다닥 도망, 다섯 번 넘으면 모래 속으로 쏙.
// - 끌어서 들면 버둥버둥, 휙 던지면 날아가서 세게 떨어지면 뒤집혀요. 사람 발 위에 떨어지면 꼬집어요.
// - 누르고 던진 것은 상대 폰에도 똑같이 일어나요 (pals.js 의 Live 로 보내요).
// ============================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  // 정해진 무작위: 같은 값을 넣으면 두 폰에서 같은 수가 나와요
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

  // ---------- 그림 (17×10 도트) ----------
  const PAL = { o: "#23283a", B: "#5f86a3", D: "#46677f", W: "#e9f1f6", C: "#4b5aa8", E: "#111318", L: "#6d8fa8", S: "#d8c69a", s: "#bba878" };
  const BODY = ["...CoBWBBBBWBoC..", ".o.oBBBBBBBBBo.o.", "o..oDDDDDDDDDo..o", ".o..ooooooooo..o."];
  const LEG_A = ["..L.L.L...L.L.L..", ".L.L.L.....L.L.L."];
  const LEG_B = [".L.L.L.....L.L.L.", "..L.L.L...L.L.L.."];
  const FR = {
    a: [".................", ".T.T..E...E..T.T.", ".TCT..o...o..TCT.", "..CC.ooooooo.CC.."].concat(BODY, LEG_A).slice(0, 10),
    b: [".................", ".T.T..E...E..T.T.", ".TCT..o...o..TCT.", "..CC.ooooooo.CC.."].concat(BODY, LEG_B).slice(0, 10),
    up: ["T.T...........T.T", "CTC...E...E...CTC", ".CC...o...o...CC.", "..C..ooooooo..C..", "...oBWBBBBBWBo...", ".o.oBBBBBBBBBo.o.", "o..oDDDDDDDDDo..o", ".o..ooooooooo..o.", "..L.L.L...L.L.L..", ".L.L.L.....L.L.L."],
    snap: [".................", ".CC...E...E...CC.", "..CC..o...o..CC..", "..CC.ooooooo.CC.."].concat(BODY, LEG_A).slice(0, 10),
    hole: [".................", ".................", ".................", ".................", ".................", ".................", ".................", "......E...E......", "......o...o......", "....sSSSSSSSs...."],
  };
  // 수꽃게는 집게 끝이 하얗고, 암꽃게는 주황이에요
  const cache = {};
  function img(fr, girl) {
    const key = fr + (girl ? "g" : "m");
    if (cache[key]) return cache[key];
    const rows = FR[fr], cv = document.createElement("canvas");
    cv.width = 17; cv.height = 10;
    const c = cv.getContext("2d");
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch === ".") continue; c.fillStyle = ch === "T" ? (girl ? "#e5643a" : "#eef2fb") : PAL[ch]; c.fillRect(x, y, 1, 1); } });
    return (cache[key] = cv.toDataURL());
  }

  // ---------- 꽃게 열 마리 (크기 k: 도트 한 칸의 px) ----------
  // 두 사람이 서 있는 가운데는 비워 두고, 연못 쪽(왼쪽)과 우체통 쪽(오른쪽)에 많이 살아요. 가끔 가운데를 지나가요.
  const LIST = [
    { k: 1, home: 0.12, zone: 0.16, b: 1, u: 9, girl: 0 }, { k: 1, home: 0.9, zone: 0.14, b: 3, u: 8, girl: 1 },
    { k: 1, home: 0.24, zone: 0.2, b: 0, u: 10, girl: 0 }, { k: 1.5, home: 0.8, zone: 0.18, b: 2, u: 11, girl: 1 },
    { k: 2, home: 0.18, zone: 0.22, b: 1, u: 12, girl: 0 }, { k: 2, home: 0.72, zone: 0.22, b: 4, u: 13, girl: 1 },
    { k: 2, home: 0.07, zone: 0.1, b: 3, u: 12, girl: 1 }, { k: 2.5, home: 0.88, zone: 0.16, b: 0, u: 14, girl: 0 },
    { k: 3, home: 0.5, zone: 0.9, b: 2, u: 19, girl: 1 }, { k: 4, home: 0.25, zone: 0.26, b: 0, u: 17, girl: 0 },
  ];
  let scene = null, layer = null, W = 360, H = 200, raf = 0, last = 0;
  const crabs = [];
  const geo = () => { if (window.Pals && Pals.geo) { const g = Pals.geo(); W = g.W || W; H = g.H || H; } else if (scene) { W = scene.clientWidth; H = scene.clientHeight; } };
  // 정해진 길: 잠깐 걷고(45%) 쉬고. 두 폰에서 똑같아요
  function route(c, now) {
    const n = now / 1000 / c.u + c.ph, j = Math.floor(n), fr = n - j;
    const P = (q) => Math.max(0.05, Math.min(0.95, c.home + (hash(c.i + 1, q) - 0.5) * c.zone)) * W;
    const Q = (q) => c.b0 + (hash(c.i + 31, q) - 0.5) * 4;
    const t = Math.min(1, fr / 0.45), e = t * t * (3 - 2 * t);
    const x = P(j) + (P(j + 1) - P(j)) * e, b = Math.max(0, Q(j) + (Q(j + 1) - Q(j)) * e);
    return { x, b, moving: fr < 0.45 && Math.abs(P(j + 1) - P(j)) > 3, j, fr };
  }

  function setup() {
    scene = $("scene");
    if (!scene) return false;
    if (layer && layer.isConnected) return true;
    layer = document.createElement("div");
    layer.className = "sc-crabs";
    const pals = scene.querySelector(".sc-pals");
    scene.insertBefore(layer, pals || $("couple"));
    geo();
    LIST.forEach((d, i) => {
      const el = document.createElement("button");
      el.className = "crab" + (d.k >= 3 ? " big" : d.k <= 1 ? " tiny" : "");
      el.type = "button";
      el.setAttribute("aria-label", d.k <= 1 ? "아기 꽃게" : d.k >= 3 ? "큰 꽃게" : "꽃게");
      el.innerHTML = `<img alt="" draggable="false"><i class="pal-say" hidden></i>`;
      layer.appendChild(el);
      const c = Object.assign({ i, el, im: el.querySelector("img"), say: el.querySelector(".pal-say"), b0: d.b, ph: hash(i + 7, 3), x: 0, b: 0, mode: "route", t: 0, lift: 0, flip: false, taps: [], src: "", sayT: 0, vx: 0, vb: 0, dir: 1, legT: 0 }, d);
      const r = route(c, Date.now()); c.x = r.x; c.b = r.b;
      el.style.width = 17 * d.k + "px";
      el.style.zIndex = d.k >= 3 ? "4" : d.k <= 1 ? "2" : "3";
      bindPointer(c);
      crabs.push(c);
    });
    return true;
  }

  // ---------- 말풍선·효과 ----------
  function say(c, text, ms) { c.say.textContent = text; c.say.hidden = false; c.sayT = (ms || 1300) / 1000; }
  function bubble(c) {
    if (!layer || layer.querySelectorAll(".crab-bub").length > 8) return;
    const s = document.createElement("i");
    s.className = "crab-bub";
    const sz = Math.max(2, Math.round(c.k * 1.5));
    s.style.cssText = `left:${(c.x + (Math.random() - 0.5) * 6 * c.k).toFixed(0)}px;bottom:${(c.b + 9 * c.k).toFixed(0)}px;width:${sz}px;height:${sz}px`;
    layer.appendChild(s);
    setTimeout(() => s.remove(), 1400);
  }
  function puff(c) {
    for (let n = 0; n < 6; n++) {
      const s = document.createElement("i");
      s.className = "crab-sand";
      s.style.cssText = `left:${(c.x + (Math.random() - 0.5) * 14 * c.k).toFixed(0)}px;bottom:${(c.b + 1).toFixed(0)}px;--dx:${((Math.random() - 0.5) * 20).toFixed(0)}px;--dy:${(6 + Math.random() * 10).toFixed(0)}px`;
      layer.appendChild(s);
      setTimeout(() => s.remove(), 700);
    }
  }
  // 사람 발 위에 있으면 꼬집어요 (그 사람이 "아야!")
  function feetNear(c) {
    if (!scene) return null;
    const sr = scene.getBoundingClientRect();
    let hit = null;
    scene.querySelectorAll(".bob[data-who]").forEach((bob) => { const r = bob.getBoundingClientRect(); const cx = r.left + r.width / 2 - sr.left; if (Math.abs(cx - c.x) < Math.max(14, r.width * 0.32) + c.k * 4 && c.b < 18) hit = bob.dataset.who; });
    return hit;
  }
  function pinch(c, who) {
    const CA = window.CharAnim, P = window.Play;
    if (!who || !CA || (CA.free && !CA.free()) || (P && P.busy && P.busy())) return false;
    c.mode = "snap"; c.t = 0.9;
    say(c, pick(["꼬집!", "집게 공격!", "딱!"]));
    try { CA.play("ouch", who); } catch (e) { /* 괜찮아요 */ }
    return true;
  }

  // ---------- 누르기 ----------
  function tap(c, dir) {
    const now = performance.now();
    c.taps = c.taps.filter((t) => now - t < 1400);
    c.taps.push(now);
    const n = c.taps.length;
    if (c.mode === "hole") { say(c, pick(["…", "안 나갈래", "쉿"])); return; }
    if (c.mode === "flip") { say(c, "도와줘…"); c.t = Math.min(c.t, 0.3); return; }
    if (n === 1) { c.mode = "up"; c.t = 0.8; say(c, pick(["!", "누구야!", "집게 번쩍"])); }
    else if (n === 2) { c.mode = "snap"; c.t = 1.0; say(c, "딱딱!"); }
    else if (n <= 4) { c.mode = "dash"; c.t = 1.3; c.dir = dir || (c.x < W / 2 ? 1 : -1); say(c, pick(["후다닥", "사사삭!", "도망!"])); }
    else { c.mode = "dig"; c.t = 0.45; say(c, "쏙"); puff(c); c.taps = []; }
  }

  // ---------- 손가락: 누르기, 들기, 던지기 ----------
  function bindPointer(c) {
    const el = c.el;
    el.addEventListener("pointerdown", (ev) => {
      ev.stopPropagation();
      c.grab = { x0: ev.clientX, y0: ev.clientY, px: ev.clientX, py: ev.clientY, pt: performance.now(), vx: 0, vy: 0, moved: false };
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* 괜찮아요 */ }
    });
    el.addEventListener("pointermove", (ev) => {
      const g = c.grab;
      if (!g || !scene) return;
      if (!g.moved && Math.hypot(ev.clientX - g.x0, ev.clientY - g.y0) < 8) return;
      if (!g.moved) { g.moved = true; c.mode = "held"; c.flip = false; say(c, pick(["놔줘!", "집게 조심!", "버둥버둥"])); send(c, "grab"); }
      const now = performance.now(), dt = Math.max(8, now - g.pt) / 1000;
      g.vx = g.vx * 0.5 + ((ev.clientX - g.px) / dt) * 0.5; g.vy = g.vy * 0.5 + ((ev.clientY - g.py) / dt) * 0.5;
      g.px = ev.clientX; g.py = ev.clientY; g.pt = now;
      const sr = scene.getBoundingClientRect();
      c.x = Math.max(6, Math.min(W - 6, ev.clientX - sr.left));
      c.b = Math.max(0, Math.min(H - 12 * c.k, sr.bottom - ev.clientY - 5 * c.k));
      ev.preventDefault();
    });
    const drop = (ev) => {
      const g = c.grab;
      if (!g) return;
      c.grab = null;
      if (!g.moved) { if (ev.type === "pointerup") { const sr = scene.getBoundingClientRect(); const dir = ev.clientX - sr.left < c.x ? 1 : -1; tap(c, dir); send(c, "tap", { dir }); } return; }
      const stale = performance.now() - g.pt > 120;
      const cl = (v, m) => Math.max(-m, Math.min(m, v));
      throwIt(c, stale ? 0 : cl(g.vx, 900), stale ? 0 : cl(-g.vy, 1000));
      send(c, "throw", { x: c.x / W, b: c.b / H, vx: c.vx / W, vy: c.vb / H });
    };
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
    el.addEventListener("click", (ev) => ev.stopPropagation());
  }
  function throwIt(c, vx, vy) {
    c.mode = "fly"; c.vx = vx; c.vb = vy; c.flip = false;
    if (Math.hypot(vx, vy) > 300) say(c, pick(["으아아", "슈웅~", "날아간다"]));
  }

  // ---------- 같이 보기 ----------
  function send(c, a, d) { if (window.Live && Live.send) Live.send("crab", Object.assign({ i: c.i, a }, d || {})); }
  function hookLive() {
    if (!window.Live || !Live.on || hookLive.done) return;
    hookLive.done = true;
    Live.on("crab", (d) => {
      const c = crabs[d.i];
      if (!c || c.grab) return;
      geo();
      if (d.a === "tap") tap(c, d.dir);
      else if (d.a === "grab") { say(c, pick(["어어?", "들렸다!"])); c.mode = "up"; c.t = 0.6; }
      else if (d.a === "throw") { c.x = Math.max(6, Math.min(W - 6, d.x * W)); c.b = Math.max(0, d.b * H); throwIt(c, d.vx * W, d.vy * H); }
      kick();
    });
  }

  // ---------- 움직이기 ----------
  function step(c, dt, now) {
    const r = route(c, now);
    let fr = "a", walking = false;
    if (c.sayT > 0) { c.sayT -= dt; if (c.sayT <= 0) c.say.hidden = true; }
    switch (c.mode) {
      case "held":
        c.legT += dt * 3; fr = Math.floor(now / 70) % 2 ? "up" : "snap"; c.lift = 0;
        break;
      case "fly": {
        c.vb -= 1500 * dt; c.x += c.vx * dt; c.b += c.vb * dt;
        if (c.x < 6) { c.x = 6; c.vx = Math.abs(c.vx) * 0.6; } if (c.x > W - 6) { c.x = W - 6; c.vx = -Math.abs(c.vx) * 0.6; }
        if (c.b > H - 12 * c.k) { c.b = H - 12 * c.k; c.vb = -Math.abs(c.vb) * 0.4; }
        fr = Math.floor(now / 90) % 2 ? "up" : "a";
        const ground = Math.max(0, c.b0);
        if (c.b <= ground && c.vb < 0) {
          c.b = ground;
          const pond = window.Pals && Pals.geo ? Pals.geo().pond : null;
          if (pond && c.x > pond.x0 + 4 && c.x < pond.x1 - 4) { if (Pals.drops) Pals.drops(c.x, pond.b + 10, 6, 10, "#bfe6ff"); if (Pals.ring) Pals.ring(c.x); say(c, "첨벙! 시원해"); }
          if (Math.abs(c.vb) > 420) {
            c.vx = 0; c.vb = 0; puff(c);
            // 사람 발 위에 떨어지면 꼬집고, 아니면 뒤집혀서 버둥버둥
            if (!pinch(c, feetNear(c))) { c.mode = "flip"; c.t = 1.8; c.flip = true; say(c, pick(["뒤집혔다…", "으앙 일으켜줘", "다리가 하늘로"])); }
          }
          else if (Math.abs(c.vb) > 120) { c.vb = Math.abs(c.vb) * 0.35; c.vx *= 0.6; puff(c); }
          else { c.mode = "back"; c.vx = 0; c.vb = 0; if (!pinch(c, feetNear(c))) say(c, pick(["휴…", "착지!", "어지러워"])); }
        }
        break;
      }
      case "flip":
        c.t -= dt; c.legT += dt * 4; fr = Math.floor(now / 80) % 2 ? "a" : "b";
        if (c.t <= 0) { c.flip = false; c.mode = "up"; c.t = 0.5; c.lift = 0; say(c, "영차!"); }
        break;
      case "up":
        c.t -= dt; fr = "up"; c.lift = c.t > 0.5 ? (0.8 - c.t) * 10 * c.k : 0;
        if (c.t <= 0) { c.mode = "back"; c.lift = 0; }
        break;
      case "snap":
        c.t -= dt; fr = Math.floor(now / 110) % 2 ? "snap" : "up";
        if (c.t <= 0) c.mode = "back";
        break;
      case "dash":
        c.t -= dt; c.x += c.dir * (120 + 40 * c.k) * dt; walking = true;
        if (c.x < 8 || c.x > W - 8) { c.x = Math.max(8, Math.min(W - 8, c.x)); c.dir *= -1; }
        if (c.t <= 0) c.mode = "back";
        break;
      case "dig":
        c.t -= dt; fr = c.t > 0.2 ? "snap" : "hole"; c.lift = -Math.max(0, 0.45 - c.t) * 8 * c.k;
        if (c.t <= 0) { c.mode = "hole"; c.t = 4 + Math.random() * 3; c.lift = 0; }
        break;
      case "hole":
        c.t -= dt; fr = "hole";
        if (c.t <= 0) { c.mode = "up"; c.t = 0.8; puff(c); say(c, pick(["짠!", "다시 나왔다", "뽀꼼"])); }
        break;
      case "back": {
        // 정해진 길로 돌아가요. 가까워지면 다시 두 폰이 같은 길을 걸어요
        const dx = r.x - c.x, db = r.b - c.b, d = Math.hypot(dx, db), sp = (40 + 25 * c.k) * dt;
        if (d <= sp) { c.x = r.x; c.b = r.b; c.mode = "route"; }
        else { c.x += (dx / d) * sp; c.b += (db / d) * sp; walking = true; }
        break;
      }
      default: {
        c.x = r.x; c.b = r.b; walking = r.moving;
        if (!walking) {
          // 쉬는 동안: 가끔 집게를 들고, 뽀글뽀글 거품
          if (hash(c.i + 11, r.j) < 0.35 && r.fr > 0.6 && r.fr < 0.72) fr = "up";
          if (Math.random() < dt * 0.25 * (c.k >= 2 ? 1 : 0.4)) bubble(c);
          // 큰 꽃게가 사람 발 가까이에서 쉬면 아주 가끔 꼬집어요 (두 폰에서 같은 때)
          if (c.k >= 2.5 && hash(c.i + 77, r.j) < 0.12 && r.fr > 0.5 && r.fr < 0.5 + dt / c.u * 1.5) pinch(c, feetNear(c));
          // 서로 가까이 붙으면 둘 다 집게를 들어요 (대치)
          if (fr === "a") crabs.forEach((o) => { if (o !== c && o.mode === "route" && Math.abs(o.x - c.x) < 6 + 9 * (o.k + c.k) / 2 && Math.abs(o.b - c.b) < 6) fr = "up"; });
        }
      }
    }
    if (walking) { c.legT += dt * (8 + 4 / c.k); fr = Math.floor(c.legT) % 2 ? "b" : "a"; }
    // 그리기
    const src = img(fr, c.girl);
    if (src !== c.src) { c.im.src = src; c.src = src; }
    const w = 17 * c.k;
    c.el.style.left = (c.x - w / 2).toFixed(1) + "px";
    c.el.style.bottom = (c.b + (c.lift || 0)).toFixed(1) + "px";
    c.el.classList.toggle("flip", !!c.flip);
    c.el.classList.toggle("held", c.mode === "held");
    c.el.classList.toggle("in-hole", c.mode === "hole");
    // 말풍선이 그림 밖으로 안 나가게
    c.el.classList.toggle("say-l", c.x > W - 46);
    c.el.classList.toggle("say-r", c.x < 46);
  }
  function frame(ts) {
    raf = 0;
    if (!visible()) return;
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;
    geo();
    const now = Date.now();
    crabs.forEach((c) => step(c, dt, now));
    raf = requestAnimationFrame(frame);
  }
  function visible() {
    if (!scene || document.hidden || document.body.classList.contains("game-open")) return false;
    return !!document.querySelector('.view[data-view="home"].is-active');
  }
  function kick() {
    if (!setup()) return;
    hookLive();
    if (!raf && visible()) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function start() { kick(); setInterval(kick, 700); document.addEventListener("visibilitychange", kick); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(start, 500));
  else setTimeout(start, 500);
  window.Crabs = { list: crabs, tap: (i) => crabs[i] && tap(crabs[i]), throwIt: (i, vx, vy) => crabs[i] && throwIt(crabs[i], vx, vy), route };
})();
