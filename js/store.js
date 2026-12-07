// ============================================================
// 저장 담당
// - 모든 내용은 먼저 이 폰(localStorage)에 저장돼요.
// - 두 사람 전용 서버(data/config.js 의 api)와 맞춰요. 폰마다 서버가 기기 열쇠를 알아서 줘요.
//   두 폰이 동시에 고쳐도, 항목마다 더 나중에 고친 쪽이 남아요.
// - 사진은 올리기 전까지 이 폰(IndexedDB)에 잠깐 보관해요.
// ============================================================
(function () {
  "use strict";

  const KEY = { db: "hsd.db", dev: "hsd.dev", join: "hsd.join", me: "hsd.me", old: "hs-diary-local-entries" };
  const COLS = ["entries", "plans", "diary", "garden", "cal", "notes"];
  const cfg = typeof DIARY_CONFIG !== "undefined" ? DIARY_CONFIG : {};

  const API = String(cfg.api || "").replace(/\/+$/, "");

  // ---------- 작은 도구 ----------
  function ls(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      if (val === null) localStorage.removeItem(key);
      else localStorage.setItem(key, val);
    } catch (e) { /* 저장 공간이 막혀 있어도 화면은 떠야 해요 */ }
    return null;
  }
  // ---------- 처음부터 다시 시작 ----------
  // 설정의 resetAt 이 이 폰이 기억하는 때보다 늦으면, 이 폰에 남은 것을 모두 지워요 (기록, 누구 폰인지, 본 선물, 화면 상태).
  // 그 전에 적힌 것은 다른 폰이나 서버에서 다시 들어와도 버려요. 그래서 한 번 비우면 되살아나지 않아요.
  const RESET = Number((typeof DIARY_CONFIG !== "undefined" && DIARY_CONFIG.resetAt) || 0);
  (function wipeOnce() {
    if (!RESET) return;
    let seen = 0;
    try { seen = Number(localStorage.getItem("hsd.epoch")) || 0; } catch (e) { return; }
    if (seen >= RESET) return;
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && (k.indexOf("hsd.") === 0 || k === "hs-diary-local-entries")) keys.push(k); }
      keys.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem("hsd.epoch", String(RESET));
    } catch (e) { /* 저장소를 못 쓰면 그냥 둬요 */ }
    try { const ks = []; for (let i = 0; i < sessionStorage.length; i++) { const k = sessionStorage.key(i); if (k && k.indexOf("hsd.") === 0) ks.push(k); } ks.forEach((k) => sessionStorage.removeItem(k)); } catch (e) { /* 괜찮아요 */ }
    try { if (window.indexedDB) indexedDB.deleteDatabase("hsd"); } catch (e) { /* 괜찮아요 */ }
  })();
  const fresh = (t) => !RESET || (Number(t) || 0) >= RESET;
  function emptyDb() {
    return { v: 1, entries: {}, plans: {}, diary: {}, garden: {}, cal: {}, notes: {}, pairs: {} };
  }
  function normalize(db) {
    const out = emptyDb();
    if (!db || typeof db !== "object") return out;
    COLS.concat("pairs").forEach((c) => {
      if (db[c] && typeof db[c] === "object" && !Array.isArray(db[c])) out[c] = db[c];
    });
    if (RESET) {
      // 다시 시작하기 전의 것은 버려요
      COLS.forEach((c) => { const o = {}; Object.keys(out[c]).forEach((id) => { const r = out[c][id]; if (r && fresh(r.t)) o[id] = r; }); out[c] = o; });
      const ps = {};
      Object.keys(out.pairs).forEach((k) => { const v = out.pairs[k] || {}, o = {}; ["him", "her"].forEach((w) => { if (v[w] && fresh(v[w][1])) o[w] = v[w]; }); if (o.him || o.her) ps[k] = o; });
      out.pairs = ps;
    }
    return out;
  }
  function sorted(v) {
    if (Array.isArray(v)) return v.map(sorted);
    if (v && typeof v === "object") {
      const o = {};
      Object.keys(v).sort().forEach((k) => { o[k] = sorted(v[k]); });
      return o;
    }
    return v;
  }
  function same(a, b) {
    return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
  }
  // 두 묶음을 합쳐요. 항목마다 고친 시각(t)이 더 늦은 쪽이 이겨요.
  function merge(a, b) {
    a = normalize(a);
    b = normalize(b);
    const out = emptyDb();
    COLS.forEach((c) => {
      new Set(Object.keys(a[c]).concat(Object.keys(b[c]))).forEach((id) => {
        const x = a[c][id];
        const y = b[c][id];
        out[c][id] = !x ? y : !y ? x : (y.t || 0) > (x.t || 0) ? y : x;
      });
    });
    // 하트, 기분, 답변처럼 두 사람이 따로 적는 값은 사람별로 따로 합쳐요.
    new Set(Object.keys(a.pairs).concat(Object.keys(b.pairs))).forEach((k) => {
      const x = a.pairs[k] || {};
      const y = b.pairs[k] || {};
      const o = {};
      ["him", "her"].forEach((who) => {
        const p = x[who];
        const q = y[who];
        const pick = !p ? q : !q ? p : newer(p, q);
        if (pick) o[who] = pick;
      });
      out.pairs[k] = o;
    });
    return out;
  }
  // 게임 기록처럼 계속 쌓이기만 하는 값은 "더 많이 진행된 쪽"이 이겨요.
  // 새 폰에서 빈 기록이 먼저 저장돼도 서버의 진행 상황을 덮어쓰지 않게.
  function progress(v) {
    if (!v || typeof v !== "object" || typeof v.tp !== "number") return -1;
    return (v.tp || 0) + (v.hvn || 0) + (v.od || 0) + Object.keys(v.q || {}).length + ((v.pe || 0) + (v.ps || 0)) / 1e12;
  }
  function newer(p, q) {
    const a = progress(p[0]), b = progress(q[0]);
    if (a >= 0 && b >= 0 && a !== b) return b > a ? q : p;
    return (q[1] || 0) > (p[1] || 0) ? q : p;
  }
  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function utf8ToB64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64ToUtf8(b64) {
    const bin = atob(String(b64 || "").replace(/\s/g, ""));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function blobToB64(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result).split(",")[1] || "");
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
  }

  // ---------- 이 폰에 있는 내용 ----------
  let db = emptyDb();
  try {
    db = normalize(JSON.parse(ls(KEY.db) || "null"));
  } catch (e) {
    db = emptyDb();
  }
  migrateOld();

  // 예전 방식(브라우저 임시 기록)으로 적어 둔 게 있으면 옮겨 와요.
  function migrateOld() {
    let old;
    try {
      old = JSON.parse(ls(KEY.old) || "null");
    } catch (e) {
      old = null;
    }
    if (!Array.isArray(old)) return;
    const seedIds = { "file-0": "seed-0717", "file-1": "seed-0710" };
    const now = Date.now();
    old.forEach((e) => {
      if (!e || !e._id) return;
      const id = seedIds[e._id] || e._id;
      if (e._deleted) {
        db.entries[id] = { id, del: true, t: now };
        return;
      }
      db.entries[id] = {
        id, date: e.date || "", category: e.category || "etc", title: e.title || "", place: e.place || "",
        map: e.map || "", memo: e.memo || "", tags: e.tags || [], photos: e.photo ? [e.photo] : [], t: now,
      };
    });
    ls(KEY.old, null);
    ls(KEY.db, JSON.stringify(db));
  }

  const listeners = [];
  const statusListeners = [];
  let status = { state: "idle", msg: "", at: 0 };
  function saveLocal() {
    ls(KEY.db, JSON.stringify(db));
  }
  function emit() {
    listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
  }
  function setStatus(state, msg) {
    status = { state, msg: msg || "", at: Date.now() };
    statusListeners.forEach((fn) => { try { fn(status); } catch (e) { console.error(e); } });
  }
  function token() {
    return ls(KEY.dev) || "";
  }

  // ---------- 사진: 올리기 전까지 폰에 보관 ----------
  const photoUrls = new Map(); // 이름 → 이 폰에서 바로 보여 줄 주소
  let idb = null;
  function openIdb() {
    return new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      let req;
      try {
        req = indexedDB.open("hsd", 1);
      } catch (e) {
        return resolve(null);
      }
      req.onupgradeneeded = () => req.result.createObjectStore("photos", { keyPath: "name" });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }
  function idbAll() {
    return new Promise((resolve) => {
      if (!idb) return resolve([]);
      const req = idb.transaction("photos").objectStore("photos").getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }
  function idbPut(rec) {
    return new Promise((resolve) => {
      if (!idb) return resolve();
      const tx = idb.transaction("photos", "readwrite");
      tx.objectStore("photos").put(rec);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
  function idbDelete(name) {
    return new Promise((resolve) => {
      if (!idb) return resolve();
      const tx = idb.transaction("photos", "readwrite");
      tx.objectStore("photos").delete(name);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
  const pendingPhotos = new Map(); // 아직 저장소에 안 올라간 사진
  const pendingVideos = new Map(); // 아직 다 안 올라간 동영상 (조각씩 따로 올려요)
  const isVideo = (name) => /\.(mp4|mov|webm|m4v|3gp)$/i.test(String(name || ""));
  const posterOf = (name) => String(name || "").replace(/\.\w+$/, ".jpg");
  const origOf = (name) => String(name || "").replace(/\.jpg$/i, "") + ".orig"; // 사진 원본 이름
  const ready = openIdb().then(async (h) => {
    idb = h;
    (await idbAll()).forEach((rec) => {
      if (rec.video) pendingVideos.set(rec.name, rec.blob);
      else pendingPhotos.set(rec.name, rec.blob);
      photoUrls.set(rec.name, URL.createObjectURL(rec.blob));
    });
    if (pendingPhotos.size || pendingVideos.size) emit();
    if (pendingVideos.size) setTimeout(() => videoLoop(), 1500);
  });

  // ---------- 서버와 맞추기 ----------
  const auth = () => ({ Authorization: "Bearer " + token() });
  const authErr = () => Object.assign(new Error("auth"), { auth: true });
  // 이 폰을 서버에 들여요. 사람마다 첫 폰은 바로, 그다음 폰은 상대 폰의 허락을 받아요.
  async function ensureDevice() {
    if (token()) return true;
    const me = window.Store && Store.me();
    if (!API || !me) return false;
    const waitId = ls(KEY.join);
    if (waitId) {
      const r = await fetch(`${API}/join/${encodeURIComponent(waitId)}`, { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (j.tok) { ls(KEY.dev, j.tok); ls(KEY.join, null); return true; }
      if (r.status === 404 || j.status === "no") ls(KEY.join, null);
      else return false;
    }
    const r = await fetch(`${API}/join`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ who: me, ua: (navigator.userAgent || "").replace(/\s+/g, " ").slice(0, 80) }) });
    const j = await r.json().catch(() => ({}));
    if (j.tok) { ls(KEY.dev, j.tok); return true; }
    if (j.wait) ls(KEY.join, j.wait);
    return false;
  }
  async function fetchRemote() {
    const res = await fetch(`${API}/db?t=${Date.now()}`, { headers: auth(), cache: "no-store" });
    if (res.status === 401) throw authErr();
    if (!res.ok) throw new Error("read " + res.status);
    const j = await res.json();
    return { db: normalize(j.db || {}), v: j.v || 0 };
  }
  // push: 상대 폰에 알릴 말 (서버가 상대 폰들에 알림으로 전해요)
  let outbox = null;
  async function putDb(data, v, push) {
    return fetch(`${API}/db`, { method: "PUT", headers: Object.assign({ "Content-Type": "application/json" }, auth()), body: JSON.stringify(push && push.length ? { db: data, v, push } : { db: data, v }) });
  }
  async function uploadPending() {
    for (const [name, blob] of Array.from(pendingPhotos.entries())) {
      const res = await fetch(`${API}/photo/${encodeURIComponent(name)}`, { method: "PUT", headers: Object.assign({ "Content-Type": blob.type || "image/jpeg" }, auth()), body: blob });
      if (res.ok) {
        pendingPhotos.delete(name);
        await idbDelete(name);
      } else if (res.status === 401) throw authErr();
      else throw new Error("photo " + res.status);
    }
  }
  // 동영상: 1.8MB 조각으로 나눠 하나씩 올려요. 어디까지 올렸는지 적어 두고, 끊기면 거기서부터 다시.
  // 일기·기록 저장(sync)은 이걸 기다리지 않아요. 상대 폰에는 다 올라간 뒤에 보여요.
  const VCH = 1800000;
  const vProg = new Map(); // 이름 → 0~1
  let vRunning = false;
  let vTimer = null;
  function vNotify() {
    try { window.dispatchEvent(new CustomEvent("hsd-video")); } catch (e) { /* 옛 폰 */ }
  }
  async function videoLoop() {
    if (vRunning || !API) return;
    vRunning = true;
    clearTimeout(vTimer);
    let wait = 0;
    try {
      await ready;
      if (!token()) { wait = 8000; return; }
      for (const [name, blob] of Array.from(pendingVideos.entries())) {
        const n = Math.max(1, Math.ceil(blob.size / VCH));
        const isOrig = /\.orig$/.test(name);
        const type = isOrig
          ? (/^(image|video)\/[\w.+-]+$/.test(blob.type || "") ? blob.type : /\.hei[cf]$/i.test(blob.name || "") ? "image/heic" : /\.(mov|mp4|m4v)$/i.test(blob.name || "") ? "video/quicktime" : /\.mp4\.orig$/.test(name) ? "video/mp4" : "image/jpeg")
          : /^video\/[\w.+-]+$/.test(blob.type || "") && blob.type !== "video/quicktime" ? blob.type : "video/mp4";
        let idx = Number(ls("hsd.vdone." + name)) || 0;
        while (idx < n) {
          const part = blob.slice(idx * VCH, Math.min(blob.size, (idx + 1) * VCH));
          const res = await fetch(`${API}/video/${encodeURIComponent(name)}/${idx}?n=${n}&size=${blob.size}&type=${encodeURIComponent(type)}`, { method: "PUT", headers: Object.assign({ "Content-Type": "application/octet-stream" }, auth()), body: part });
          if (res.status === 507) { vProg.set(name, -1); vNotify(); setStatus(status.state, "동영상 저장 공간이 다 찼어요"); break; }
          if (!res.ok) throw new Error("video " + res.status);
          idx++;
          ls("hsd.vdone." + name, String(idx));
          vProg.set(name, idx / n);
          vNotify();
        }
        if (idx >= n) {
          pendingVideos.delete(name);
          ls("hsd.vdone." + name, null);
          vProg.delete(name);
          await idbDelete(name);
          vNotify();
        }
      }
    } catch (e) {
      wait = 15000; // 인터넷이 끊겼으면 조금 뒤에 이어서
    } finally {
      vRunning = false;
      if (wait && pendingVideos.size) vTimer = setTimeout(videoLoop, wait);
    }
  }
  window.addEventListener("online", () => videoLoop());
  document.addEventListener("visibilitychange", () => { if (!document.hidden && pendingVideos.size) videoLoop(); });

  // 새 폰이 들어오려고 하면 허락을 물어봐요
  let pendingJoins = [];
  async function checkPending() {
    try {
      const r = await fetch(`${API}/pending`, { headers: auth(), cache: "no-store" });
      const j = r.ok ? await r.json() : { list: [] };
      const before = JSON.stringify(pendingJoins);
      pendingJoins = j.list || [];
      if (JSON.stringify(pendingJoins) !== before) setStatus(status.state, status.msg);
    } catch (e) { /* 다음에 다시 봐요 */ }
  }

  // ---------- 실시간 ----------
  // 서버와 줄을 하나 이어 두고, 상대 폰이 저장하면 바로 받아 와요. 줄이 끊기면 알아서 다시 이어요.
  let ws = null, wsTimer = 0, wsWait = 1000, lastV = -1;
  const casts = [];
  function live() {
    if (!API || !token() || ws || document.visibilityState !== "visible") return;
    let sock;
    try { sock = new WebSocket(API.replace(/^http/, "ws") + "/live?k=" + encodeURIComponent(token())); } catch (e) { return; }
    ws = sock;
    sock.onopen = () => { wsWait = 1000; };
    sock.onmessage = (ev) => {
      const d = String(ev.data);
      // 상대 폰이 방금 보낸 짧은 소식 (장난 시작, 잡고 흔들기): 저장 없이 바로 전해 받아요
      if (d[0] === "{") { let m = null; try { m = JSON.parse(d); } catch (e) { m = null; } if (m) casts.forEach((f) => { try { f(m); } catch (e) { console.error(e); } }); return; }
      const v = Number(d);
      if (!(v === lastV)) schedule(0);
    };
    sock.onclose = sock.onerror = () => {
      if (ws === sock) ws = null;
      clearTimeout(wsTimer);
      wsTimer = setTimeout(live, wsWait);
      wsWait = Math.min(30000, wsWait * 2);
    };
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") live();
    else if (ws) { const s0 = ws; ws = null; try { s0.close(); } catch (e) { /* 이미 닫힘 */ } }
  });

  let syncing = false;
  let again = false;
  let timer = null;
  async function sync() {
    if (!API) return;
    if (syncing) { again = true; return; }
    syncing = true;
    setStatus("syncing");
    try {
      await ready;
      if (!(await ensureDevice())) {
        setStatus(ls(KEY.join) ? "wait" : "local");
        if (ls(KEY.join)) schedule(6000);
        return;
      }
      for (let attempt = 0; attempt < 4; attempt++) {
        const remote = await fetchRemote();
        lastV = remote.v;
        const merged = merge(remote.db, db);
        if (!same(merged, db)) {
          db = merged;
          saveLocal();
          emit();
        }
        await uploadPending();
        if (same(merged, remote.db)) break;
        let push = [];
        try { push = outbox ? outbox.take() || [] : []; } catch (e) { push = []; }
        const res = await putDb(sorted(merged), remote.v, push);
        if (res.ok) { lastV = remote.v + 1; try { if (outbox) outbox.done(); } catch (e) { /* 다음에 다시 */ } break; }
        if (res.status === 401) throw authErr();
        // 409: 그사이 다른 폰이 먼저 저장함 → 다시 받아서 합쳐요.
        if (res.status !== 409) throw new Error("write " + res.status);
        if (attempt === 3) throw new Error("conflict");
      }
      await checkPending();
      setStatus("ok");
      live();
    } catch (e) {
      if (e && e.auth) { ls(KEY.dev, null); setStatus("local"); schedule(3000); }
      else if (!navigator.onLine) setStatus("offline");
      else setStatus("error", String((e && e.message) || e));
      // 잠깐 끊긴 거라면 조금 있다가 알아서 다시 해 봐요.
      if (!(e && e.auth)) schedule(15000);
    } finally {
      syncing = false;
      if (again) { again = false; schedule(300); }
    }
  }
  // 더 빨리 잡혀 있는 예약이 있으면 그걸 그대로 둬요. (늦은 예약이 빠른 예약을 밀어내지 않게)
  let due = 0;
  function schedule(ms) {
    ms = ms == null ? 500 : ms;
    const at = Date.now() + ms;
    if (due && due <= at) return;
    clearTimeout(timer);
    due = at;
    timer = setTimeout(() => { due = 0; sync(); }, ms);
  }
  function changed() {
    clearTimeout(saveTimer);
    saveLocal();
    emit();
    schedule();
  }
  // 게임처럼 아주 자주 바뀌는 값: 화면은 바로, 폰 저장은 잠깐 모았다가, 올리기는 10초마다.
  let saveTimer = 0;
  function changedFast() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveLocal, 400);
    schedule(10000);
  }
  function flushFast() {
    if (!saveTimer) return;
    clearTimeout(saveTimer);
    saveTimer = 0;
    saveLocal();
  }
  window.addEventListener("pagehide", () => { flushFast(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flushFast();
      if (token() && due) schedule(0);
    }
  });

  // 화면에 다시 돌아왔거나 인터넷이 다시 붙으면 맞춰 봐요.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - status.at > 20000) schedule(200);
  });
  window.addEventListener("online", () => schedule(200));
  setInterval(() => {
    if (document.visibilityState === "visible" && token() && !ws) schedule(0);
  }, 15000);

  // ---------- 밖에서 쓰는 기능 ----------
  window.Store = {
    list(col) {
      return Object.values(db[col] || {}).filter((r) => r && !r.del);
    },
    // 지운 것까지 모두 (선물은 지운 기록 몫도 그대로 남겨요)
    listAll(col) {
      return Object.values(db[col] || {}).filter((r) => r);
    },
    get(col, id) {
      const r = (db[col] || {})[id];
      return r && !r.del ? r : null;
    },
    // soft: 저장소에 같은 항목이 이미 있으면 그쪽이 이기게 해요. (자동으로 만드는 기본값용)
    put(col, rec, opts) {
      const id = rec.id || uid(col[0]);
      if (opts && opts.soft && db[col][id]) return db[col][id];
      const prev = db[col][id];
      const fresh = !prev || prev.del;
      // 실제로 바뀐 게 없으면 저장하지 않아요 (그냥 저장만 눌러도 "고쳤어요" 알림이 가지 않게)
      // 바뀐 칸 이름은 ch 에 적어 둬요 (알림에 "무엇을 바꿨는지" 보여 주려고)
      let ch = null;
      if (!fresh && !(opts && opts.soft)) {
        const META = { id: 1, t: 1, u: 1, c: 1, by: 1, ch: 1, del: 1 };
        const keys = Array.from(new Set(Object.keys(prev).concat(Object.keys(rec)))).filter((k) => !META[k]);
        ch = keys.filter((k) => JSON.stringify(prev[k]) !== JSON.stringify(rec[k]));
        if (!ch.length) return prev;
      }
      db[col][id] = Object.assign({}, rec, { id, t: opts && opts.soft ? 1 : Date.now() });
      if (ch) db[col][id].ch = ch; else delete db[col][id].ch;
      if (!(opts && opts.soft) && this.me()) db[col][id].u = this.me(); // 마지막으로 고친 사람
      // 처음 만든 때와 만든 사람 (이야기가 이걸 보고 진행돼요)
      if (fresh && !(opts && opts.soft)) { db[col][id].c = rec.c || Date.now(); if (!rec.by && this.me()) db[col][id].by = this.me(); }
      else if (prev && prev.c) { db[col][id].c = prev.c; if (prev.by) db[col][id].by = prev.by; }
      delete db[col][id].del;
      changed();
      return db[col][id];
    },
    remove(col, id) {
      const prev = db[col][id];
      db[col][id] = { id, del: true, t: Date.now() };
      // 처음 만든 때와 만든 사람은 남겨요 (이 기록으로 받은 선물이 사라지지 않게)
      if (prev && prev.c) { db[col][id].c = prev.c; if (prev.by) db[col][id].by = prev.by; if (prev.from) db[col][id].from = prev.from; if (prev.dn) { db[col][id].dn = prev.dn; db[col][id].dby = prev.dby; } }
      // 누가 무엇을 지웠는지 (상대에게 알려 주려고 제목만 짧게 남겨요)
      if (this.me()) db[col][id].u = this.me();
      if (prev && !prev.del) db[col][id].ti = String(prev.title || prev.text || "").slice(0, 30);
      changed();
    },
    // 두 사람이 따로 적는 값 (하트, 기분, 답변, 보낸 하트 수)
    pair(key, who) {
      const p = (db.pairs[key] || {})[who];
      return p ? p[0] : null;
    },
    setPair(key, who, value) {
      if (!db.pairs[key]) db.pairs[key] = {};
      db.pairs[key][who] = [value, Date.now()];
      changed();
    },
    // 화면을 다시 그리지 않고 조용히 저장해요. (게임 손놀림용)
    setPairFast(key, who, value) {
      if (!db.pairs[key]) db.pairs[key] = {};
      db.pairs[key][who] = [value, Date.now()];
      changedFast();
    },
    pairTime(key, who) {
      const p = (db.pairs[key] || {})[who];
      return p ? p[1] : 0;
    },
    pairKeys(prefix) {
      return Object.keys(db.pairs).filter((k) => k.indexOf(prefix) === 0);
    },
    // 사진
    // dims: {w, h} 를 주면 이름에 비율을 넣어요 (불러오기 전에도 자리를 맞게 잡으려고)
    // orig: 고른 파일 그대로(원본). 화면용 사진과 따로, 뒤에서 조각씩 올려요
    async addPhoto(blob, dims, orig) {
      await ready;
      const name = uid("ph") + (dims && dims.w && dims.h ? `_${dims.w}x${dims.h}` : "") + ".jpg";
      if (orig && orig.size && orig.size <= 1024 * 1024 * 1024) {
        const on = origOf(name);
        pendingVideos.set(on, orig);
        photoUrls.set(on, URL.createObjectURL(orig));
        await idbPut({ name: on, blob: orig, video: true });
        setTimeout(() => videoLoop(), 600);
      }
      pendingPhotos.set(name, blob);
      photoUrls.set(name, URL.createObjectURL(blob));
      await idbPut({ name, blob });
      schedule();
      return name;
    },
    photoUrl(name) {
      if (!name) return "";
      if (photoUrls.has(name)) return photoUrls.get(name);
      if (/^(https?:|data:|blob:|\/|\.\/|photos\/)/.test(name)) return name;
      return `${API}/photo/${encodeURIComponent(name)}?k=${encodeURIComponent(token())}`;
    },
    pendingPhotoCount() {
      return pendingPhotos.size;
    },
    // 동영상: file 은 고른 파일 그대로, poster 는 첫 장면 그림(jpg, 없어도 돼요)
    isVideo,
    posterOf,
    origOf,
    async addVideo(file, poster) {
      await ready;
      const base = uid("vd");
      const ext = /webm/.test(file.type || "") ? ".webm" : ".mp4";
      const name = base + (poster && poster.w && poster.h ? `_${poster.w}x${poster.h}` : "") + ext;
      if (poster) {
        const pn = posterOf(name);
        pendingPhotos.set(pn, poster);
        photoUrls.set(pn, URL.createObjectURL(poster));
        await idbPut({ name: pn, blob: poster });
      }
      pendingVideos.set(name, file);
      photoUrls.set(name, URL.createObjectURL(file));
      await idbPut({ name, blob: file, video: true });
      vProg.set(name, 0);
      schedule();
      setTimeout(() => videoLoop(), 300);
      return name;
    },
    // 이미 올라간 사진·동영상에 원본을 나중에 붙여요
    async addOriginal(name, file) {
      await ready;
      const on = origOf(name);
      if (!file || pendingVideos.has(on)) return on;
      pendingVideos.set(on, file);
      photoUrls.set(on, URL.createObjectURL(file));
      await idbPut({ name: on, blob: file, video: true });
      vProg.set(on, 0);
      setTimeout(() => videoLoop(), 300);
      return on;
    },
    videoUrl(name) {
      if (!name) return "";
      if (photoUrls.has(name)) return photoUrls.get(name);
      return `${API}/video/${encodeURIComponent(name)}?k=${encodeURIComponent(token())}`;
    },
    // 이 폰에서 올리는 중이면 0~1, 공간이 없으면 -1, 다 올렸거나 상관없으면 null
    videoProgress(name) {
      if (!pendingVideos.has(name)) return null;
      return vProg.has(name) ? vProg.get(name) : (Number(ls("hsd.vdone." + name)) || 0) / Math.max(1, Math.ceil(pendingVideos.get(name).size / VCH));
    },
    // 보관함: 서버에 쌓인 기록·일기의 마지막 내용 (지운 것도 남아 있어요)
    async archive() {
      await ready;
      if (!API || !token()) return null;
      try {
        const r = await fetch(`${API}/archive?t=${Date.now()}`, { headers: auth(), cache: "no-store" });
        if (!r.ok) return null;
        return (await r.json()).list || [];
      } catch (e) { return null; }
    },
    async mediaList() {
      await ready;
      if (!API || !token()) return null;
      try {
        const r = await fetch(`${API}/media?t=${Date.now()}`, { headers: auth(), cache: "no-store" });
        return r.ok ? await r.json() : null;
      } catch (e) { return null; }
    },
    pendingVideoCount() {
      return pendingVideos.size;
    },
    // 연결
    token,
    // 새 폰 허락
    pendingJoins() { return pendingJoins.slice(); },
    async approve(id, ok) {
      await fetch(`${API}/approve`, { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, auth()), body: JSON.stringify({ id, ok: !!ok }) }).catch(() => {});
      pendingJoins = pendingJoins.filter((r) => r.id !== id);
      setStatus(status.state, status.msg);
    },
    me() {
      const v = ls(KEY.me);
      return v === "him" || v === "her" ? v : "";
    },
    // 한 번 정하면 바꿀 수 없어요
    setMe(v) {
      if (this.me() || (v !== "him" && v !== "her")) return;
      ls(KEY.me, v);
      schedule(0);
      emit();
    },
    sync,
    syncSoon() { schedule(600); },
    setOutbox(o) { outbox = o; },
    // 서버에 직접 묻기 (알림 등록 같은 것). 이 폰의 열쇠를 붙여서 보내요.
    async call(path, opts) {
      if (!API || !token()) return null;
      const o = opts || {};
      const res = await fetch(API + path, { method: o.method || "GET", headers: Object.assign(o.body ? { "Content-Type": "application/json" } : {}, auth()), body: o.body ? JSON.stringify(o.body) : undefined, cache: "no-store" });
      if (!res.ok) return null;
      return res.json().catch(() => null);
    },
    // 줄이 이어져 있으면 짧은 소식을 저장 없이 바로 상대 폰에 보내요. 못 보냈으면 false.
    cast(msg) { if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(msg)); return true; } catch (e) { /* 줄이 끊겼어요 */ } } return false; },
    onCast(fn) { casts.push(fn); },
    // 같이 보는 순간의 일(동물 던지기 같은 것): 내 화면은 다시 그리지 않고, 바로 올려서 상대 폰에 전해요
    live(key, who, value) {
      if (!db.pairs[key]) db.pairs[key] = {};
      db.pairs[key][who] = [value, Date.now()];
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveLocal, 400);
      schedule(60);
    },
    status() {
      return status;
    },
    onChange(fn) {
      listeners.push(fn);
    },
    onStatus(fn) {
      statusListeners.push(fn);
    },
    exportJson() {
      return JSON.stringify(sorted(db), null, 1);
    },
    clearLocal() {
      db = emptyDb();
      saveLocal();
      emit();
      schedule(0);
    },
    _merge: merge, // 테스트용
    progress,
  };

  setStatus(token() ? "idle" : "local");
  schedule(0);
})();
