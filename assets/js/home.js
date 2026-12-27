/* Home page: current affairs papers, exam index, exam cards, PYQ, blog. The hero carousel is in hero.js. */
(function () {
  'use strict';
  var G = window.GS, cat = null, home = null, caList = [];

  function countFor(tests, id) { return tests.filter(function (t) { return t.cat === id; }).length; }
  function renderIndex(c) {
    var ul = document.getElementById('examIndex'); if (!ul) return;
    ul.innerHTML = c.categories.map(function (k) {
      var n = countFor(c.tests, k.id);
      var label = n === 0 ? G.t('tests_soon') : n === 1 ? G.t('tests_count1') : G.t('tests_count', { n: n });
      var chips = k.exams.split(' \u00b7 ').map(function (e) { return '<a href="tests.html?cat=' + encodeURIComponent(k.id) + '&q=' + encodeURIComponent(e.trim()) + '">' + G.esc(e.trim()) + '</a>'; }).join('');
      return '<li class="ix-item"><a class="ix-row" href="tests.html?cat=' + encodeURIComponent(k.id) + '"><span class="ix-tag" aria-hidden="true">' + G.esc(k.icon) + '</span>' +
        '<span><span class="ix-name">' + G.esc(G.pick(k.name)) + '</span><span class="ix-sub">' + G.esc(k.exams) + '</span></span>' +
        '<span class="ix-count' + (n ? '' : ' soon') + '">' + label + '</span></a><div class="ix-chips">' + chips + '</div></li>';
    }).join('');
  }
  function renderCards(c) {
    var mock = c.tests.filter(function (t) { return t.type !== 'pyq'; }).slice(0, 9);
    var pyq = c.tests.filter(function (t) { return t.type === 'pyq'; }).slice(0, 6);
    G.cards.render(document.getElementById('cards'), mock, c.categories);
    var ps = document.getElementById('pyq'); ps.hidden = !pyq.length;
    if (pyq.length) G.cards.render(document.getElementById('pyqCards'), pyq, c.categories);
  }

  /* ---------- daily current affairs ---------- */
  function iso(daysAgo) { var d = new Date(Date.now() + 5.5 * 3600e3 - daysAgo * 864e5); return d.toISOString().slice(0, 10); }
  function sample() {
    var topics = [
      { en: 'Sample: Economy and Banking \u2014 key points', hi: 'नमूना: अर्थव्यवस्था और बैंकिंग \u2014 मुख्य बिंदु' },
      { en: 'Sample: Polity and Governance \u2014 key points', hi: 'नमूना: राजव्यवस्था और शासन \u2014 मुख्य बिंदु' },
      { en: 'Sample: Science and Technology \u2014 key points', hi: 'नमूना: विज्ञान और तकनीक \u2014 मुख्य बिंदु' },
      { en: 'Sample: Sports and Awards \u2014 key points', hi: 'नमूना: खेल और पुरस्कार \u2014 मुख्य बिंदु' }
    ];
    return topics.map(function (t, i) {
      return { sample: true, slug: null, date: iso(i), title: t, author: 'GS Mock Test',
        body: { en: '<p>This is a sample edition that shows how a daily newspaper page will look. Every day you can publish a new edition from the admin panel and it will appear here automatically.</p><h2>How it works</h2><p>Write the day\u2019s current affairs in the admin panel. Use headings for each news item and bullet points for the facts students should remember.</p><ul><li>One edition per day</li><li>Hindi and English together</li><li>Images, links and tables are supported</li></ul>',
          hi: '<p>यह एक नमूना संस्करण है, जो दिखाता है कि रोज़ का अख़बार कैसा दिखेगा। एडमिन पैनल से हर दिन नया संस्करण प्रकाशित करें, वह यहाँ अपने आप दिखने लगेगा।</p><h2>यह कैसे काम करता है</h2><p>एडमिन पैनल में दिन के करेंट अफेयर्स लिखें। हर ख़बर के लिए हेडिंग और याद रखने योग्य तथ्यों के लिए बुलेट पॉइंट इस्तेमाल करें।</p><ul><li>हर दिन एक संस्करण</li><li>हिंदी और अंग्रेज़ी साथ-साथ</li><li>फ़ोटो, लिंक और टेबल भी जोड़ सकते हैं</li></ul>' } };
    });
  }
  function renderCA() {
    var box = document.getElementById('caStage'); if (!box || !home) return;
    caList = home.ca && home.ca.length ? home.ca : sample();
    var locale = G.lang === 'hi' ? 'hi-IN' : 'en-IN';
    box.innerHTML = caList.slice(0, 8).map(function (p, i) {
      var d = new Date(p.date + 'T00:00:00');
      return '<button type="button" class="paper-card" style="--i:' + i + '" data-i="' + i + '" aria-label="' + G.esc(G.pick(p.title)) + '">' +
        (p.sample ? '<span class="pc-sample">' + G.t('ca_sample') + '</span>' : '') +
        '<span class="pc-mast">' + G.esc(G.t('paper_name')) + '</span>' +
        '<span class="pc-date"><b>' + d.getDate() + '</b>' + d.toLocaleDateString(locale, { month: 'short', year: 'numeric' }) + '</span>' +
        '<span class="pc-head">' + G.esc(G.pick(p.title)) + '</span><span class="pc-lines"><i></i><i></i><i></i><i></i></span></button>';
    }).join('');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { box.classList.add('in'); io.disconnect(); } }, { threshold: .25 });
      io.observe(box);
    } else box.classList.add('in');
  }

  /* ---------- blog ---------- */
  function renderBlog() {
    var box = document.getElementById('blogGrid'); if (!box || !home) return;
    var list = (home.blog || []).slice(0, 5);
    if (!list.length) { box.innerHTML = '<p class="blog-empty" style="grid-column:1/-1">' + G.esc(G.t('blog_empty')) + '</p>'; return; }
    var locale = G.lang === 'hi' ? 'hi-IN' : 'en-IN';
    box.innerHTML = list.map(function (p, i) {
      return '<a class="bcard" data-rv style="--i:' + i + '" href="blog/' + encodeURIComponent(p.slug) + '">' +
        (p.img ? '<img src="api/img/' + p.img + '" alt="" loading="lazy">' : '') +
        '<div class="bc-body"><div class="bc-date">' + G.esc(new Date(p.date + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })) + '</div>' +
        '<h3 class="bc-title">' + G.esc(G.pick(p.title)) + '</h3>' + (G.pick(p.excerpt) ? '<p class="bc-ex">' + G.esc(G.pick(p.excerpt)) + '</p>' : '') +
        '<span class="bc-more">' + G.esc(G.t('blog_read')) + G.icon('right') + '</span></div></a>';
    }).join('');
    G.reveal(box);
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var c = e.target.closest && e.target.closest('.bcard');
    document.querySelectorAll('.bcard.tilt').forEach(function (x) { if (x !== c) { x.classList.remove('tilt'); x.style.setProperty('--rx', '0deg'); x.style.setProperty('--ry', '0deg'); } });
    if (!c || c.hasAttribute('data-rv')) return;
    var r = c.getBoundingClientRect(); c.classList.add('tilt');
    c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 8 + 'deg'); c.style.setProperty('--rx', (-((e.clientY - r.top) / r.height - .5)) * 8 + 'deg');
  }, { passive: true });

  document.getElementById('caStage').addEventListener('click', function (e) {
    var b = e.target.closest('.paper-card'); if (b) G.paper.open(caList, +b.getAttribute('data-i'));
  });

  function render() { if (cat) { renderIndex(cat); renderCards(cat); } renderCA(); renderBlog(); }
  G.chrome('home');
  G.loadCatalog().then(function (c) { cat = c; render(); }).catch(function () {
    var n = document.getElementById('loadErr'); if (n) { n.hidden = false; n.textContent = G.t('load_err'); }
  });
  G.home().then(function (h) { home = h; renderCA(); renderBlog(); });
  document.addEventListener('gs:lang', render);
})();
