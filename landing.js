/* Sanchaari landing page script: language, hero slideshow, scroll motion, places strip, service worker. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------- language ---------------- */
  var HI = {
    'skip': 'मुख्य सामग्री पर जाएँ',
    'nav.login': 'लॉग इन',
    'nav.join': 'जुड़ें',
    'hero.eyebrow': 'भारत में अकेले घूमने वालों के लिए',
    'hero.title': 'सफ़र अकेले, साथ हमेशा।',
    'hero.sub': 'अपने सफ़र की फ़ोटो और छोटे वीडियो शेयर कीजिए, उसी तरफ़ जा रहे लोगों को ढूँढिए, और छोटे ग्रुप ट्रिप में शामिल होइए। सुरक्षा के फ़ीचर साथ में मिलते हैं।',
    'cta.join': 'संचारी से जुड़ें',
    'cta.login': 'लॉग इन करें',
    'hero.pause': 'स्लाइडशो रोकें',
    'hero.play': 'स्लाइडशो चलाएँ',
    'hero.dot': 'फ़ोटो',
    'feed.eyebrow': 'फ़ीड',
    'feed.title': 'असली सफ़र से बनी फ़ीड',
    'feed.body': 'एक पोस्ट में 10 तक फ़ोटो या 30 सेकंड तक का वीडियो डालिए। पसंद के यात्रियों को फ़ॉलो कीजिए, ट्रिप बाद के लिए सेव कीजिए, और देखिए कि आपकी पसंद की जगह पर कौन जा रहा है।',
    'feed.p1': 'पोस्ट सबके लिए या सिर्फ़ आपके फ़ॉलोअर्स के लिए',
    'feed.p2': 'ट्रिप सीधे आपकी फ़ीड में दिखते हैं',
    'feed.p3': 'स्टोरी जो 24 घंटे बाद हट जाती है',
    'phone.aria': 'फ़ोन की स्क्रीन पर संचारी की एक नमूना पोस्ट',
    'ph.s1': 'हम्पी', 'ph.s2': 'वर्कला', 'ph.s3': 'डावकी', 'ph.s4': 'उदयपुर',
    'ph.name': 'मीरा',
    'ph.place': 'गोकर्ण, कर्नाटक',
    'ph.cap': 'सुबह 7 बजे कुडले बीच, भीड़ से पहले। इस वीकेंड कोई आसपास है?',
    'sample': 'नमूना',
    'trip.aria': 'नमूना ट्रिप कार्ड',
    'trip.by': 'रिया स्पीति वैली जा रही हैं',
    'trip.dates': '12 से 18 जनवरी',
    'trip.left': '6 में से 3 सीटें खाली',
    'trip.women': '2 सीटें सिर्फ़ महिलाओं के लिए',
    'trip.see': 'ट्रिप देखें',
    'how.eyebrow': 'यह कैसे काम करता है',
    'how.title': 'तीन आसान क़दम',
    'how.s1t': 'अपना सफ़र पोस्ट कीजिए',
    'how.s1b': 'जगह के साथ फ़ोटो और छोटे वीडियो शेयर कीजिए। आपकी पोस्ट से एक ट्रैवल प्रोफ़ाइल बनती है, जिससे लोगों को पता चलता है कि आप कैसे घूमना पसंद करते हैं।',
    'how.s2t': 'अपनी राह के साथी ढूँढिए',
    'how.s2b': 'जगह, तारीख़ या मिज़ाज से खोजिए। अपने खाली वीकेंड पर निकलने वाले ट्रिप देखिए और उन लोगों को फ़ॉलो कीजिए जिनके साथ आप घूमना चाहेंगे।',
    'how.s3t': 'ट्रिप से जुड़िए या अपना ट्रिप लिस्ट कीजिए',
    'how.s3b': 'किसी छोटे ग्रुप ट्रिप में सीट माँगिए, या अपना ट्रिप लिस्ट कीजिए: "12 जनवरी को स्पीति चलना है, कौन साथ आएगा?" ट्रिप लिस्ट करने वाले हर रिक्वेस्ट ख़ुद मंज़ूर करते हैं।',
    'places.eyebrow': 'जगहें',
    'places.title': 'अगली बार कहाँ चलें?',
    'places.body': 'स्पीति से वर्कला तक, कुछ जगहें जहाँ से आप पोस्ट कर सकते हैं और जहाँ के ट्रिप प्लान कर सकते हैं।',
    'places.prev': 'जगहें बाईं ओर खिसकाएँ',
    'places.next': 'जगहें दाईं ओर खिसकाएँ',
    'safety.eyebrow': 'सुरक्षा',
    'safety.title': 'पहले क़दम से सुरक्षा का ध्यान',
    'safety.body': 'ख़ासकर अकेले सफ़र करने वाली महिलाओं के लिए। आपको कौन देख सकता है, यह आपके हाथ में है, और आपका परिवार भी आपकी ख़बर रख सकता है।',
    'f1.t': 'सिर्फ़ महिलाओं के लिए सीटें',
    'f1.b': 'ट्रिप लिस्ट करने वाले कुछ सीटें महिलाओं के लिए रख सकते हैं। इन सीटों के लिए सिर्फ़ वही प्रोफ़ाइल रिक्वेस्ट कर सकती हैं जिनमें जेंडर "महिला" चुना गया है।',
    'f2.t': 'पुरुषों से अपनी प्रोफ़ाइल छिपाएँ',
    'f2.b': 'महिलाएँ यह विकल्प चालू कर सकती हैं, ताकि संचारी पर उनकी प्रोफ़ाइल पुरुषों से छिपी रहे।',
    'f3.t': 'स्नूज़ मोड',
    'f3.b': 'थोड़ा ब्रेक चाहिए? स्नूज़ मोड आपको डिस्कवरी से छिपा देता है। जो लोग आपको पहले से फ़ॉलो करते हैं, वे आपको अब भी देख सकते हैं।',
    'f4.t': 'फ़ैमिली लिंक',
    'f4.b': 'परिवार को WhatsApp पर एक प्राइवेट लिंक भेजिए। बिना कोई ऐप इंस्टॉल किए वे आपका ट्रिप प्लान और आपकी आख़िरी शेयर की गई लोकेशन देख सकते हैं। लिंक कभी भी बंद किया जा सकता है।',
    'f5.t': 'SOS और 112',
    'f5.b': 'ट्रिप रूम में SOS बटन 2 सेकंड दबाकर रखिए, आपके ग्रुप को आपकी लोकेशन के साथ अलर्ट चला जाएगा। साथ ही 112 पर कॉल करने का बटन तुरंत सामने आ जाता है।',
    'f6.t': 'सरकारी आईडी वेरिफ़िकेशन',
    'f6.b': 'DigiLocker से वेरिफ़िकेशन अभी जुड़ा नहीं है। आप इसकी शुरुआत आज ही कर सकते हैं। वेरिफ़ाइड बैज सिर्फ़ उन्हीं खातों पर दिखता है जो सच में वेरिफ़ाइड हैं।',
    'soon': 'जल्द आ रहा है',
    'lang.title': 'English या हिन्दी, जैसा आप चाहें',
    'lang.body': 'पूरा ऐप दोनों भाषाओं में चलता है। सेटिंग्स में कभी भी भाषा बदलिए। चाहें तो इसी पेज पर आज़माकर देखिए।',
    'lang.group': 'भाषा',
    'faq.eyebrow': 'सवाल',
    'faq.title': 'जानने लायक बातें',
    'q1': 'क्या इसका कोई ख़र्च है?',
    'a1': 'नहीं। संचारी से जुड़ना और इसे इस्तेमाल करना मुफ़्त है, और ऐप के अंदर कोई पेमेंट नहीं होता। अगर किसी ट्रिप में प्रति व्यक्ति अंदाज़न ख़र्च लिखा है, तो वह आप सीधे ट्रिप लिस्ट करने वाले से तय करते हैं।',
    'q2': 'ट्रिप कौन लिस्ट कर सकता है?',
    'a2': 'संचारी पर कोई भी यात्री। जगह, तारीख़, सीटें और मोटा प्लान भरकर एक छोटा फ़ॉर्म भेजिए। हर रिक्वेस्ट आप ख़ुद मंज़ूर करते हैं, और जुड़ने वालों से पहले तीन तक सवाल पूछ सकते हैं।',
    'q3': 'सिर्फ़ महिलाओं वाली सीटें कैसे काम करती हैं?',
    'a3': 'ट्रिप लिस्ट करते समय आप कुछ सीटें सिर्फ़ महिलाओं के लिए रख सकते हैं। इन सीटों के लिए सिर्फ़ वही प्रोफ़ाइल रिक्वेस्ट कर सकती हैं जिनमें जेंडर "महिला" चुना गया है, और हर रिक्वेस्ट फिर भी लिस्ट करने वाले ही मंज़ूर करते हैं।',
    'q4': 'क्या प्रोफ़ाइल वेरिफ़ाइड होती हैं?',
    'a4': 'DigiLocker से सरकारी आईडी वेरिफ़िकेशन जल्द आ रहा है, अभी यह जुड़ा नहीं है। आप अभी रिक्वेस्ट शुरू कर सकते हैं। जो खाता सच में वेरिफ़ाइड नहीं है, उस पर हम कभी वेरिफ़ाइड बैज नहीं दिखाते।',
    'q5': 'फ़ैमिली लिंक में मेरे परिवार को क्या दिखता है?',
    'a5': 'आपका पहला नाम, ट्रिप, उसकी तारीख़ें और प्लान, आपकी आख़िरी शेयर की गई लोकेशन (अगर आपने उस ट्रिप में लोकेशन शेयरिंग चालू की है), और SOS भेजने पर अलर्ट। आप लिंक कभी भी बंद कर सकते हैं।',
    'q6': 'क्या कोई ऐप डाउनलोड करना होगा?',
    'a6': 'नहीं। संचारी आपके फ़ोन के ब्राउज़र में चलता है। आप इसे होम स्क्रीन पर जोड़ सकते हैं, फिर यह ऐप की तरह खुलता है।',
    'q7': 'क्या इस पेज की सामग्री असली है?',
    'a7': 'फ़ोटो असली हैं, Pexels के फ़ोटोग्राफ़रों की खींची हुई, और हर फ़ोटो पर व फ़ोटो क्रेडिट पेज पर उनका नाम दिया गया है। ऊपर दिखाई गई पोस्ट और ट्रिप सिर्फ़ नमूने हैं, ताकि आप देख सकें कि ऐप कैसा दिखता है।',
    'close.title': 'अगला सफ़र एक पोस्ट से शुरू हो सकता है।',
    'close.body': 'जुड़ना मुफ़्त है। अपनी प्रोफ़ाइल बनाइए, कुछ यात्रियों को फ़ॉलो कीजिए और देखिए कि आपकी राह पर कौन जा रहा है।',
    'foot.made': 'भारत में, पूरे दिल से बनाया गया',
    'foot.terms': 'शर्तें',
    'foot.privacy': 'प्राइवेसी',
    'foot.credits': 'फ़ोटो क्रेडिट',
    'foot.note': 'फ़ोटो Pexels से, Pexels लाइसेंस के तहत इस्तेमाल की गई हैं और उनके फ़ोटोग्राफ़रों को क्रेडिट दिया गया है।'
  };
  var EN = {}; // filled from the page itself so English lives in one place (the HTML)
  var EN_EXTRA = { 'hero.pause': 'Pause slideshow', 'hero.play': 'Play slideshow', 'hero.dot': 'Photo' };
  var TITLE = { en: document.title, hi: 'संचारी: सफ़र अकेले, साथ हमेशा' };
  var lang = 'en';

  function t(key) { return (lang === 'hi' ? HI[key] : (EN[key] || EN_EXTRA[key])) || EN[key] || EN_EXTRA[key] || ''; }

  var textNodes = Array.prototype.slice.call(document.querySelectorAll('[data-i18n]'));
  var ariaNodes = Array.prototype.slice.call(document.querySelectorAll('[data-i18n-aria]'));
  textNodes.forEach(function (el) { var k = el.getAttribute('data-i18n'); if (!(k in EN)) EN[k] = el.textContent; });
  ariaNodes.forEach(function (el) { var k = el.getAttribute('data-i18n-aria'); if (!(k in EN)) EN[k] = el.getAttribute('aria-label'); });
  var placeNames = Array.prototype.slice.call(document.querySelectorAll('.place-name[data-hi]'));
  placeNames.forEach(function (el) { el.setAttribute('data-en', el.textContent); });

  function readSaved() {
    try {
      var v = localStorage.getItem('sch.lang'); // same key the app uses (JSON string)
      if (!v) return null;
      try { v = JSON.parse(v); } catch (e) { /* plain value */ }
      return v === 'hi' || v === 'en' ? v : null;
    } catch (e) { return null; }
  }
  function save(v) { try { localStorage.setItem('sch.lang', JSON.stringify(v)); } catch (e) { /* private mode */ } }

  function applyLang(next, persist) {
    lang = next === 'hi' ? 'hi' : 'en';
    doc.lang = lang === 'hi' ? 'hi' : 'en-IN';
    document.title = TITLE[lang];
    textNodes.forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (v && el.textContent !== v) el.textContent = v;
    });
    ariaNodes.forEach(function (el) {
      var v = t(el.getAttribute('data-i18n-aria'));
      if (v) el.setAttribute('aria-label', v);
    });
    placeNames.forEach(function (el) { el.textContent = lang === 'hi' ? el.getAttribute('data-hi') : el.getAttribute('data-en'); });
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    if (hero) hero.relabel();
    if (persist) save(lang);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lang-btn');
    if (b) applyLang(b.getAttribute('data-lang'), true);
  });

  /* ---------------- hero slideshow ---------------- */
  var hero = (function () {
    var slides = Array.prototype.slice.call(document.querySelectorAll('.hero .slide'));
    var dotsBox = document.getElementById('hero-dots');
    var pauseBtn = document.getElementById('hero-pause');
    var placeEl = document.getElementById('hero-place');
    var creditEl = document.getElementById('hero-credit');
    if (!slides.length || !dotsBox) return null;
    var i = 0, timer = null, userPaused = false, DWELL = 7000;
    var dots = slides.map(function (s, n) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'hero-dot';
      d.setAttribute('aria-current', n === 0 ? 'true' : 'false');
      d.addEventListener('click', function () { show(n); restart(); });
      dotsBox.appendChild(d);
      return d;
    });
    function label() {
      dots.forEach(function (d, n) {
        var s = slides[n];
        d.setAttribute('aria-label', t('hero.dot') + ' ' + (n + 1) + ': ' + (lang === 'hi' ? s.dataset.placeHi : s.dataset.place));
      });
      var s = slides[i];
      placeEl.textContent = lang === 'hi' ? s.dataset.placeHi : s.dataset.place;
      pauseBtn.setAttribute('aria-label', t(pauseBtn.classList.contains('is-paused') ? 'hero.play' : 'hero.pause'));
    }
    function show(n) {
      if (n === i) return;
      var prev = slides[i];
      i = (n + slides.length) % slides.length;
      var s = slides[i];
      // restart the Ken Burns zoom on the incoming slide
      var im = s.querySelector('img');
      if (im) { im.style.animation = 'none'; void im.offsetWidth; im.style.animation = ''; }
      slides.forEach(function (x) { x.classList.remove('was-on'); });
      prev.classList.add('was-on');
      prev.classList.remove('is-on'); prev.setAttribute('aria-hidden', 'true');
      s.classList.add('is-on'); s.setAttribute('aria-hidden', 'false');
      clearTimeout(show.t);
      show.t = setTimeout(function () { prev.classList.remove('was-on'); }, 2000);
      dots.forEach(function (d, k) { d.setAttribute('aria-current', String(k === i)); });
      creditEl.textContent = s.dataset.credit;
      creditEl.href = s.dataset.page;
      label();
      // warm the slide after next
      var nx = slides[(i + 1) % slides.length].querySelector('img');
      if (nx && nx.loading === 'lazy') nx.loading = 'eager';
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() {
      stop();
      if (userPaused || reduce.matches || document.hidden) return;
      timer = setInterval(function () { show(i + 1); }, DWELL);
    }
    function restart() { start(); }
    function setPaused(p) {
      userPaused = p;
      pauseBtn.classList.toggle('is-paused', p);
      label();
      if (p) stop(); else start();
    }
    pauseBtn.addEventListener('click', function () { setPaused(!userPaused); });
    document.addEventListener('visibilitychange', start);
    if (reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) setPaused(true); });
    // Slides after the first load lazily; ask for the second one once the page is idle.
    window.addEventListener('load', function () {
      var second = slides[1] && slides[1].querySelector('img');
      if (second) second.loading = 'eager';
    });
    if (reduce.matches) setPaused(true); else start();
    label();
    return { relabel: label };
  })();

  /* ---------------- images already in cache ---------------- */
  document.querySelectorAll('.ph img').forEach(function (im) {
    if (im.complete && im.naturalWidth) im.classList.add('in');
  });

  /* ---------------- header solid on scroll ---------------- */
  var top = document.getElementById('top');
  var heroEl = document.querySelector('.hero');
  function onScrollHeader() {
    var limit = heroEl ? heroEl.offsetHeight - 80 : 40;
    var solid = window.scrollY > limit;
    if (top.classList.contains('is-solid') !== solid) {
      top.classList.toggle('is-solid', solid);
    }
  }

  /* ---------------- reveal on scroll ---------------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------------- scroll-driven phone motion ---------------- */
  var stage = document.getElementById('stage');
  var phone = document.getElementById('phone');
  var trip = document.getElementById('tripcard');
  var stageVisible = false;
  if (stage && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { stageVisible = en[0].isIntersecting; if (stageVisible) tick(); }).observe(stage);
  }
  function onScrollStage() {
    if (!stage || !stageVisible || reduce.matches) return;
    var r = stage.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    // -1 when the stage enters at the bottom, 0 when centred, 1 when it leaves at the top
    var p = ((vh / 2) - (r.top + r.height / 2)) / (vh / 2 + r.height / 2);
    p = Math.max(-1, Math.min(1, p));
    phone.style.setProperty('--p', p.toFixed(3));
    trip.style.setProperty('--p', p.toFixed(3));
  }

  /* ---------------- one rAF-throttled scroll handler ---------------- */
  var ticking = false;
  function tick() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; onScrollHeader(); onScrollStage(); });
  }
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);
  onScrollHeader();

  /* ---------------- places strip buttons ---------------- */
  var strip = document.getElementById('strip');
  var prevB = document.getElementById('strip-prev');
  var nextB = document.getElementById('strip-next');
  if (strip && prevB && nextB) {
    var step = function () { var c = strip.querySelector('.place'); return c ? (c.offsetWidth + 16) * 2 : 520; };
    var sync = function () {
      prevB.disabled = strip.scrollLeft < 4;
      nextB.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4;
    };
    prevB.addEventListener('click', function () { strip.scrollBy({ left: -step(), behavior: reduce.matches ? 'auto' : 'smooth' }); });
    nextB.addEventListener('click', function () { strip.scrollBy({ left: step(), behavior: reduce.matches ? 'auto' : 'smooth' }); });
    strip.addEventListener('scroll', function () { requestAnimationFrame(sync); }, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }

  /* ---------------- start in the saved language ---------------- */
  var saved = readSaved();
  if (saved === 'hi') applyLang('hi', false);
  else if (hero) hero.relabel();

  /* ---------------- service worker ---------------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () { /* the site works without it */ });
    });
  }
})();
