/* 共用資料與工具：價目、機場、車種、格式化、送出（尚未串接後端） */
window.HY = (function () {
  'use strict';

  /* 語言：<html lang="ja"> 用日文字典（i18n-ja.js），<html lang="en"> 用英文字典（i18n-en.js），其他用中文原文。
     t('中文原文 {n}', { n: 3 })：查字典，找不到就用原文；{名稱} 會換成對應的值 */
  var htmlLang = document.documentElement.lang || '';
  var LANG = /^ja/i.test(htmlLang) ? 'ja' : (/^en/i.test(htmlLang) ? 'en' : 'zh');
  function t(s, v) {
    var dict = LANG === 'ja' ? (window.HY_I18N_JA || {}) : (LANG === 'en' ? (window.HY_I18N_EN || {}) : {});
    var r = Object.prototype.hasOwnProperty.call(dict, s) ? dict[s] : s;
    if (v) r = String(r).replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined ? v[k] : m; });
    return r;
  }

  /* 各縣市 → 桃園機場，每車單趟（來源：店家價目表）。雙北不分鄉鎮區，以「全區」表示 */
  var ALL = '全區';
  var PRICES = {
    '台北': [[[ALL], 1100]],
    '新北': [[[ALL], 1100]],
    '新竹': [[['新豐', '湖口', '新埔'], 1100], [['竹北', '關西', '芎林'], 1200], [['東區', '北區'], 1300], [['竹東', '寶山', '香山'], 1400]],
    '苗栗': [[['頭份', '竹南'], 1700], [['造橋', '頭屋', '後龍', '公館', '苗栗市'], 2000], [['通霄', '銅鑼', '苑裡', '三義'], 2300]],
    '台中': [[['大甲', '大安', '后里', '外埔'], 2500], [['清水', '神岡', '豐原'], 2600], [['梧棲', '沙鹿', '北屯', '大雅', '西屯', '潭子', '太平'], 2700], [['南屯', '西區', '北區', '中區'], 2800], [['南區', '大里', '大肚', '龍井', '烏日'], 2900]],
    '彰化': [[['員林', '田中', '二林', '溪湖', '北斗'], 3300], [['彰化市', '鹿港', '和美'], 3400]],
    '雲林': [[['麥寮', '崙背', '西螺', '莿桐', '二崙', '林內'], 3500], [['台西', '虎尾', '元長', '東勢', '土庫', '大埤', '褒忠', '斗南', '斗六'], 3700], [['四湖', '口湖', '水林', '古坑', '北港'], 3900]],
    '嘉義': [[['新港', '民雄', '大林'], 4100], [['太保', '嘉義市'], 4300], [['水上', '中埔', '朴子', '布袋', '東石'], 4500]],
    '台南': [[['下營', '鹽水', '柳營', '新營', '六甲', '麻豆', '安定', '官田', '新市', '善化', '山上'], 4900], [['安南', '北區', '永康', '安平', '中西區', '東區', '仁德', '歸仁'], 5100]]
  };

  var AIRPORTS = {
    T1: { name: '桃園機場 第一航廈', short: '桃園 T1' },
    T2: { name: '桃園機場 第二航廈', short: '桃園 T2' },
    T3: { name: '桃園機場 第三航廈', short: '桃園 T3' },
    /* extra：此機場每趟在價目表上另加的金額 */
    TSA: { name: '台北松山機場', short: '松山機場', extra: 600 },
    RMQ: { name: '台中國際機場', short: '台中機場', extra: 700 }
  };

  /* 六種車款。quote: true = 專人報價，其餘依價目表 */
  var CARS = {
    /* maxPax／maxBags：各車載客（不含司機）與行李上限（28 吋計）。null = 尚未提供，暫用最多 8 位、8 件 */
    crafter: { name: '福斯 The New Crafter', sub: 'VIP 高頂改裝・KTV', quote: true, maxPax: 8, maxBags: 8 },
    t6: { name: '福斯 T6', sub: '九人座', quote: false, maxPax: 8, maxBags: 8 },
    staria: { name: 'Hyundai Staria', sub: '九人座', quote: false, maxPax: 8, maxBags: 8 },
    vito: { name: '賓士 Vito', sub: '九人座', quote: false, maxPax: 8, maxBags: 8 },
    v250: { name: '賓士 V250D', sub: '頂級移動式頭等艙（黑）', quote: true, maxPax: 3, maxBags: 3 },
    sprinter: { name: '賓士 Sprinter', sub: '九人座', quote: true, maxPax: 8, maxBags: 8 }
  };
  /* 舊版草稿的車種代號 */
  var CAR_ALIAS = { std: 't6', nanny: 'crafter' };

  function counties() { return Object.keys(PRICES); }
  function areasOf(c) {
    return PRICES[c] ? PRICES[c].reduce(function (a, r) { return a.concat(r[0]); }, []) : [];
  }
  function priceOf(c, area) {
    var p = 0;
    (PRICES[c] || []).forEach(function (r) { if (r[0].indexOf(area) >= 0) p = r[1]; });
    return p;
  }
  function isAll(c) { var a = areasOf(c); return a.length === 1 && a[0] === ALL; }
  /* 顯示用地名：雙北顯示「台北市／新北市」，其他為縣市＋鄉鎮區 */
  function placeOf(c, area) { return isAll(c) ? c + '市' : c + area; }
  /* 顯示用地名（依語言）：英文為「Zhubei, Hsinchu」，中日文沿用 placeOf */
  function placeLabel(c, area) {
    if (LANG !== 'en') return t(placeOf(c, area));
    return isAll(c) ? t(c + '市') : t(area) + ', ' + t(c);
  }
  function fmt(n) { return 'NT$' + Number(n).toLocaleString('en-US'); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 一律以台灣時間判斷「今天／現在」，不受旅客手機時區影響 */
  function twNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      return { date: o.year + '-' + o.month + '-' + o.day, hm: o.hour + ':' + o.minute };
    } catch (e) {
      var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
      return { date: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), hm: pad(d.getHours()) + ':' + pad(d.getMinutes()) };
    }
  }

  /* 送出預約。上線前在這裡串接實際通知管道（Email／LINE／後端 API）。
     目前模擬 900ms 後成功，回傳 Promise 以便替換。 */
  /* 送出：Google Apps Script 網頁應用程式 → 寫入 Google 試算表並寄通知信給管理員
     用 text/plain 送出，避免瀏覽器先發 CORS 預檢請求（Apps Script 不支援） */
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbyygpK-hcvzMDVMwrGxHgvxhK0HP0n0zVRfh4vw7ilpuKMyYK2Yu9Pfp_GE3XG7iTe4xw/exec';
  function post(payload) {
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 20000);
    return fetch(ENDPOINT, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (res) {
      if (!res || !res.ok) throw new Error((res && res.error) || 'send failed');
      return res;
    }).finally(function () { if (timer) clearTimeout(timer); });
  }
  /* 日文／英文網站送出的資料，在備註／意見內容前加上標記，管理員一看就知道要用哪種語言回覆 */
  var LANG_MARK = { ja: '【日本語サイト】', en: '【English site】' }[LANG];
  function submitBooking(payload) {
    payload.kind = 'booking';
    if (LANG_MARK) { payload.lang = LANG; payload.note = LANG_MARK + (payload.note || ''); }
    return post(payload);
  }
  function submitFeedback(payload) {
    payload.kind = 'feedback';
    if (LANG_MARK) { payload.lang = LANG; payload.message = LANG_MARK + (payload.message || ''); }
    return post(payload);
  }

  var ICON = {
    arrow: '<svg class="i i-s" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    both: '<svg class="i i-s" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16l-4-4M20 15H4l4 4"/></svg>',
    alert: '<svg class="i i-s" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>'
  };

  return {
    LANG: LANG, t: t, PICKUP_FEE: 300, PRICES: PRICES, AIRPORTS: AIRPORTS, CARS: CARS, CAR_ALIAS: CAR_ALIAS, BAG_LIMIT: 8, REPLY_TIME: '一天',
    HANDOFF_KEY: 'hy-quote-handoff', DRAFT_KEY: 'hy-booking-draft',
    LINE_URL: 'https://line.me/ti/p/~kiki939779',
    counties: counties, areasOf: areasOf, priceOf: priceOf, isAll: isAll, placeOf: placeOf, placeLabel: placeLabel, fmt: fmt, esc: esc,
    twNow: twNow, submitBooking: submitBooking, submitFeedback: submitFeedback, ICON: ICON
  };
})();
