// ============================================================
// 석영이와 예은이 — 화면 담당
// 저장은 js/store.js 가 맡고, 여기서는 그리고 누르는 것만 다뤄요.
// 정보는 접어 두고, 누르면 펼쳐지고 다른 곳을 누르면 닫혀요.
// ============================================================
(function () {
  "use strict";

  const cfg = typeof DIARY_CONFIG !== "undefined" ? DIARY_CONFIG : {};
  const QUESTIONS = typeof DIARY_QUESTIONS !== "undefined" ? DIARY_QUESTIONS : [];
  const WHO = { him: cfg.him || "석영", her: cfg.her || "예은" };
  const CATS = { date: "데이트", food: "맛집", cafe: "카페", travel: "여행", anniv: "기념일", etc: "기타" };
  const PLAN_CATS = ["date", "food", "cafe", "travel", "etc"];
  const MOODS = ["", "최고", "좋아", "그냥", "슬퍼", "힘들어", "설레", "사랑해", "신나", "뿌듯", "편안", "졸려", "배고파", "심심", "걱정", "긴장", "화나", "삐짐", "아파", "피곤", "놀라"];
  const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
  // 할 거가 비어 있을 때 뽑기에서 대신 나오는 것들
  const IDEAS = {
    date: ["한강 산책", "영화 보기", "보드게임 카페", "전시 보러 가기", "노래방", "자전거 타기", "사진 찍으러 가기", "서점 구경"],
    food: ["떡볶이", "파스타", "삼겹살", "초밥", "마라탕", "칼국수", "피자", "닭갈비"],
    cafe: ["디저트 카페", "루프탑 카페", "북카페", "빵집 투어", "빙수 먹기"],
    travel: ["강릉 바다", "전주 한옥마을", "속초", "경주", "부산", "가평 드라이브"],
    etc: ["같이 요리하기", "집에서 영화", "퍼즐 맞추기", "산책하기", "플레이리스트 만들기"],
  };

  const state = {
    view: "home",
    cat: "all", q: "", sort: "desc",
    planCat: "all",
    openCard: null,
    openPanel: null,
    folded: new Set(),
    lmode: (() => { try { return localStorage.getItem("hsd.lmode") || "grid"; } catch (e) { return "grid"; } })(),
    ddayMode: 0,
  };
  let quiet = 0; // 화면에서 직접 고친 직후에는 전체를 다시 그리지 않아요.

  const $ = (id) => document.getElementById(id);

  // ---------- 작은 도구 ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }
  function pad(n) {
    return String(n).padStart(2, "0");
  }
  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function keyOf(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function today0() {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }
  function todayKey() {
    return keyOf(today0());
  }
  function fmt(d) {
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} (${DAYS[d.getDay()]})`;
  }
  function fmtDate(s) {
    const d = parseDate(s);
    return d ? fmt(d) : s || "";
  }
  function isOpen(el) {
    return el.classList.contains("is-open");
  }
  function setOpen(el, open) {
    el.classList.toggle("is-open", open);
  }
  function restart(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function play(el, cls) {
    restart(el, cls);
    el.addEventListener("animationend", function done(ev) {
      if (ev.animationName !== cls) return; // 움직임 이름과 클래스 이름이 같아요
      el.classList.remove(cls);
      el.removeEventListener("animationend", done);
    });
  }
  function silently(fn) {
    quiet++;
    try { return fn(); } finally { quiet--; if (typeof talePing === "function") talePing(); }
  }
  function naverSearchUrl(place) {
    return "https://map.naver.com/p/search/" + encodeURIComponent(place);
  }
  function mapUrl(e) {
    if (e.map && /^https?:\/\//i.test(e.map)) return e.map;
    return naverSearchUrl((e.place || "").trim());
  }
  function reduced() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // ---------- 반짝이 / 알림 ----------
  const SPARK_COLORS = ["#ffd978", "#ee9453", "#a9d8f0", "#b4e2b8", "#ffffff"];
  function fxLayer() {
    let fx = $("fx");
    if (!fx) {
      fx = document.createElement("div");
      fx.id = "fx";
      fx.className = "fx";
      fx.setAttribute("aria-hidden", "true");
      document.body.appendChild(fx);
    }
    return fx;
  }
  // kind: "spark"(별 반짝이) | "heart"(핑크 하트)
  function burst(x, y, n, kind) {
    if (reduced()) return;
    n = n || 6;
    for (let i = 0; i < n; i++) {
      const el = document.createElement("span");
      el.className = "spark";
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.8;
      const dist = 26 + Math.random() * 30;
      if (kind === "heart") {
        el.innerHTML = PIXEL.sprite("heartOn", i % 2 ? 2 : 1);
        el.style.setProperty("--dx", Math.round(Math.cos(ang) * dist * 0.8) + "px");
        el.style.setProperty("--dy", Math.round(-30 - Math.random() * 46) + "px");
      } else {
        el.innerHTML = PIXEL.icon(i % 2 ? "spark" : "star", i % 2 ? 3 : 1);
        el.style.color = SPARK_COLORS[i % SPARK_COLORS.length];
        el.style.setProperty("--dx", Math.round(Math.cos(ang) * dist) + "px");
        el.style.setProperty("--dy", Math.round(Math.sin(ang) * dist - 14) + "px");
      }
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.addEventListener("animationend", () => el.remove());
      fxLayer().appendChild(el);
    }
  }
  function burstAt(el, n, kind) {
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, n, kind);
  }
  let toastTimer = null;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    setOpen(t, true);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => setOpen(t, false), 2200);
  }

  // ---------- 하트 (석영 / 예은 따로) ----------
  function heartVal(key, who) {
    return Number(Store.pair(key, who)) || 0;
  }
  function avgHearts(id) {
    const vals = ["him", "her"].map((w) => heartVal("h:" + id, w)).filter((v) => v > 0);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  }
  function heartsRow(who, value, attrs) {
    let btns = "";
    for (let i = 1; i <= 5; i++) {
      btns += `<button type="button" class="heart${i <= value ? " on" : ""}" data-v="${i}" aria-label="${WHO[who]} 하트 ${i}개"><span class="h-off">${PIXEL.icon("heart", 3)}</span><span class="h-on">${PIXEL.sprite("heartOn", 3)}</span></button>`;
    }
    return `<div class="hearts" data-who="${who}" ${attrs}><span class="who ${who}">${esc(WHO[who])}</span>${btns}</div>`;
  }
  function heartsBlock(key) {
    return ["him", "her"].map((w) => heartsRow(w, heartVal(key, w), `data-key="${esc(key)}"`)).join("");
  }
  const draftHearts = { him: 0, her: 0 }; // 입력창 안의 하트
  function renderDraftHearts() {
    MORPH($("fHearts"), ["him", "her"].map((w) => heartsRow(w, draftHearts[w], "data-draft")).join(""));
  }
  function paintHearts(row, value) {
    row.querySelectorAll(".heart").forEach((b) => {
      const on = Number(b.dataset.v) <= value;
      if (on && !b.classList.contains("on")) play(b, "boing");
      b.classList.toggle("on", on);
    });
  }
  function onHeartTap(btn) {
    const row = btn.closest(".hearts");
    const who = row.dataset.who;
    const n = Number(btn.dataset.v);
    let value;
    if (row.hasAttribute("data-draft")) {
      value = draftHearts[who] === n ? 0 : n;
      draftHearts[who] = value;
    } else {
      const key = row.dataset.key;
      value = heartVal(key, who) === n ? 0 : n;
      silently(() => Store.setPair(key, who, value));
      const card = row.closest(".card");
      if (card) paintMiniHeart(card);
    }
    paintHearts(row, value);
    if (value) burstAt(btn, 5, "heart");
  }
  function miniHeartHtml(id) {
    const avg = avgHearts(id);
    return avg ? `${PIXEL.sprite("heartOn", 2)}${avg % 1 ? avg.toFixed(1) : avg}` : "";
  }
  function paintMiniHeart(card) {
    const el = card.querySelector(".mini-heart");
    if (el) MORPH(el, miniHeartHtml(card.dataset.id));
  }

  // ---------- 사진 ----------
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = url;
      });
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const out = await new Promise((resolve) => c.toBlob(resolve, "image/jpeg", 0.84));
      if (out) { out.w = c.width; out.h = c.height; }
      return out;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  // 동영상 첫 장면을 그림으로 떠요 (목록에 미리 보이게). 못 뜨면 null
  function videoPoster(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const v = document.createElement("video");
      let done = false;
      const finish = (blob) => { if (done) return; done = true; clearTimeout(tm); URL.revokeObjectURL(url); v.removeAttribute("src"); try { v.load(); } catch (e) { /* 그만 */ } resolve(blob || null); };
      const tm = setTimeout(() => finish(null), 6000);
      v.muted = true; v.playsInline = true; v.preload = "auto";
      v.setAttribute("playsinline", ""); v.setAttribute("muted", "");
      v.onloadeddata = () => { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 3); } catch (e) { finish(null); } };
      v.onseeked = () => {
        try {
          const w = v.videoWidth, h = v.videoHeight;
          if (!w || !h) return finish(null);
          const k = Math.min(1, 960 / Math.max(w, h));
          const c = document.createElement("canvas");
          c.width = Math.round(w * k); c.height = Math.round(h * k);
          c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
          c.toBlob((b) => { if (b) { b.w = w; b.h = h; } finish(b); }, "image/jpeg", 0.8);
        } catch (e) { finish(null); }
      };
      v.onerror = () => finish(null);
      v.src = url;
      try { v.load(); } catch (e) { /* 그만 */ }
    });
  }
  // 사진·동영상 비율: 이름에 적혀 있으면 그걸, 아니면 한 번 불러온 뒤 기억해 둔 값을 써요 (자리를 미리 잡아 화면이 덜 튀게)
  let arMap = {};
  try { arMap = JSON.parse(localStorage.getItem("hsd.ar") || "{}") || {}; } catch (e) { arMap = {}; }
  let arSave = 0;
  function arOf(name) {
    const m = /_(\d+)x(\d+)\.\w+$/.exec(name || "");
    if (m) return `${m[1]} / ${m[2]}`;
    return arMap[name] || "";
  }
  function arRemember(name, w, h) {
    if (!name || !w || !h || /_(\d+)x(\d+)\.\w+$/.test(name)) return;
    const v = `${w} / ${h}`;
    if (arMap[name] === v) return;
    arMap[name] = v;
    clearTimeout(arSave);
    arSave = setTimeout(() => { try { localStorage.setItem("hsd.ar", JSON.stringify(arMap)); } catch (e) { /* 꽉 찼으면 그냥 둬요 */ } }, 500);
  }
  // 갤러리 높이를 지금 보이는 사진·영상 높이에 맞춰요 (위아래 빈칸 없이)
  // 갤러리 폭이 바뀌면(스크롤 막대, 화면 돌리기) 높이도 다시 맞춰요
  const galleryRO = window.ResizeObserver ? new ResizeObserver((list) => list.forEach((en) => { const t = en.target; if (t._w !== t.clientWidth) { t._w = t.clientWidth; fitGallery(t); } })) : null;
  function fitGallery(track) {
    if (!track || track.id === "lightboxTrack" || !track.children.length) return;
    if (galleryRO && !track._ro) { track._ro = true; track._w = track.clientWidth; galleryRO.observe(track); }
    const i = Math.min(track.children.length - 1, Math.round(track.scrollLeft / Math.max(1, track.clientWidth)));
    const c = track.children[i];
    const h = c ? c.offsetHeight : 0; // 등장 움직임(크기 변화) 중에도 원래 크기로 재요
    if (h > 0) track.style.height = Math.round(h) + "px";
  }
  window.addEventListener("resize", () => {
    document.querySelectorAll(".gallery-track").forEach((t) => { if (t.style.height) { t.style.height = ""; fitGallery(t); } });
  });
  document.addEventListener("load", (ev) => {
    const img = ev.target;
    if (!img || img.tagName !== "IMG" || !img.dataset || !img.dataset.n) return;
    arRemember(img.dataset.n, img.naturalWidth, img.naturalHeight);
    // 동영상 첫 장면 그림으로 영상 비율을 미리 알아요 (아이폰은 누르기 전엔 영상 크기를 안 알려 줘서)
    const target = img.classList.contains("gv-probe") ? img.parentNode : img;
    if (target && !target.style.aspectRatio) target.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
    fitGallery(img.closest(".gallery-track"));
  }, true);
  document.addEventListener("loadedmetadata", (ev) => {
    const v = ev.target;
    if (!v || v.tagName !== "VIDEO" || !v.dataset || !v.dataset.n || !v.videoWidth) return;
    arRemember(v.dataset.n, v.videoWidth, v.videoHeight);
    const box = v.closest(".gv");
    if (box) box.style.aspectRatio = `${v.videoWidth} / ${v.videoHeight}`;
    fitGallery(v.closest(".gallery-track"));
  }, true);
  const VIDEO_MAX = 1024 * 1024 * 1024;
  function mediaUrl(name) { return Store.isVideo(name) ? Store.photoUrl(Store.posterOf(name)) : Store.photoUrl(name); }
  function videoTag(name, cls) {
    return `<video class="${cls || ""}" data-n="${esc(name)}" src="${esc(Store.videoUrl(name))}" poster="${esc(Store.photoUrl(Store.posterOf(name)))}" controls playsinline preload="metadata" data-tries="0" onerror="window.__vErr&&__vErr(this)"></video>`;
  }
  // 상대 폰이 아직 올리는 중이면 영상이 안 열려요 → 잠깐 뒤에 다시 불러요
  window.__vErr = (v) => {
    const n = Number(v.dataset.tries || 0);
    const box = v.parentNode;
    if (box && box.classList) box.classList.add("v-wait");
    if (n > 40) return;
    v.dataset.tries = String(n + 1);
    setTimeout(() => { if (v.isConnected) { const src = v.getAttribute("src"); v.setAttribute("src", src); try { v.load(); } catch (e) { /* 그만 */ } } }, 15000);
  };
  document.addEventListener("loadedmetadata", (ev) => {
    const box = ev.target && ev.target.parentNode;
    if (box && box.classList) box.classList.remove("v-wait");
  }, true);
  // ---------- 원본 저장 ----------
  // 사진은 원본(.orig)을 먼저 찾고, 없으면(예전에 올린 사진) 앱에 올라간 크기로 저장해요. 동영상은 그대로가 원본이에요.
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const EXT = { "image/jpeg": "jpg", "image/heic": "heic", "image/heif": "heif", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
  let saving = false, shareFiles = null;
  // 원본 하나 받아 오기 → { file, orig }
  async function fetchOriginal(name) {
    const isV = Store.isVideo(name);
    const cands = [Store.videoUrl(Store.origOf(name)), isV ? Store.videoUrl(name) : Store.photoUrl(name)];
    let blob = null, orig = false;
    for (let k = 0; k < cands.length && !blob; k++) {
      try { const r = await fetch(cands[k]); if (r.ok) { blob = await r.blob(); orig = k === 0; } } catch (e) { /* 다음 후보 */ }
    }
    if (!blob) return null;
    const type = blob.type || (isV ? "video/mp4" : "image/jpeg");
    const fname = `hs-${name.replace(/\.\w+$/, "").replace(/_\d+x\d+$/, "")}.${EXT[type] || (isV ? "mp4" : "jpg")}`;
    return { file: new File([blob], fname, { type }), orig, isV };
  }
  function downloadFile(file) {
    const u = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 120000);
  }
  // 아이폰: 공유 창에서 "이미지 저장"/"비디오 저장"(여러 개면 "N개 항목 저장")을 누르면 사진 앱에 들어가요
  async function deliver(files, note, doneMsg) {
    if (isIOS && navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files }); return; } catch (e) {
        if (e && e.name === "AbortError") return;
        shareFiles = files; // 받는 사이 누르기 허락이 끝났으면, 한 번 더 누르게 해요
        $("saveBar").hidden = false;
        $("saveBarText").textContent = "준비됐어요" + note;
        return;
      }
    }
    for (let i = 0; i < files.length; i++) { if (i) await new Promise((r) => setTimeout(r, 450)); downloadFile(files[i]); }
    toast(doneMsg + note);
  }
  async function saveOriginal(name) {
    if (!name || saving) return;
    saving = true;
    toast(Store.isVideo(name) ? "동영상 받는 중" : "원본 받는 중");
    let got = null;
    try { got = await fetchOriginal(name); } finally { saving = false; }
    if (!got) { toast("못 받았어요. 인터넷을 확인해 줘요"); return; }
    const note = got.orig ? "" : got.isV ? " (따로 채운 원본이 없어서 올라간 파일 그대로예요)" : " (원본이 없어서 앱에 올라간 크기예요. '원본' 단추로 채울 수 있어요)";
    await deliver([got.file], note, got.orig ? "원본을 저장했어요" : "저장했어요");
  }
  // 여러 개: 전부 낱개로
  async function saveMany(names, mode) {
    if (!names.length || saving) return;
    saving = true;
    const got = [];
    try {
      for (let i = 0; i < names.length; i++) {
        toast(`받는 중 ${i + 1}/${names.length}`);
        const g = await fetchOriginal(names[i]);
        if (g) got.push(g);
      }
    } finally { saving = false; }
    if (!got.length) { toast("못 받았어요. 인터넷을 확인해 줘요"); return; }
    const miss = names.length - got.length;
    const notOrig = got.filter((g) => !g.orig && !g.isV).length;
    const note = (miss ? ` (${miss}개는 못 받았어요)` : "") + (notOrig ? ` (사진 ${notOrig}장은 원본이 없어서 앱에 올라간 크기예요)` : "");
    await deliver(got.map((g) => g.file), note, `${got.length}개를 저장했어요`);
  }
  // 저장 단추: 하나면 바로, 여러 개면 고르게
  let dlNames = [], dlCur = "";
  function openSave(names, cur) {
    names = (names || []).filter(Boolean);
    if (!names.length) return;
    if (names.length === 1) { saveOriginal(names[0]); return; }
    dlNames = names; dlCur = cur || names[0];
    const nv = names.filter((n) => Store.isVideo(n)).length, np = names.length - nv;
    $("dlInfo").textContent = `이 게시물에 ${[np ? `사진 ${np}장` : "", nv ? `동영상 ${nv}개` : ""].filter(Boolean).join(" · ")}`;
    const curV = Store.isVideo(dlCur);
    $("dlOne").textContent = `지금 이 ${curV ? "영상" : "사진"}만 저장`;
    $("dlAll").textContent = `전체 ${np && nv ? "사진·영상" : nv ? "영상" : "사진"} 저장`;
    openModal($("dlModal"));
  }
  // ---------- 원본 채우기: 앨범에서 고르면 그림을 비교해서 맞는 기록에 원본을 붙여요 ----------
  let origMedia = null, origTargets = {}, origResults = [], origBusy = false;
  const origDone = new Set(); // 이번에 채운 것
  function loadImg(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }
  // 그림 지문: 9×8 밝기 차이(dHash) + 8×8 평균(aHash) = 128칸
  function printOf(img) {
    const c = document.createElement("canvas"); c.width = 9; c.height = 8;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, 9, 8);
    const d = g.getImageData(0, 0, 9, 8).data, L = [];
    for (let i = 0; i < 72; i++) L.push(d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11);
    const bits = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits.push(L[y * 9 + x] > L[y * 9 + x + 1] ? 1 : 0);
    const a = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) a.push(L[y * 9 + x]);
    const avg = a.reduce((m, v) => m + v, 0) / 64;
    a.forEach((v) => bits.push(v > avg ? 1 : 0));
    return bits;
  }
  const printDist = (p, q) => { let n = 0; for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) n++; return n; };
  async function printOfUrl(url) {
    const r = await fetch(url); if (!r.ok) throw new Error("img");
    const u = URL.createObjectURL(await r.blob());
    try { return printOf(await loadImg(u)); } finally { URL.revokeObjectURL(u); }
  }
  async function printOfFile(f) {
    const isV = /^video\//.test(f.type || "") || /\.(mp4|mov|webm|m4v|3gp)$/i.test(f.name || "");
    const blob = isV ? await videoPoster(f) : f;
    if (!blob) throw new Error("frame");
    const u = URL.createObjectURL(blob);
    try { const img = await loadImg(u); return { print: printOf(img), isV, w: isV ? blob.w : img.naturalWidth, h: isV ? blob.h : img.naturalHeight }; } finally { URL.revokeObjectURL(u); }
  }
  function origAll() {
    const out = [];
    ["entries", "diary"].forEach((k) => Store.list(k).forEach((r) => mediaOf(r).forEach((n) => out.push({ name: n, by: r.by || r.author || "", title: k === "entries" ? r.title : String(r.text || "").slice(0, 20), date: r.date }))));
    return out;
  }
  function hasOrig(n) {
    return origDone.has(n) || !!(origMedia && (origMedia.videos || []).includes(Store.origOf(n))) || Store.videoProgress(Store.origOf(n)) !== null;
  }
  function renderOrig() {
    const box = $("origBody");
    if (!origMedia) { box.innerHTML = `<p class="empty">${origMedia === false ? "서버에 이어져 있을 때만 쓸 수 있어요" : "불러오는 중"}</p>`; return; }
    const miss = origAll().filter((t) => !hasOrig(t.name));
    const np = miss.filter((t) => !Store.isVideo(t.name)).length, nv = miss.length - np;
    const me = Store.me(), mine = miss.filter((t) => t.by === me).length;
    const res = origResults.map((r) => {
      const prog = r.name ? Store.videoProgress(Store.origOf(r.name)) : null;
      const st = r.state === "ok" ? (prog === null ? "원본 채움" : prog < 0 ? "저장 공간이 없어요" : `올리는 중 ${Math.floor(prog * 100)}%`) : r.state === "same" ? "이미 원본이에요" : r.state === "busy" ? "비교 중" : r.state === "had" ? "이미 원본이 있어요" : "맞는 기록을 못 찾았어요";
      return `<div class="or-item ${r.state}">${r.name ? `<img src="${esc(mediaUrl(r.name))}" alt="">` : '<span class="or-none">?</span>'}<div><b>${esc(r.title || r.file)}</b><small>${esc(st)}${r.w ? ` · ${r.w}×${r.h}` : ""} · ${(r.size / 1048576).toFixed(1)}MB</small></div></div>`;
    }).join("");
    box.innerHTML = `<p class="or-sum">원본이 없는 것: 사진 ${np}장 · 동영상 ${nv}개${me ? ` (그중 ${esc(WHO[me])}${batchimOf(WHO[me]) ? "이가" : "가"} 올린 것 ${mine}개)` : ""}</p>
      <p class="or-note">원본은 올린 사람 폰 앨범에 있어요. 그 사진·동영상을 여러 개 한꺼번에 골라 주면, 앱이 그림을 비교해서 맞는 기록에 원본을 붙여요. 기록은 그대로고, '원본' 단추로 저장할 때 원본이 나와요.</p>
      ${isIOS ? `<p class="or-note warn">아이폰은 앨범에서 고를 때 동영상을 줄여서 넘겨줄 때가 있어요. 그러면 아래 크기가 1280×720처럼 작게 나와요. 그럴 땐 사진 앱에서 공유 → '파일에 저장'을 한 뒤, 여기서 고를 때 '파일 선택'으로 골라 봐 줘요.</p>` : ""}
      <button type="button" class="btn primary" id="origPickBtn"${origBusy ? " disabled" : ""}>${origBusy ? "비교하는 중…" : "앨범에서 고르기"}</button>
      ${res ? `<div class="or-list">${res}</div>` : ""}`;
  }
  async function openOrig() {
    origMedia = null; origResults = [];
    renderOrig();
    openModal($("origModal"));
    origMedia = (await Store.mediaList()) || false;
    renderOrig();
  }
  async function onOrigFiles(files) {
    files = Array.from(files || []);
    if (!files.length || origBusy) return;
    origBusy = true;
    origResults = files.map((f) => ({ file: f.name, size: f.size, state: "busy" }));
    renderOrig();
    try {
      // 비교할 대상: 아직 원본이 없는 것 (화면용 사진, 동영상은 첫 장면 그림)
      const targets = [];
      for (const t of origAll()) {
        if (hasOrig(t.name)) continue;
        if (!origTargets[t.name]) {
          try { origTargets[t.name] = await printOfUrl(Store.isVideo(t.name) ? Store.photoUrl(Store.posterOf(t.name)) : Store.photoUrl(t.name)); } catch (e) { origTargets[t.name] = null; }
        }
        if (origTargets[t.name]) targets.push(t);
      }
      const used = new Set();
      for (let i = 0; i < files.length; i++) {
        const f = files[i], r = origResults[i];
        try {
          const pf = await printOfFile(f);
          r.w = pf.w; r.h = pf.h;
          let best = null, bd = 999;
          targets.forEach((t) => { if (used.has(t.name) || Store.isVideo(t.name) !== pf.isV) return; const dd = printDist(pf.print, origTargets[t.name]); if (dd < bd) { bd = dd; best = t; } });
          if (best && bd <= 20) {
            used.add(best.name);
            r.name = best.name; r.title = best.title;
            const sz = origMedia.sizes && origMedia.sizes[best.name];
            if (pf.isV && sz === f.size) r.state = "same";
            else { await Store.addOriginal(best.name, f); origDone.add(best.name); r.state = "ok"; }
          } else r.state = "none";
        } catch (e) { r.state = "none"; }
        renderOrig();
      }
    } finally { origBusy = false; renderOrig(); }
    const ok = origResults.filter((r) => r.state === "ok").length;
    toast(ok ? `원본 ${ok}개를 채우는 중이에요 (뒤에서 올라가요)` : "맞는 기록을 못 찾았어요");
  }
  function currentOf(track, photos) {
    const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    return photos[Math.max(0, Math.min(photos.length - 1, i))];
  }
  // 입력창 안의 사진 고르기 칸
  let picker = null; // { el, photos }
  function setPicker(el, photos) {
    picker = { el, photos: (photos || []).slice() };
    renderPicker();
  }
  function renderPicker() {
    if (!picker) return;
    picker.el.innerHTML =
      picker.photos.map((name, i) => {
        if (!Store.isVideo(name)) return `<div class="thumb"><img src="${esc(Store.photoUrl(name))}" alt=""><button type="button" data-rm="${i}" aria-label="사진 빼기">${PIXEL.icon("close", 2)}</button></div>`;
        const pr = Store.videoProgress(name);
        const tag = pr === null ? "" : pr < 0 ? "공간 없음" : `${Math.floor(pr * 100)}%`;
        return `<div class="thumb vid"><img src="${esc(mediaUrl(name))}" alt="" onerror="this.classList.add('broken')"><i class="vid-play">▶</i>${tag ? `<em class="vid-up">${tag}</em>` : ""}<button type="button" data-rm="${i}" aria-label="동영상 빼기">${PIXEL.icon("close", 2)}</button></div>`;
      }).join("") +
      `<button type="button" class="thumb add" data-add>${PIXEL.icon("camera", 3)}<b>추가</b></button>`;
  }
  async function onFiles(files) {
    if (!picker || !files.length) return;
    toast("준비 중");
    for (const f of Array.from(files)) {
      const isV = /^video\//.test(f.type || "") || /\.(mp4|mov|webm|m4v|3gp)$/i.test(f.name || "");
      try {
        if (isV) {
          if (f.size > VIDEO_MAX) { toast("동영상이 너무 커요 (1GB까지). 폰에서 잘라서 넣어 줘요"); continue; }
          const poster = await videoPoster(f);
          picker.photos.push(await Store.addVideo(f, poster));
        } else {
          const blob = await shrink(f);
          if (blob) picker.photos.push(await Store.addPhoto(blob, { w: blob.w, h: blob.h }, f));
        }
      } catch (e) {
        toast(isV ? "못 읽는 동영상이 있어요" : "못 읽는 사진이 있어요");
      }
      renderPicker();
    }
    const nv = picker.photos.filter((n) => Store.isVideo(n)).length, np = picker.photos.length - nv;
    toast([np ? `사진 ${np}장` : "", nv ? `동영상 ${nv}개` : ""].filter(Boolean).join(" · ") + (nv ? " (동영상은 뒤에서 천천히 올라가요)" : ""));
  }
  function galleryHtml(photos, alt) {
    photos = (photos || []).filter(Boolean);
    if (!photos.length) return "";
    const imgs = photos.map((name, i) => Store.isVideo(name)
      ? `<div class="gv" data-i="${i}"${arOf(name) ? ` style="aspect-ratio:${arOf(name)}"` : ""}>${videoTag(name)}${arOf(name) ? "" : `<img class="gv-probe" src="${esc(Store.photoUrl(Store.posterOf(name)))}" data-n="${esc(name)}" alt="">`}<span class="gv-wait">올리는 중이에요</span></div>`
      : `<img src="${esc(Store.photoUrl(name))}" alt="${esc(alt || "")}" data-i="${i}" data-n="${esc(name)}"${arOf(name) ? ` style="aspect-ratio:${arOf(name)}"` : ""} loading="lazy" onerror="this.classList.add('broken')">`).join("");
    const many = photos.length > 1;
    return `<div class="gallery" data-photos="${esc(JSON.stringify(photos))}">
      <div class="gallery-track">${imgs}</div>
      ${many ? `<span class="gallery-count">1/${photos.length}</span><div class="gallery-dots">${photos.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>` : ""}
    </div>`;
  }
  let galleryRaf = 0;
  function onGalleryScroll(track) {
    cancelAnimationFrame(galleryRaf);
    galleryRaf = requestAnimationFrame(() => {
      const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      const n = track.children.length;
      const box = track.parentNode;
      const count = box.querySelector(".gallery-count");
      if (count) count.textContent = `${Math.min(n, i + 1)}/${n}`;
      box.querySelectorAll(".gallery-dots i").forEach((d, k) => d.classList.toggle("on", k === i));
      Array.from(track.children).forEach((c, k) => { const v = c.tagName === "VIDEO" ? c : c.querySelector && c.querySelector("video"); if (v && k !== i && !v.paused) v.pause(); });
      fitGallery(track);
    });
  }
  let lbPhotos = [];
  function openLightbox(photos, index) {
    lbPhotos = photos.slice();
    const lb = $("lightbox");
    $("lightboxTrack").innerHTML = photos.map((name) => Store.isVideo(name) ? videoTag(name, "lb-v") : `<img src="${esc(Store.photoUrl(name))}" alt="">`).join("");
    $("lightboxCount").textContent = `${index + 1}/${photos.length}`;
    $("lightboxCount").hidden = photos.length < 2;
    lb.hidden = false;
    document.body.classList.add("no-scroll");
    Nav.sync();
    const track = $("lightboxTrack");
    track.scrollLeft = track.clientWidth * index;
  }
  function closeLightbox() {
    $("lightbox").hidden = true;
    $("lightboxTrack").querySelectorAll("video").forEach((v) => v.pause());
    $("lightboxTrack").innerHTML = "";
    document.body.classList.remove("no-scroll");
    Nav.sync();
  }

  // ---------- 날짜 계산 ----------
  function daysTogether() {
    const start = parseDate(cfg.startDate);
    if (!start) return null;
    return Math.round((today0() - start) / 86400000) + 1; // 사귄 날이 1일
  }
  function nextYearly(md, today) {
    let d = new Date(today.getFullYear(), md.getMonth(), md.getDate());
    if (d < today) d = new Date(today.getFullYear() + 1, md.getMonth(), md.getDate());
    return d;
  }
  function upcomingEvents() {
    const today = today0();
    const events = [];
    const start = parseDate(cfg.startDate);
    if (start) {
      const passed = Math.round((today - start) / 86400000) + 1;
      const nextHundred = Math.max(100, Math.ceil(passed / 100) * 100);
      events.push({ icon: "star", name: `${nextHundred}일`, date: new Date(start.getFullYear(), start.getMonth(), start.getDate() + nextHundred - 1) });
      const ann = nextYearly(start, today);
      const years = ann.getFullYear() - start.getFullYear();
      if (years > 0) events.push({ icon: "flag", name: `${years}주년`, date: ann });
    }
    const hb = parseDate(cfg.himBirthday);
    if (hb) events.push({ icon: "anniv", name: `${WHO.him} 생일`, date: nextYearly(hb, today) });
    const sb = parseDate(cfg.herBirthday);
    if (sb) events.push({ icon: "anniv", name: `${WHO.her} 생일`, date: nextYearly(sb, today) });
    events.forEach((ev) => { ev.left = Math.round((ev.date - today) / 86400000); });
    events.sort((a, b) => a.date - b.date);
    return events;
  }
  // D+ 숫자를 누를 때마다 다른 단위로 보여 줘요.
  function ddayText() {
    const days = daysTogether();
    if (days == null) return "";
    if (days <= 0) return `D${days - 1}`;
    const start = parseDate(cfg.startDate);
    const now = today0();
    switch (state.ddayMode % 4) {
      case 1: return `${Math.floor(days / 7)}주 ${days % 7}일`;
      case 2: {
        let months = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();
        if (now.getDate() < start.getDate()) months--;
        const anchor = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
        return `${months}개월 ${Math.round((now - anchor) / 86400000)}일`;
      }
      case 3: return `${(days * 24).toLocaleString("ko-KR")}시간`;
      default: return `D+${days}`;
    }
  }

  // ---------- 머리 ----------
  function renderHeader() {
    if (cfg.title) {
      document.title = cfg.title;
    }
    // 이름표: 며칠째인지와 다음 주년까지 남은 날
    const start = parseDate(cfg.startDate);
    let nx = "";
    if (start) {
      const ann = nextYearly(start, today0());
      const years = ann.getFullYear() - start.getFullYear();
      const left = Math.round((ann - today0()) / 86400000);
      if (years > 0) nx = left === 0 ? `오늘 ${years}주년!` : `${years}주년 D-${left}`;
    }
    // 며칠째와 기념일은 저마다 따로 떠 있는 표예요
    state.ddayMode = window.Deco ? Deco.part("a").m : 0;
    const text = ddayText();
    if ($("dday").textContent !== text) $("dday").textContent = text;
    if ($("ddayB").textContent !== nx) $("ddayB").textContent = nx;
    $("banB").hidden = !nx;
    if (window.Deco) Deco.apply();
  }

  // ---------- 풍경 ----------
  let bubbleIdx = 0;
  let bubbleTimer = null;
  function partnerOf(who) {
    return who === "him" ? "her" : "him";
  }
  function bubbleLines(who) {
    const lines = window.Scene ? Scene.lines().slice(0, 3) : [];
    const days = daysTogether();
    if (days > 0) lines.push(`오늘로 ${days}일째야`);
    const sent = Number(Store.pair("p:" + todayKey(), who)) || 0;
    if (sent) lines.push(`오늘 하트 ${sent}개 보냈어`);
    const mood = moodFeel(Store.pair("m:" + todayKey(), who));
    if (mood) lines.push(`오늘 기분은 ${MOODS[mood]}`);
    const ev = upcomingEvents()[0];
    if (ev) lines.push(ev.left === 0 ? `오늘은 ${ev.name}!` : `${ev.name}까지 ${ev.left}일 남았어`);
    const todo = Store.list("plans").filter((p) => !p.done);
    if (todo.length) {
      const p = todo[Math.floor(Math.random() * todo.length)];
      lines.push(`${p.title.length > 9 ? p.title.slice(0, 9) + "…" : p.title} 어때`);
    }
    const all = Store.list("entries");
    if (all.length) {
      const places = [...new Set(all.map((e) => (e.place || "").trim()).filter(Boolean))];
      if (places.length) {
        const pl = places[Math.floor(Math.random() * places.length)];
        lines.push(`${pl.length > 9 ? pl.slice(0, 9) + "…" : pl} 또 가자`);
      }
    } else {
      lines.push("첫 기록을 남겨 볼까");
    }
    lines.push("다음엔 어디 갈까");
    return lines;
  }
  function showBubble(text, who) {
    const b = $("bubble");
    b.textContent = text;
    b.className = "bubble from-" + who;
    void b.offsetWidth;
    setOpen(b, true);
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hideBubble, 4000);
  }
  function hideBubble() {
    clearTimeout(bubbleTimer);
    setOpen($("bubble"), false);
  }
  // 기분 번호(1~500)에서 마음(1~20)만 꺼내요
  function moodFeel(n) { return window.Moods ? Moods.feel(n) : Math.min(20, Number(n) || 0); }
  function renderMoodTags() {
    const me = Store.me();
    ["him", "her"].forEach((w) => {
      const el = $(w === "him" ? "moodHim" : "moodHer");
      const m = Number(Store.pair("m:" + todayKey(), w)) || 0;
      const k = String(m) + (w === me ? "me" : "");
      if (el.dataset.m !== k) {
        el.dataset.m = k;
        el.innerHTML = m ? Moods.html(m, false) : w === me ? '<u class="mood-add">?</u>' : "";
        el.classList.toggle("mine", w === me);
        if (m) play(el, "boing");
      }
    });
  }
  function renderScenePlant() { /* 텃밭은 없앴어요 */ }
  function renderSceneBits() {
    if (window.Notes) Notes.renderScene();
    renderScenePlant();
  }

  // 상대가 보낸 하트가 새로 오면 풍경에서 날아와요.
  function checkLove() {
    const me = Store.me();
    if (!me || !window.Scene || state.view !== "home") return;
    const other = partnerOf(me);
    const key = todayKey();
    const n = Number(Store.pair("p:" + key, other)) || 0;
    let seen = null;
    try { seen = JSON.parse(localStorage.getItem("hsd.seenLove") || "null"); } catch (e) { seen = null; }
    const before = seen && seen.day === key ? seen.n : 0;
    if (n > before) {
      setTimeout(() => {
        Scene.loveFlight(other, n - before, () => {
          const el = document.querySelector(`.bob[data-who="${me}"]`);
          if (el) play(el, "jump");
          showBubble(`${WHO[other]}가 하트 ${n - before}개 보냈어`, me);
        });
      }, 600);
    }
    try { localStorage.setItem("hsd.seenLove", JSON.stringify({ day: key, n })); } catch (e) { /* 무시 */ }
  }
  function bindScene() {
    $("scene").addEventListener("click", (ev) => {
      const me = Store.me();
      const tag = ev.target.closest(".mood-tag");
      if (tag && tag.classList.contains("mine")) { play(tag, "boing"); setPanel("mood"); return; }
      const who = ev.target.closest(".bob");
      if (who) {
        if (window.Play && Play.dragged()) return; // 끌어서 던진 직후에는 누른 걸로 치지 않아요
        // 상대를 누르면 하트, 나를 누르면 한마디
        if (me && who.dataset.who !== me) { sendHeart(who); return; }
        play(who, "jump");
        burstAt(who, 6);
        if (window.Live) Live.send("bob", { who: who.dataset.who });
        const lines = bubbleLines(who.dataset.who);
        showBubble(lines[bubbleIdx % lines.length], who.dataset.who);
        bubbleIdx++;
        return;
      }
      if (ev.target.closest(".house")) { if (window.Deco) Deco.open("home"); return; } // 집을 누르면 우리 집 이야기
      if (ev.target.closest("#closet")) { play($("closet"), "boing"); if (window.Deco) Deco.open("pj"); return; } // 빨랫줄을 누르면 옷장
      if (ev.target.closest("#kennel")) { play($("kennel"), "boing"); if (window.Deco) Deco.open("pet"); return; }
    });
  }
  // ---------- 뒤로 가기 ----------
  // 창, 화면, 게임을 열 때마다 방문 기록을 하나 쌓아요. 뒤로 가기는 맨 위 것 하나만 닫아요.
  // 홈에서는 두 번 눌러야 앱이 꺼져요. 아이폰용 뒤로 단추는 늘 왼쪽 위 같은 자리.
  const Nav = (() => {
    let depth = 0, skip = 0, lastBack = 0;
    const modals = () => document.querySelectorAll(".modal:not([hidden]):not(.closing):not(#hello)").length;
    function layers() {
      return (state.view !== "home" ? 1 : 0) + (state.openPanel ? 1 : 0) + modals() + (window.Tale && Tale.isOpen() ? 1 : 0) + (window.Deco && Deco.isOpen() ? 1 : 0) + ($("lightbox").hidden ? 0 : 1);
    }
    function closeTop() {
      if (!$("lightbox").hidden) return closeLightbox();
      if (window.Tale && Tale.isOpen()) return Tale.back();
      if (window.Deco && Deco.isOpen()) return Deco.back();
      const m = document.querySelector(".modal:not([hidden]):not(.closing):not(#hello)");
      if (m) return closeModal(m);
      if (state.openPanel) return setPanel(null);
      if (state.view !== "home") return go("home");
    }
    function sync() {
      const n = layers();
      if (n > depth) { for (; depth < n; depth++) history.pushState({ hsd: depth + 1 }, ""); }
      else if (n < depth) { const d = depth - n; depth = n; skip++; history.go(-d); }
      $("backBtn").hidden = n === 0;
      saveUi();
    }
    // 새로고침 전에, 쌓아 둔 방문 기록을 걷어 내요
    function unwind(cb) {
      if (depth > 0) { const d = depth; depth = 0; skip++; history.go(-d); setTimeout(cb, 150); } else cb();
    }
    window.addEventListener("popstate", () => {
      if (skip) { skip--; return; }
      if (depth > 0) { depth--; closeTop(); $("backBtn").hidden = layers() === 0; return; }
      // 홈에서: 한 번 더 누르면 꺼져요
      const now = Date.now();
      if (now - lastBack < 2000) { history.back(); return; }
      lastBack = now;
      history.pushState({ hsd: 0 }, "");
      toast("한 번 더 누르면 앱이 꺼져요");
    });
    try {
      const st0 = history.state;
      // 새로고침으로 다시 열렸으면 예전에 쌓인 기록 위에 서 있어요. 바닥으로 내려가요.
      if (st0 && typeof st0.hsd === "number" && st0.hsd > 0) { skip++; history.go(-st0.hsd); }
      else if (!(st0 && st0.hsd === 0)) { history.replaceState({ hsd: "base" }, ""); history.pushState({ hsd: 0 }, ""); }
    } catch (e) { /* 방문 기록을 못 쓰는 곳에서도 앱은 돌아가요 */ }
    document.addEventListener("hsd:layer", () => sync());
    return { sync, layers, unwind, back: () => history.back() };
  })();

  // ---------- 새로고침: 당겨서, 그리고 새 버전이 올라오면 저절로 ----------
  // 새로고침해도 보고 있던 화면과 창, 쓰던 글이 그대로 돌아와요.
  const UI_KEY = "hsd.ui", KEEP = ["noteText", "planTitle", "questInput", "decoText"];
  function saveUi() {
    try {
      const drafts = {};
      KEEP.forEach((id) => { const el = $(id); if (el && el.value) drafts[id] = el.value; });
      sessionStorage.setItem(UI_KEY, JSON.stringify({
        t: Date.now(), view: state.view, panel: state.openPanel, 
        deco: window.Deco && Deco.isOpen() ? Deco.tab() : "", day: window.Cal ? Cal.sel() : "", mail: window.Notes ? Notes.tab() : "", drafts,
      }));
    } catch (e) { /* 못 적어도 괜찮아요 */ }
  }
  function restoreUi() {
    let u = null;
    try { u = JSON.parse(sessionStorage.getItem(UI_KEY) || "null"); } catch (e) { u = null; }
    if (!u || Date.now() - u.t > 15 * 60000 || !Store.me()) return;
    if (u.view && u.view !== "home") go(u.view);
    if (u.panel === "day" && window.Cal && u.day) Cal.pick(u.day);
    else if (u.panel === "mail" && window.Notes) Notes.open(u.mail);
    else if (u.panel === "note" && window.Notes) { setPanel("note"); Notes.renderWrite(); }
    else if (u.panel) setPanel(u.panel);
    if (u.deco && window.Deco) Deco.open(u.deco);
    setTimeout(() => { Object.keys(u.drafts || {}).forEach((id) => { const el = $(id); if (el && !el.value) el.value = u.drafts[id]; }); }, 350);
  }
  function reloadNow() {
    saveUi();
    Nav.unwind(() => location.reload());
  }
  window.addEventListener("pagehide", saveUi);
  // 새 버전이 올라오면 저절로 바꿔요 (글을 쓰는 중이면 끝날 때까지 기다려요)
  let ver = "";
  async function checkVersion() {
    try {
      const r = await fetch("sw.js?t=" + Date.now(), { cache: "no-store" });
      const m = /hsd-v(\d+)/.exec(await r.text());
      if (!m) return;
      if (!ver) { ver = m[1]; return; }
      if (m[1] !== ver) autoReload();
    } catch (e) { /* 인터넷이 없으면 다음에 */ }
  }
  let autoT = 0;
  function autoReload() {
    clearTimeout(autoT);
    const a = document.activeElement;
    const typing = a && /INPUT|TEXTAREA/.test(a.tagName) && a.value;
    if (typing || openModalEl() || (window.Deco && Deco.celebrating()) || (window.Tale && Tale.isOpen())) { autoT = setTimeout(autoReload, 4000); return; }
    toast("새 버전으로 바꿀게요");
    setTimeout(reloadNow, 600);
  }
  setInterval(() => { if (!document.hidden) checkVersion(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkVersion(); });
  checkVersion();
  // 아래로 당기면 새로고침
  (function bindPull() {
    const el = document.createElement("div");
    el.className = "ptr";
    el.innerHTML = "<i></i><b>당겨서 새로고침</b>";
    document.body.appendChild(el);
    let y0 = 0, x0 = 0, on = false, d = 0;
    const NEED = 120;
    document.addEventListener("touchstart", (ev) => {
      on = false; d = 0;
      if (ev.touches.length !== 1 || window.scrollY > 0) return;
      const t = ev.target;
      if (!t.closest || t.closest(".sc-banner, .pal, .unlock, .lightbox, input, textarea, select")) return;
      for (let n = t; n && n !== document.body; n = n.parentNode) if (n.scrollTop > 0) return;
      y0 = ev.touches[0].clientY; x0 = ev.touches[0].clientX; on = true;
    }, { passive: true });
    document.addEventListener("touchmove", (ev) => {
      if (!on) return;
      const dy = ev.touches[0].clientY - y0, dx = ev.touches[0].clientX - x0;
      if (d === 0 && (dy < 12 || Math.abs(dx) > dy)) { if (dy < -6 || Math.abs(dx) > 14) on = false; return; }
      d = Math.max(0, dy);
      el.classList.add("on");
      el.classList.toggle("ready", d > NEED);
      el.style.transform = `translate(-50%, ${Math.min(76, d * 0.5).toFixed(0)}px)`;
      el.lastChild.textContent = d > NEED ? "놓으면 새로고침" : "당겨서 새로고침";
    }, { passive: true });
    const end = () => {
      if (!on) return;
      on = false;
      if (d > NEED) {
        el.lastChild.textContent = "새로고침하는 중";
        el.classList.add("spin");
        if (Store.token()) Store.sync();
        setTimeout(reloadNow, 450);
      } else { el.classList.remove("on", "ready"); el.style.transform = ""; }
      d = 0;
    };
    document.addEventListener("touchend", end, { passive: true });
    document.addEventListener("touchcancel", end, { passive: true });
  })();

  function lockScroll() {
    document.documentElement.classList.toggle("lock", state.view === "home");
  }
  function go(view) {
    if (!document.querySelector(`.view[data-view="${view}"]`)) return;
    state.view = view;
    lockScroll();
    document.querySelectorAll(".view").forEach((v) => {
      const on = v.dataset.view === view;
      v.classList.toggle("is-active", on);
      if (on) restart(v, "view-in");
    });
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.go === view));
    $("btnAdd").hidden = !(view === "log" || view === "diary");
    setPanel(null);
    hideBubble();
    window.scrollTo(0, 0);
    if (window.Scene) Scene.setActive(view === "home");
    renderView();
    Nav.sync();
  }

  // ---------- 홈: 타일과 칸 ----------
  function setPanel(name) {
    state.openPanel = name;
    document.querySelectorAll(".panel").forEach((p) => setOpen(p, p.id === "panel-" + name));
    document.body.classList.toggle("sheet-open", !!name);
    if (name === "mood") renderMood();
    if (name === "mail" && window.Notes) Notes.renderMail();
    if (name === "day" && window.Cal) Cal.renderDay();
    Nav.sync();
    if (!name) talePing(); // 창을 닫았으면, 그사이 생긴 선물을 바로 보여 줘요
  }
  function whoAsk() {
    return `<div class="who-ask"><p>이 폰은 누구 거야?</p><div class="who-pick"><button class="chip" data-me="him">${esc(WHO.him)}</button><button class="chip" data-me="her">${esc(WHO.her)}</button></div></div>`;
  }

  const BLANK_IMG = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  let moodSig = "", moodIo = null, moodPopT = 0;
  function hideMoodPop() { clearTimeout(moodPopT); const p = document.querySelector("#panel-mood .deco-pop"); if (p) p.remove(); }
  function showMoodPop(tile, text) {
    hideMoodPop();
    const box = document.querySelector("#panel-mood .panel-box");
    const p = document.createElement("div");
    p.className = "deco-pop";
    p.textContent = text;
    box.appendChild(p);
    const br = box.getBoundingClientRect(), tr = tile.getBoundingClientRect();
    const w = Math.min(240, br.width - 16);
    p.style.width = w + "px";
    p.style.left = Math.max(8, Math.min(br.width - w - 8, tr.left - br.left + tr.width / 2 - w / 2)) + "px";
    p.style.top = Math.max(4, tr.top - br.top - p.offsetHeight - 8) + "px";
    moodPopT = setTimeout(hideMoodPop, 3600);
  }
  function renderMood() {
    const key = "m:" + todayKey();
    MORPH($("moodNow"), ["him", "her"].map((w) => {
      const m = Number(Store.pair(key, w)) || 0;
      return `<div class="mood-card"><span class="mood-face">${m ? Moods.html(m, false) : '<i class="mood-none">?</i>'}</span><b>${esc(WHO[w])}</b><i>${m ? MOODS[moodFeel(m)] : "아직"}</i></div>`;
    }).join(""));
    const me = Store.me();
    if (!me) {
      moodSig = "";
      $("moodPick").innerHTML = whoAsk();
      return;
    }
    const mine = Number(Store.pair(key, me)) || 0;
    const own = window.Deco ? Deco.ownedMoods() : [];
    const all = window.Deco ? Deco.MOODS : [];
    // 목록은 가진 게 달라질 때만 새로 그려요. 고른 표시만 바뀔 땐 그대로 두고 테두리만 옮겨요.
    const sig = me + "|" + own.length;
    if (sig !== moodSig || !$("moodPick").querySelector(".mood-pick")) {
      moodSig = sig;
      hideMoodPop();
      const tile = (n, lazy) => `<button class="mood-btn" data-mood="${n}" aria-label="${esc(Moods.name(n))}">${lazy ? `<img class="px mood-img" alt="" data-n="${n}" src="${BLANK_IMG}" style="width:36px;height:36px">` : Moods.html(n, true)}<b>${MOODS[moodFeel(n)]}</b></button>`;
      const lock = (n, left) => `<button class="mood-btn lock" data-mood-why="${left}"><img class="px mood-img" alt="" data-n="${n}" src="${BLANK_IMG}" style="width:36px;height:36px"><b>???</b></button>`;
      $("moodPick").innerHTML = `<p class="mood-tip">기분 ${own.length}개 / ${Moods.COUNT}개 · 무엇이든 할 때마다 선물이 하나씩 와요</p>${own.length ? "" : `<p class="mood-empty">아직 기분 얼굴이 없어요. 무엇이든 ${window.Deco ? Deco.need("mood")[0] : 3}번 더 하면 첫 얼굴이 와요.</p>`}<div class="mood-pick">` +
        own.slice().reverse().map((n, i) => tile(n, i >= 20)).join("") + all.slice(own.length).map((n, k) => lock(n, k)).join("") + `</div>`;
      // 그림은 화면에 보일 때 그려요 (수백 개를 한꺼번에 그리지 않게)
      const box = $("moodPick").querySelector(".mood-pick");
      const imgs = box.querySelectorAll("img[data-n]");
      if (moodIo) moodIo.disconnect();
      if (!window.IntersectionObserver) imgs.forEach((im) => { im.src = Moods.uri(im.dataset.n); });
      else {
        moodIo = new IntersectionObserver((list) => { list.forEach((e) => { if (e.isIntersecting) { e.target.src = Moods.uri(e.target.dataset.n); moodIo.unobserve(e.target); } }); }, { root: box, rootMargin: "160px" });
        imgs.forEach((im) => moodIo.observe(im));
      }
      box.addEventListener("scroll", hideMoodPop, { passive: true });
    }
    $("moodPick").querySelectorAll(".mood-btn.active").forEach((b) => b.classList.remove("active"));
    const on = mine && $("moodPick").querySelector(`.mood-btn[data-mood="${mine}"]`);
    if (on) on.classList.add("active");
  }

  // 하트 보내기: 그림 속 상대를 눌러요
  function sendHeart(target) {
    const me = Store.me();
    if (!me) return;
    const key = "p:" + todayKey();
    const n = (Number(Store.pair(key, me)) || 0) + 1;
    silently(() => Store.setPair(key, me, n));
    play(target, "jump");
    burstAt(target, 7, "heart");
    if (window.Scene) Scene.loveFlight(me, 1);
    showBubble(n === 1 ? `${WHO[partnerOf(me)]}에게 하트!` : `오늘 하트 ${n}개째`, me);
  }

  function questIndex() {
    const base = parseDate(cfg.startDate) || new Date(2026, 0, 1);
    const n = Math.round((today0() - base) / 86400000);
    return QUESTIONS.length ? ((n % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length : 0;
  }
  function questStreak() {
    // 둘 다 답한 날이 며칠째 이어지는지
    let n = 0;
    const d = today0();
    if (!(Store.pair("q:" + keyOf(d), "him") && Store.pair("q:" + keyOf(d), "her"))) d.setDate(d.getDate() - 1);
    while (Store.pair("q:" + keyOf(d), "him") && Store.pair("q:" + keyOf(d), "her")) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  let questEditing = false;
  function renderQuest() {
    const key = "q:" + todayKey();
    $("questText").textContent = QUESTIONS[questIndex()] || "오늘은 질문이 없어요";
    const streak = questStreak();
    $("streak").textContent = streak ? `${streak}일째` : "";
    const me = Store.me();
    if (!me) {
      MORPH($("questBody"), whoAsk());
      return;
    }
    const mine = Store.pair(key, me) || "";
    const other = partnerOf(me);
    const theirs = Store.pair(key, other) || "";
    const myBox = mine && !questEditing
      ? `<div class="answer mine"><b class="who ${me}">${esc(WHO[me])}</b><p>${esc(mine)}</p><button class="link" data-quest-edit>고치기</button></div>`
      : `<form class="answer-form" id="questForm"><textarea id="questInput" rows="2" maxlength="200" placeholder="내 답">${esc(mine)}</textarea><button class="btn primary small" type="submit">답하기</button></form>`;
    const theirBox = !mine
      ? `<div class="answer locked"><b class="who ${other}">${esc(WHO[other])}</b><p>내가 답하면 보여요</p></div>`
      : `<div class="answer"><b class="who ${other}">${esc(WHO[other])}</b><p>${theirs ? esc(theirs) : "아직 답하지 않았어요"}</p></div>`;
    MORPH($("questBody"), myBox + theirBox);
  }

  function renderSync() {
    const st = Store.status();
    const pend = Store.pendingPhotoCount();
    let text;
    let cls = st.state;
    if (st.state === "syncing") text = "저장 중";
    else if (st.state === "wait") { text = "쓰던 폰에서 허락을 기다리는 중"; cls = "syncing"; }
    else if (st.state === "offline") text = "인터넷이 없어요 · 이 폰에 저장됨";
    else if (st.state === "error") text = "저장 실패 · 눌러서 다시 시도";
    else if (!Store.token()) { text = "이 폰에 저장됨"; cls = "local"; }
    else text = "둘이 같이 저장됨";
    if (pend && Store.token() && st.state !== "syncing") text += ` · 사진 ${pend}장 대기`;
    const dot = $("syncDot");
    dot.className = "sync-dot " + cls;
    dot.title = text;
    dot.hidden = cls === "ok" || cls === "syncing";
  }

  // 못 본 이야기가 있으면 알려 줘요 (창이 다 닫힌 뒤에)
  let taleT = 0;
  function talePing() {
    clearTimeout(taleT);
    taleT = setTimeout(() => {
      if (window.Deco) Deco.bindDrag();
      if (!Store.me() || !$("hello").hidden) return;
      // 쪽지 비행기가 머리에 꽂히는 연출이 끝난 뒤에
      const wait = window.Notes && Notes.busy ? Notes.busy() : 0;
      if (wait > 0) { clearTimeout(taleT); taleT = setTimeout(talePing, wait + 100); return; }
      // 새로 열린 선물이 있으면 그것부터, 그다음에 이야기
      if (window.Deco && (Deco.celebrating() || (Nav.layers() === 0 && Deco.celebrate()))) return;
      if (window.Tale) Tale.notify();
    }, 450);
  }
  function renderHome() {
    talePing();
    renderHeader();
    renderMoodTags();
    renderSceneBits();
    if (window.Cal) Cal.render();
    renderSync();
    checkLove();
    const qk = "q:" + todayKey();
    $("couple").classList.toggle("blessed", !!(Store.pair(qk, "him") && Store.pair(qk, "her")));
    if (state.openPanel === "mood") renderMood();
    if (state.openPanel === "mail" && window.Notes && !questEditing && !(document.activeElement && document.activeElement.id === "questInput")) Notes.renderMail();
  }

  // ---------- 기록 ----------
  function catTabs(cats, active, attr) {
    return ["all"].concat(cats).map((c) => `<button class="chip${active === c ? " active" : ""}" ${attr}="${c}">${c === "all" ? "전체" : PIXEL.icon(c, 2) + CATS[c]}</button>`).join("");
  }
  function setFilter(patch) {
    Object.assign(state, patch);
    if ($("search").value !== state.q) $("search").value = state.q;
    renderLog();
  }
  function filteredEntries() {
    const q = state.q.trim().toLowerCase();
    const list = Store.list("entries").filter((e) => {
      if (state.cat !== "all" && e.category !== state.cat) return false;
      if (!q) return true;
      return [e.title, e.place, e.memo, (e.tags || []).join(" ")].join(" ").toLowerCase().includes(q);
    });
    list.sort((a, b) => {
      if (state.sort === "rating") return avgHearts(b.id) - avgHearts(a.id) || String(b.date).localeCompare(String(a.date));
      const c = String(a.date).localeCompare(String(b.date));
      return state.sort === "asc" ? c : -c;
    });
    return list;
  }
  // ---------- 기록: 인스타처럼 (격자 · 동영상 · 피드) ----------
  const IGI = {
    grid: '<svg viewBox="0 0 18 18" width="22" height="22" shape-rendering="crispEdges" fill="currentColor"><rect x="1" y="1" width="4" height="4"/><rect x="7" y="1" width="4" height="4"/><rect x="13" y="1" width="4" height="4"/><rect x="1" y="7" width="4" height="4"/><rect x="7" y="7" width="4" height="4"/><rect x="13" y="7" width="4" height="4"/><rect x="1" y="13" width="4" height="4"/><rect x="7" y="13" width="4" height="4"/><rect x="13" y="13" width="4" height="4"/></svg>',
    video: '<svg viewBox="0 0 18 18" width="22" height="22" shape-rendering="crispEdges" fill="currentColor"><path d="M3 1h12v2H3zM3 15h12v2H3zM1 3h2v12H1zM15 3h2v12h-2zM7 5h2v8H7zM9 6h2v6H9zM11 8h2v2h-2z"/></svg>',
    feed: '<svg viewBox="0 0 18 18" width="22" height="22" shape-rendering="crispEdges" fill="currentColor"><path d="M1 1h16v9H1zM1 12h16v2H1zM1 15h10v2H1z"/></svg>',
    play: '<svg viewBox="0 0 12 12" width="16" height="16" shape-rendering="crispEdges" fill="currentColor"><path d="M2 0h8v1H2zM2 11h8v1H2zM0 2h1v8H0zM11 2h1v8h-1zM1 1h1v1H1zM10 1h1v1h-1zM1 10h1v1H1zM10 10h1v1h-1zM4 3h1v6H4zM5 4h1v4H5zM6 4h1v4H6zM7 5h1v2H7z"/></svg>',
    many: '<svg viewBox="0 0 12 12" width="16" height="16" shape-rendering="crispEdges" fill="currentColor"><path d="M3 0h9v9H3zM0 3h2v9h9v-2H2V3z"/></svg>',
  };
  function relDay(str) {
    const d = parseDate(str);
    if (!d) return "";
    const t = today0(), n = Math.round((t - d) / 86400000);
    if (n === 0) return "오늘";
    if (n === 1) return "어제";
    if (n > 1 && n < 7) return `${n}일 전`;
    return `${d.getFullYear() !== t.getFullYear() ? d.getFullYear() + "년 " : ""}${d.getMonth() + 1}월 ${d.getDate()}일`;
  }
  const mediaOf = (e) => (e.photos || []).filter(Boolean);
  function logList() {
    const list = filteredEntries();
    return state.lmode === "video" ? list.filter((e) => mediaOf(e).some((n) => Store.isVideo(n))) : list;
  }
  // 격자 칸 하나 (사진·동영상이 크게, 이름은 가운데 검은 띠로)
  function tileHtml(e) {
    const cat = CATS[e.category] ? e.category : "etc";
    const ph = mediaOf(e);
    const first = state.lmode === "video" ? ph.find((n) => Store.isVideo(n)) || ph[0] : ph[0];
    const hasV = ph.some((n) => Store.isVideo(n));
    const badge = hasV ? `<i class="ig-badge">${IGI.play}</i>` : ph.length > 1 ? `<i class="ig-badge">${IGI.many}</i>` : "";
    const pic = first ? `<img src="${esc(mediaUrl(first))}" alt="" loading="lazy" onerror="this.classList.add('broken')">` : `<span class="ig-noimg">${PIXEL.icon(cat, 4)}</span>`;
    return `<button type="button" class="ig-tile cat-${cat}${first ? "" : " text"}" data-open="${esc(e.id)}" data-id="${esc(e.id)}" aria-label="${esc(e.title || CATS[cat])}">${pic}${badge}${nbHtml(e.id, "entries")}<span class="ig-label">${esc(e.title || CATS[cat])}</span></button>`;
  }
  // 게시물 하나 (인스타 게시물처럼)
  function igPostHtml(e) {
    const cat = CATS[e.category] ? e.category : "etc";
    const ph = mediaOf(e);
    const memo = e.memo || "";
    const long = memo.length > 70 || memo.split("\n").length > 2;
    const media = ph.length ? galleryHtml(ph, e.title) : `<div class="ig-text cat-${cat}">${PIXEL.icon(cat, 5)}<b>${esc(e.title)}</b></div>`;
    return `<article class="ig cat-${cat}" data-id="${esc(e.id)}">
        <header class="ig-head">
          <span class="ig-ava cat-ico ${cat}">${PIXEL.icon(cat, 2)}</span>
          <div class="ig-who"><b>${esc(e.title)}${nbHtml(e.id, "entries")}</b>${e.place ? `<a class="ig-place" href="${esc(mapUrl(e))}" target="_blank" rel="noopener">${PIXEL.icon("pin", 1)}${esc(e.place)}</a>` : `<span>${esc(CATS[cat])}</span>`}</div>
          <button type="button" class="link ig-edit" data-edit>수정</button>
        </header>
        <div class="ig-media">${media}<span class="ig-pop" aria-hidden="true">${PIXEL.sprite("heartOn", 10)}</span></div>
        <div class="hearts-box">${heartsBlock("h:" + e.id)}</div>
        ${memo ? `<p class="ig-memo${long ? " clamp" : ""}"><b>${esc(CATS[cat])}</b> ${esc(memo)}</p>${long ? '<button type="button" class="link more" data-more>더 보기</button>' : ""}` : ""}
        ${(e.tags || []).length ? `<div class="tags">${e.tags.map((t) => `<button class="tag" data-tag="${esc(t)}">#${esc(t)}</button>`).join("")}</div>` : ""}
        ${feedbackHtml(e.id, ph)}
        <time class="ig-date">${esc(relDay(e.date))}</time>
      </article>`;
  }
  // ---------- 지운 것 (서버 보관함) ----------
  let trashCache = null, mediaCache = null;
  // 서버엔 있는데 지금 기록·일기·보관함 어디에도 안 붙은 사진·동영상
  function orphanMedia() {
    if (!mediaCache || !trashCache) return [];
    const used = new Set();
    const add = (r) => mediaOf(r || {}).forEach((n) => { used.add(n); if (Store.isVideo(n)) used.add(Store.posterOf(n)); });
    ["entries", "diary"].forEach((k) => Store.list(k).forEach(add));
    trashCache.forEach((a) => add(a.rec));
    const vids = mediaCache.videos || [];
    const posters = new Set(vids.map((n) => Store.posterOf(n)));
    return vids.filter((n) => !used.has(n) && !/\.orig$/.test(n)).concat((mediaCache.photos || []).filter((n) => !used.has(n) && !posters.has(n)));
  }
  function trashItems() {
    if (!trashCache) return null;
    return trashCache.filter((a) => (a.kind === "entries" || a.kind === "diary") && a.rec && !Store.get(a.kind, a.id))
      .sort((x, y) => String((y.rec.date || "")).localeCompare(String(x.rec.date || "")) || y.at - x.at);
  }
  function renderTrash() {
    const list = trashItems();
    const box = $("trashList");
    if (list === null) { box.innerHTML = `<p class="empty">${trashCache === false ? "서버에 이어져 있을 때만 볼 수 있어요" : "불러오는 중"}</p>`; return; }
    const orph = orphanMedia();
    const orphHtml = orph.length ? `<div class="tr-item tr-orph"><div class="tr-top"><span class="tr-kind">사진</span><b>어디에도 안 붙은 사진·동영상 ${orph.length}개</b></div><div class="tr-ths" data-photos="${esc(JSON.stringify(orph))}">${orph.map((n, i) => `<button type="button" class="tr-th${Store.isVideo(n) ? " v" : ""}" data-oi="${i}"><img src="${esc(mediaUrl(n))}" alt="" loading="lazy" onerror="this.classList.add('broken')"></button>`).join("")}</div><button type="button" class="btn small primary" data-orph-new>이걸로 새 기록 만들기</button></div>` : "";
    if (!list.length && !orph.length) { box.innerHTML = '<p class="empty">지운 것이 없어요</p>'; return; }
    box.innerHTML = orphHtml + list.map((a) => {
      const r = a.rec, ph = mediaOf(r);
      const name = a.kind === "entries" ? r.title || "제목 없음" : String(r.text || "").split("\n")[0].slice(0, 40) || "사진 일기";
      const thumbs = ph.slice(0, 6).map((n) => `<span class="tr-th${Store.isVideo(n) ? " v" : ""}"><img src="${esc(mediaUrl(n))}" alt="" loading="lazy" onerror="this.classList.add('broken')"></span>`).join("");
      return `<div class="tr-item"><div class="tr-top"><span class="tr-kind">${a.kind === "entries" ? "기록" : "일기"}</span><b>${esc(name)}</b><small>${esc(fmtDate(r.date))}</small></div>${thumbs ? `<div class="tr-ths">${thumbs}${ph.length > 6 ? `<span class="tr-more">+${ph.length - 6}</span>` : ""}</div>` : ""}<button type="button" class="btn small primary" data-restore="${esc(a.kind)}|${esc(a.id)}">되살리기</button></div>`;
    }).join("");
  }
  async function openTrash() {
    trashCache = null;
    renderTrash();
    openModal($("trashModal"));
    const [got, media] = await Promise.all([Store.archive(), Store.mediaList()]);
    mediaCache = media;
    trashCache = got || false;
    renderTrash();
  }
  // 칸을 누르면 그 게시물부터 아래로 넘겨 보는 화면
  function renderIgView() {
    const box = $("igViewList");
    if (!box || $("igView").hidden) return;
    const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest("#igView .cmt-form");
    if (typing && document.activeElement.value) { refreshFb(""); return; }
    const list = logList();
    const html = list.map(igPostHtml).join("") || '<p class="empty">지금은 볼 게시물이 없어요</p>';
    if (window.MORPH) MORPH(box, html); else box.innerHTML = html;
    box.querySelectorAll(".gallery-track").forEach(fitGallery);
    watchSeen(box);
  }
  function openIgView(id) {
    const v = $("igView");
    $("igViewTitle").textContent = state.lmode === "video" ? "동영상" : "기록";
    v.hidden = false;
    $("igViewList").innerHTML = "";
    renderIgView();
    openModal(v);
    const L = $("igViewList");
    const el = L.querySelector(`.ig[data-id="${CSS.escape(id)}"]`);
    L.scrollTop = el ? el.offsetTop - 2 : 0;
    // 위쪽 사진이 늦게 불러와져 키가 바뀌어도, 손대기 전까지는 고른 게시물이 맨 위에 있게 해요
    if (el) {
      let touched = false;
      const stop = () => { touched = true; };
      L.addEventListener("touchstart", stop, { once: true, passive: true });
      L.addEventListener("wheel", stop, { once: true, passive: true });
      const fix = () => { if (!touched && !$("igView").hidden) L.scrollTop = el.offsetTop - 2; };
      L.addEventListener("load", fix, true);
      L.addEventListener("loadedmetadata", fix, true);
      setTimeout(() => { L.removeEventListener("load", fix, true); L.removeEventListener("loadedmetadata", fix, true); }, 4000);
    }
  }
  // 두 번 톡: 내 하트 다섯 개
  function igLike(post) {
    const me = Store.me();
    if (!post || !me) return;
    const key = "h:" + post.dataset.id;
    if (heartVal(key, me) < 5) silently(() => Store.setPair(key, me, 5));
    const row = post.querySelector(`.hearts[data-who="${me}"]`);
    if (row) paintHearts(row, 5);
    const pop = post.querySelector(".ig-pop");
    if (pop) { pop.classList.remove("on"); void pop.offsetWidth; pop.classList.add("on"); burstAt(pop, 8, "heart"); }
  }
  let igTap = null;
  function igMediaTap(target, open) {
    const now = Date.now();
    if (igTap && igTap.el === target && now - igTap.t < 320) { clearTimeout(igTap.tm); igTap = null; igLike(target.closest(".ig")); return; }
    if (igTap) clearTimeout(igTap.tm);
    igTap = { el: target, t: now, tm: setTimeout(() => { igTap = null; if (open) open(); }, 320) };
  }
  // 피드와 넘겨 보기 화면에서 같이 쓰는 누르기
  function igClick(ev) {
    const t = ev.target;
    const tile = t.closest("[data-open]");
    if (tile) { openIgView(tile.dataset.open); return true; }
    const post = t.closest(".ig");
    if (!post) return false;
    if (t.closest("[data-edit]")) { const entry = Store.get("entries", post.dataset.id); if (entry) openRecord(entry); return true; }
    const tag = t.closest(".tag");
    if (tag) {
      if (!$("igView").hidden) closeModal($("igView"));
      setFilter({ cat: "all", q: tag.dataset.tag });
      toast(`#${tag.dataset.tag} 기록만 보는 중`);
      return true;
    }
    if (t.closest("[data-more]")) { const m = post.querySelector(".ig-memo"); if (m) m.classList.remove("clamp"); t.closest("[data-more]").remove(); return true; }
    if (t.closest(".ig-text")) { igMediaTap(t.closest(".ig-text"), null); return true; }
    return false;
  }
  // 카드 속 내용은 펼칠 때 만들어요. (기록이 많아도 목록이 가볍게 떠요)
  function entryDetail(e) {
    const cat = CATS[e.category] ? e.category : "etc";
    return `<div class="card-detail">
          <p class="card-meta">${esc(CATS[cat])} · ${esc(fmtDate(e.date))}</p>
          ${e.place ? `<a class="card-place" href="${esc(mapUrl(e))}" target="_blank" rel="noopener">${PIXEL.icon("pin", 2)}<span class="place-name">${esc(e.place)}</span><span class="map-go">지도</span></a>` : ""}
          <div class="hearts-box">${heartsBlock("h:" + e.id)}</div>
          ${galleryHtml(e.photos, e.title)}
          ${e.memo ? `<p class="card-memo">${esc(e.memo)}</p>` : ""}
          ${(e.tags || []).length ? `<div class="tags">${e.tags.map((t) => `<button class="tag" data-tag="${esc(t)}">#${esc(t)}</button>`).join("")}</div>` : ""}
          ${feedbackHtml(e.id, e.photos)}
          <div class="card-actions"><button class="btn small" data-edit>수정</button></div>
        </div>`;
  }
  function renderLog() {
    talePing();
    try { localStorage.setItem("hsd.lseen", String(Date.now())); } catch (e2) { /* 그냥 둬요 */ }
    renderDiaryDot();
    // 댓글을 쓰는 중이면 목록을 통째로 다시 그리지 않고, 반응과 댓글만 새로 고쳐요 (쓰던 글이 지워지지 않게)
    const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest("#timeline .cmt-form");
    if (typing && document.activeElement.value) { refreshFb(""); return; }
    $("logTabs").innerHTML = catTabs(Object.keys(CATS), state.cat, "data-cat");
    const parts = [];
    if (state.q.trim()) parts.push(`"${state.q.trim()}"`);
    $("activeFilterText").textContent = parts.join(" · ");
    $("activeFilter").hidden = parts.length === 0;
    const list = logList();
    $("logModes").querySelectorAll("[data-lmode]").forEach((btn) => { const on = btn.dataset.lmode === state.lmode; btn.classList.toggle("on", on); btn.setAttribute("aria-selected", String(on)); });
    $("empty").textContent = state.lmode === "video" ? "아직 동영상이 있는 기록이 없어요" : "아직 기록이 없어요";
    $("empty").hidden = list.length > 0;
    const tl = $("timeline");
    tl.className = "timeline lm-" + state.lmode;
    const html = state.lmode === "feed" ? list.map(igPostHtml).join("") : `<div class="ig-grid">${list.map(tileHtml).join("")}</div>`;
    if (tl.dataset.mode !== state.lmode) { tl.innerHTML = html; tl.dataset.mode = state.lmode; }
    else if (window.MORPH) MORPH(tl, html); else tl.innerHTML = html;
    tl.querySelectorAll(".gallery-track").forEach(fitGallery);
    watchSeen(tl);
    renderIgView();
  }

  // 기록, 할 거 카드를 펼치고 접어요. (한 번에 하나만)
  function setOpenCard(id) {
    const prev = document.querySelector(".card.open");
    if (prev && prev.dataset.id !== id) {
      prev.classList.remove("open");
      setOpen(prev.querySelector(".card-body"), false);
      prev.querySelector(".card-head").setAttribute("aria-expanded", "false");
    }
    state.openCard = id;
    if (!id) return;
    const card = [...document.querySelectorAll(".view.is-active .card")].find((c) => c.dataset.id === id);
    if (!card) return;
    const inner = card.querySelector(".fold-in");
    if (!inner.firstElementChild) {
      const isPlan = card.classList.contains("plan");
      const rec = Store.get(isPlan ? "plans" : "entries", id);
      if (rec) inner.innerHTML = isPlan ? planDetail(rec) : entryDetail(rec);
      void inner.offsetHeight; // 내용을 넣은 다음 프레임부터 펼쳐지게 해요.
    }
    card.classList.add("open");
    markSeen(id);
    setOpen(card.querySelector(".card-body"), true);
    card.querySelector(".card-head").setAttribute("aria-expanded", "true");
  }

  // ---------- 주말에 할 거 ----------
  function planHtml(p, i) {
    const cat = CATS[p.category] ? p.category : "etc";
    const open = state.openCard === p.id;
    return `
      <article class="card plan cat-${cat}${p.done ? " done" : ""}${open ? " open" : ""}" data-id="${esc(p.id)}" style="--i:${Math.min(i || 0, 8)}">
        <div class="plan-row">
          <button class="check${p.done ? " on" : ""}" data-check aria-label="${p.done ? "다시 하기" : "해냈어요"}">${PIXEL.icon("tick", 2)}</button>
          <button class="card-head" aria-expanded="${open}">
            <span class="cat-ico ${cat}">${PIXEL.icon(cat, 2)}</span>
            <span class="card-title">${esc(p.title)}</span>${nbHtml(p.id, "plans")}
            <span class="mini-heart">${miniHeartHtml(p.id)}</span>
            ${commentsOf(p.id).length ? `<span class="plan-cmt" aria-label="댓글 ${commentsOf(p.id).length}개">💬${commentsOf(p.id).length}</span>` : ""}
            <span class="chev">${PIXEL.icon("down", 2)}</span>
          </button>
        </div>
        <div class="card-body fold${open ? " is-open" : ""}"><div class="fold-in">${open ? planDetail(p) : ""}</div></div>
      </article>`;
  }
  function planDetail(p) {
    const cat = CATS[p.category] ? p.category : "etc";
    return `<div class="card-detail">
          <p class="card-meta">${esc(CATS[cat])}</p>
          ${p.place ? `<a class="card-place" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">${PIXEL.icon("pin", 2)}<span class="place-name">${esc(p.place)}</span><span class="map-go">지도</span></a>` : ""}
          <div class="hearts-box">${heartsBlock("h:" + p.id)}</div>
          ${feedbackHtml(p.id)}
          <div class="card-actions"><button class="btn small" data-plan-edit>고치기</button><button class="btn small primary" data-plan-log>기록으로</button></div>
        </div>`;
  }
  function renderPlans() {
    talePing();
    try { localStorage.setItem("hsd.pseen", String(Date.now())); } catch (e2) { /* 그냥 둬요 */ }
    renderDiaryDot();
    // 댓글을 쓰는 중이면 목록을 다시 그리지 않고 댓글만 새로 고쳐요 (쓰던 글이 지워지지 않게)
    const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest("#planList .cmt-form");
    if (typing && document.activeElement.value) { refreshFb(""); return; }
    $("planTabs").innerHTML = catTabs(PLAN_CATS, state.planCat, "data-plan-cat");
    const list = Store.list("plans")
      .filter((p) => state.planCat === "all" || p.category === state.planCat)
      .sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (b.t || 0) - (a.t || 0));
    $("planList").innerHTML = list.map(planHtml).join("");
    $("planEmpty").hidden = list.length > 0;
  }

  // ---------- 일기장 ----------
  function sortedPosts() {
    return Store.list("diary").sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.t || 0) - (a.t || 0));
  }
  // 일기마다 반응(가진 기분 얼굴 하나)과 댓글을 남겨요. 사람마다 따로 저장돼서 둘이 동시에 남겨도 안 겹쳐요.
  let reactOpen = "";
  // 반응: 한 사람이 이모지를 여러 개 남길 수 있어요. 예전 반응(기분 얼굴 번호)도 그대로 보여요.
  const EMOJI = ["❤️", "🥰", "😍", "😘", "🥹", "😂", "🤣", "😊", "😆", "😮", "😢", "😭", "🥺", "😡", "👍", "👏", "🙌", "🔥", "✨", "🎉", "💯", "🤤", "😋", "🍀", "💕", "💋", "🫶", "🤗", "😴", "🤔"];
  const REACT_MAX = 12;
  function reactsOf(id, w) {
    const v = Store.pair("dr:" + id, w);
    if (Array.isArray(v)) return v.filter((x) => (typeof x === "string" && x) || (typeof x === "number" && x > 0));
    return Number(v) > 0 ? [Number(v)] : [];
  }
  function reactItem(x) { return typeof x === "number" ? (window.Moods ? Moods.html(x, false) : "") : `<span class="emo">${esc(x)}</span>`; }
  const ICON_REACT = '<svg viewBox="0 0 12 12" width="20" height="20" shape-rendering="crispEdges" fill="currentColor"><path d="M2 0h5v1H2zM1 1h1v1H1zM7 1h1v1H7zM0 2h1v5H0zM8 2h1v1H8zM2 3h1v2H2zM5 3h1v2H5zM1 7h1v1H1zM2 8h4v1H2zM6 7h1v1H6zM2 6h1v1H2zM5 6h1v1H5zM3 7h2v1H3zM9 6h1v2h2v1h-2v2H9V9H7V8h2z"/></svg>';
  const ICON_SAVE = '<svg viewBox="0 0 12 12" width="20" height="20" shape-rendering="crispEdges" fill="currentColor"><path d="M5 0h2v6h2v1H8v1H7v1H5V8H4V7H3V6h2zM0 9h2v1h8V9h2v3H0z"/></svg>';
  function commentsOf(id) {
    const out = [];
    ["him", "her"].forEach((w) => { const v = Store.pair("dc:" + id, w); if (Array.isArray(v)) v.forEach((c) => { if (c && !c.d) out.push({ w, i: c.i, t: c.t, x: c.x }); }); });
    return out.sort((a, b) => a.t - b.t);
  }
  function stamp(t) { const d = new Date(t), p2 = (n) => String(n).padStart(2, "0"); return `${d.getMonth() + 1}.${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; }
  // 반응과 댓글 칸 (일기와 기록이 같이 써요). 위쪽(fb-view)만 다시 그려서, 쓰던 댓글은 지워지지 않아요.
  function fbView(id, ph) {
    const me = Store.me();
    const mine = me ? reactsOf(id, me) : [];
    const chips = ["him", "her"].map((w) => reactsOf(id, w).map((x) => `<span class="pr ${w}">${reactItem(x)}</span>`).join("")).join("");
    const own = window.Deco ? Deco.ownedMoods() : [];
    const pick = reactOpen === id
      ? `<div class="react-pick">${EMOJI.map((e) => `<button type="button" class="react-btn${mine.includes(e) ? " active" : ""}" data-react="${esc(e)}" aria-label="${esc(e)}"><span class="emo">${esc(e)}</span></button>`).join("")}` +
        (own.length ? `<i class="react-sep"></i>` + own.slice().reverse().map((n) => `<button type="button" class="react-btn${mine.includes(n) ? " active" : ""}" data-react-m="${n}" aria-label="${esc(Moods.name(n))}">${Moods.html(n, false)}</button>`).join("") : "") + `</div>`
      : "";
    const cs = commentsOf(id);
    const btns = (me ? `<button type="button" class="fb-ico${reactOpen === id ? " on" : ""}" data-react-open aria-label="반응">${ICON_REACT}</button>` : "") +
      ((ph || []).length ? `<button type="button" class="fb-ico" data-fsave aria-label="원본 저장">${ICON_SAVE}</button>` : "");
    return `<div class="post-react"><div class="pr-list">${chips}</div>${btns}</div>${pick}` +
      (cs.length ? `<div class="post-cmts">${cs.map((c) => `<div class="cmt ${c.w}"><b>${esc(WHO[c.w])}</b><p>${esc(c.x)}</p><small>${stamp(c.t)}</small>${c.w === me ? `<button type="button" class="cmt-del" data-cdel="${esc(c.i)}" aria-label="댓글 지우기">×</button>` : ""}</div>`).join("")}</div>` : "");
  }
  function feedbackHtml(id, ph) {
    ph = (ph || []).filter(Boolean);
    return `<div class="fb" data-fb="${esc(id)}"${ph.length ? ` data-ph="${esc(JSON.stringify(ph))}"` : ""}><div class="fb-view">${fbView(id, ph)}</div>${Store.me() ? `<form class="cmt-form" data-cform><input type="text" maxlength="200" placeholder="댓글 쓰기" autocomplete="off" aria-label="댓글"><button class="btn small" type="submit">남기기</button></form>` : ""}</div>`;
  }
  const phOf = (el) => { try { return JSON.parse(el.dataset.ph || "[]"); } catch (e) { return []; } };
  function refreshFb(id) {
    document.querySelectorAll(".fb").forEach((el) => { if (el.dataset.fb === id || !id) { const v = el.querySelector(".fb-view"); if (v) v.innerHTML = fbView(el.dataset.fb, phOf(el)); } });
  }
  function postHtml(p, i) {
    const who = p.author === "her" ? "her" : "him";
    const long = (p.text || "").length > 120 || (p.text || "").split("\n").length > 4;
    return `
      <article class="post box" data-id="${esc(p.id)}" style="--i:${Math.min(i || 0, 8)}">
        <header class="post-head">
          <span class="who ${who}">${esc(WHO[who])}</span>
          <span class="post-date">${esc(fmtDate(p.date))}</span>${nbHtml(p.id, "diary")}
          <button class="link" data-post-edit>수정</button>
        </header>
        ${galleryHtml(p.photos, "일기 사진")}
        ${p.text ? `<p class="post-text${long ? " clamp" : ""}">${esc(p.text)}</p>${long ? '<button class="link more" data-more>더 보기</button>' : ""}` : ""}
        ${feedbackHtml(p.id, p.photos)}
      </article>`;
  }
  // ---------- 안 본 것 표시 ----------
  // 사람마다 "어디까지 봤는지"를 적어 둬요 (서버에도 저장돼서 폰을 바꿔도 그대로).
  // 상대가 새로 쓰거나 고치거나, 댓글·반응·하트를 남기면 내가 그 게시물을 볼 때까지 뱃지가 붙어요.
  function seenMap() {
    const me = Store.me();
    if (!me) return null;
    let v = Store.pair("seen", me);
    if (!v || typeof v !== "object" || !v.m) {
      // 처음엔 예전에 그 화면을 마지막으로 연 때까지는 본 걸로 쳐요
      let b = Date.now();
      try { const ls = ["hsd.lseen", "hsd.dseen", "hsd.pseen"].map((k) => Number(localStorage.getItem(k)) || 0).filter(Boolean); if (ls.length) b = Math.min.apply(null, ls); } catch (e) { /* 지금부터 */ }
      v = { b, m: {} };
      Store.setPairFast("seen", me, v);
    }
    return v;
  }
  const NB_TEXT = { new: "새 글", cmt: "댓글", react: "반응", edit: "수정", heart: "하트" };
  // 그 게시물에서 내가 아직 못 본 상대의 것 → { k: 종류, n: 새 댓글 수 } 또는 null
  function newsOf(id, col) {
    const me = Store.me(), sv = seenMap();
    if (!me || !sv) return null;
    const o = partnerOf(me);
    const r = Store.get(col, id);
    if (!r || r.del) return null;
    const mark = sv.m[id] || 0;
    let seen = Math.max(sv.b, mark);
    // 내가 손댄 것도 본 걸로 쳐요
    if (r.u === me) seen = Math.max(seen, r.t || 0);
    const myC = Store.pair("dc:" + id, me);
    if (Array.isArray(myC)) myC.forEach((c) => { if (c && c.t > seen) seen = c.t; });
    if (Store.pair("dr:" + id, me)) seen = Math.max(seen, Store.pairTime("dr:" + id, me));
    if (Store.pair("h:" + id, me)) seen = Math.max(seen, Store.pairTime("h:" + id, me));
    const ks = {};
    let n = 0;
    if (r.u === o && (r.t || 0) > seen) ks[!mark && r.by === o && (r.c || 0) > sv.b ? "new" : "edit"] = 1;
    const oc = Store.pair("dc:" + id, o);
    if (Array.isArray(oc)) oc.forEach((c) => { if (c && !c.d && c.t > seen) n++; });
    if (n) ks.cmt = 1;
    if (Store.pair("dr:" + id, o) && Store.pairTime("dr:" + id, o) > seen) ks.react = 1;
    if (Store.pair("h:" + id, o) && Store.pairTime("h:" + id, o) > seen) ks.heart = 1;
    const k = ["new", "cmt", "react", "edit", "heart"].find((x) => ks[x]);
    return k ? { k, n } : null;
  }
  function nbHtml(id, col) {
    const x = newsOf(id, col);
    return x ? `<i class="nb nb-${x.k}">${x.k === "cmt" && x.n > 1 ? `댓글 ${x.n}` : NB_TEXT[x.k]}</i>` : "";
  }
  function markSeen(id) {
    const sv = seenMap();
    if (!sv || !id) return;
    const had = document.querySelector(`[data-id="${CSS.escape(id)}"] .nb`);
    sv.m[id] = Date.now();
    Store.setPairFast("seen", Store.me(), sv);
    if (had) {
      document.querySelectorAll(`[data-id="${CSS.escape(id)}"] .nb`).forEach((el) => { el.classList.add("nb-out"); setTimeout(() => el.remove(), 260); });
      renderDiaryDot();
    }
  }
  // 게시물이 화면에 절반 넘게 0.7초 동안 보이면 본 걸로
  const seenTimers = new Map();
  const seenIo = window.IntersectionObserver ? new IntersectionObserver((list) => {
    list.forEach((e) => {
      const el = e.target, id = el.dataset.id;
      if (!el.isConnected) { seenIo.unobserve(el); return; }
      const vis = e.isIntersecting && e.intersectionRect.height >= Math.min(e.boundingClientRect.height * 0.5, innerHeight * 0.4);
      if (vis && !seenTimers.has(el)) {
        seenTimers.set(el, setTimeout(() => { seenTimers.delete(el); if (el.isConnected && document.visibilityState === "visible" && el.querySelector(".nb")) markSeen(id); }, 700));
      } else if (!vis && seenTimers.has(el)) { clearTimeout(seenTimers.get(el)); seenTimers.delete(el); }
    });
  }, { threshold: [0, 0.2, 0.4, 0.5, 0.6, 0.8, 1] }) : null;
  function watchSeen(box) {
    if (!seenIo || !box) return;
    box.querySelectorAll(".ig[data-id], .post[data-id]").forEach((el) => { if (!el.__sw) { el.__sw = 1; seenIo.observe(el); } });
  }
  function newsCount(col) {
    if (!Store.me()) return 0;
    return Store.list(col).filter((r) => newsOf(r.id, col)).length;
  }
  let fbTold = 0;
  function renderDiaryDot() {
    const n = { diary: newsCount("diary"), log: newsCount("entries"), plans: newsCount("plans") };
    [["diary", n.diary], ["log", n.log], ["plans", n.plans]].forEach(([v, c]) => {
      const b = document.querySelector(`.nav-btn[data-go="${v}"]`);
      if (b) { b.classList.toggle("dot", c > 0); b.dataset.n = c > 9 ? "9+" : String(c); }
    });
    fbTold = n.diary + n.log + n.plans; // 알림 글은 js/notify.js 가 띄워요
  }
  function batchimOf(w) { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; }
  function renderDiary() {
    talePing();
    const list = sortedPosts();
    const html = list.map(postHtml).join("");
    if (window.MORPH) MORPH($("postList"), html); else $("postList").innerHTML = html;
    $("postList").querySelectorAll(".gallery-track").forEach(fitGallery);
    watchSeen($("postList"));
    $("postEmpty").hidden = list.length > 0;
    // 일기장을 보고 있으면 상대가 남긴 것은 본 걸로
    try { localStorage.setItem("hsd.dseen", String(Date.now())); } catch (e) { /* 그냥 둬요 */ }
    renderDiaryDot();
  }

  function renderView() {
    if (state.view === "home") renderHome();
    else if (state.view === "log") renderLog();
    else if (state.view === "plans") renderPlans();
    else if (state.view === "diary") renderDiary();
    else if (state.view === "map" && window.MapView) MapView.render();
  }

  // ---------- 입력창 공통 ----------
  function openModal(el) {
    el.classList.remove("closing");
    el.hidden = false;
    document.body.classList.add("no-scroll");
    Nav.sync();
  }
  function closeModal(el) {
    if (!el || el.hidden || el.classList.contains("closing")) return;
    el.classList.add("closing");
    Nav.sync();
    setTimeout(() => {
      el.hidden = true;
      el.classList.remove("closing");
      if (!document.querySelector(".modal:not([hidden])") && $("lightbox").hidden) document.body.classList.remove("no-scroll");
    }, 160);
  }
  function openModalEl() {
    return document.querySelector(".modal:not([hidden]):not(.closing)");
  }
  function fillCatSelect(sel, cats) {
    sel.innerHTML = cats.map((c) => `<option value="${c}">${CATS[c]}</option>`).join("");
  }
  function todayInput() {
    return todayKey();
  }

  // 기록
  function openRecord(entry, prefill) {
    $("form").reset();
    fillCatSelect($("fCat"), Object.keys(CATS));
    const src = entry || prefill || {};
    $("modalTitle").textContent = entry ? "기록 수정" : "새 기록";
    $("fId").value = entry ? entry.id : "";
    $("fPlanId").value = prefill && prefill.planId ? prefill.planId : "";
    $("fDate").value = src.date || todayInput();
    $("fCat").value = CATS[src.category] ? src.category : state.cat !== "all" ? state.cat : "date";
    $("fTitle").value = src.title || "";
    $("fPlace").value = src.place || "";
    $("fMap").value = src.map || "";
    $("fMemo").value = src.memo || "";
    $("fTags").value = (src.tags || []).join(", ");
    const heartKey = entry ? "h:" + entry.id : prefill && prefill.planId ? "h:" + prefill.planId : null;
    draftHearts.him = heartKey ? heartVal(heartKey, "him") : 0;
    draftHearts.her = heartKey ? heartVal(heartKey, "her") : 0;
    renderDraftHearts();
    setPicker($("fPhotos"), src.photos);
    $("btnDelete").hidden = !entry;
    openModal($("modal"));
    if (!entry) $("fTitle").focus();
  }
  function saveRecord() {
    const id = $("fId").value;
    const planId = $("fPlanId").value;
    const old = id ? Store.get("entries", id) : null;
    const rec = silently(() => Store.put("entries", Object.assign({}, old || {}, {
      id: id || undefined,
      date: $("fDate").value,
      category: $("fCat").value,
      title: $("fTitle").value.trim(),
      place: $("fPlace").value.trim(),
      map: $("fMap").value.trim(),
      memo: $("fMemo").value.trim(),
      tags: $("fTags").value.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean),
      photos: picker ? picker.photos.slice() : [],
    })));
    silently(() => {
      ["him", "her"].forEach((w) => {
        if (heartVal("h:" + rec.id, w) !== draftHearts[w]) Store.setPair("h:" + rec.id, w, draftHearts[w]);
      });
      if (planId) Store.remove("plans", planId);
    });
    closeModal($("modal"));
    state.openCard = rec.id;
    if (state.view !== "log") go("log");
    else renderLog();
    const tile = document.querySelector(`#timeline [data-id="${CSS.escape(rec.id)}"]`);
    if (tile && $("igView").hidden) { tile.scrollIntoView({ block: "nearest" }); burstAt(tile, 8); }
    toast(id ? "고쳤어요" : "기록을 남겼어요");
    renderScenePlant();
  }

  // 할 거
  function openPlan(p) {
    fillCatSelect($("pCat"), PLAN_CATS);
    $("pId").value = p.id;
    $("pCat").value = PLAN_CATS.includes(p.category) ? p.category : "etc";
    $("pTitle").value = p.title || "";
    $("pPlace").value = p.place || "";
    $("pMap").value = p.map || "";
    openModal($("planModal"));
  }

  // 일기
  let postWho = "him";
  function setPostWho(w) {
    postWho = w;
    $("dWho").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.who === w));
  }
  function openPost(post) {
    $("postForm").reset();
    $("postModalTitle").textContent = post ? "일기 고치기" : "일기 쓰기";
    $("dId").value = post ? post.id : "";
    $("dDate").value = post ? post.date : todayInput();
    $("dText").value = post ? post.text || "" : "";
    setPostWho(post ? (post.author === "her" ? "her" : "him") : Store.me() || "him");
    setPicker($("dPhotos"), post ? post.photos : []);
    $("btnPostDelete").hidden = !post;
    openModal($("postModal"));
    if (!post) $("dText").focus();
  }

  // ---------- 처음 한 번: 누구 폰인지 ----------
  let helloPick = "";
  function helloStep(id) { ["helloWho", "helloSure"].forEach((k) => { $(k).hidden = k !== id; }); }
  function openHello(step) {
    $("helloHimName").textContent = WHO.him; $("helloHerName").textContent = WHO.her;
    if (window.FSprites) { $("helloHim").src = FSprites.charImg("him", "down", 0, "wave1", "happy"); $("helloHer").src = FSprites.charImg("her", "down", 0, "wave1", "happy"); }
    helloStep(step);
    openModal($("hello"));
  }
  function startHello() {
    if (!Store.me()) openHello("helloWho");
  }

  // ---------- 누르기 ----------
  function bind() {
    // 바깥을 누르면 펼쳐진 것들이 닫혀요. (다른 처리보다 먼저 돌아요)
    document.addEventListener("click", (ev) => {
      const t = ev.target;
      if (!t.closest) return;
      if (t.closest(".modal") || t.closest(".toast") || t.closest(".lightbox") || t.closest(".nav")) return;
      if (t.closest(".game")) return;
      if (!t.closest(".couple") && !t.closest(".sc-plant")) hideBubble();
      if (state.openPanel && !t.closest("#menu") && !t.closest("#panels")) setPanel(null);
      if (state.openCard && !t.closest(".card")) setOpenCard(null);
    }, true);

    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      if (Nav.layers() > 0) { Nav.back(); return; }
      hideBubble();
      setOpenCard(null);
    });

    // 사진 넘길 때 몇 번째인지 표시 (scroll 은 위로 전달되지 않아서 잡아채요)
    document.addEventListener("scroll", (ev) => {
      const t = ev.target;
      if (!t.classList || !t.classList.contains("gallery-track")) return;
      if (t.id === "lightboxTrack") {
        const i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
        $("lightboxCount").textContent = `${Math.min(t.children.length, i + 1)}/${t.children.length}`;
        Array.from(t.children).forEach((c, k) => { if (c.tagName === "VIDEO" && k !== i && !c.paused) c.pause(); });
      } else {
        onGalleryScroll(t);
      }
    }, { capture: true, passive: true });

    // 어디서나 통하는 누르기: 하트, 사진, 닫기, 화면 넘기기, 누구 폰인지
    document.addEventListener("click", (ev) => {
      const t = ev.target;
      if (!t.closest) return;
      const heart = t.closest(".heart");
      if (heart) { onHeartTap(heart); return; }
      const img = t.closest(".gallery-track img");
      if (img && !t.closest(".lightbox")) {
        const box = img.closest(".gallery");
        const open = () => { try { openLightbox(JSON.parse(box.dataset.photos), Number(img.dataset.i) || 0); } catch (e) { /* 사진 목록이 깨졌으면 그냥 둬요 */ } };
        if (img.closest(".ig-media")) igMediaTap(img, open); else open();
        return;
      }
      const close = t.closest("[data-close]");
      if (close) { closeModal(close.closest(".modal")); return; }
      if (t.classList.contains("modal") && t.id !== "hello") { closeModal(t); return; }
      const goBtn = t.closest("[data-go]");
      if (goBtn) { go(goBtn.dataset.go); return; }
      const me = t.closest("[data-me]");
      if (me && Store.me()) return;
      if (me) {
        silently(() => Store.setMe(me.dataset.me));
        toast(`${WHO[me.dataset.me]} 폰으로 기억할게요`);
        renderHome();
        if (state.openPanel) setPanel(state.openPanel);
        return;
      }
      const add = t.closest("[data-add]");
      if (add) { $("filePick").click(); return; }
      const rm = t.closest("[data-rm]");
      if (rm && picker) {
        picker.photos.splice(Number(rm.dataset.rm), 1);
        renderPicker();
      }
    });
    let vRaf = 0;
    window.addEventListener("hsd-video", () => {
      cancelAnimationFrame(vRaf);
      vRaf = requestAnimationFrame(() => { if (picker && picker.el.isConnected && picker.photos.some((n) => Store.isVideo(n))) renderPicker(); });
    });
    $("filePick").addEventListener("change", (ev) => {
      const files = ev.target.files;
      onFiles(files).then(() => { ev.target.value = ""; });
    });
    $("lightboxClose").addEventListener("click", closeLightbox);
    $("lightboxSave").addEventListener("click", () => saveOriginal(currentOf($("lightboxTrack"), lbPhotos)));
    $("saveBarGo").addEventListener("click", () => {
      const f = shareFiles; shareFiles = null; $("saveBar").hidden = true;
      if (f && navigator.share) navigator.share({ files: f }).catch(() => {});
    });
    $("dlModal").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-dl]");
      if (!b) return;
      const mode = b.dataset.dl, names = dlNames.slice(), cur = dlCur;
      closeModal($("dlModal"));
      if (mode === "one") saveOriginal(cur); else saveMany(names, mode);
    });
    $("saveBarNo").addEventListener("click", () => { shareFiles = null; $("saveBar").hidden = true; });
    $("lightbox").addEventListener("click", (ev) => {
      if (ev.target === $("lightbox")) closeLightbox();
    });

    bindScene();

    [["banner", "t"], ["banA", "a"], ["banB", "b"], ["banS", "s"]].forEach(([id, part]) => $(id).addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (window.Deco && Deco.justDragged()) return;
      play($(id), "boing");
      if (window.Deco) Deco.open("ban", part);
    }));
    $("backBtn").addEventListener("click", () => Nav.back());

    $("panels").addEventListener("click", (ev) => {
      const t = ev.target;
      hideMoodPop();
      const why = t.closest("[data-mood-why]");
      if (why) { showMoodPop(why, window.Deco ? Deco.whyLocked("mood", Number(why.dataset.moodWhy)) : ""); return; }
      const mood = t.closest("[data-mood]");
      if (mood) {
        const me = Store.me();
        const n = Number(mood.dataset.mood);
        silently(() => Store.setPair("m:" + todayKey(), me, n));
        renderMood();
        renderMoodTags();
        renderSceneBits();
        const face = document.querySelector(`.mood-btn[data-mood="${n}"]`);
        if (face) { play(face, "boing"); burstAt(face, 6); }
        if (window.CharAnim && CharAnim.mood) CharAnim.mood(me); // 고르자마자 그 표정을 한 번 지어요
        return;
      }
      if (t.closest("[data-quest-edit]")) { questEditing = true; renderQuest(); $("questInput").focus(); return; }
    });
    $("panels").addEventListener("submit", (ev) => {
      if (ev.target.id !== "questForm") return;
      ev.preventDefault();
      const text = $("questInput").value.trim();
      if (!text) return;
      questEditing = false;
      silently(() => Store.setPair("q:" + todayKey(), Store.me(), text));
      if (window.Notes) Notes.renderMail(); else renderQuest();
      renderSceneBits();
      renderScenePlant();
      burstAt($("questText"), 8);
      toast("답했어요");
    });

    // 기록
    $("logTabs").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-cat]");
      if (b) setFilter({ cat: b.dataset.cat });
    });
    $("btnSearch").addEventListener("click", () => {
      const open = !isOpen($("searchFold"));
      setOpen($("searchFold"), open);
      $("btnSearch").setAttribute("aria-expanded", String(open));
      $("btnSearch").classList.toggle("primary", open);
      if (open) $("search").focus();
    });
    $("search").addEventListener("input", (ev) => setFilter({ q: ev.target.value }));
    $("sort").addEventListener("change", (ev) => setFilter({ sort: ev.target.value }));
    $("btnClearFilter").addEventListener("click", () => setFilter({ q: "" }));
    document.querySelectorAll("[data-trash]").forEach((b) => b.addEventListener("click", openTrash));
    document.querySelectorAll("[data-orig]").forEach((b) => b.addEventListener("click", openOrig));
    $("origBody").addEventListener("click", (ev) => { if (ev.target.closest("#origPickBtn")) $("origPick").click(); });
    $("origPick").addEventListener("change", (ev) => { const fs = Array.from(ev.target.files || []); ev.target.value = ""; onOrigFiles(fs); });
    window.addEventListener("hsd-video", () => { if (!$("origModal").hidden && !origBusy) renderOrig(); });
    $("trashList").addEventListener("click", (ev) => {
      const th = ev.target.closest("[data-oi]");
      if (th) { try { openLightbox(JSON.parse(th.parentNode.dataset.photos), Number(th.dataset.oi) || 0); } catch (e) { /* 그냥 둬요 */ } return; }
      if (ev.target.closest("[data-orph-new]")) {
        const orph = orphanMedia();
        closeModal($("trashModal"));
        setTimeout(() => openRecord(null, { title: "되찾은 사진", category: "etc", photos: orph }), 200);
        return;
      }
      const b = ev.target.closest("[data-restore]");
      if (!b || !trashCache) return;
      const [kind, id] = b.dataset.restore.split("|");
      const a = trashCache.find((x) => x.kind === kind && x.id === id);
      if (!a) return;
      silently(() => Store.put(kind, Object.assign({}, a.rec, { id })));
      toast(kind === "entries" ? "기록을 되살렸어요" : "일기를 되살렸어요");
      renderTrash();
      if (state.view === "log") renderLog(); else if (state.view === "diary") renderDiary();
    });
    $("timeline").addEventListener("click", (ev) => { igClick(ev); });
    $("igViewList").addEventListener("click", (ev) => { igClick(ev); });
    $("logModes").querySelectorAll("[data-lmode]").forEach((b) => { b.innerHTML = IGI[b.dataset.lmode]; });
    $("logModes").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-lmode]");
      if (!b || b.dataset.lmode === state.lmode) return;
      state.lmode = b.dataset.lmode;
      try { localStorage.setItem("hsd.lmode", state.lmode); } catch (e) { /* 그냥 둬요 */ }
      renderLog();
    });

    // 할 거
    $("planTabs").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-plan-cat]");
      if (!b) return;
      state.planCat = b.dataset.planCat;
      renderPlans();
    });
    $("planForm").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const title = $("planTitle").value.trim();
      if (!title) { $("planTitle").focus(); return; }
      silently(() => Store.put("plans", { title, category: state.planCat === "all" ? "date" : state.planCat, place: "", map: "", done: false }));
      $("planTitle").value = "";
      renderPlans();
      const first = document.querySelector("#planList .card");
      if (first) burstAt(first.querySelector(".cat-ico"), 6);
    });
    $("planList").addEventListener("click", (ev) => {
      const card = ev.target.closest(".card");
      if (!card) return;
      const p = Store.get("plans", card.dataset.id);
      if (!p) return;
      const check = ev.target.closest("[data-check]");
      if (check) {
        const done = !p.done;
        silently(() => Store.put("plans", Object.assign({}, p, { done }, done && !p.dn ? { dn: Date.now(), dby: Store.me() } : {})));
        check.classList.toggle("on", done);
        card.classList.toggle("done", done);
        play(check, "boing");
        if (done) {
          burstAt(check, 10);
          toast("해냈어요");
        }
        talePing();
        renderScenePlant();
        return;
      }
      if (ev.target.closest("[data-plan-edit]")) { openPlan(p); return; }
      if (ev.target.closest("[data-plan-log]")) {
        openRecord(null, { planId: p.id, title: p.title, category: p.category, place: p.place, map: p.map });
        return;
      }
      if (ev.target.closest(".card-head")) setOpenCard(state.openCard === card.dataset.id ? null : card.dataset.id);
    });
    $("planEditForm").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const p = Store.get("plans", $("pId").value);
      if (!p) return;
      silently(() => Store.put("plans", Object.assign({}, p, {
        category: $("pCat").value, title: $("pTitle").value.trim(), place: $("pPlace").value.trim(), map: $("pMap").value.trim(),
      })));
      closeModal($("planModal"));
      renderPlans();
      toast("고쳤어요");
    });
    $("btnPlanDelete").addEventListener("click", () => {
      if (!confirm("이 할 거를 지울까요?")) return;
      silently(() => Store.remove("plans", $("pId").value));
      closeModal($("planModal"));
      state.openCard = null;
      renderPlans();
      toast("지웠어요");
    });

    // 일기
    $("postList").addEventListener("click", (ev) => {
      const post = ev.target.closest(".post");
      if (!post) return;
      if (ev.target.closest("[data-post-edit]")) {
        const p = Store.get("diary", post.dataset.id);
        if (p) openPost(p);
        return;
      }
      const more = ev.target.closest("[data-more]");
      if (more) {
        const text = post.querySelector(".post-text");
        const clamp = text.classList.toggle("clamp");
        more.textContent = clamp ? "더 보기" : "접기";
        return;
      }
    });
    // 반응과 댓글 (일기와 기록 어디서든)
    document.addEventListener("click", (ev) => {
      const fb = ev.target.closest(".fb");
      if (!fb) return;
      const me = Store.me(), id = fb.dataset.fb;
      if (!me) return;
      if (ev.target.closest("[data-react-open]")) { reactOpen = reactOpen === id ? "" : id; refreshFb(""); return; }
      const sv = ev.target.closest("[data-fsave]");
      if (sv) {
        const ph = phOf(fb);
        const host = fb.closest("article, .card-detail, .post") || fb.parentNode;
        const tr = host && host.querySelector(".gallery-track");
        openSave(ph, tr ? currentOf(tr, ph) : ph[0]);
        return;
      }
      const rb = ev.target.closest("[data-react], [data-react-m]");
      if (rb) {
        const x = rb.dataset.react != null ? rb.dataset.react : Number(rb.dataset.reactM);
        const cur = reactsOf(id, me);
        const had = cur.includes(x);
        let next = had ? cur.filter((y) => y !== x) : cur.concat([x]);
        if (next.length > REACT_MAX) next = next.slice(next.length - REACT_MAX);
        silently(() => Store.setPair("dr:" + id, me, next.length ? next : 0));
        refreshFb(id);
        if (!had) { const els = fb.querySelectorAll(`.pr.${me}`); const el = els[els.length - 1]; if (el) { play(el, "boing"); burstAt(el, 6, "heart"); } }
        return;
      }
      const del = ev.target.closest("[data-cdel]");
      if (del) {
        const cur = (Store.pair("dc:" + id, me) || []).map((c) => (c.i === del.dataset.cdel ? { i: c.i, t: c.t, d: 1 } : c));
        silently(() => Store.setPair("dc:" + id, me, cur));
        refreshFb(id);
      }
    });
    document.addEventListener("submit", (ev) => {
      const f = ev.target.closest("[data-cform]");
      if (!f) return;
      ev.preventDefault();
      const fb = f.closest(".fb"), me = Store.me(), inp = f.querySelector("input");
      const text = inp.value.trim().slice(0, 200);
      if (!fb || !me || !text) { inp.focus(); return; }
      const cur = (Store.pair("dc:" + fb.dataset.fb, me) || []).slice();
      cur.push({ i: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: Date.now(), x: text });
      inp.value = "";
      silently(() => Store.setPair("dc:" + fb.dataset.fb, me, cur));
      refreshFb(fb.dataset.fb);
    });
    $("dWho").addEventListener("click", (ev) => {
      const c = ev.target.closest("[data-who]");
      if (c) setPostWho(c.dataset.who);
    });
    $("postForm").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const id = $("dId").value;
      const photos = picker ? picker.photos.slice() : [];
      const text = $("dText").value.trim();
      if (!text && !photos.length) { toast("내용이나 사진을 넣어 줘요"); return; }
      const old = id ? Store.get("diary", id) : null;
      silently(() => Store.put("diary", Object.assign({}, old || {}, { id: id || undefined, date: $("dDate").value, author: postWho, text, photos })));
      closeModal($("postModal"));
      renderDiary();
      const first = document.querySelector("#postList .post");
      if (first && !id) burstAt(first.querySelector(".who"), 8, "heart");
      toast(id ? "고쳤어요" : "일기를 썼어요");
      renderScenePlant();
    });
    $("btnPostDelete").addEventListener("click", () => {
      if (!confirm("이 일기를 지울까요?")) return;
      silently(() => Store.remove("diary", $("dId").value));
      closeModal($("postModal"));
      renderDiary();
      toast("지웠어요");
    });

    // 추가 버튼
    $("btnAdd").addEventListener("click", () => {
      play($("btnAdd"), "boing");
      if (state.view === "diary") openPost(null);
      else openRecord(null);
    });

    // 기록 입력창
    function bindFind(btnId, placeId) {
      $(btnId).addEventListener("click", (ev) => {
        const place = $(placeId).value.trim();
        if (!place) {
          ev.preventDefault();
          toast("장소를 먼저 적어 주세요");
          $(placeId).focus();
          return;
        }
        $(btnId).href = naverSearchUrl(place);
      });
    }
    bindFind("btnFindMap", "fPlace");
    bindFind("btnFindPlanMap", "pPlace");
    $("form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      saveRecord();
    });
    $("btnDelete").addEventListener("click", () => {
      const id = $("fId").value;
      if (!id || !confirm("이 기록을 지울까요?")) return;
      silently(() => Store.remove("entries", id));
      closeModal($("modal"));
      state.openCard = null;
      renderLog();
      toast("지웠어요");
    });

    // 처음 화면
    $("hello").addEventListener("click", (ev) => {
      const w = ev.target.closest("[data-hello]");
      if (!w) return;
      helloPick = w.dataset.hello;
      $("helloSureText").textContent = `${WHO[helloPick]} 폰으로 할까요?`;
      helloStep("helloSure");
    });
    $("helloBack").addEventListener("click", () => helloStep("helloWho"));
    $("helloYes").addEventListener("click", () => {
      if (!helloPick || Store.me()) return;
      silently(() => Store.setMe(helloPick));
      renderHome();
      closeModal($("hello"));
      toast(`안녕, ${WHO[helloPick]}!`);
      if (window.Deco) Deco.attend();
      talePing();
    });
  }

  // ---------- 홈 화면에 앱으로 설치 ----------
  // 웹 브라우저로 들어오면 매번 설치 안내를 띄워요. 설치한 앱으로 열면 안 떠요.
  function bindInstall() {
    const bar = $("installBar");
    const sheet = $("installSheet");
    const ua = navigator.userAgent || "";
    const standalone = navigator.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
    const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(ua);
    // 카카오톡, 네이버 앱 같은 앱 속 브라우저에서는 홈 화면에 추가를 못 해요.
    const inApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps/i.test(ua);
    let deferred = null;   // 크롬이 준비해 준 설치 창
    let installed = false; // 이미 깔려 있는지 (안드로이드 크롬만 알 수 있어요)

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
      // 새 버전이 올라오면 바로 바꿔요: 앱을 다시 열 때(뒤에 있다가 돌아올 때 포함) 새 버전이 있는지 보고,
      // 새 버전으로 바뀌면 쓰던 게 없을 때 화면을 새로 불러요.
      const hadCtrl = !!navigator.serviceWorker.controller;
      let swReload = false;
      const busy = () => { const a = document.activeElement; return !!(a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA") && a.value); };
      const doReload = () => { if (!swReload) return; if (busy() || document.visibilityState !== "visible") return; swReload = false; location.reload(); };
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!hadCtrl) return; swReload = true; doReload(); });
      let lastCheck = 0;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "visible") return;
        doReload();
        if (Date.now() - lastCheck < 60000) return;
        lastCheck = Date.now();
        navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
      });
      document.addEventListener("focusout", () => setTimeout(doReload, 300));
    }
    if (standalone) return;

    function step(html) {
      return `<li><span>${html}</span></li>`;
    }
    function render() {
      let lead = "홈 화면에 하트 아이콘이 생기고, 앱처럼 바로 열려요.";
      let steps = "";
      let action = ""; // 버튼 글자. 비어 있으면 버튼을 숨겨요.
      if (installed) {
        lead = "이미 깔려 있어요. 홈 화면의 하트 아이콘으로 열어 주세요.";
      } else if (ios && inApp) {
        steps = step("화면의 메뉴에서 <b>Safari로 열기</b>를 눌러요") + step(`Safari 아래쪽의 공유 버튼 ${PIXEL.icon("share", 2)} 을 눌러요`) + step("<b>홈 화면에 추가</b>를 눌러요");
      } else if (ios) {
        steps = step(`화면 아래쪽의 공유 버튼 ${PIXEL.icon("share", 2)} 을 눌러요`) + step("목록을 내려서 <b>홈 화면에 추가</b>를 눌러요") + step("오른쪽 위 <b>추가</b>를 눌러요");
      } else if (android && inApp) {
        steps = step(`오른쪽 위 메뉴 ${PIXEL.icon("dots", 2)} 를 눌러요`) + step("<b>다른 브라우저로 열기</b>로 Chrome에서 열어요") + step("거기서 다시 설치 안내를 따라 해요");
      } else if (deferred) {
        lead = "아래 설치 버튼을 누르면 바로 깔려요.";
        action = "설치";
      } else if (android) {
        steps = step(`브라우저 메뉴 ${PIXEL.icon("dots", 2)} 를 눌러요`) + step("<b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 눌러요");
      } else {
        steps = step("주소창 오른쪽의 설치 아이콘을 눌러요");
      }
      $("installLead").textContent = lead;
      $("installSteps").innerHTML = steps;
      $("installSteps").hidden = !steps;
      $("btnInstallSheet").hidden = !action;
      $("btnInstallSheet").textContent = action || "설치";
      $("installText").textContent = installed ? "홈 화면의 하트 아이콘으로 열어요" : "앱으로 깔면 더 편해요";
      $("btnInstall").hidden = installed;
      $("btnInstall").textContent = deferred ? "설치" : "방법";
      bar.hidden = false;
    }
    async function doInstall(btn) {
      if (!deferred) {
        openModal(sheet);
        return;
      }
      play(btn, "boing");
      const ev = deferred;
      deferred = null;
      ev.prompt();
      try {
        const choice = await ev.userChoice;
        if (choice && choice.outcome === "accepted") {
          closeModal(sheet);
          bar.hidden = true;
          return;
        }
      } catch (e) { /* 창이 그냥 닫힌 경우 */ }
      render();
    }

    window.addEventListener("beforeinstallprompt", (ev) => {
      ev.preventDefault();
      deferred = ev;
      render();
    });
    window.addEventListener("appinstalled", () => {
      installed = true;
      closeModal(sheet);
      render();
      toast("홈 화면에 깔았어요");
      burstAt($("dday"), 10, "heart");
    });
    $("btnInstall").addEventListener("click", () => doInstall($("btnInstall")));
    $("btnInstallSheet").addEventListener("click", () => doInstall($("btnInstallSheet")));

    render();
    if (navigator.getInstalledRelatedApps) {
      navigator.getInstalledRelatedApps().then((apps) => {
        if (apps && apps.length) {
          installed = true;
          closeModal(sheet);
          render();
        }
      }).catch(() => {});
    }
    // 폰에서는 들어올 때마다 안내를 띄워요.
    if (ios || android) {
      setTimeout(() => {
        if (!installed && !openModalEl() && $("lightbox").hidden) openModal(sheet);
      }, 1500);
    }
  }

  // ---------- 시작 ----------
  // 풍경과 게임이 쓰는 공용 도구
  // 상대가 자기 캐릭터를 누르면 내 화면에서도 폴짝
  if (window.Live) Live.on("bob", (d) => { const el = document.querySelector(`.bob[data-who="${d.who === "her" ? "her" : "him"}"]`); if (el) { play(el, "jump"); burstAt(el, 6); } });
  window.HSD = { toast, burst, bubble: showBubble, setPanel, mood: (who) => moodFeel(Store.pair("m:" + todayKey(), who)), moodId: (who) => Number(Store.pair("m:" + todayKey(), who)) || 0 };
  document.addEventListener("hsd:mood", () => { renderMoodTags(); renderSceneBits(); if (state.openPanel === "mood") renderMood(); if (window.CharAnim && CharAnim.mood) CharAnim.mood(Store.me()); });
  PIXEL.fill(document);
  bind();
  bindInstall();
  if (window.Deco) Deco.attend();
  document.addEventListener("hsd:ban", () => {});
  if (window.Notes) Notes.bind({ toast, silently, setPanel, play, burstAt, bubble: showBubble, panel: () => state.openPanel, todayKey, renderQuest });
  if (window.Cal) Cal.bind({ toast, silently, setPanel, panel: () => state.openPanel });
  if (window.Scene) Scene.init();
  lockScroll();
  renderView();
  // 누를 수 있는 것들 위에 번갈아 반짝이를 띄워요
  (function sparkles() {
    const sel = "#plane, #mailbox, #kennel, #closet, .house, .sc-banner:not([hidden]), .mood-tag.mine, .pal";
    let k = 0;
    setInterval(() => {
      const scene = $("scene");
      if (!scene || document.hidden || state.view !== "home" || document.body.classList.contains("game-open")) return;
      const list = Array.from(scene.querySelectorAll(sel)).filter((e) => !e.hidden && e.offsetWidth);
      if (!list.length) return;
      const el = list[k++ % list.length];
      const r = el.getBoundingClientRect(), sr = scene.getBoundingClientRect();
      const s0 = document.createElement("i");
      s0.className = "tap-spark";
      s0.style.left = (r.left - sr.left + r.width * (0.55 + Math.random() * 0.4)).toFixed(0) + "px";
      s0.style.top = (r.top - sr.top + r.height * (0.05 + Math.random() * 0.3)).toFixed(0) + "px";
      scene.appendChild(s0);
      setTimeout(() => s0.remove(), 950);
    }, 800);
  })();
  startHello();
  restoreUi();
  talePing();
  document.addEventListener("hsd:wear", () => talePing());
  document.addEventListener("hsd:layer", () => talePing());
  document.addEventListener("visibilitychange", () => { if (!document.hidden) talePing(); });

  // 다른 폰에서 고친 내용이 들어오면 다시 그려요.
  Store.onChange(() => {
    if (quiet) return;
    if (openModalEl()) { renderSync(); return; }
    renderView();
    if (state.view !== "home") { renderMoodTags(); renderScenePlant(); }
    renderDiaryDot();
    talePing();
  });
  setTimeout(renderDiaryDot, 1500);
  let asking = "", waitTold = false;
  Store.onStatus(() => {
    renderSync();
    if (Store.status().state === "wait" && !waitTold) { waitTold = true; toast("새 폰이에요. 쓰던 폰에서 허락을 눌러 주세요"); }
    const reqs = Store.pendingJoins();
    if (reqs.length && window.Tale && !asking && !Tale.isOpen() && !openModalEl()) {
      const r = reqs[0];
      asking = r.id;
      Tale.ask(`새 폰이 "${WHO[r.who]}"(으)로 들어오려고 해요. 우리 폰이 맞으면 허락해 주세요.`, "허락", "아니야", (ok) => { Store.approve(r.id, ok).then(() => { asking = ""; toast(ok ? "새 폰을 허락했어요" : "막았어요"); }); });
    }

  });

  // 처음 한 번, 눌러 볼 수 있다는 걸 알려 줘요.
  setTimeout(() => {
    if (state.view !== "home" || isOpen($("bubble")) || bubbleIdx !== 0) return;
    const line = window.Cal ? Cal.todayLine() : "";
    showBubble(line || "우리를 눌러 봐", "her");
  }, 1200);
})();
