/* Home page: exam index, latest tests and the live palette demo. */
(function () {
  'use strict';
  var G = window.GS, cat = null;

  /* ---------- demo: a one-question taste of the test screen ---------- */
  var DEMO_OPTS = {
    en: ['Article 14', 'Article 15', 'Article 17', 'Article 21'],
    hi: ['अनुच्छेद 14', 'अनुच्छेद 15', 'अनुच्छेद 17', 'अनुच्छेद 21']
  };
  var N = 15, STATUS = {}, cur = 1, picked = null;
  STATUS[1] = 'notans';

  function demoPaint() {
    var q = document.getElementById('demoQ'), ol = document.getElementById('demoOpts'), pal = document.getElementById('demoPal');
    if (!q) return;
    q.textContent = G.t('demo_q');
    ol.innerHTML = DEMO_OPTS[G.lang].map(function (o, i) {
      return '<li><label class="opt' + (picked === i ? ' on' : '') + '"><input type="radio" name="demo" value="' + i + '"' + (picked === i ? ' checked' : '') + '><span>' + G.esc(o) + '</span></label></li>';
    }).join('');
    var h = '';
    for (var n = 1; n <= N; n++) {
      var s = STATUS[n] || '';
      h += '<button type="button" class="pq' + (s ? ' s-' + s : '') + (n === cur ? ' current' : '') + '" data-n="' + n + '" aria-label="' + n + '">' + n + '</button>';
    }
    pal.innerHTML = h;
    document.getElementById('demoNo').textContent = G.t('q_no', { n: cur });
  }
  function demoGo(save, mark) {
    if (picked != null) STATUS[cur] = mark ? 'ansmark' : 'ans'; else STATUS[cur] = mark ? 'mark' : 'notans';
    cur = cur % N + 1; picked = null;
    if (!STATUS[cur]) STATUS[cur] = 'notans';
    demoPaint();
  }
  function demoInit() {
    var d = document.getElementById('demo'); if (!d) return;
    d.addEventListener('change', function (e) { if (e.target.name === 'demo') { picked = +e.target.value; demoPaint(); } });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-n')) {
        if (picked != null && !(STATUS[cur] === 'ans' || STATUS[cur] === 'ansmark')) STATUS[cur] = 'ans';
        cur = +b.getAttribute('data-n'); picked = null; if (!STATUS[cur]) STATUS[cur] = 'notans'; demoPaint();
      } else if (b.id === 'demoSave') demoGo(true, false);
      else if (b.id === 'demoMark') demoGo(true, true);
      else if (b.id === 'demoClear') { picked = null; STATUS[cur] = 'notans'; demoPaint(); }
    });
    demoPaint();
  }

  /* ---------- catalogue ---------- */
  var data = null, tab = 'ssc';
  var SI = {
    book: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 8h6"/></svg>',
    grid: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    test: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="m9 14 2 2 4-4"/></svg>',
    q: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/></svg>'
  };
  function stats(d) {
    var qs = d.tests.reduce(function (a, t) { return a + t.questions; }, 0);
    var cats = d.categories.filter(function (c) { return G.examsIn(d, c.id).length; }).length;
    document.getElementById('stats').innerHTML = [[d.exams.length, 'stat_exams', 'book', 's1'], [cats, 'stat_cats', 'grid', 's2'], [d.tests.length, 'stat_tests', 'test', 's3'], [qs, 'stat_qs', 'q', 's4']].map(function (x) {
      return '<div class="stat ' + x[3] + '"><span class="sico">' + SI[x[2]] + '</span><b>' + x[0] + '</b><span>' + G.t(x[1]) + '</span></div>'; }).join('');
  }
  var bannerItems = null;
  function slides() {
    var sec = document.getElementById('bannerSec');
    var items = bannerItems && bannerItems.length ? bannerItems : [
      { promo: 1, theme: 'th1', title: G.t('sl1_h'), text: G.t('sl1_p'), cta: G.t('sl1_c'), link: 'tests.html' },
      { promo: 1, theme: 'th2', title: G.t('sl2_h'), text: G.t('sl2_p'), cta: G.t('sl2_c'), link: 'exams.html' },
      { promo: 1, theme: 'th3', title: G.t('sl3_h'), text: G.t('sl3_p'), cta: G.t('sl3_c'), link: 'quiz.html' }];
    sec.hidden = false; G.slider(document.getElementById('slider'), items);
  }
  function tabs(d) {
    var cats = d.categories.filter(function (c) { return G.examsIn(d, c.id).length; });
    document.getElementById('catTabs').innerHTML = cats.map(function (c) { return '<button type="button" class="chip" role="tab" data-tab="' + c.id + '" aria-pressed="' + (c.id === tab ? 'true' : 'false') + '">' + G.esc(G.pick(c.name)) + '</button>'; }).join('');
    var list = G.examsIn(d, tab);
    list.sort(function (a, b) { return (b.pop ? 1 : 0) - (a.pop ? 1 : 0); });
    document.getElementById('examGrid').innerHTML = list.map(function (e) { return G.examCard(d, e); }).join('');
  }
  function render() {
    if (!data) { demoPaint(); return; }
    stats(data); tabs(data);
    var lt = document.getElementById('latest'); lt.innerHTML = G.mockRows(data); G.bindCarousels(lt);
    document.getElementById('popular').innerHTML = data.exams.filter(function (e) { return e.pop; }).slice(0, 12).map(function (e) { return G.examCard(data, e); }).join('');
    var cta = document.getElementById('heroStart'); if (cta && data.tests.length) cta.href = 'exam.html?t=' + encodeURIComponent(data.tests[0].id);
    demoPaint();
  }
  G.chrome('home');
  demoInit();
  document.getElementById('catTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b && data) { tab = b.getAttribute('data-tab'); tabs(data); } });
  G.loadExams().then(function (d) { data = d; render(); G.bindSearch(document.getElementById('heroQ'), document.getElementById('heroSugg'), function () { return Promise.resolve(data); }); }).catch(function () { G.fail(); });
  slides();
  G.fetchJSON('data/banners.json').then(function (d) { bannerItems = (d && d.items) || []; if (bannerItems.length) slides(); }).catch(function () {});
  var bp = null;
  function blogHome() { if (!bp) return; document.getElementById('blogSec').hidden = !bp.length; document.getElementById('blogHome').innerHTML = bp.slice(0, 3).map(G.postCard).join(''); }
  G.fetchJSON('data/blog.json').then(function (d) { bp = d.posts; blogHome(); }).catch(function () {});
  document.addEventListener('gs:lang', function () { render(); blogHome(); if (!(bannerItems && bannerItems.length)) slides(); });
})();
