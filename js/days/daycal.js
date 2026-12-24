// ============================================================
// 달력 계산 (오늘의 꾸밈을 고르는 데 써요)  window.DayCal
// - 24절기: 해의 황경(태양이 하늘에서 지나는 자리)이 15°씩 바뀌는 때. 천문 계산(Meeus 간이식)으로
//   한국 시각 날짜를 구해요. 오차는 몇 분이라 날짜가 틀릴 일은 거의 없어요.
// - 음력: 브라우저의 한국 음력(Intl 'dangi')으로 바꿔요. 못 쓰는 브라우저면 음력 기념일만 빠져요.
//   (설날·추석·부처님오신날은 holidays.js 의 표로도 알아요)
// - 복날: 초복 = 하지 뒤 셋째 경일(庚日), 중복 = 넷째 경일, 말복 = 입추 뒤 첫 경일
// - 한식: 동지 뒤 105일째
// - 공휴일은 holidays.js (Holidays.of) 를 그대로 써요.
// - 날마다 이벤트 목록: { id, name, kind: holiday|term|lunar|memorial|couple|season, prio }
//   prio 가 클수록 그날의 꾸밈을 맡아요.
// ============================================================
(function () {
  "use strict";
  const pad = (n) => String(n).padStart(2, "0");
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const DEG = Math.PI / 180;

  // ---------- 24절기 ----------
  // 순서: 소한(285°)부터. 이름, 한자, 황경
  const TERMS = [
    ["소한", "小寒", 285], ["대한", "大寒", 300], ["입춘", "立春", 315], ["우수", "雨水", 330], ["경칩", "驚蟄", 345], ["춘분", "春分", 0],
    ["청명", "淸明", 15], ["곡우", "穀雨", 30], ["입하", "立夏", 45], ["소만", "小滿", 60], ["망종", "芒種", 75], ["하지", "夏至", 90],
    ["소서", "小暑", 105], ["대서", "大暑", 120], ["입추", "立秋", 135], ["처서", "處暑", 150], ["백로", "白露", 165], ["추분", "秋分", 180],
    ["한로", "寒露", 195], ["상강", "霜降", 210], ["입동", "立冬", 225], ["소설", "小雪", 240], ["대설", "大雪", 255], ["동지", "冬至", 270],
  ];
  // 해의 겉보기 황경 (도)
  function sunLon(jd) {
    const T = (jd - 2451545) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DEG;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    const om = (125.04 - 1934.136 * T) * DEG;
    const lon = L0 + C - 0.00569 - 0.00478 * Math.sin(om);
    return ((lon % 360) + 360) % 360;
  }
  const jdOf = (ms) => ms / 86400000 + 2440587.5;
  // 그해 절기 24개의 한국 날짜 (자정 기준 Date). 결과는 기억해 둬요.
  const termCache = {};
  function termsOf(y) {
    if (termCache[y]) return termCache[y];
    const out = TERMS.map(([name, han, lon], i) => {
      // 대략 날짜(소한 1/5 쯤부터 15.2일 간격)에서 하루 단위로 찾고, 이분법으로 좁혀요
      const guess = Date.UTC(y, 0, 5) + i * 15.218 * 86400000;
      const diff = (ms) => { let d = sunLon(jdOf(ms)) - lon; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
      let a = guess - 4 * 86400000, b = guess + 4 * 86400000;
      for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (diff(m) < 0) a = m; else b = m; }
      const kst = new Date(a + 9 * 3600000); // 한국 시각
      return { i, name, han, lon, date: new Date(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) };
    });
    return (termCache[y] = out);
  }
  // 그날이 속한 절기 구간 (가장 최근에 지난 절기) 과 그날이 절기 당일인지
  function termAt(d) {
    const t = day0(d), list = termsOf(t.getFullYear()).concat(termsOf(t.getFullYear() + 1)), prev = termsOf(t.getFullYear() - 1);
    let cur = prev[prev.length - 1];
    for (const x of list) { if (x.date <= t) cur = x; else break; }
    const next = list.find((x) => x.date > t);
    return { term: cur, today: +cur.date === +t, next, daysIn: Math.round((t - cur.date) / 86400000), span: Math.round((next.date - cur.date) / 86400000) };
  }

  // ---------- 음력 ----------
  let dangi = null;
  try { dangi = new Intl.DateTimeFormat("en-u-ca-dangi", { month: "numeric", day: "numeric" }); dangi.formatToParts(new Date()); } catch (e) { dangi = null; }
  // { m, d, leap } 또는 null
  function lunar(d) {
    if (!dangi) return null;
    const p = dangi.formatToParts(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12));
    const mv = (p.find((x) => x.type === "month") || {}).value || "", dv = (p.find((x) => x.type === "day") || {}).value || "";
    return { m: parseInt(mv, 10), d: parseInt(dv, 10), leap: /bis/.test(mv) };
  }

  // ---------- 일진 (庚日 찾기) ----------
  // 율리우스 일수로 천간을 구해요. 0 甲 1 乙 2 丙 3 丁 4 戊 5 己 6 庚 7 辛 8 壬 9 癸
  const jdn = (d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) + 2440588;
  const stem = (d) => ((jdn(d) + 9) % 10 + 10) % 10;
  function nthGeong(from, n) { let d = from, c = 0; for (let i = 0; i < 80; i++) { if (stem(d) === 6) { c++; if (c === n) return d; } d = add(d, 1); } return null; }
  const bokCache = {};
  function bokOf(y) {
    if (bokCache[y]) return bokCache[y];
    const T = termsOf(y), haji = T[11].date, ipchu = T[14].date;
    return (bokCache[y] = { cho: nthGeong(haji, 3), jung: nthGeong(haji, 4), mal: nthGeong(ipchu, 1) });
  }

  // ---------- 띠 ----------
  const ZODIAC = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
  const ZID = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "sheep", "monkey", "rooster", "dog", "pig"];
  const STEMS = "갑을병정무기경신임계", BRANCH = "자축인묘진사오미신유술해";
  const COLORNAME = ["푸른", "푸른", "붉은", "붉은", "누런", "누런", "하얀", "하얀", "검은", "검은"];
  function zodiac(y) { const s = ((y - 4) % 10 + 10) % 10, b = ((y - 4) % 12 + 12) % 12; return { id: ZID[b], name: ZODIAC[b], ganji: STEMS[s] + BRANCH[b], color: COLORNAME[s] }; }

  // ---------- 양력 기념일 ----------
  // [월, 일, id, 이름, 종류, 중요도]
  const FIXED = [
    [1, 1, "newyear", "새해 첫날", "holiday", 90], [1, 14, "diaryday", "다이어리데이", "couple", 30],
    [2, 14, "valentine", "밸런타인데이", "couple", 70],
    [3, 1, "samil", "삼일절", "holiday", 85], [3, 3, "porkday", "삼겹살데이", "memorial", 25], [3, 14, "whiteday", "화이트데이", "couple", 70],
    [4, 1, "aprilfools", "만우절", "memorial", 45], [4, 5, "arborday", "식목일", "memorial", 60], [4, 14, "blackday", "블랙데이", "couple", 35], [4, 22, "earthday", "지구의 날", "memorial", 30],
    [5, 1, "laborday", "노동절", "holiday", 55], [5, 5, "childrenday", "어린이날", "holiday", 85], [5, 8, "parentsday", "어버이날", "memorial", 70],
    [5, 14, "roseday", "로즈데이", "couple", 40], [5, 15, "teachersday", "스승의 날", "memorial", 55], [5, 21, "coupleday", "부부의 날", "couple", 40], [5, 31, "seaday", "바다의 날", "memorial", 25],
    [6, 5, "envday", "환경의 날", "memorial", 30], [6, 6, "memorialday", "현충일", "holiday", 95], [6, 14, "kissday", "키스데이", "couple", 35], [6, 25, "korwar", "6·25 전쟁일", "memorial", 80],
    [7, 14, "silverday", "실버데이", "couple", 35], [7, 17, "constitution", "제헌절", "holiday", 60],
    [8, 8, "catday", "세계 고양이의 날", "memorial", 20], [8, 14, "greenday", "그린데이", "couple", 30], [8, 15, "liberation", "광복절", "holiday", 90],
    [9, 14, "photoday", "포토데이", "couple", 35],
    [10, 1, "armedforces", "국군의 날", "memorial", 40], [10, 3, "gaecheon", "개천절", "holiday", 80], [10, 9, "hangeul", "한글날", "holiday", 90],
    [10, 14, "wineday", "와인데이", "couple", 35], [10, 25, "dokdo", "독도의 날", "memorial", 50], [10, 31, "halloween", "핼러윈", "memorial", 60],
    [11, 11, "pepero", "빼빼로데이", "couple", 65], [11, 14, "movieday", "무비데이", "couple", 35],
    [12, 14, "hugday", "허그데이", "couple", 35], [12, 24, "xmaseve", "크리스마스 이브", "holiday", 95], [12, 25, "xmas", "크리스마스", "holiday", 100], [12, 31, "yearend", "한 해의 마지막 날", "memorial", 85],
  ];
  // 음력 [월, 일, id, 이름, 중요도]
  const LUNARDAYS = [
    [1, 1, "seollal", "설날", 100], [1, 15, "daeboreum", "정월대보름", 75], [3, 3, "samjinnal", "삼짇날", 35], [4, 8, "buddha", "부처님오신날", 85],
    [5, 5, "dano", "단오", 70], [7, 7, "chilseok", "칠석", 85], [7, 15, "baekjung", "백중", 30], [8, 15, "chuseok", "추석", 100], [9, 9, "jungyang", "중양절", 30],
  ];
  // 절기 당일 중요도 (계절의 문을 여는 날은 더 크게)
  const TERM_PRIO = { 입춘: 80, 입하: 70, 입추: 70, 입동: 70, 춘분: 65, 하지: 70, 추분: 65, 동지: 80, 경칩: 60, 처서: 55 };

  const evCache = {};
  // 그날의 이벤트들 (중요도 큰 것부터)
  function events(date) {
    const d = day0(date), k = key(d);
    if (evCache[k]) return evCache[k];
    const out = [], y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate();
    const push = (id, name, kind, prio, extra) => out.push(Object.assign({ id, name, kind, prio }, extra || {}));
    FIXED.forEach(([fm, fd, id, name, kind, prio]) => { if (fm === m && fd === dd) push(id, name, kind, prio); });
    // 크리스마스를 기다리는 12월 (1~23일)
    if (m === 12 && dd < 24) push("advent", "크리스마스를 기다리는 날", "season", 50);
    // 연말 (26~30일)
    if (m === 12 && dd >= 26 && dd <= 30) push("yearend2", "한 해를 보내는 주", "season", 40);
    // 음력
    const L = lunar(d);
    if (L && !L.leap) {
      LUNARDAYS.forEach(([lm, ld, id, name, prio]) => { if (lm === L.m && ld === L.d) push(id, name, "lunar", prio); });
      // 설·추석 연휴의 앞뒤 날
      const nx = lunar(add(d, 1)), pv = lunar(add(d, -1));
      if (nx && !nx.leap && nx.m === 1 && nx.d === 1) push("seollal2", "설 연휴", "lunar", 90);
      if (pv && !pv.leap && pv.m === 1 && pv.d === 1) push("seollal2", "설 연휴", "lunar", 90);
      if (nx && !nx.leap && nx.m === 8 && nx.d === 15) push("chuseok2", "추석 연휴", "lunar", 90);
      if (pv && !pv.leap && pv.m === 8 && pv.d === 15) push("chuseok2", "추석 연휴", "lunar", 90);
      // 섣달그믐 (설 전날 = 위에서 설 연휴로 잡혀요)
    } else if (!L && window.Holidays) {
      const h = window.Holidays.of(d);
      if (/설날/.test(h)) push(h === "설날" ? "seollal" : "seollal2", h, "lunar", h === "설날" ? 100 : 90);
      if (/추석/.test(h)) push(h === "추석" ? "chuseok" : "chuseok2", h, "lunar", h === "추석" ? 100 : 90);
      if (/부처님/.test(h)) push("buddha", h, "lunar", 85);
    }
    // 절기
    const ta = termAt(d);
    if (ta.today) push("term-" + ta.term.i, ta.term.name, "term", TERM_PRIO[ta.term.name] || 50, { han: ta.term.han });
    // 한식
    const dongji = termsOf(y - 1)[23].date;
    if (+add(dongji, 105) === +d) push("hansik", "한식", "lunar", 40);
    // 복날
    const bok = bokOf(y);
    if (bok.cho && +bok.cho === +d) push("chobok", "초복", "memorial", 60);
    if (bok.jung && +bok.jung === +d) push("jungbok", "중복", "memorial", 55);
    if (bok.mal && +bok.mal === +d) push("malbok", "말복", "memorial", 55);
    // 공휴일 이름 (대체공휴일 등)
    if (window.Holidays) { const h = window.Holidays.of(d); if (/대체공휴일/.test(h)) push("substitute", "대체공휴일", "holiday", 20); if (/선거/.test(h)) push("election", h, "holiday", 50); }
    out.sort((a, b) => b.prio - a.prio);
    return (evCache[k] = out);
  }

  // 계절 (절기로 나눠요: 입춘~입하 전 봄, 입하~입추 전 여름, 입추~입동 전 가을, 입동~입춘 전 겨울)
  function seasonAt(d) {
    const i = termAt(d).term.i; // 0 소한 … 23 동지
    if (i >= 2 && i <= 7) return "spring";
    if (i >= 8 && i <= 13) return "summer";
    if (i >= 14 && i <= 19) return "autumn";
    return "winter";
  }

  window.DayCal = { key, add, day0, termsOf, termAt, lunar, events, seasonAt, zodiac, bokOf, stem, TERMS };
})();
