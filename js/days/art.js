// ============================================================
// 날마다 꾸밈의 도트 그림 모음  window.DayArt
// - 그림은 글자 칸으로 그려요. 한 글자 = 한 칸, '.' 은 빈칸. 글자마다 색은 아래 PAL (그림마다 c 로 바꿀 수 있어요)
// - 크기는 9~13칸 남짓. 장면에서는 3px, 바탕 무늬·달력에서는 2px 로 찍어요.
// - DayArt.svg(id, 칸크기, 색바꾸기) → <svg> 글, DayArt.uri(...) → CSS 배경 주소
// ============================================================
(function () {
  "use strict";
  const PAL = {
    W: "#ffffff", w: "#fff4f6", K: "#3a2a20", k: "#6b5446", E: "#2b2b35", A: "#9ea3b0", a: "#d4d7df",
    R: "#e3504b", r: "#b83a36", P: "#ff86ad", p: "#ffc7d9", Q: "#d64f8c", T: "#4a2a20",
    O: "#f59b42", o: "#ffd8a8", Y: "#ffd34d", y: "#fff0a8",
    G: "#4e9a5c", g: "#2f6b3b", L: "#9bd46a", l: "#d9f2b8",
    B: "#5b9bd5", b: "#2f5f9e", C: "#8fd3f4", c: "#d9f1fb", V: "#9b7ad8", v: "#d7c8f6",
    N: "#8d5a34", n: "#c99158", S: "#d9c4a3",
  };
  // 그림: [줄...] 또는 { r: [줄...], c: { 글자: 색 } }
  const S = {
    // ----- 봄 -----
    plum: { r: ["........w..", ".......wRw.", "..w.....wN.", ".wRw...NN..", "..wN..N....", "...NNN..w..", "..N....wRw.", ".N......w..", "N.........."], c: { w: "#fff0f3", R: "#e0607a" } },
    forsythia: ["Y..........", ".Y..Y......", "YgY.gY..Y..", ".g..g..YgY.", "..g..g..g..", "...g..g.g..", "....g..gg..", ".....ggg...", "......g...."],
    azalea: ["...QQQ...", "..QPPPQ..", ".QPPYPPQ.", "QPPYYYPPQ", ".QPPYPPQ.", "..QPPPQ..", "...QgQ...", "....g....", "...gg...."],
    cherry: ["..p...p..", ".pPp.pPp.", "..pPPPp..", ".pPPYPPp.", "pPPYYYPPp", ".pPPYPPp.", "..pPPPp..", ".pPp.pPp.", "..p...p.."],
    sprout: [".........", ".LL...LL.", "LLLL.LLLL", ".LLLgLLL.", "....g....", "....g....", "..NNNNN..", ".NNnnnNN."],
    butterfly: ["Q.......Q", "QPQ...QPQ", "QPPQEQPPQ", ".QPPEPPQ.", "..QQEQQ..", ".QPQ.QPQ.", "..Q...Q.."],
    butterflyY: { r: ["Q.......Q", "QPQ...QPQ", "QPPQEQPPQ", ".QPPEPPQ.", "..QQEQQ..", ".QPQ.QPQ.", "..Q...Q.."], c: { Q: "#f0a020", P: "#ffe066" } },
    swallow: ["E.........E", "EE.......EE", ".EEE...EEE.", "..EEERWEE..", "....EWE....", ".....E....."],
    frog: [".GG...GG.", "GWEG.GWEG", "GGGGGGGGG", "GGgggggGG", ".GLLLLLG.", "GGLLLLLGG", "G.GG.GG.G"],
    dandelion: { r: ["..W.W.W..", ".W.WWW.W.", "W.WWWWW.W", ".WWWYWWW.", "W.WWWWW.W", ".W.WWW.W.", "..W.g.W..", "....g....", "....g...."], c: { W: "#f4f6fb" } },
    tulip: [".R.R.R.", ".RRRRR.", ".RrRrR.", "..RRR..", "...G...", ".G.G.G.", "..GGG..", "...G...", "...G..."],
    strawberry: ["..G.G..", ".GGGGG.", "RRRRRRR", "RyRRRyR", "RRRyRRR", ".RyRRR.", "..RRR..", "...R..."],
    umbrella: ["....BBB....", "..BBBBBBB..", ".BBCBBBCBB.", "BBBBBBBBBBB", ".....K.....", ".....K.....", ".....K.....", "...K.K.....", "....K......"],
    ipchun: { r: ["WWW.WWW", "WEW.WEW", "WWW.WWW", "WEW.WEW", "WEW.WWW", "WWW.WEW", "WEW.WEW", "WWW.WWW"], c: { W: "#fff1cf", E: "#2b2b35" } },
    // ----- 여름 -----
    sunflower: ["..YYYYY..", ".YYOOOYY.", "YYONNNOYY", "YONNnNNOY", "YONnNnNOY", "YONNnNNOY", "YYONNNOYY", ".YYOOOYY.", "..YYGYY..", "..G.G.G..", "...GGG..."],
    watermelon: ["GGGGGGGGGGG", "lllllllllll", ".RRRRRRRRR.", "..RERRRER..", "...RRRRR...", "....RER....", ".....R....."],
    fan: ["..RRRRR..", ".RRRRRRB.", "RRRRRRBBB", "RRRRRBBBB", "RRRRBBBBB", "RRRBBBBBB", ".RBBBBBB.", "..BBBBB..", "....N....", "....N....", "....N...."],
    cicada: ["...EEE...", "..EYEYE..", "aaEEEEEaa", "aaaEEEaaa", ".aaEEEaa.", "..aEEEa..", "...EEE...", "....E...."],
    firefly: ["..y..", ".yYy.", "yYWYy", ".yYy.", "..y.."],
    icecream: ["..PPP..", ".PpPPP.", "PPPPPPP", "PPPPPPP", ".nOnOn.", ".OnOnO.", "..nOn..", "..OnO..", "...n..."],
    bingsu: ["...NNN...", "..WNnNW..", ".WWWWWWW.", "WWWcWWcWW", "WWWWWWWWW", ".BBBBBBB.", "..BCBCB..", "...BBB..."],
    wave: ["..CC.....CC", ".CBBC...CBB", "CBBBBC.CBBB", "BBBBBBBBBBB"],
    hydrangea: [".vV.Vv...", "vVCVvVCv.", ".VvVCVvV.", "vCVvVvVCv", ".VvVCVvV.", "..vVvVv..", "....G....", "...GGG...", "..G.G.G.."],
    lotus: [".....P.....", "....PpP....", "..P.PpP.P..", ".PpPPpPPpP.", ".PPpPpPpPP.", "..PPPPPPP..", "GGgGGGGGgGG", ".GGG...GGG."],
    samgyetang: ["..a..a..a..", "...a..a..a.", "..ooooooo..", ".EooonoooE.", "EEEEEEEEEEE", ".EkEEEEEkE.", ".EEEEEEEEE.", "..EEEEEEE.."],
    corn: ["...Y...", "..YYY..", ".YyYyY.", ".YYYYY.", ".YyYyY.", ".YYYYY.", "GYyYyYG", "GGYYYGG", ".GGGGG.", "..GGG..", "...G..."],
    seedling: ["..L.L.L..", ".L.L.L.L.", "..LLLLL..", "...LLL...", "....L....", "CCCCLCCCC", "cCcCcCcCc", "CCCCCCCCC"],
    barley: { r: ["..y.y..", "...O...", "..OyO..", "...O...", "..OyO..", "...O...", "..OyO..", "...O...", "...G...", "..G.G..", "...G..."], c: { O: "#e0a43a" } },
    // ----- 가을 -----
    maple: ["....R....", "...RRR...", "R..RRR..R", "RR.RRR.RR", ".RRRRRRR.", "..RRRRR..", ".RRRRRRR.", "....r....", "....r...."],
    mapleO: { r: ["....O....", "...OOO...", "O..OOO..O", "OO.OOO.OO", ".OOOOOOO.", "..OOOOO..", ".OOOOOOO.", "....N....", "....N...."], c: { O: "#f07a2a" } },
    ginkgo: ["YYYY.YYYY", "YYYYYYYYY", "YYYYYYYYY", ".YYYYYYY.", "..YYYYY..", "...YYY...", "....O....", "....O...."],
    acorn: ["...N...", ".nNNNn.", "nNnNnNn", "NNNNNNN", ".OOOOO.", ".OoOOO.", ".OOOOO.", "..OOO..", "...O..."],
    persimmon: { r: ["...gGg...", "..GgGgG..", ".OOOOOOO.", "OOoOOOOOO", "OOOOOOOOO", "OOOOOOOOO", ".OOOOOOO.", "..OOOOO.."], c: { O: "#f0782a", o: "#ffb070" } },
    chestnut: ["...N...", "..NNN..", ".NnNNN.", "NnNNNNN", "NNNNNNN", "SSSSSSS", ".SSSSS."],
    cosmos: ["....P....", ".P..P..P.", "..P.P.P..", "...PYP...", "PPPYYYPPP", "...PYP...", "..P.P.P..", ".P..G..P.", "....G...."],
    scarecrow: ["....OOO....", "..OOOOOOO..", "....ooo....", "...oEoEo...", "....ooo....", "RRRRRRRRRRR", "y..RRRRR..y", "...RBBBR...", "....BBB....", ".....N.....", ".....N.....", ".....N.....", "....NNN...."],
    dragonfly: ["..a.....a..", ".aaa.R.aaa.", "aaaaRRRaaaa", ".aa.RRR.aa.", ".....R.....", ".....R.....", ".....r....."],
    mum: ["..Y.Y.Y..", ".YYyYyYY.", "Y.YyYyY.Y", ".yYYOYYy.", "YYYOOOYYY", ".yYYOYYy.", "Y.YyYyY.Y", ".YY.G.YY.", "....G...."],
    mumW: { r: ["..W.W.W..", ".WWaWaWW.", "W.WaWaW.W", ".aWWYWWa.", "WWWYYYWWW", ".aWWYWWa.", "W.WaWaW.W", ".WW.G.WW.", "....G...."], c: { W: "#f7f7fb" } },
    rabbit: ["..W.W....", "..WpWp...", "..WpWp...", ".WWWWW...", ".WWEWWP..", "WWWWWW...", "WWWWWWW..", ".WWWWWWW.", "..WW.WW.."],
    songpyeon: { r: [".pp...ll...ww.", "pppp.llll.wwww", "pppp.llll.wwww", "GGGGGGGGGGGGGG"], c: { w: "#f6f1e7" } },
    fullmoon: ["...yyyyy...", "..yyyyyyy..", ".yyyyyyyyy.", "yyyYyyyyyyy", "yyyyyyyYyyy", "yyYyyyyyyyy", "yyyyyyYyyyy", "yyyyyyyyyyy", ".yyyYyyyyy.", "..yyyyyyy..", "...yyyyy..."],
    // ----- 겨울 -----
    flake: { r: ["....W....", ".W..W..W.", "..W.W.W..", "...WWW...", "WWWWWWWWW", "...WWW...", "..W.W.W..", ".W..W..W.", "....W...."], c: { W: "#dfefff" } },
    snowman: ["...EEE...", "...EEE...", "..EEEEE..", "...WWW...", "..WEWEW..", "..WWOWW..", "...WWW...", "..RRRRR..", ".WWWRWWW.", ".WWWEWWW.", ".WWWWWWW.", "..WWWWW.."],
    mitten: ["...PPP.", "..PPPPP", "P.PPPPP", "PPPPPPP", "PPPPPPP", ".PPPPP.", ".PPPPP.", ".WWWWW.", ".WWWWW."],
    patjuk: { r: ["...a...a...", "..a...a....", ".TTTWTTTWT.", "TTWTTTWTTTT", "SSSSSSSSSSS", ".SSSSSSSSS.", "..SSSSSSS..", "...SSSSS..."], c: { T: "#7a2e2a" } },
    tangerine: ["...G...", "..OGO..", ".OOOOO.", "OOoOOOO", "OOOOOOO", ".OOOOO.", "..OOO.."],
    bungeo: ["..nnnnnn...", ".nEnnNnNn.n", "nnnnNnNnnnn", ".nnnnNnNn.n", "..nnnnnn..."],
    goguma: { r: ["..QQQQQ..", ".QQqQQQQ.", "QyyyQQQQQ", "QyyyyQQQ.", ".QQQQQQ.."], c: { Q: "#8c3a52", q: "#b0566e" } },
    camellia: ["..RRRRR..", ".RRrRRRR.", "RRRRYRRRR", "RrRYYYRRR", "RRRRYRRrR", ".RRRRRRR.", "..RRRRR..", "GG.....GG", ".GGG.GGG."],
    // ----- 명절·기념일 -----
    taegukgi: { r: ["aaaaaaaaaaaaaaaaaaaa", "aWWWWWWWWWWWWWWWWWWa", "aWEWEWWWWWWWWWWEWEWa", "aWWEWEWWWWWWWWEWEWWa", "aWEWEWWWRRRRWWWEWEWa", "aWWWWWWRRRRRRWWWWWWa", "aWWWWWRRRRRRBBWWWWWa", "aWWWWWRRBBBBBBWWWWWa", "aWWWWWWBBBBBBWWWWWWa", "aWEWEWWWBBBBWWWEWEWa", "aWWEWEWWWWWWWWEWEWWa", "aWEWEWWWWWWWWWWEWEWa", "aWWWWWWWWWWWWWWWWWWa", "aaaaaaaaaaaaaaaaaaaa"], c: { R: "#cd2e3a", B: "#0047a0", E: "#2b2b35" } },
    mugunghwa: { r: ["..ppppp..", ".ppppppp.", "pppQQQppp", "ppQQyQQpp", "ppQyyyQpp", "ppQQyQQpp", "pppQQQppp", ".ppppppp.", "..ppppp.."], c: { p: "#f3c6e0", Q: "#c2185b" } },
    carnation: [".R.R.R.R.", "RRrRRRrRR", ".RRrRrRR.", "..RRRRR..", "...GGG...", "....G....", "..G.G....", "...GG....", "....G.G..", "....GG...", "....G...."],
    pinwheel: ["R.......B", "RR.....BB", "RRR...BBB", "RRRR.BBBB", "....K....", "YYYY.GGGG", "YYY...GGG", "YY.....GG", "Y.......G", "....N....", "....N...."],
    plane: { r: ["........aaW", ".....aaWWW.", "..aaWWWWa..", "WWWWWWaa...", "...aWa.....", "....a......"], c: { W: "#f8fbff" } },
    balloon: [".RRR.", "RWRRR", "RRRRR", "RRRRR", ".RRR.", "..R..", "..a..", ".a...", "..a..", "..a.."],
    cheongsa: ["...E...", "..EEE..", ".RRRRR.", "BBBBBBB", "BBBBBBB", "ByBBByB", "RRRRRRR", "RyRRRyR", "RRRRRRR", ".RRRRR.", "..Y.Y.."],
    yeondeung: ["....E....", "...PPP...", "..PpPpP..", ".PpPPPpP.", "PpPPPPPpP", "PPPpPpPPP", ".PPPPPPP.", "..GGGGG..", "...Y.Y...", "...Y.Y..."],
    bokjumeoni: ["..Y...Y..", "...YYY...", "...RRR...", "..RRRRR..", ".RRRYRRR.", "RRRYyYRRR", "RRRRYRRRR", "RRRRRRRRR", ".RRRRRRR.", "..RRRRR.."],
    tteokguk: ["...a...a...", "....a...a..", ".WWWGWWYWW.", "WWYWWWGWWWW", "SSSSSSSSSSS", ".SSSSSSSSS.", "..SSSSSSS..", "...SSSSS..."],
    yut: [".n.n.n.n.", ".n.n.n.n.", ".N.n.N.n.", ".n.N.n.N.", ".n.n.n.n.", ".n.n.n.n."],
    kite: { r: ["aRRRRRRRa", "aWWWWWWWa", "aWWWaWWWa", "aWWa.aWWa", "aWWWaWWWa", "aWWWWWWWa", "aBBBBBBBa", "....E....", "...E.....", "....E....", ".....E..."], c: { W: "#fdfaf2" } },
    sunrise: ["......Y......", "..Y...Y...Y..", "....OOOOO....", "Y..OOOOOOO..Y", "..OOOOOOOOO..", "BBBBBBBBBBBBB", "bBbBbBbBbBbBb", "BBBBBBBBBBBBB"],
    heart: [".RR...RR.", "RRRR.RRRR", "RWRRRRRRR", "RRRRRRRRR", ".RRRRRRR.", "..RRRRR..", "...RRR...", "....R...."],
    heartP: { r: [".RR...RR.", "RRRR.RRRR", "RWRRRRRRR", "RRRRRRRRR", ".RRRRRRR.", "..RRRRR..", "...RRR...", "....R...."], c: { R: "#ff7aa8" } },
    choco: { r: ["TTTTTTTTT", "TnnTnnTnT", "TTTTTTTTT", "TnnTnnTnT", "TTTTTTTTT", "RRRRRRRRR", "RRYRRRYRR"], c: { T: "#5a321f", n: "#7c4a2d" } },
    lollipop: [".PPPPP.", "PWWWWWP", "PWPPPWP", "PWPWPWP", "PWPPPWP", "PWWWWWP", ".PPPPP.", "...a...", "...a...", "...a..."],
    jjajang: { r: ["....N...N..", "....N..N...", ".TTTYTTTGT.", "TTYTTTYTTTT", "WWWWWWWWWWW", ".WbWWWWWbW.", "..WWWWWWW.."], c: { T: "#2b1d16" } },
    rose: ["..RRR..", ".RrRrR.", "RRrRRrR", "RrRRRrR", ".RRrRR.", "..RRR..", "...G...", ".GGG...", "...G...", "...GGG.", "...G..."],
    lips: [".RRR.RRR.", "RRRRRRRRR", "RrrrrrrrR", ".RRRRRRR.", "..RRRRR.."],
    ring: ["...CWC...", "....C....", "..aaaaa..", ".a.....a.", "a.......a", "a.......a", ".a.....a.", "..aaaaa.."],
    camera: ["..EEE......", "EEEEEEEEEEE", "EaaEEEEEaaE", "EaaEwwwEaaE", "EaaEwbwEaaE", "EaaEwwwEaaE", "EaaaEEEaaaE", "EEEEEEEEEEE"],
    wine: { r: ["a.....a", "a.....a", "aQQQQQa", ".QQQQQ.", "..QQQ..", "...a...", "...a...", "...a...", "..aaa.."], c: { Q: "#8b1e3f" } },
    popcorn: ["..W.W.W..", ".WyWWyWW.", "WWWyWWWyW", "RWRWRWRWR", "RWRWRWRWR", "RWRWRWRWR", "RWRWRWRWR", ".RWRWRWR."],
    diary: { r: ["QQQQQQQQ.", "QPPPPPPQw", "QPRPRPPQw", "QPRRRPPQw", "QPPRPPPQw", "QPPPPPPQw", "QPPPPPPQw", "QQQQQQQQw", ".wwwwwwww"], c: { w: "#f3ece0" } },
    pepero: { r: ["..T.T.T..", "..T.T.T..", "..T.T.T..", "..T.T.T..", "..n.n.n..", "..n.n.n..", ".RRRRRRR.", ".RWWWWWR.", ".RRRRRRR.", ".RRRRRRR."], c: { T: "#5a321f" } },
    pumpkin: ["....G....", "..OONOO..", ".OEONOEO.", "OOOONOOOO", "OOEEEEEOO", ".OOOOOOO.", "..OOOOO.."],
    ghost: { r: ["..WWWWW..", ".WWWWWWW.", "WWEWWWEWW", "WWEWWWEWW", "WWWWWWWWW", "WWWWEWWWW", "WWWWWWWWW", "WWWWWWWWW", "W.WW.WW.W"], c: { W: "#f2f3fa" } },
    bat: ["E...E.E...E", "EE..EEE..EE", "EEEEEEEEEEE", ".EEE.E.EEE.", "..E.....E.."],
    dokdo: ["...G.........", "..GGG....G...", ".GGgGG..GGG..", "GGgGGGG.GgGG.", "AAAAAAAAAAAA.", "BBBBBBBBBBBBB", "bBbBbBbBbBbBb"],
    books: ["BBBBBBBB.", "BwwwwwwB.", "BBBBBBBB.", ".RRRRRRRR", ".RwwwwwwR", ".RRRRRRRR"],
    coffee: ["..a.a....", "...a.a...", "WWWWWW...", "WNNNNWW..", "WWWWWW.W.", "WWWWWWW..", ".WWWW....", "SSSSSSS.."],
    earth: ["..BBBBB..", ".BGGBBBB.", "BGGGBBGBB", "BBGGBGGGB", "BBBBBGGBB", "BGGBBBBBB", "BBGGGBBBB", ".BBGBBBB.", "..BBBBB.."],
    whale: [".......C.C...", "........C....", "..BBBBBBB....", ".BEBBBBBBB.BB", "BBBBBBBBBBBB.", "BccccccBBB.BB", ".BBBBBBBB...."],
    cat: ["E.....E..", "EE...EE..", "EEEEEEE..", "EYEEEYE..", "EEEPEEE.E", ".EEEEE..E", ".EEEEEEE.", ".EE.EE..."],
    pork: { r: ["ppppppppppp", "WWWWWWWWWWW", "ppppppppppp", "WWWWWWWWWWW", "NNNNNNNNNNN"], c: { p: "#f0a0a0", W: "#fbeee6" } },
    dove: { r: ["...WW......", "..WEWW.....", "OWWWWW..WW.", "...WWWWWWW.", "....WWWWW..", ".....WGW...", "......G...."], c: { W: "#f4f6fb" } },
    scroll: [".NNNNNNN.", "NoooooooN", ".oEEEEEo.", ".ooooooo.", ".oEEEEoo.", ".ooooooo.", ".oEEEEEo.", "NoooooooN", ".NNNNNNN."],
    swing: ["NNNNNNNNN", "..a...a..", "..a...a..", "..a...a..", "..a...a..", "..a...a..", "..NNNNN.."],
    iris: ["...V...", "..VvV..", ".V.V.V.", "V..V..V", "...Y...", "...G...", ".G.G...", "..GG.G.", "...GG..", "...G...", "...G..."],
    nuts: [".NNN..SS.", "NnNnN.SSS", "NNnNN.SS.", ".NNN..SS."],
    magpie: [".EE........", "EEEE.......", ".EWEEEE....", "..WWWEEEEEE", "...WWEEE...", "....E.E...."],
    star: [".....Y.....", ".....Y.....", "....YYY....", "YYYYYYYYYYY", ".YYYYYYYYY.", "..YYYYYYY..", "..YYY.YYY..", ".YY.....YY."],
    bigbell: { r: [".....N.....", "....NNN....", "...nnnnn...", "..nnNnNnn..", "..nnnnnnn..", "..nNnnnNn..", ".nnnnnnnnn.", ".nnnYYYnnn.", "nnnnnnnnnnn", "NNNNNNNNNNN"], c: { n: "#b98a3e", N: "#7a5a26" } },
    sheep: [".WWWWW...", "WWWWWWWa.", "WWWWWWaEa", "WWWWWWaaa", ".WWWWW...", ".E.E.E.E."],
    gift: ["..RR.RR..", "..R.R.R..", "...RRR...", "GGGGYGGGG", "GgGGYGGgG", "YYYYYYYYY", "GGGGYGGGG", "GgGGYGGgG", "GGGGYGGGG"],
    tree: ["....Y....", "...GGG...", "..GRGGG..", "...GGG...", "..GGBGG..", ".GGGGGGG.", "..GGGYG..", ".GRGGGGG.", "GGGGGGBGG", "....N....", "...NNN..."],
    // 한글 자모 (5×5)
    "j-g": ["EEEEE", "....E", "....E", "....E", "....E"], "j-n": ["E....", "E....", "E....", "E....", "EEEEE"], "j-d": ["EEEEE", "E....", "E....", "E....", "EEEEE"],
    "j-r": ["EEEEE", "....E", "EEEEE", "E....", "EEEEE"], "j-m": ["EEEEE", "E...E", "E...E", "E...E", "EEEEE"], "j-b": ["E...E", "E...E", "EEEEE", "E...E", "EEEEE"],
    "j-s": ["..E..", "..E..", ".E.E.", "E...E", "E...E"], "j-o": [".EEE.", "E...E", "E...E", "E...E", ".EEE."], "j-j": ["EEEEE", "..E..", ".E.E.", "E...E", "E...E"], "j-h": ["..E..", "EEEEE", ".EEE.", "E...E", ".EEE."],
    // 사람 머리에 씌우는 모자 (7×5): 설·추석 복건·조바위, 핼러윈 마녀 모자
    hatBokgeon: ["..EEE..", ".EEEEE.", "EEEEEEE", "EbEbEbE", "EEEEEEE"],
    hatJobawi: ["...Y...", ".QQQQQ.", "QPQYQPQ", "QQQQQQQ", ".R...R."],
    hatWitch: ["....E..", "...EE..", "...EEE.", "..EEEE.", "..VVVV.", "EEEEEEE"],
  };

  // 줄 길이를 맞춰요 (짧은 줄은 오른쪽을 빈칸으로)
  const DEF = {};
  Object.keys(S).forEach((id) => {
    const s = Array.isArray(S[id]) ? { r: S[id], c: {} } : S[id];
    const w = Math.max(...s.r.map((x) => x.length));
    DEF[id] = { r: s.r.map((x) => x.padEnd(w, ".")), c: s.c || {}, w, h: s.r.length };
  });

  // 같은 글자가 이어진 칸은 한 네모로 묶어서 SVG 를 가볍게 해요
  function rects(id, over, ox, oy, op) {
    const d = DEF[id]; if (!d) return "";
    const col = Object.assign({}, PAL, d.c, over || {});
    let out = "";
    d.r.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        if (ch === "." || !col[ch]) { x++; continue; }
        let e = x + 1; while (e < row.length && row[e] === ch) e++;
        out += `<rect x="${x + (ox || 0)}" y="${y + (oy || 0)}" width="${e - x}" height="1" fill="${col[ch]}"${op ? ` fill-opacity="${op}"` : ""}/>`;
        x = e;
      }
    });
    return out;
  }
  function svg(id, scale, over, cls) {
    const d = DEF[id]; if (!d) return "";
    const s = scale || 3;
    return `<svg class="${cls || "px"}" width="${d.w * s}" height="${d.h * s}" viewBox="0 0 ${d.w} ${d.h}" shape-rendering="crispEdges">${rects(id, over)}</svg>`;
  }
  const enc = (str) => `url("data:image/svg+xml,${encodeURIComponent(str).replace(/'/g, "%27")}")`;
  function uri(id, scale, over) {
    const d = DEF[id]; if (!d) return "";
    const s = scale || 2;
    return enc(`<svg xmlns="http://www.w3.org/2000/svg" width="${d.w * s}" height="${d.h * s}" viewBox="0 0 ${d.w} ${d.h}" shape-rendering="crispEdges">${rects(id, over)}</svg>`);
  }
  // 바탕 무늬: 그림 여러 개를 한 칸(T×T)에 흩어 찍어요. items: [[id, x, y, 색바꾸기]]
  function tile(items, T, scale, op, extra) {
    let body = "";
    items.forEach(([id, x, y, over]) => { body += rects(id, over, x, y, op); });
    return enc(`<svg xmlns="http://www.w3.org/2000/svg" width="${T * scale}" height="${T * scale}" viewBox="0 0 ${T} ${T}" shape-rendering="crispEdges">${body}${extra || ""}</svg>`);
  }
  const size = (id) => (DEF[id] ? [DEF[id].w, DEF[id].h] : [0, 0]);
  window.DayArt = { PAL, DEF, ids: Object.keys(DEF), svg, uri, tile, rects, size, enc };
})();
