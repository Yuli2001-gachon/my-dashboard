// 서울 따릉이 대여소 유형 지도
(function () {
  "use strict";

  const COLORS = { 0: "#2a78d6", 1: "#eda100", 2: "#1baf7a", 3: "#e34948" };
  const NAMES = window.CLUSTER_NAMES;
  const CLUSTERS = [0, 1, 2, 3];

  // data.js 열 순서에 맞춰 객체로 바꾸기
  const stations = window.STATIONS.map(function (r) {
    return {
      id: r[0], gu: r[1], cluster: r[2], lat: r[3], lng: r[4],
      daily: r[5], total: r[6], am: r[7], pm: r[8], weekend: r[9]
    };
  });

  // 상위 100곳: 전체 대여소에서 전체이용건수 기준으로 먼저 고름
  const top100 = new Set(
    stations.slice().sort(function (a, b) { return b.total - a.total; })
      .slice(0, 100).map(function (s) { return s.id; })
  );

  const fmtInt = new Intl.NumberFormat("ko-KR");
  const fmt1 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmt3 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

  function mean(list, key) {
    let sum = 0;
    list.forEach(function (s) { sum += s[key]; });
    return list.length ? sum / list.length : NaN;
  }

  function swatch(c) {
    return '<span class="swatch" style="background:' + COLORS[c] + '"></span>';
  }

  // 카드
  const cards = document.getElementById("cards");
  CLUSTERS.forEach(function (c) {
    const n = stations.filter(function (s) { return s.cluster === c; }).length;
    const el = document.createElement("div");
    el.className = "card";
    el.innerHTML =
      '<div class="name">' + swatch(c) + NAMES[c] + '</div>' +
      '<div class="count">' + fmtInt.format(n) + ' <small>곳</small></div>' +
      '<div class="id">군집 ' + c + '</div>';
    cards.appendChild(el);
  });

  // 표
  const tbody = document.querySelector("#stats tbody");
  function row(labelHtml, list, cls) {
    const tr = document.createElement("tr");
    if (cls) tr.className = cls;
    tr.innerHTML =
      '<td><span class="label">' + labelHtml + '</span></td>' +
      '<td class="num">' + fmtInt.format(list.length) + '</td>' +
      '<td class="num">' + fmt1.format(mean(list, "daily")) + '</td>' +
      '<td class="num">' + fmt3.format(mean(list, "am")) + '</td>' +
      '<td class="num">' + fmt3.format(mean(list, "pm")) + '</td>' +
      '<td class="num">' + fmt3.format(mean(list, "weekend")) + '</td>';
    tbody.appendChild(tr);
  }
  CLUSTERS.forEach(function (c) {
    row(swatch(c) + NAMES[c], stations.filter(function (s) { return s.cluster === c; }));
  });
  row("전체 평균", stations, "total");

  // 지도
  const map = L.map("map", { preferCanvas: true }).setView([37.5565, 126.99], 11);
  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 16, attribution: "Tiles &copy; Esri" }
  ).addTo(map);

  const markers = stations.map(function (s) {
    const m = L.circleMarker([s.lat, s.lng], {
      radius: 4.5,
      color: "#ffffff",
      weight: 1,
      fillColor: COLORS[s.cluster],
      fillOpacity: 0.9
    });
    m.bindPopup(
      "<b>대여소번호</b> " + s.id +
      "<br><b>자치구</b> " + s.gu +
      "<br><b>군집</b> " + swatch(s.cluster) + " " + NAMES[s.cluster] +
      "<br><b>일평균이용건수</b> " + fmt1.format(s.daily) + "건"
    );
    m.station = s;
    return m;
  });

  // 필터
  const filterBox = document.getElementById("cluster-filters");
  CLUSTERS.forEach(function (c) {
    const label = document.createElement("label");
    label.innerHTML =
      '<input type="checkbox" class="cluster-cb" value="' + c + '" checked> ' +
      swatch(c) + NAMES[c];
    filterBox.appendChild(label);
  });
  const top100Box = document.getElementById("top100");
  const summary = document.getElementById("visible-summary");

  function update() {
    const on = new Set(
      Array.from(document.querySelectorAll(".cluster-cb:checked")).map(function (el) { return Number(el.value); })
    );
    const onlyTop = top100Box.checked;
    const counts = { 0: 0, 1: 0, 2: 0, 3: 0 };
    let total = 0;

    markers.forEach(function (m) {
      const s = m.station;
      const show = (!onlyTop || top100.has(s.id)) && on.has(s.cluster);
      if (show) {
        counts[s.cluster] += 1;
        total += 1;
        if (!map.hasLayer(m)) m.addTo(map);
      } else if (map.hasLayer(m)) {
        map.removeLayer(m);
      }
    });

    summary.innerHTML =
      "지도에 보이는 대여소 <b>" + fmtInt.format(total) + "곳</b> · " +
      CLUSTERS.map(function (c) {
        return swatch(c) + " " + NAMES[c] + " <b>" + fmtInt.format(counts[c]) + "</b>";
      }).join(" · ");
  }

  document.querySelectorAll(".cluster-cb").forEach(function (el) { el.addEventListener("change", update); });
  top100Box.addEventListener("change", update);
  update();
})();
