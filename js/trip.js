// ============================================================
// 여행 화면: 지도에서 핀을 누르면 그곳의 여행 화면이 앱 안에 꽉 차게 떠요.
// - 삿포로: 따로 만든 삿포로 여행 누리집을 그대로 띄워요 (그 저장소는 건드리지 않아요).
// - 나머지 곳: 삿포로 누리집과 같은 디자인으로 만든 trip.html 을 띄워요 (자료는 data/trips/<곳>.js).
// - 둘이 같이 쓰는 것(여행 날짜, 찜, 체크)은 이 앱의 기록에 들어가요. trip.html 이 parent.Store 로 읽고 써요.
//   (pairs 에 "tp:<곳>:plan / star / chk / own", "mv:<곳>")
// - 뒤로 가기: 화면 안의 자세히 보기 창이 먼저 닫히고, 그다음 여행 화면이 닫혀요.
// ============================================================
(function () {
  "use strict";
  const SAPPORO = "https://hong-seok-young.github.io/sapporo-trip/";
  let root = null, frame = null, bar = null, P = null;
  const me = () => (window.Store && Store.me()) || "";

  function ensure() {
    if (root) return;
    root = document.createElement("div");
    root.className = "modal trip"; root.id = "tripPage"; root.hidden = true;
    root.innerHTML = `<div class="trip-bar" id="tripBar"><b id="tripName"></b><a id="tripOut" target="_blank" rel="noopener">새 창으로 ↗</a></div>`;
    document.body.appendChild(root);
    bar = root.querySelector("#tripBar");
    // 닫히면(뒤로 가기) 화면을 비워서 폰 메모리를 아껴요
    new MutationObserver(() => {
      const on = !root.hidden && !root.classList.contains("closing");
      document.body.classList.toggle("trip-on", on);
      if (root.hidden && frame) { frame.remove(); frame = null; P = null; }
    }).observe(root, { attributes: true, attributeFilter: ["hidden", "class"] });
  }
  function open(place) {
    if (!me() || !place) return;
    ensure();
    P = place;
    const sap = place.id === "sapporo";
    const url = sap ? SAPPORO : `trip.html?id=${encodeURIComponent(place.id)}`;
    bar.hidden = !sap;
    root.classList.toggle("ext", sap);
    document.getElementById("tripName").textContent = `${place.name} 여행`;
    document.getElementById("tripOut").href = url;
    // 화면은 열 때마다 새로 만들어요. 있던 것의 주소만 바꾸면 방문 기록이 하나 더 쌓여서 뒤로 가기가 꼬여요.
    if (frame) frame.remove();
    frame = document.createElement("iframe");
    frame.className = "trip-frame"; frame.id = "tripFrame"; frame.title = `${place.name} 여행`;
    frame.setAttribute("allow", "clipboard-write");
    frame.src = url;
    root.appendChild(frame);
    root.classList.remove("closing");
    root.hidden = false;
    document.body.classList.add("no-scroll");
    document.dispatchEvent(new Event("hsd:layer"));
  }
  // 상대가 바꾼 찜·체크가 오면 열린 화면을 다시 그려요
  if (window.Store) Store.onChange(() => {
    if (!root || root.hidden || !frame) return;
    try { const w = frame.contentWindow; if (w && w.TV && w.TV.refresh) w.TV.refresh(); } catch (e) { /* 다른 곳 화면이면 그냥 둬요 */ }
  });
  window.Trip = {
    open,
    back: () => history.back(),
    place: () => P,
    isOpen: () => !!(root && !root.hidden),
  };
})();
