/* 首頁：查價器、價目表分頁、帶入預約頁 */
(function () {
  'use strict';
  var HY = window.HY;
  var $ = function (id) { return document.getElementById(id); };

  function handoff(county, area, airport) {
    try {
      localStorage.setItem(HY.HANDOFF_KEY, JSON.stringify({ county: county, area: area, airport: airport, at: Date.now() }));
    } catch (e) { /* 私密模式等情況：預約頁會使用預設值 */ }
  }

  /* ---------- 查價器 ---------- */
  var qc = $('q-county'), qa = $('q-area'), qair = $('q-airport');
  qc.innerHTML = HY.counties().map(function (c) { return '<option value="' + HY.esc(c) + '">' + HY.esc(HY.t(c)) + '</option>'; }).join('');
  qc.value = '新竹';

  function fillAreas(keep) {
    var areas = HY.areasOf(qc.value);
    qa.innerHTML = areas.map(function (a) { return '<option value="' + HY.esc(a) + '">' + HY.esc(HY.t(a)) + '</option>'; }).join('');
    qa.value = keep && areas.indexOf(keep) >= 0 ? keep : areas[0];
    qa.disabled = HY.isAll(qc.value);
  }

  function updateQuote() {
    var county = qc.value, area = qa.value, ap = qair.value;
    var to = HY.t(HY.AIRPORTS[ap].short);
    $('q-route').innerHTML = '<span class="nobr">' + HY.esc(HY.placeLabel(county, area)) + '</span>' + HY.ICON.arrow + '<span class="nobr">' + HY.esc(to) + '</span>';
    var price = $('q-price');
    var extra = HY.AIRPORTS[ap].extra || 0;
    price.textContent = HY.fmt(HY.priceOf(county, area) + extra);
    price.classList.remove('is-quote');
    /* 查價顯示的是送機價；接機另加，在下方註明 */
    var notes = [];
    if (extra) notes.push(HY.t('含{a}加價 {x}', { a: to, x: HY.fmt(extra) }));
    notes.push(HY.t('接機另加 {x}', { x: HY.fmt(HY.PICKUP_FEE) }));
    var note = notes.join(HY.t('，'));
    $('q-note').textContent = note.charAt(0).toUpperCase() + note.slice(1);
  }

  fillAreas('竹北');
  updateQuote();
  qc.addEventListener('change', function () { fillAreas(); updateQuote(); });
  qa.addEventListener('change', updateQuote);
  qair.addEventListener('change', updateQuote);
  $('q-book').addEventListener('click', function () { handoff(qc.value, qa.value, qair.value); });

  /* ---------- 價目表分頁（鍵盤：左右鍵切換） ---------- */
  var tabs = $('tabs'), rows = $('board-rows'), board = $('board');
  var counties = HY.counties();
  var current = '新竹';

  tabs.innerHTML = counties.map(function (c, i) {
    return '<button type="button" role="tab" class="tab" id="tab-' + i + '" aria-controls="board" data-county="' + HY.esc(c) + '">' + HY.esc(HY.t(c)) + '</button>';
  }).join('');

  function areaList(list) { return list.map(function (a) { return HY.t(a); }).join(HY.t('、')); }

  function selectCounty(c, focus) {
    current = c;
    Array.prototype.forEach.call(tabs.children, function (b) {
      var on = b.getAttribute('data-county') === c;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) { board.setAttribute('aria-labelledby', b.id); if (focus) b.focus(); }
    });
    rows.innerHTML = HY.PRICES[c].map(function (r) {
      return '<a class="board-row" href="booking.html" data-area="' + HY.esc(r[0][0]) + '" aria-label="' + HY.esc(areaList(r[0]) + ' ' + HY.fmt(r[1]) + HY.t('，預約這一區')) + '">' +
        '<span class="board-areas">' + HY.esc(areaList(r[0])) + '</span>' +
        '<span class="board-price data">' + HY.fmt(r[1]) + '<svg class="i i-s" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a>';
    }).join('');
  }

  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('[role="tab"]');
    if (b) selectCounty(b.getAttribute('data-county'));
  });
  tabs.addEventListener('keydown', function (e) {
    var i = counties.indexOf(current);
    if (e.key === 'ArrowRight') { e.preventDefault(); selectCounty(counties[(i + 1) % counties.length], true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); selectCounty(counties[(i - 1 + counties.length) % counties.length], true); }
    if (e.key === 'Home') { e.preventDefault(); selectCounty(counties[0], true); }
    if (e.key === 'End') { e.preventDefault(); selectCounty(counties[counties.length - 1], true); }
  });
  rows.addEventListener('click', function (e) {
    var a = e.target.closest('a.board-row');
    if (a) handoff(current, a.getAttribute('data-area'), 'T1');
  });

  selectCounty('新竹');

  /* 查價器在畫面上時，隱藏底部列（避免同時出現兩個主按鈕） */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      document.body.classList.toggle('quote-in-view', en[0].isIntersecting);
    }, { threshold: 0.25 }).observe($('quote'));
  }
})();
