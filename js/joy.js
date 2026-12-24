// ============================================================
// 누르면 일어나는 일들 (장면 놀이 효과)  window.Joy
// 크리스마스(12/1~25):
//   · 산타 썰매를 누르면 선물을 던져요. 가끔은 혼자서도 떨어뜨려요.
//   · 떨어지는 것(선물·사탕·감·도토리·눈덩이…)이 머리에 맞으면 머리가 납작해졌다 튀어 오르고, 별이 빙글빙글, "쾅!"
//   · 땅에 떨어진 선물을 누르면 열려서 무언가가 나와요.
//   · 트리: 전구 잔치 / 가로등: 딸깍 / 양말: 사탕이 떨어져요 / 마을: 창문 불빛이 바뀌어요 / 달: 반짝 / 땅: 눈덩이 던지기
// 날마다 꾸밈:
//   · 땅 소품마다 다른 반응 (튀기, 돌기, 김 나기, 던지기, 빛나기, 찰칵, 펑, 종 울리기, 펄럭이기, 꽃잎 터지기, 윷 던지기, 폴짝…)
//   · 하늘에 지나가는 것: 새·나비는 흩어지고, 풍선은 터지고, 연·종이비행기는 한 바퀴
// 어디서나:
//   · 장면 빈 곳을 누르면 그날의 것(꽃잎·낙엽·눈·하트…)이 퐁 터지고, 길게 누르면 3초 동안 꽃비·눈보라
//   · 아래 메뉴·달력 그림·"오늘" 띠를 누르면 작은 반짝이
// 모든 효과는 칸(3px)에 맞춘 도트로 그려요. 움직임 줄이기를 켠 폰에서는 짧게만 보여요.
// ============================================================
(function () {
  "use strict";
  const scene = document.getElementById("scene");
  if (!scene) return;
  const A = window.DayArt;
  const XM = !!(window.XMAS && window.XMAS.on);
  const DT = window.DayTheme && window.DayTheme.on ? window.DayTheme.look : null;
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const U = 3;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const snap = (v) => Math.round(v / U) * U;
  const SR = () => scene.getBoundingClientRect();
  const local = (cx, cy) => { const r = SR(); return [cx - r.left, cy - r.top]; };
  const spr = (id, s, over) => (A && A.DEF[id] ? A.svg(id, s || 2, over) : "");

  // ---------- 글씨 풍선 ("쾅!", "호호호!") ----------
  function say(x, y, text, cls) {
    const el = document.createElement("b");
    el.className = "jy-say " + (cls || "");
    el.textContent = text;
    el.style.left = snap(x) + "px"; el.style.top = snap(y) + "px";
    scene.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }

  // ---------- 칸 조각 터뜨리기 ----------
  // 작은 네모들이 사방으로 튀었다가 떨어져요
  function burst(x, y, colors, n, power, grav) {
    if (!colors || !colors.length) colors = ["#ffd34d", "#ff86ad", "#8fd3f4", "#b5e08a", "#ffffff"];
    n = n || 12; power = power || 60;
    for (let i = 0; i < n; i++) {
      const el = document.createElement("i");
      el.className = "jy-bit";
      const a = (Math.PI * 2 * i) / n + rand(-0.3, 0.3), v = power * rand(0.5, 1.1);
      el.style.cssText = `left:${snap(x)}px;top:${snap(y)}px;background:${pick(colors)};--dx:${snap(Math.cos(a) * v)}px;--dy:${snap(Math.sin(a) * v - (grav === false ? 0 : 20))}px;--g:${grav === false ? 0 : 40}px;animation-duration:${rand(0.55, 0.95).toFixed(2)}s`;
      scene.appendChild(el);
      el.addEventListener("animationend", () => el.remove());
    }
  }
  // 그림 조각(작은 그림)이 튀어요
  function burstSprite(x, y, id, n, over) {
    if (!A || !A.DEF[id]) return;
    for (let i = 0; i < (n || 5); i++) {
      const el = document.createElement("span");
      el.className = "jy-spr";
      el.innerHTML = spr(id, 1, over);
      const a = rand(-Math.PI, 0), v = rand(30, 70);
      el.style.cssText = `left:${snap(x)}px;top:${snap(y)}px;--dx:${snap(Math.cos(a) * v)}px;--dy:${snap(Math.sin(a) * v)}px`;
      scene.appendChild(el);
      el.addEventListener("animationend", () => el.remove());
    }
  }

  // ---------- 사람 머리 ----------
  function heads() {
    const sr = SR();
    return [...scene.querySelectorAll(".couple .bob")].map((b) => {
      const w = b.querySelector(".ch-wrap") || b, r = w.getBoundingClientRect();
      return { el: b, who: b.dataset.who, l: r.left - sr.left, r: r.right - sr.left, t: r.top - sr.top, h: r.height, cx: (r.left + r.right) / 2 - sr.left };
    }).filter((h) => h.r > h.l);
  }
  const OUCH = ["쾅!", "아야!", "쿵!", "꽈당!", "으악!", "띵~", "앗!", "퍽!", "뾰로롱~"];
  // 머리에 맞으면: 납작 → 띠용 튀어 오르기, 별이 빙글빙글, 모자가 튀어요
  function bonk(hd, soft) {
    const b = hd.el;
    b.classList.remove("jy-bonk", "jy-bonk2"); void b.offsetWidth;
    b.classList.add(soft ? "jy-bonk2" : "jy-bonk");
    setTimeout(() => b.classList.remove("jy-bonk", "jy-bonk2"), 1300);
    say(hd.cx - 14, hd.t - 26, soft ? pick(["앗 차가워!", "으 추워!", "에취!", "푸하!"]) : pick(OUCH), soft ? "cold" : "ouch");
    if (!soft) {
      const st = document.createElement("span");
      st.className = "jy-dizzy";
      st.style.left = snap(hd.cx - 15) + "px"; st.style.top = snap(hd.t - 10) + "px";
      st.innerHTML = "<i></i><i></i><i></i>";
      scene.appendChild(st);
      setTimeout(() => st.remove(), 1800);
      burst(hd.cx, hd.t + 4, ["#ffd34d", "#ffffff", "#ffe9a8"], 8, 34, false);
    } else burst(hd.cx, hd.t + 8, ["#ffffff", "#eaf4ff", "#d9ecff"], 14, 40);
  }

  // ---------- 떨어지는 것 (중력) ----------
  const bodies = [];
  let loop = 0, lastT = 0;
  // kind: gift | candy | fruit | snowball | coin …  onLand(body) 땅에 닿을 때
  function drop(x, y, html, opt) {
    opt = opt || {};
    const el = document.createElement("span");
    el.className = "jy-body " + (opt.cls || "");
    el.innerHTML = html;
    scene.appendChild(el);
    const w = el.offsetWidth || 18, h = el.offsetHeight || 18;
    const b = { el, x, y, vx: opt.vx || 0, vy: opt.vy || 0, w, h, g: opt.g || 420, hit: false, opt, spin: opt.spin || 0, rot: 0 };
    bodies.push(b);
    place(b);
    if (!loop) { lastT = 0; loop = requestAnimationFrame(step); }
    return b;
  }
  function place(b) { b.el.style.transform = `translate(${snap(b.x)}px,${snap(b.y)}px)` + (b.spin ? ` rotate(${Math.round(b.rot / 90) * 90}deg)` : ""); }
  // 화면이 느리게 그려져도(배터리 아끼기 등) 같은 빠르기로 떨어지게, 0.02초씩 잘게 나눠 계산해요
  function step(t) {
    const all = Math.min(0.3, (t - (lastT || t)) / 1000); lastT = t;
    const n = Math.max(1, Math.ceil(all / 0.02));
    for (let k = 0; k < n; k++) sub(all / n);
    bodies.forEach(place);
    loop = bodies.length ? requestAnimationFrame(step) : 0;
  }
  function sub(dt) {
    const H = scene.clientHeight, ground = H - 16, hs = heads();
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.spin * dt;
      // 머리에 맞았나?
      if (!b.hit && b.vy > 0 && !b.opt.noHit) {
        const mx = b.x + b.w / 2, by = b.y + b.h;
        const hd = hs.find((q) => mx > q.l + 2 && mx < q.r - 2 && by >= q.t && by <= q.t + 16);
        if (hd) {
          b.hit = true; bonk(hd, b.opt.soft);
          if (b.opt.soft) { b.el.remove(); bodies.splice(i, 1); continue; }
          b.vy = -b.vy * 0.45 - 60; b.vx = (mx < hd.cx ? -1 : 1) * rand(50, 90); b.spin = b.spin || 720;
        }
      }
      if (b.y + b.h >= ground) {
        b.y = ground - b.h;
        if (Math.abs(b.vy) > 90 && !b.bounced) { b.vy = -b.vy * 0.3; b.vx *= 0.5; b.bounced = true; }
        else { bodies.splice(i, 1); b.rot = 0; place(b); land(b); continue; }
      }
      if (b.x < -40 || b.x > scene.clientWidth + 40) { b.el.remove(); bodies.splice(i, 1); continue; }
    }
  }
  function land(b) {
    const o = b.opt;
    if (o.onLand) return o.onLand(b);
    b.el.classList.add("jy-fade");
    setTimeout(() => b.el.remove(), 700);
  }

  // ---------- 선물 ----------
  const GIFT_COL = [{ G: "#d9403a", g: "#a8302b", Y: "#ffd34d", R: "#ffffff" }, { G: "#3f8a4f", g: "#2f6b3b", Y: "#ff5c5c", R: "#ffd34d" }, { G: "#5b9bd5", g: "#2f5f9e", Y: "#ffffff", R: "#ff86ad" }, { G: "#ffcf4a", g: "#d9a020", Y: "#d9403a", R: "#3f8a4f" }];
  const PRESENTS = [["heart", "사랑 한 상자!"], ["choco", "초콜릿!"], ["lollipop", "사탕!"], ["ring", "반지?!"], ["star", "별 하나!"], ["tangerine", "귤!"], ["bungeo", "붕어빵!"], ["mitten", "털장갑!"], ["camera", "카메라!"], ["diary", "다이어리!"], ["rose", "장미!"], ["wine", "와인!"], ["popcorn", "팝콘!"], ["sweet", "뽀뽀 쿠폰!"]];
  function giftHtml() { return spr("gift", 2, pick(GIFT_COL)); }
  function throwGift(x, y, vx) {
    drop(x, y, giftHtml(), {
      vx: vx != null ? vx : rand(-60, 60), vy: rand(-60, 10), spin: 0, cls: "gift",
      onLand(b) {
        b.el.classList.add("landed");
        b.el.setAttribute("role", "button"); b.el.setAttribute("aria-label", "선물 열기");
        const open = (e) => {
          e.stopPropagation();
          const [p, line] = pick(PRESENTS), cx = b.x + b.w / 2, cy = b.y;
          burst(cx, cy, ["#ffd34d", "#ff5c5c", "#5fd47a", "#6cb8ff", "#ffffff"], 16, 50);
          const pop = document.createElement("span");
          pop.className = "jy-present"; pop.innerHTML = p === "sweet" ? spr("lips", 2) : spr(p, 2);
          pop.style.left = snap(cx - 10) + "px"; pop.style.top = snap(cy - 6) + "px";
          scene.appendChild(pop); setTimeout(() => pop.remove(), 1600);
          say(cx - 20, cy - 34, line, "gift");
          b.el.remove();
        };
        b.el.addEventListener("click", open);
        setTimeout(() => { if (b.el.isConnected) { b.el.classList.add("jy-fade"); setTimeout(() => b.el.remove(), 700); } }, 14000);
      },
    });
  }

  // ---------- 크리스마스 ----------
  if (XM) {
    const santaEl = () => scene.querySelector(".xm-santa");
    const santaPos = () => { const s = santaEl(); if (!s) return null; const r = s.getBoundingClientRect(), sr = SR(); return { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height }; };
    // 산타를 누르면 선물 서너 개, 사람 머리 쪽으로 하나는 꼭
    scene.addEventListener("click", (e) => {
      const s = e.target.closest && e.target.closest(".xm-santa");
      if (!s) return;
      const p = santaPos(); if (!p) return;
      const hs = heads(), n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) setTimeout(() => {
        const sx = p.x + 10 + Math.random() * 40, sy = p.y + 18;
        if (i === 0 && hs.length) { const hd = pick(hs), tt = Math.sqrt(Math.max(1, 2 * (hd.t - sy)) / 420); throwGift(sx, sy, (hd.cx - 9 - sx) / Math.max(0.35, tt)); }
        else throwGift(sx, sy);
      }, i * 160);
    }, true);
    // 혼자서도 가끔 (화면 안에 있을 때)
    if (!still) setInterval(() => {
      if (document.hidden) return;
      const p = santaPos(); if (!p || p.x < 20 || p.x > scene.clientWidth - 60) return;
      if (Math.random() < 0.45) {
        const hs = heads(), sx = p.x + 30, sy = p.y + 18;
        if (hs.length && Math.random() < 0.6) { const hd = pick(hs), tt = Math.sqrt(Math.max(1, 2 * (hd.t - sy)) / 420); throwGift(sx, sy, (hd.cx - 9 - sx) / Math.max(0.35, tt)); }
        else throwGift(sx, sy);
      }
    }, 5200);
    // 트리: 전구 잔치
    scene.addEventListener("click", (e) => {
      const t = e.target.closest && e.target.closest(".xm-tree");
      if (!t) return;
      e.stopPropagation();
      t.classList.remove("jy-party"); void t.offsetWidth; t.classList.add("jy-party");
      setTimeout(() => t.classList.remove("jy-party"), 2600);
      const r = t.getBoundingClientRect(), [x, y] = local(r.left + r.width / 2, r.top + 10);
      burst(x, y, ["#ff4b4b", "#ffd34d", "#5fd47a", "#6cb8ff", "#ff86d0"], 18, 60);
      say(x - 20, y - 28, pick(["반짝반짝!", "전구 잔치!", "메리 크리스마스!", "오너먼트 흔들흔들~"]), "gift");
    });
    // 가로등: 딸깍
    scene.addEventListener("click", (e) => {
      const l = e.target.closest && e.target.closest(".xm-lamp");
      if (!l) return;
      e.stopPropagation();
      l.classList.toggle("off");
      const r = l.getBoundingClientRect(), [x, y] = local(r.left + r.width / 2, r.top);
      say(x - 10, y - 20, l.classList.contains("off") ? "딸깍" : "반짝!");
    });
    // 양말: 흔들흔들 → 사탕이 떨어져요
    scene.addEventListener("click", (e) => {
      const s = e.target.closest && e.target.closest(".xm-plights .sock");
      if (!s) return;
      e.stopPropagation();
      s.classList.remove("jy-shake"); void s.offsetWidth; s.classList.add("jy-shake");
      const r = s.getBoundingClientRect(), [x, y] = local(r.left + r.width / 2, r.bottom);
      const item = pick(["cane", "lollipop", "tangerine", "choco", "star"]);
      drop(x - 6, y, spr(item, 2), { vx: (scene.clientWidth / 2 - x) * rand(0.25, 0.45), vy: -40, spin: 360 });
    });
    // 마을: 창문 불빛이 바뀌고 굴뚝 연기
    scene.addEventListener("click", (e) => {
      const v = e.target.closest && e.target.closest(".xm-village");
      if (!v) return;
      if (window.XmasScene) XmasScene.relight();
      const [x, y] = local(e.clientX, e.clientY);
      burst(x, y - 10, ["#e8eef6", "#cfd8e6", "#ffffff"], 6, 18, false);
      say(x - 16, y - 30, pick(["불 켜졌다!", "똑똑~", "누구 집이지?", "따뜻해 보여"]));
    });
    // 달: 반짝
    scene.addEventListener("click", (e) => {
      const m = e.target.closest && e.target.closest("#moon");
      if (!m) return;
      const r = m.getBoundingClientRect(), [x, y] = local(r.left + r.width / 2, r.top + r.height / 2);
      burst(x, y, ["#fff3c4", "#ffffff", "#ffe066"], 14, 46, false);
      say(x - 30, y + 14, pick(["달님 안녕!", "소원 빌어요", "보름달이었으면…"]));
    });
  }

  // ---------- 날마다 꾸밈: 땅 소품 ----------
  // 반응: [종류, 말 목록, 무엇을 던질지]
  const R = {
    tteokguk: ["steam", ["떡국 먹고 한 살 더!", "후후 불어 먹어요"]], patjuk: ["steam", ["새알심 나이만큼!", "팥죽 냠"]], samgyetang: ["steam", ["몸보신!", "인삼 넣었어요"]],
    jjajang: ["steam", ["후루룩!", "단무지 주세요"]], coffee: ["steam", ["아~ 따뜻해", "한 모금 쉬어 가요"]], goguma: ["steam", ["군고구마 왔어요!", "호호 뜨거워"]], bungeo: ["steam", ["팥이냐 슈크림이냐", "붕어빵 세 마리 천 원!"]],
    persimmon: ["throw", ["감 떨어진다!", "홍시 조심!"], "persimmon"], acorn: ["throw", ["도토리 투척!", "다람쥐가 던졌어요"], "acorn"], chestnut: ["throw", ["밤송이 조심!", "알밤 툭!"], "chestnut"],
    tangerine: ["throw", ["귤 받아요!", "까 먹어요"], "tangerine"], watermelon: ["throw", ["수박씨 퉤!", "시원하다~"], "watermelon"], strawberry: ["throw", ["딸기 하나!", "새콤달콤"], "strawberry"],
    nuts: ["throw", ["부럼 깨물기! 딱!", "올해 부스럼 없이!"], "nuts"], songpyeon: ["throw", ["송편 받아요!", "예쁘게 빚었어요"], "songpyeon"], pepero: ["throw", ["빼빼로 게임!", "하나 줄게요"], "pepero"],
    choco: ["throw", ["초콜릿 받아요!", "녹기 전에!"], "choco"], lollipop: ["throw", ["사탕 받아요!", "달다 달아"], "lollipop"], corn: ["throw", ["옥수수 하모니카!", "톡톡"], "corn"],
    frog: ["hop", ["개굴!", "폴짝!", "개굴개굴~"]], rabbit: ["hop", ["깡총!", "방아 찧으러 가요"]], cat: ["hop", ["야옹!", "냥!"]],
    pumpkin: ["glow", ["트릭 오어 트릿!", "히히히"]], yeondeung: ["glow", ["불을 밝혀요", "소원 하나"]], fullmoon: ["glow", ["소원 빌어요", "휘영청~"]], cheongsa: ["glow", ["어서 오세요~"]], star: ["glow", ["반짝!"]],
    camera: ["flash", ["찰칵!", "김치~", "하나 둘 셋!"]], balloon: ["pop", ["펑!", "앗 터졌다"]], bigbell: ["ring", ["데엥~", "새해가 와요!"]],
    taegukgi: ["wave", ["대한민국 만세!", "펄럭펄럭"]], mugunghwa: ["bloom", ["무궁화 꽃이 피었습니다!"]],
    cherry: ["bloom", ["벚꽃 엔딩~", "꽃비!"]], plum: ["bloom", ["매화 향기~"]], azalea: ["bloom", ["진달래꽃!"]], forsythia: ["bloom", ["개나리 노랗게!"]], tulip: ["bloom", ["튤립!"]], rose: ["bloom", ["장미 한 송이"]],
    carnation: ["bloom", ["고맙습니다"]], cosmos: ["bloom", ["코스모스 한들한들"]], mum: ["bloom", ["국화 향기"]], mumW: ["bow", ["잊지 않을게요"]], camellia: ["bloom", ["동백꽃!"]], iris: ["bloom", ["창포 향기~"]],
    hydrangea: ["bloom", ["수국!"]], lotus: ["bloom", ["연꽃!"]], sunflower: ["spin", ["해바라기 빙글~", "해님 따라가요"]], pinwheel: ["spin", ["빙글빙글!", "바람아 불어라"]], fan: ["spin", ["부채질 살랑살랑", "시원~"]],
    snowman: ["wobble", ["눈사람이에요!", "코가 당근이에요"]], icecream: ["wobble", ["녹는다 녹아!"]], bingsu: ["wobble", ["팥빙수 한 그릇!"]],
    yut: ["yut"], kite: ["spin", ["높이 날아라!"]], scarecrow: ["wobble", ["훠이훠이!", "참새야 저리 가"]], sprout: ["grow", ["쑥쑥 자라라!", "물 주세요"]], seedling: ["grow", ["모내기 끝!"]], barley: ["grow", ["보리 물결~"]],
    tree: ["bloom", ["반짝반짝"]], gift: ["throw", ["선물이에요!"], "gift"], heart: ["bloom", ["사랑해요!", "두근두근"]], heartP: ["bloom", ["좋아해요!"]], ring: ["glow", ["반짝 반지!"]], wine: ["wobble", ["건배!"]],
    popcorn: ["throw", ["팝콘 팡팡!"], "popcorn"], diary: ["wobble", ["오늘 일기 쓰기!"]], books: ["wobble", ["공부 열심히!"]], earth: ["spin", ["지구를 지켜요"]], whale: ["hop", ["푸우~"]],
    dokdo: ["wave", ["독도는 우리 땅!"]], scroll: ["wobble", ["어흠!"]], dove: ["hop", ["평화~"]], swing: ["spin", ["그네 휘익~"]], ipchun: ["wobble", ["입춘대길 건양다경!"]], umbrella: ["spin", ["톡톡 빗소리"]],
    bokjumeoni: ["coins", ["복 받으세요!", "세뱃돈!"]], pork: ["steam", ["지글지글!"]], ghost: ["hop", ["우~ 놀랐지?"]], lips: ["bloom", ["쪽!"]], mitten: ["wobble", ["손 시려워"]],
  };
  // 던질 것 (소품 그림 중 작은 것)
  const SMALL = { persimmon: "persimmon", acorn: "acorn", chestnut: "chestnut", tangerine: "tangerine", watermelon: "watermelon", strawberry: "strawberry", nuts: "nuts", songpyeon: "heartP", pepero: "pepero", choco: "choco", lollipop: "lollipop", corn: "corn", popcorn: "popcorn", gift: "gift" };
  function throwAtHead(fromX, fromY, id) {
    const hs = heads(); if (!hs.length) return;
    const hd = pick(hs), sy = fromY - 10, T = 0.55;
    const vx = (hd.cx - 8 - fromX) / T, vy = ((hd.t + 2 - sy) - 0.5 * 420 * T * T) / T;
    drop(fromX, sy, spr(id, 2), { vx, vy, spin: 540 });
  }
  function reactProp(btn) {
    const id = btn.dataset.prop, rx = R[id] || ["bounce", ["안녕!", "반가워요"]];
    const r = btn.getBoundingClientRect(), [x, y] = local(r.left + r.width / 2, r.top);
    const kind = rx[0], line = rx[1] ? pick(rx[1]) : "";
    btn.classList.remove(...[...btn.classList].filter((c) => c.startsWith("jy-"))); void btn.offsetWidth;
    const cls = { steam: "jy-bounce", throw: "jy-wind", hop: "jy-hop", glow: "jy-glow", flash: "jy-bounce", pop: "jy-pop", ring: "jy-ring", wave: "jy-wave", bloom: "jy-bounce", bow: "jy-bow", spin: "jy-spin", wobble: "jy-wobble", grow: "jy-grow", yut: "jy-bounce", coins: "jy-bounce", bounce: "jy-bounce" }[kind] || "jy-bounce";
    btn.classList.add(cls);
    setTimeout(() => btn.classList.remove(cls), 1600);
    const P = DT ? DT.palette : null, col = P ? [P.nav, P.b1, "#ffffff", "#ffd34d"] : null;
    switch (kind) {
      case "steam": for (let i = 0; i < 4; i++) setTimeout(() => burst(x + rand(-6, 6), y, ["#ffffff", "#eef2f6", "#dfe6ee"], 3, 14, false), i * 140); break;
      case "throw": throwAtHead(x, y, SMALL[id] || id); break;
      case "glow": burst(x, y + 10, ["#fff3c4", "#ffe066", "#ffffff"], 14, 40, false); break;
      case "flash": scene.classList.add("dt-flash"); setTimeout(() => scene.classList.remove("dt-flash"), 160); break;
      case "pop": burst(x, y + 8, ["#e3504b", "#ffd34d", "#5b9bd5", "#ffffff"], 18, 56); btn.style.visibility = "hidden"; setTimeout(() => { btn.style.visibility = ""; }, 5000); break;
      case "ring": for (let i = 0; i < 3; i++) setTimeout(() => burst(x, y + 14, ["#e9c27a", "#fff3c4"], 10, 30 + i * 12, false), i * 220); break;
      case "bloom": burstSprite(x, y + 6, id, 6); burst(x, y + 6, col, 10, 40); break;
      case "spin": burst(x, y + 10, col, 8, 30, false); break;
      case "grow": burstSprite(x, y + 6, "sprout", 3); break;
      case "coins": for (let i = 0; i < 6; i++) setTimeout(() => drop(x + rand(-10, 10), y - 10, `<i class="jy-coin"></i>`, { vx: (scene.clientWidth / 2 - x) * rand(0.2, 0.6), vy: rand(-180, -120), noHit: i % 2 === 1 }), i * 90); break;
      case "yut": { const res = pick(["도!", "개!", "걸!", "윷!!", "모!!!", "빽도…"]); say(x - 10, y - 30, res, "gift"); burstSprite(x, y, "yut", 4); return; }
      default: burst(x, y + 6, col, 10, 40);
    }
    if (line) say(x - 24, y - 28, line);
  }
  scene.addEventListener("click", (e) => {
    const p = e.target.closest && e.target.closest(".dt-prop");
    if (!p) return;
    e.stopPropagation();
    reactProp(p);
  });

  // ---------- 모든 테마: 그날의 물건이 하늘에서 떨어져요 ----------
  // 그날 무늬 그림 중 작은 것을 골라요. 눈·꽃잎처럼 부드러운 것은 맞아도 "앗 차가워" 정도로만.
  const SOFT = /flake|snowman|cherry|plum|azalea|dandelion|mitten|heart|lips/;
  function dropId() {
    if (XM) return pick(["gift", "gift", "cane", "lollipop", "star", "tangerine"]);
    const list = ((DT && DT.motifs) || []).concat((DT && DT.props || []).map((p) => p.id)).filter((id) => { const [w, h] = A ? A.size(id) : [0, 0]; return w && w <= 11 && h <= 12 && !/^j-|^hat/.test(id); });
    return list.length ? pick(list) : "star";
  }
  function dropOnHead(fromX, fromY, id, sure) {
    id = id || dropId();
    const hs = heads(), soft = SOFT.test(id);
    const html = id === "gift" ? giftHtml() : spr(id, 2);
    if (hs.length && (sure || Math.random() < 0.65)) {
      const hd = pick(hs), T = 0.55, vx = (hd.cx - 8 - fromX) / T, vy = ((hd.t + 2 - fromY) - 0.5 * 420 * T * T) / T;
      if (id === "gift") return throwGift(fromX, fromY, vx);
      return drop(fromX, fromY, html, { vx, vy, spin: soft ? 0 : 540, soft });
    }
    if (id === "gift") return throwGift(fromX, fromY);
    return drop(fromX, fromY, html, { vx: rand(-40, 40), vy: rand(-40, 0), spin: soft ? 0 : 360, soft });
  }
  // 혼자서도 가끔 (9~16초마다, 화면에 보일 때만)
  if (!still && !XM) (function auto() {
    setTimeout(() => {
      if (!document.hidden && scene.getBoundingClientRect().bottom > 0) dropOnHead(rand(20, scene.clientWidth - 40), -16);
      auto();
    }, rand(9000, 16000));
  })();

  // ---------- 하늘에 지나가는 것 ----------
  scene.addEventListener("click", (e) => {
    const m = e.target.closest && e.target.closest(".dt-m");
    if (!m) return;
    e.stopPropagation();
    const r = m.getBoundingClientRect(), [x, y] = local(r.left + r.width / 2, r.top + r.height / 2);
    const sky = m.closest(".dt-sky"), k = sky ? sky.className : "";
    if (/s-balloons/.test(k)) { burst(x, y, ["#e3504b", "#5b9bd5", "#ffd34d", "#ffffff"], 16, 50); say(x - 10, y - 20, "펑!"); dropOnHead(x - 8, y, null, true); m.style.visibility = "hidden"; setTimeout(() => { m.style.visibility = ""; }, 6000); return; }
    if (/s-kite|s-plane/.test(k)) { m.classList.remove("jy-loop"); void m.offsetWidth; m.classList.add("jy-loop"); setTimeout(() => m.classList.remove("jy-loop"), 1400); say(x - 16, y + 16, pick(["한 바퀴!", "슝~", "휘리릭!"])); setTimeout(() => dropOnHead(x - 8, y + 8, null, true), 500); return; }
    if (/s-moon|s-fullmoon/.test(k)) { burst(x, y, ["#fff3c4", "#ffe066", "#ffffff"], 16, 44, false); say(x - 30, y + 20, pick(["소원 빌어요", "토끼가 보여요!"])); return; }
    if (/s-magpies/.test(k)) { burstSprite(x, y, "heart", 5); say(x - 30, y + 16, "견우 ♥ 직녀"); }
    dropOnHead(x - 8, y + 6, null, true);
    m.classList.add("jy-flee");
    setTimeout(() => m.classList.remove("jy-flee"), 4000);
    if (/s-bats/.test(k)) say(x - 10, y + 14, "끼익!"); else if (/s-swallows|s-birds/.test(k)) say(x - 10, y + 14, "짹짹!"); else say(x - 10, y + 14, pick(["팔랑팔랑~", "앗 놀래라"]));
  });
  // 장식 줄: 누르면 불빛이 차례로 반짝
  scene.addEventListener("click", (e) => {
    const g = e.target.closest && e.target.closest(".dt-garland, .xm-plights");
    if (!g || e.target.closest(".sock")) return;
    g.classList.remove("jy-wave"); void g.offsetWidth; g.classList.add("jy-wave");
    setTimeout(() => g.classList.remove("jy-wave"), 1500);
    const [x, y] = local(e.clientX, e.clientY);
    const orn = XM ? pick(["star", "heart", "cane"]) : ({ lanterns: "cheongsa", yeondeung: "yeondeung", flowers: "cherry", flowersY: "forsythia", leaves: "maple", leavesG: "sprout", flags: "mugunghwa", hearts: "heart", stars: "star", bunting: "star", icicles: "flake", lights: "star" })[DT && DT.garland ? DT.garland.kind : ""] || dropId();
    dropOnHead(x - 6, y + 6, orn, Math.random() < 0.5);
  });

  // ---------- 빈 곳을 누르면 그날의 것이 퐁 ----------
  function themeBits() {
    if (XM) return ["#ffffff", "#eaf4ff", "#ffd34d", "#ff5c5c", "#5fd47a"];
    const k = DT && DT.particles ? DT.particles.kind : "";
    if (/snow/.test(k)) return ["#ffffff", "#eaf4ff", "#d9ecff"];
    if (/cherry|plum|azalea|rainpetal|rosepetal/.test(k)) return ["#ffc7d9", "#ff9fc0", "#fff0f3"];
    if (/forsythia/.test(k)) return ["#ffd34d", "#ffe680"];
    if (/leaf|leaves|ginkgo/.test(k)) return ["#e3504b", "#f59b42", "#ffd34d", "#b83a36"];
    if (/hearts/.test(k)) return ["#ff86ad", "#e3504b", "#ffc7d9"];
    if (/rain/.test(k)) return ["#9cc8ec", "#cfe6f8"];
    if (/firefly|stars|sparkle|lantern/.test(k)) return ["#fff3c4", "#e8ff8a", "#ffffff"];
    return DT ? [DT.palette.nav, DT.palette.b1, "#ffffff"] : null;
  }
  const BUSY = ".bob, button, a, .dt-prop, .dt-m, .xm-santa, .xm-tree, .xm-lamp, .sock, .jy-body, .sc-banner, .weather-chip, .tap, .sc-line, .sc-kennel, .sc-mailbox";
  scene.addEventListener("click", (e) => {
    if (e.defaultPrevented || (e.target.closest && e.target.closest(BUSY))) return;
    const [x, y] = local(e.clientX, e.clientY);
    const H = scene.clientHeight;
    // 크리스마스: 땅을 누르면 눈덩이를 던져요
    if (XM && y > H - 30) {
      const hs = heads(); if (!hs.length) return;
      const hd = hs.reduce((a, b) => (Math.abs(b.cx - x) < Math.abs(a.cx - x) ? b : a));
      const T = 0.6, sy = y - 6, vx = (hd.cx - 4 - x) / T, vy = ((hd.t + 4 - sy) - 0.5 * 420 * T * T) / T;
      drop(x, sy, `<i class="jy-snowball"></i>`, { vx, vy, soft: true });
      return;
    }
    burst(x, y, themeBits(), 10, 36);
    if (XM && y < H * 0.45 && Math.random() < 0.5) shootingStar(x, y);
  });
  function shootingStar(x, y) {
    const el = document.createElement("i");
    el.className = "jy-shoot"; el.style.left = snap(x) + "px"; el.style.top = snap(y) + "px";
    scene.appendChild(el); setTimeout(() => el.remove(), 900);
  }

  // ---------- 길게 누르면 3초 동안 꽃비·눈보라 ----------
  let lpT = 0, lpXY = null;
  scene.addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest(BUSY)) return;
    lpXY = [e.clientX, e.clientY];
    clearTimeout(lpT);
    lpT = setTimeout(() => storm(), 650);
  });
  const cancelLp = (e) => { if (lpXY && e && e.type === "pointermove" && Math.hypot(e.clientX - lpXY[0], e.clientY - lpXY[1]) < 10) return; clearTimeout(lpT); lpXY = null; };
  ["pointerup", "pointercancel", "pointerleave", "pointermove"].forEach((t) => scene.addEventListener(t, cancelLp));
  function storm() {
    if (scene.querySelector(".jy-storm")) return;
    const cv = document.createElement("canvas"); cv.className = "jy-storm"; scene.appendChild(cv);
    const W = scene.clientWidth, H = scene.clientHeight, R = Math.min(2, devicePixelRatio || 1);
    cv.width = W * R; cv.height = H * R; const cx = cv.getContext("2d"); cx.setTransform(R, 0, 0, R, 0, 0);
    const cols = themeBits() || ["#ffffff"], parts = [];
    for (let i = 0; i < 140; i++) parts.push({ x: rand(-W * 0.3, W), y: rand(-H, 0), vy: rand(60, 140), vx: rand(20, 70), c: pick(cols), s: Math.random() < 0.3 ? 2 : 1 });
    const label = XM ? "눈보라!" : (DT && /leaf|leaves|ginkgo/.test(DT.particles.kind || "")) ? "낙엽비!" : (DT && /snow/.test(DT.particles.kind || "")) ? "눈보라!" : (DT && /rain/.test(DT.particles.kind || "")) ? "소나기!" : (DT && /hearts/.test(DT.particles.kind || "")) ? "사랑비!" : "꽃비!";
    say(W / 2 - 24, 60, label, "gift");
    const start = performance.now(); let last = start;
    (function tick(t) {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      cx.clearRect(0, 0, W, H);
      parts.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > H) { p.y = -4; p.x = rand(-W * 0.3, W); } cx.fillStyle = p.c; cx.fillRect(snap(p.x), snap(p.y), U * p.s, U * p.s); });
      if (t - start < 3000) requestAnimationFrame(tick); else { cv.classList.add("jy-fade"); setTimeout(() => cv.remove(), 700); }
    })(start);
  }

  // ---------- 장면 밖: 아래 메뉴 · 달력 그림 · 오늘 띠 ----------
  function pageBurst(x, y, cols) {
    for (let i = 0; i < 8; i++) {
      const el = document.createElement("i"); el.className = "jy-pbit";
      const a = (Math.PI * 2 * i) / 8, v = rand(16, 30);
      el.style.cssText = `left:${Math.round(x)}px;top:${Math.round(y)}px;background:${pick(cols)};--dx:${Math.round(Math.cos(a) * v)}px;--dy:${Math.round(Math.sin(a) * v)}px`;
      document.body.appendChild(el); el.addEventListener("animationend", () => el.remove());
    }
  }
  const pageCols = () => (XM ? ["#d9403a", "#3f8a4f", "#ffcf4a", "#ffffff"] : DT ? [DT.palette.nav, DT.palette.b1, "#ffd34d", "#ffffff"] : ["#ffd34d", "#ff86ad", "#8fd3f4"]);
  document.addEventListener("click", (e) => {
    const nb = e.target.closest && e.target.closest(".nav-btn");
    if (nb) { const r = nb.getBoundingClientRect(); pageBurst(r.left + r.width / 2, r.top + 14, pageCols()); return; }
    const ic = e.target.closest && e.target.closest(".cal-d");
    if (ic) { const i = ic.querySelector(".dt-cic"); if (i) { i.classList.remove("jy-pop"); void i.offsetWidth; i.classList.add("jy-pop"); const r = i.getBoundingClientRect(); pageBurst(r.left + r.width / 2, r.top + r.height / 2, pageCols()); } return; }
    const td = e.target.closest && e.target.closest(".dt-today");
    if (td) { const r = (td.querySelector(".ic") || td).getBoundingClientRect(); pageBurst(r.left + r.width / 2, r.top + r.height / 2, pageCols()); }
  }, true);

  window.Joy = { burst, say, drop, bonk, throwGift, heads, storm, dropOnHead };
})();
