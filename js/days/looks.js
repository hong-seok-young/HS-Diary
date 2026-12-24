// ============================================================
// 날마다 꾸밈 정하기  window.DayLooks.of(date) → look
// 생각: "24절기 × 한국 전통색"
// - 바탕: 그날이 속한 절기(24개)의 색·무늬·날리는 것·장식 줄·소품.
//   절기 안에서도 날마다 바탕색이 다음 절기 색 쪽으로 조금씩 옮겨 가고, 무늬 배치·소품·장식 색 순서·
//   "오늘의 색"(전통색 이름)이 날짜 씨앗으로 바뀌어서 같은 날이 없어요.
// - 그날 이벤트(명절·공휴일·기념일·커플 기념일·절기 당일)가 있으면 그 꾸밈이 위에 덮여요.
// - look 모양: { title, han, line, event, icon, palette{bg,bg2,nav,navInk,b1,b2,b3,accent,ink2}, dark,
//   motifs, pattern, patternSize, particles{kind,density,colors}, garland{kind,colors}, topper,
//   props[{id,slot}], sky{id}, hat{him,her}, color{name,hex}, next }
// ============================================================
(function () {
  "use strict";
  const C = window.DayCal, A = window.DayArt;

  // ---------- 한국 전통색 ----------
  const TRAD = [
    ["연지색", "#be0032"], ["다홍", "#e8382e"], ["주홍", "#f05a28"], ["홍매색", "#e5627c"], ["분홍", "#f4a8b8"], ["진달래색", "#d9539a"],
    ["장단", "#e16350"], ["석간주", "#8a4b38"], ["살구색", "#f7b88b"], ["등색", "#f08c3a"], ["호박색", "#e09b20"], ["황토", "#c88a3c"],
    ["치자색", "#f5c96a"], ["송화색", "#f3e17a"], ["황색", "#f9d537"], ["금색", "#c9a04a"], ["연두", "#a6c94a"], ["유록", "#6ab048"],
    ["녹두색", "#a1b76b"], ["초록", "#2a9a5a"], ["송록", "#3c6e47"], ["진초록", "#1e5631"], ["청록", "#00897b"], ["비색", "#72c6a5"],
    ["옥색", "#9ed6c0"], ["담청", "#b6d6e8"], ["하늘색", "#8bc5e6"], ["벽색", "#5a8fc7"], ["청색", "#0068b7"], ["쪽빛", "#1f4e79"],
    ["남색", "#2a3a7a"], ["감색", "#1d2b53"], ["군청", "#3e4fa1"], ["보라", "#8a5bb5"], ["자주", "#8e2463"], ["포도색", "#5e2b4f"],
    ["소색", "#efe6d2"], ["설백", "#f6f7f2"], ["백색", "#f8f6f0"], ["은회색", "#b5b5b8"], ["회색", "#8f8f93"], ["먹색", "#2b2b2b"],
    ["감국색", "#f2b705"], ["담주", "#f2a07b"], ["명록", "#58a35b"], ["숙람", "#2f5d8c"], ["감람색", "#7f8f3f"], ["춘유록", "#c6d84a"],
  ];
  const trad = (name) => (TRAD.find((x) => x[0] === name) || TRAD[0])[1];

  // ---------- 작은 도구 ----------
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = hex2(a), y = hex2(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const shuffle = (r, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- 24절기 ----------
  // bg: 바탕, nav: 아래 메뉴·포인트(전통색 이름), b1: 이름표, motifs: 무늬 그림, part: 날리는 것,
  // gar: 장식 줄, top: 상자 위, left/right: 땅 소품 후보, sky: 하늘에 지나가는 것 후보
  const T = [
    { bg: "#e9eff7", nav: "남색", b1: "쪽빛", motifs: ["flake", "mitten", "bungeo", "goguma", "tangerine"], part: "snow", gar: "icicles", top: "snow", left: ["snowman"], right: ["goguma", "bungeo"], sky: [], line: "가장 추운 때가 시작돼요. 따뜻한 국물이 생각나는 날들." },
    { bg: "#e6edf6", nav: "감색", b1: "숙람", motifs: ["flake", "camellia", "mitten", "tangerine", "snowman"], part: "snow2", gar: "icicles", top: "snow", left: ["snowman", "camellia"], right: ["tangerine"], sky: [], line: "큰 추위. 그래도 \"대한이 소한 집에 놀러 갔다 얼어 죽는다\"는 말처럼 소한보다 덜 추울 때도 있어요." },
    { bg: "#f8efee", nav: "홍매색", b1: "연지색", motifs: ["ipchun", "plum", "sprout", "flake"], part: "plum", gar: "flowers", top: "petalsW", left: ["plum"], right: ["ipchun"], sky: [], line: "봄이 들어서는 날. 대문에 '입춘대길 건양다경'을 붙여 복을 빌어요." },
    { bg: "#eef3ee", nav: "비색", b1: "담청", motifs: ["umbrella", "sprout", "plum", "frog"], part: "rain", gar: "flowers", top: "petalsW", left: ["sprout"], right: ["umbrella"], sky: [], line: "눈이 녹아 비가 되고, 얼었던 땅이 풀려요." },
    { bg: "#f4f6e6", nav: "유록", b1: "송화색", motifs: ["frog", "sprout", "forsythia", "butterflyY"], part: "forsythia", gar: "flowersY", top: "petalsY", left: ["frog"], right: ["forsythia"], sky: ["butterflies"], line: "겨울잠 자던 개구리가 놀라 깨어나는 날." },
    { bg: "#fbf0f3", nav: "진달래색", b1: "분홍", motifs: ["azalea", "forsythia", "butterfly", "swallow", "sprout"], part: "azalea", gar: "flowers", top: "petals", left: ["azalea"], right: ["forsythia"], sky: ["butterflies", "swallows"], line: "낮과 밤의 길이가 같아요. 이제부터 낮이 길어져요." },
    { bg: "#fdf0f4", nav: "홍매색", b1: "분홍", motifs: ["cherry", "swallow", "sprout", "kite"], part: "cherry", gar: "flowers", top: "petals", left: ["cherry"], right: ["sprout"], sky: ["swallows", "kite"], line: "하늘이 맑고 밝아져요. 벚꽃이 흩날리고 나무 심기 좋은 때." },
    { bg: "#f2f6ea", nav: "춘유록", b1: "연두", motifs: ["umbrella", "tulip", "strawberry", "seedling", "cherry"], part: "rainpetal", gar: "flowers", top: "petals", left: ["tulip"], right: ["strawberry"], sky: ["swallows"], line: "곡식을 기르는 봄비가 내려요." },
    { bg: "#eef7ea", nav: "초록", b1: "유록", motifs: ["strawberry", "tulip", "iris", "butterfly", "dandelion"], part: "dandelion", gar: "bunting", top: "grass", left: ["iris"], right: ["strawberry"], sky: ["butterflies"], line: "여름이 들어서요. 초록이 하루하루 짙어져요." },
    { bg: "#f3f6e4", nav: "명록", b1: "송화색", motifs: ["barley", "seedling", "rose", "dandelion", "sprout"], part: "dandelion", gar: "bunting", top: "grass", left: ["rose"], right: ["barley"], sky: ["swallows"], line: "햇볕이 넉넉해 모든 것이 자라 가득 차요." },
    { bg: "#f6f4e2", nav: "감람색", b1: "치자색", motifs: ["barley", "seedling", "corn", "frog"], part: "none", gar: "bunting", top: "grass", left: ["barley"], right: ["seedling"], sky: ["swallows"], line: "보리는 거두고 벼는 심는, 한 해 중 가장 바쁜 때." },
    { bg: "#eef7fb", nav: "하늘색", b1: "황색", motifs: ["sunflower", "watermelon", "hydrangea", "fan"], part: "sparkle", gar: "bunting", top: "grass", left: ["sunflower"], right: ["hydrangea"], sky: [], line: "낮이 가장 긴 날. 해가 하늘 가장 높이 떠요." },
    { bg: "#ebf3f8", nav: "벽색", b1: "담청", motifs: ["umbrella", "hydrangea", "cicada", "frog"], part: "rain2", gar: "bunting", top: "grass", left: ["hydrangea"], right: ["umbrella"], sky: [], line: "작은 더위. 장마가 시작되고 매미가 울기 시작해요." },
    { bg: "#eaf7f4", nav: "청록", b1: "옥색", motifs: ["watermelon", "bingsu", "fan", "icecream", "cicada"], part: "firefly", gar: "bunting", top: "none", left: ["watermelon"], right: ["fan"], sky: [], line: "큰 더위. 수박, 빙수, 부채의 계절이에요." },
    { bg: "#f4f5e6", nav: "녹두색", b1: "호박색", motifs: ["dragonfly", "corn", "sunflower", "lotus"], part: "none", gar: "leavesG", top: "grass", left: ["lotus"], right: ["corn"], sky: ["dragonflies"], line: "가을이 들어서요. 아침저녁 바람 결이 달라져요." },
    { bg: "#f6f2e6", nav: "황토", b1: "치자색", motifs: ["dragonfly", "cosmos", "lotus", "corn"], part: "none", gar: "leavesG", top: "grass", left: ["cosmos"], right: ["lotus"], sky: ["dragonflies"], line: "더위가 그쳐요. \"처서가 지나면 모기 입이 비뚤어진다\"고 해요." },
    { bg: "#f2f5f2", nav: "옥색", b1: "담청", motifs: ["cosmos", "dragonfly", "chestnut", "barley"], part: "dew", gar: "leavesG", top: "frost", left: ["cosmos"], right: ["chestnut"], sky: ["dragonflies"], line: "풀잎에 하얀 이슬이 맺혀요." },
    { bg: "#f8f0e2", nav: "호박색", b1: "감국색", motifs: ["persimmon", "chestnut", "acorn", "barley", "scarecrow"], part: "leafFew", gar: "leaves", top: "leaves", left: ["scarecrow"], right: ["persimmon"], sky: ["dragonflies"], line: "다시 낮과 밤이 같아져요. 들판이 누렇게 익어 가요." },
    { bg: "#faefe4", nav: "다홍", b1: "등색", motifs: ["maple", "mapleO", "mum", "acorn"], part: "leaves", gar: "leaves", top: "leaves", left: ["mum"], right: ["acorn"], sky: [], line: "찬 이슬이 내려요. 단풍이 들기 시작해요." },
    { bg: "#f8ece2", nav: "석간주", b1: "장단", motifs: ["maple", "ginkgo", "persimmon", "mapleO", "mum"], part: "leaves2", gar: "leaves", top: "leaves", left: ["persimmon"], right: ["mum"], sky: [], line: "서리가 내리기 시작해요. 단풍이 가장 고울 때." },
    { bg: "#f1ede8", nav: "갈색", b1: "황토", motifs: ["goguma", "tangerine", "persimmon", "mitten", "ginkgo"], part: "ginkgo", gar: "lights", top: "frost", left: ["goguma"], right: ["tangerine"], sky: [], line: "겨울이 들어서요. 김장하는 때예요." },
    { bg: "#edf1f6", nav: "숙람", b1: "담청", motifs: ["flake", "mitten", "bungeo", "goguma"], part: "snowLight", gar: "lights", top: "snow", left: ["bungeo"], right: ["goguma"], sky: [], line: "첫눈이 내린다는 때. 붕어빵 냄새가 골목에 번져요." },
    { bg: "#eaf0f7", nav: "남색", b1: "쪽빛", motifs: ["flake", "snowman", "mitten", "tree"], part: "snow2", gar: "lights", top: "snow", left: ["snowman"], right: ["tree"], sky: [], line: "눈이 많이 내리는 때." },
    { bg: "#e7ebf3", nav: "감색", b1: "연지색", motifs: ["patjuk", "flake", "tangerine", "star"], part: "snowLight", gar: "stars", top: "snow", left: ["patjuk"], right: ["tangerine"], sky: [], line: "밤이 가장 긴 날. 팥죽을 쑤어 나쁜 기운을 쫓아요." },
  ];
  TRAD.push(["갈색", "#966147"]);

  // ---------- 그날 이벤트 꾸밈 ----------
  // 빈 칸은 절기 바탕을 그대로 써요. dark: 바탕이 어두운 날
  const EV = {
    newyear: { icon: "sunrise", nav: "다홍", b1: "황색", bg: "#fbf3e6", motifs: ["sunrise", "bokjumeoni", "tteokguk", "kite"], part: "confetti", gar: "bunting", left: ["tteokguk"], right: ["bokjumeoni"], sky: ["kite", "fireworks"], line: "새해 첫날. 올해도 우리 둘이 건강하고 행복하게!" },
    seollal: { icon: "bokjumeoni", nav: "다홍", b1: "청록", bg: "#fbf1e8", motifs: ["bokjumeoni", "tteokguk", "yut", "kite", "cheongsa"], part: "confetti", gar: "lanterns", left: ["tteokguk"], right: ["bokjumeoni"], sky: ["kite"], hat: ["hatBokgeon", "hatJobawi"], line: "설날. 새해 복 많이 받아요! 떡국 한 그릇에 한 살 더." },
    seollal2: { icon: "tteokguk", nav: "다홍", b1: "청록", bg: "#fbf3ea", motifs: ["bokjumeoni", "tteokguk", "yut", "kite"], part: "confetti", gar: "lanterns", left: ["yut"], right: ["tteokguk"], sky: ["kite"], hat: ["hatBokgeon", "hatJobawi"], line: "설 연휴. 윷놀이 한 판 어때요?" },
    daeboreum: { icon: "fullmoon", nav: "쪽빛", b1: "치자색", bg: "#f1f0f6", motifs: ["fullmoon", "nuts", "kite", "star"], part: "sparkle", gar: "lanterns", left: ["nuts"], right: ["fullmoon"], sky: ["kite"], line: "정월대보름. 부럼 깨물고, 보름달에 소원 빌어요." },
    samjinnal: { icon: "swallow", nav: "진달래색", b1: "분홍", motifs: ["swallow", "azalea", "butterfly"], part: "azalea", gar: "flowers", sky: ["swallows"], line: "삼짇날. 강남 갔던 제비가 돌아와요. 진달래 화전 부치는 날." },
    valentine: { icon: "choco", nav: "연지색", b1: "분홍", bg: "#fbeef1", motifs: ["choco", "heart", "heartP", "rose"], part: "hearts", gar: "hearts", left: ["choco"], right: ["heart"], sky: ["balloons"], line: "밸런타인데이. 달콤한 초콜릿과 마음을 나눠요." },
    whiteday: { icon: "lollipop", nav: "분홍", b1: "하늘색", bg: "#f6f1fa", motifs: ["lollipop", "heartP", "heart"], part: "hearts", gar: "hearts", left: ["lollipop"], right: ["heartP"], sky: ["balloons"], line: "화이트데이. 사탕처럼 달달한 하루." },
    blackday: { icon: "jjajang", nav: "먹색", b1: "은회색", bg: "#efede9", motifs: ["jjajang"], part: "none", gar: "bunting", left: ["jjajang"], line: "블랙데이. 우리는 커플이니까 짜장면은 둘이 같이 먹어요." },
    roseday: { icon: "rose", nav: "연지색", b1: "분홍", bg: "#fbeef0", motifs: ["rose", "heart"], part: "rosepetal", gar: "flowers", left: ["rose"], right: ["rose"], line: "로즈데이. 장미 한 송이를 건네는 날." },
    kissday: { icon: "lips", nav: "홍매색", b1: "분홍", motifs: ["lips", "heart", "heartP"], part: "hearts", gar: "hearts", left: ["heart"], right: ["lips"], line: "키스데이. 쪽!" },
    silverday: { icon: "ring", nav: "은회색", b1: "담청", motifs: ["ring", "heart", "star"], part: "sparkle", gar: "stars", right: ["ring"], line: "실버데이. 은반지로 마음을 약속해요." },
    greenday: { icon: "sprout", nav: "초록", b1: "연두", motifs: ["sprout", "heart"], part: "none", gar: "leavesG", line: "그린데이. 초록 숲으로 산책 가요." },
    photoday: { icon: "camera", nav: "벽색", b1: "치자색", motifs: ["camera", "heart", "star"], part: "flash", gar: "bunting", right: ["camera"], line: "포토데이. 둘이 같이 사진 한 장 꼭 찍기!" },
    wineday: { icon: "wine", nav: "포도색", b1: "연지색", bg: "#f5eef1", motifs: ["wine", "heart", "star"], part: "none", gar: "lights", right: ["wine"], line: "와인데이. 오늘 밤엔 와인 한 잔." },
    movieday: { icon: "popcorn", nav: "다홍", b1: "황색", motifs: ["popcorn", "star", "heart"], part: "none", gar: "lights", right: ["popcorn"], line: "무비데이. 팝콘 들고 영화 보러 가요." },
    hugday: { icon: "heart", nav: "연지색", b1: "분홍", motifs: ["heart", "heartP", "mitten"], part: "hearts", gar: "hearts", line: "허그데이. 꼭 안아 주세요." },
    diaryday: { icon: "diary", nav: "자주", b1: "분홍", motifs: ["diary", "heart", "star"], part: "none", gar: "hearts", right: ["diary"], line: "다이어리데이. 새 다이어리에 우리 계획을 써 봐요." },
    coupleday: { icon: "heart", nav: "연지색", b1: "분홍", motifs: ["heart", "ring", "rose"], part: "hearts", gar: "hearts", line: "부부의 날. 둘이 하나 되는 날." },
    samil: { icon: "taegukgi", nav: "청색", b1: "백색", bg: "#f3f3f6", motifs: ["taegukgi", "mugunghwa"], part: "none", gar: "flags", left: ["mugunghwa"], right: ["taegukgi"], line: "삼일절. 대한 독립 만세! 태극기를 달아요." },
    porkday: { icon: "pork", nav: "등색", b1: "살구색", motifs: ["pork"], part: "none", gar: "bunting", right: ["pork"], line: "삼겹살데이. 지글지글, 오늘 저녁은 정해졌어요." },
    aprilfools: { icon: "ghost", nav: "보라", b1: "송화색", motifs: ["ghost", "star", "heart"], part: "confetti", gar: "bunting", line: "만우절. 오늘 하는 말은 다 거짓말… 일 수도?", fool: true },
    arborday: { icon: "sprout", nav: "초록", b1: "연두", bg: "#eef6e8", motifs: ["sprout", "tree", "seedling"], part: "none", gar: "leavesG", left: ["sprout"], right: ["tree"], line: "식목일. 나무 한 그루 심는 날." },
    hansik: { icon: "sprout", nav: "녹두색", b1: "소색", motifs: ["sprout", "cherry"], part: "cherry", gar: "flowers", line: "한식. 불을 피우지 않고 찬 음식을 먹던 날." },
    earthday: { icon: "earth", nav: "청록", b1: "연두", motifs: ["earth", "sprout", "wave"], part: "none", gar: "leavesG", right: ["earth"], line: "지구의 날. 저녁 8시, 10분 동안 불을 꺼요." },
    laborday: { icon: "coffee", nav: "황토", b1: "치자색", motifs: ["coffee", "books"], part: "none", gar: "bunting", right: ["coffee"], line: "노동절. 오늘은 푹 쉬어요. 고생 많았어요." },
    childrenday: { icon: "pinwheel", nav: "벽색", b1: "황색", bg: "#f0f6fb", motifs: ["pinwheel", "balloon", "plane", "star"], part: "confetti", gar: "bunting", left: ["pinwheel"], right: ["balloon"], sky: ["balloons", "plane"], hat: ["partyHat", "partyHat"], line: "어린이날. 마음만은 우리도 어린이!" },
    parentsday: { icon: "carnation", nav: "연지색", b1: "분홍", motifs: ["carnation", "heart"], part: "none", gar: "flowers", left: ["carnation"], right: ["carnation"], line: "어버이날. 부모님께 카네이션과 전화 한 통." },
    teachersday: { icon: "books", nav: "숙람", b1: "분홍", motifs: ["books", "carnation"], part: "none", gar: "flowers", right: ["books"], line: "스승의 날. 고마운 선생님을 떠올려요." },
    buddha: { icon: "yeondeung", nav: "자주", b1: "치자색", bg: "#f8f0f3", motifs: ["yeondeung", "lotus"], part: "lanternUp", gar: "yeondeung", left: ["lotus"], right: ["yeondeung"], line: "부처님오신날. 연등이 거리를 밝혀요." },
    seaday: { icon: "whale", nav: "청색", b1: "하늘색", motifs: ["whale", "wave"], part: "bubbles", gar: "bunting", right: ["whale"], line: "바다의 날." },
    envday: { icon: "earth", nav: "초록", b1: "연두", motifs: ["earth", "sprout"], part: "none", gar: "leavesG", line: "환경의 날. 텀블러 챙기기!" },
    dano: { icon: "iris", nav: "청록", b1: "진달래색", motifs: ["iris", "fan", "swing"], part: "none", gar: "bunting", left: ["swing"], right: ["iris"], line: "단오. 창포물에 머리 감고 그네 뛰는 날. 부채를 선물해요." },
    memorialday: { icon: "mumW", nav: "먹색", b1: "백색", bg: "#f1f1f2", motifs: ["mumW", "taegukgi"], part: "none", gar: "none", left: ["mumW"], right: ["taegukgi"], solemn: true, line: "현충일. 나라를 지킨 분들을 기리며, 오전 10시 묵념." },
    korwar: { icon: "dove", nav: "회색", b1: "백색", bg: "#f1f1f2", motifs: ["dove", "mumW"], part: "none", gar: "none", right: ["dove"], solemn: true, line: "6·25 전쟁일. 평화를 생각하는 날." },
    chobok: { icon: "samgyetang", nav: "다홍", b1: "황색", motifs: ["samgyetang", "watermelon", "fan"], part: "none", gar: "bunting", left: ["samgyetang"], right: ["watermelon"], line: "초복. 삼계탕 먹고 더위를 이겨요." },
    jungbok: { icon: "samgyetang", nav: "다홍", b1: "황색", motifs: ["samgyetang", "watermelon", "fan"], part: "none", gar: "bunting", left: ["samgyetang"], right: ["fan"], line: "중복. 한여름의 한가운데." },
    malbok: { icon: "watermelon", nav: "다홍", b1: "황색", motifs: ["samgyetang", "watermelon", "bingsu"], part: "none", gar: "bunting", left: ["samgyetang"], right: ["bingsu"], line: "말복. 마지막 복날, 더위야 안녕." },
    constitution: { icon: "scroll", nav: "청색", b1: "백색", motifs: ["scroll", "taegukgi"], part: "none", gar: "flags", right: ["taegukgi"], line: "제헌절. 헌법을 만든 날." },
    chilseok: { icon: "magpie", nav: "군청", b1: "치자색", bg: "#1c2246", dark: true, motifs: ["magpie", "star", "heart"], part: "stars", gar: "stars", sky: ["magpies"], line: "칠석. 견우와 직녀가 까치가 놓은 다리에서 일 년에 한 번 만나는 날." },
    catday: { icon: "cat", nav: "먹색", b1: "치자색", motifs: ["cat", "heart"], part: "none", gar: "bunting", right: ["cat"], line: "세계 고양이의 날. 야옹." },
    liberation: { icon: "taegukgi", nav: "청색", b1: "백색", bg: "#f2f4f8", motifs: ["taegukgi", "mugunghwa", "star"], part: "confetti", gar: "flags", left: ["mugunghwa"], right: ["taegukgi"], sky: ["fireworks"], line: "광복절. 빛을 되찾은 날. 태극기를 달아요." },
    baekjung: { icon: "lotus", nav: "녹두색", b1: "치자색", motifs: ["lotus", "fullmoon"], part: "none", gar: "lanterns", line: "백중. 여름 농사를 마치고 쉬어 가는 날." },
    chuseok: { icon: "fullmoon", nav: "다홍", b1: "청록", bg: "#f8f1e4", motifs: ["fullmoon", "songpyeon", "persimmon", "chestnut", "rabbit"], part: "leafFew", gar: "lanterns", left: ["songpyeon"], right: ["rabbit"], sky: ["fullmoon"], hat: ["hatBokgeon", "hatJobawi"], line: "추석. 더도 말고 덜도 말고 한가위만 같아라!" },
    chuseok2: { icon: "songpyeon", nav: "다홍", b1: "청록", bg: "#f9f3e8", motifs: ["songpyeon", "persimmon", "chestnut", "fullmoon"], part: "leafFew", gar: "lanterns", left: ["persimmon"], right: ["songpyeon"], sky: ["fullmoon"], hat: ["hatBokgeon", "hatJobawi"], line: "추석 연휴. 송편 빚고 보름달 기다려요." },
    armedforces: { icon: "taegukgi", nav: "송록", b1: "백색", motifs: ["taegukgi", "star"], part: "none", gar: "flags", line: "국군의 날." },
    gaecheon: { icon: "taegukgi", nav: "하늘색", b1: "백색", bg: "#eef5fb", motifs: ["taegukgi", "sunrise", "star"], part: "sparkle", gar: "flags", right: ["taegukgi"], line: "개천절. 하늘이 처음 열린 날." },
    hangeul: { icon: "j-h", nav: "먹색", b1: "소색", bg: "#f5f1e6", motifs: ["j-g", "j-n", "j-d", "j-r", "j-m", "j-b", "j-s", "j-o", "j-j", "j-h", "scroll"], part: "hangeul", gar: "flags", right: ["scroll"], line: "한글날. 세종대왕님, 고맙습니다. 우리 글로 마음을 적어요." },
    jungyang: { icon: "mum", nav: "감국색", b1: "황토", motifs: ["mum", "persimmon"], part: "leafFew", gar: "leaves", line: "중양절. 국화전 부치고 높은 곳에 오르는 날." },
    dokdo: { icon: "dokdo", nav: "청색", b1: "하늘색", motifs: ["dokdo", "wave", "taegukgi"], part: "none", gar: "flags", right: ["dokdo"], line: "독도의 날. 독도는 우리 땅." },
    halloween: { icon: "pumpkin", nav: "등색", b1: "보라", bg: "#241b33", dark: true, motifs: ["pumpkin", "ghost", "bat", "hatWitch"], part: "bats", gar: "lights", left: ["pumpkin"], right: ["ghost"], sky: ["bats"], hat: ["hatWitch", "hatWitch"], line: "핼러윈. 트릭 오어 트릿!" },
    pepero: { icon: "pepero", nav: "연지색", b1: "치자색", bg: "#fbf1ea", motifs: ["pepero", "heart", "choco"], part: "pepero", gar: "hearts", left: ["pepero"], right: ["pepero"], line: "빼빼로데이. 빼빼로 게임, 한 판?" },
    // 12월 1~25일은 크리스마스 꾸밈(js/xmas.js)이 화면을 맡아요. 여기 것은 달력 그림·미리보기·끈 경우에 써요
    advent: { icon: "tree", nav: "진초록", b1: "연지색", bg: "#eef2ee", motifs: ["tree", "gift", "flake", "star"], part: "snowLight", gar: "lights", top: "snow", left: ["tree"], right: ["gift"], line: "크리스마스를 기다리는 날들." },
    xmaseve: { icon: "star", nav: "연지색", b1: "진초록", bg: "#1b2440", dark: true, motifs: ["tree", "gift", "star", "flake"], part: "snow", gar: "lights", top: "snow", left: ["tree"], right: ["gift"], line: "크리스마스 이브." },
    xmas: { icon: "tree", nav: "연지색", b1: "진초록", bg: "#1b2440", dark: true, motifs: ["tree", "gift", "star", "flake"], part: "snow2", gar: "lights", top: "snow", left: ["tree"], right: ["gift"], line: "메리 크리스마스!" },
    yearend: { icon: "bigbell", nav: "감색", b1: "금색", bg: "#1b2036", dark: true, motifs: ["bigbell", "star", "sunrise"], part: "confetti", gar: "lights", right: ["bigbell"], sky: ["fireworks"], line: "한 해의 마지막 날. 올해도 고마웠어요. 자정에 보신각 종이 울려요." },
    yearend2: { icon: "star", nav: "감색", b1: "금색", motifs: ["star", "bigbell", "tree"], part: "snowLight", gar: "lights", line: "한 해를 돌아보는 주. 올해 우리에게 있었던 일을 떠올려 봐요." },
    election: { icon: "scroll", nav: "청색", b1: "소색", motifs: ["scroll", "star"], part: "none", gar: "bunting", line: "선거일. 투표하고 놀러 가요." },
  };
  // 절기 당일 이름표 (절기 바탕을 쓰되, 그날임을 알려 줘요)
  const TERM_ICON = ["flake", "camellia", "ipchun", "umbrella", "frog", "azalea", "cherry", "seedling", "strawberry", "barley", "seedling", "sunflower", "umbrella", "watermelon", "dragonfly", "cosmos", "cosmos", "persimmon", "maple", "ginkgo", "goguma", "flake", "snowman", "patjuk"];

  // ---------- 무늬 ----------
  // 64칸 바탕 한 칸에 그림 5~7개를 격자 + 흔들기로 흩어 찍고, 작은 반짝이를 더해요.
  function pattern(motifs, r, dark, solemn) {
    const T = 64, cells = [[2, 2], [24, 4], [45, 2], [6, 24], [28, 26], [47, 24], [3, 45], [24, 46], [44, 44]];
    const items = [];
    const order = shuffle(r, cells).slice(0, Math.min(cells.length, Math.max(5, motifs.length + 2)));
    order.forEach(([x, y], i) => {
      const id = motifs[i % motifs.length]; const [w, h] = A.size(id);
      if (!w) return;
      const s = Math.min(1, 15 / Math.max(w, h)); // 큰 그림은 무늬에서 빼고 작은 것만
      if (s < 1 && w > 15) return;
      items.push([id, x + Math.floor(r() * 4), y + Math.floor(r() * 4)]);
    });
    let sp = "";
    const spc = dark ? "#ffe9a8" : "#ffffff";
    for (let i = 0; i < 7; i++) { const x = Math.floor(r() * 62), y = Math.floor(r() * 62); sp += `<rect x="${x}" y="${y}" width="1" height="1" fill="${spc}" fill-opacity="${dark ? ".7" : ".9"}"/>`; }
    return A.tile(items, T, 2, solemn ? ".14" : dark ? ".38" : ".26", sp);
  }

  // ---------- 오늘의 꾸밈 ----------
  const cache = {};
  function of(date) {
    const d = C.day0(date), k = C.key(d);
    if (cache[k]) return cache[k];
    const r = rng(hash(k));
    const ta = C.termAt(d), t = T[ta.term.i], nt = T[(ta.term.i + 1) % 24];
    const evs = C.events(d), top = evs[0] || null;
    const ev = top && EV[top.id] ? Object.assign({ key: top.id, name: top.name }, EV[top.id]) : null;
    const termDay = top && top.kind === "term" ? top : null;
    // 바탕색은 다음 절기 쪽으로 하루씩 옮겨 가요
    const prog = ta.span ? Math.min(1, ta.daysIn / ta.span) : 0;
    const base = {
      bg: mix(t.bg, nt.bg, prog), nav: trad(t.nav), b1: trad(t.b1),
    };
    const src = ev || t;
    const dark = !!(ev && ev.dark), solemn = !!(ev && ev.solemn);
    const bg = ev && ev.bg ? ev.bg : base.bg;
    const nav = ev && ev.nav ? trad(ev.nav) : base.nav;
    const b1 = ev && ev.b1 ? trad(ev.b1) : base.b1;
    const palette = {
      bg, bg2: dark ? mix(bg, "#000000", 0.25) : mix(bg, "#ffffff", 0.5), nav, navInk: "#fff8ec",
      b1, b2: "#2b1d16", b3: trad(t.b1), accent: nav, ink2: dark ? "#f4ecdc" : "#3a2a20",
    };
    // 장식 줄 색: 그날 색 세 가지를 섞어요
    const garKind = (ev && ev.gar) || t.gar;
    const garColors = shuffle(r, [nav, b1, mix(nav, "#ffffff", 0.45), trad(pick(r, ["치자색", "분홍", "연두", "하늘색", "살구색"]))]);
    // 날리는 것
    const partKind = (ev && ev.part) || t.part;
    // 소품: 이벤트 소품이 있으면 그것, 아니면 절기 후보 중 하루마다 하나씩
    const props = [];
    const L = (ev && ev.left) || t.left || [], R = (ev && ev.right) || t.right || [];
    if (L.length) props.push({ id: pick(r, L), slot: "left" });
    if (R.length) props.push({ id: pick(r, R), slot: "right" });
    const skyList = (ev && ev.sky) || t.sky || [];
    const sky = solemn ? null : skyList.length ? { id: pick(r, skyList) } : (r() < 0.3 && !dark ? { id: pick(r, ["birds", "plane", "balloons", "butterflies"]) } : null);
    const motifs = (ev && ev.motifs) || t.motifs;
    const hat = ev && ev.hat ? { him: ev.hat[0], her: ev.hat[1] } : null;
    // 오늘의 색: 한 해의 날 수로 돌아가며 (이웃한 날은 늘 달라요)
    const doy = Math.round((d - new Date(d.getFullYear(), 0, 1)) / 864e5);
    const tc = TRAD[(doy * 7 + d.getFullYear()) % TRAD.length];
    const title = ev ? ev.name : termDay ? termDay.name : ta.term.name + " 무렵";
    const look = {
      key: k, title, han: termDay ? termDay.han : ev ? "" : ta.term.han, event: !!(ev || termDay),
      line: ev ? ev.line : termDay ? t.line : t.line,
      icon: ev ? ev.icon : TERM_ICON[ta.term.i], term: ta, events: evs,
      palette, dark, solemn, fool: !!(ev && ev.fool), motifs,
      pattern: pattern(motifs, r, dark, solemn), patternSize: 128,
      particles: { kind: partKind === "none" ? "" : partKind, density: 0.7 + r() * 0.6 },
      garland: { kind: solemn ? "none" : garKind, colors: garColors },
      topper: solemn ? "none" : (ev && ev.top) || t.top,
      props, sky, hat, color: { name: tc[0], hex: tc[1] },
      next: ta.next ? { name: ta.next.name, han: ta.next.han, days: Math.round((ta.next.date - d) / 864e5) } : null,
    };
    return (cache[k] = look);
  }
  // 이벤트 하나의 그림 (달력 칸에 써요)
  function iconOf(e) { if (!e) return null; if (EV[e.id]) return EV[e.id].icon; const m = /^term-(\d+)$/.exec(e.id); return m ? TERM_ICON[Number(m[1])] : null; }
  window.DayLooks = { of, iconOf, TRAD, TERMS: T, EV };
})();
