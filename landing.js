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
    'hero.title': 'अकेले निकलिए। रास्ते में अच्छे लोग मिलेंगे।',
    'hero.sub': 'अपने ट्रिप पोस्ट कीजिए। देखिए कौन उसी तरफ़ जा रहा है। साथ चाहिए तो किसी छोटे ग्रुप से जुड़िए।',
    'cta.join': 'संचारी से जुड़ें',
    'cta.login': 'लॉग इन करें',
    'hero.pause': 'स्लाइडशो रोकें',
    'hero.play': 'स्लाइडशो चलाएँ',
    'hero.dot': 'फ़ोटो',
    'feed.eyebrow': 'फ़ीड',
    'feed.title': 'असली ट्रिप, उन्हीं लोगों की पोस्ट जो वहाँ गए',
    'feed.body': 'हर पोस्ट में 10 तक फ़ोटो या 30 सेकंड का वीडियो। पसंद के यात्रियों को फ़ॉलो कीजिए, ट्रिप बाद के लिए सेव कीजिए और देखिए कि आपकी पसंद की जगह पर कौन जा रहा है।',
    'feed.p1': 'सबके लिए पोस्ट कीजिए, या सिर्फ़ अपने फ़ॉलोअर्स के लिए',
    'feed.p2': 'ट्रिप आपकी फ़ीड में दिखते हैं',
    'feed.p3': 'स्टोरी जो 24 घंटे रहती हैं',
    'phone.aria': 'फ़ोन की स्क्रीन पर संचारी की एक उदाहरण पोस्ट',
    'ph.s1': 'हम्पी', 'ph.s2': 'वर्कला', 'ph.s3': 'डावकी', 'ph.s4': 'उदयपुर',
    'ph.name': 'मीरा',
    'ph.place': 'गोकर्ण, कर्नाटक',
    'ph.cap': 'सुबह 7 बजे कुडले, किसी के आने से पहले। इस वीकेंड कौन आसपास है?',
    'sample': 'उदाहरण',
    'trip.aria': 'उदाहरण ट्रिप कार्ड',
    'trip.by': 'रिया स्पीति वैली जा रही हैं',
    'trip.dates': '12 से 18 जनवरी',
    'trip.left': '6 में से 3 सीटें बाकी',
    'trip.women': '2 सीटें महिलाओं के लिए',
    'trip.see': 'ट्रिप देखें',
    'how.eyebrow': 'यह कैसे काम करता है',
    'how.title': 'तीन क़दम',
    'how.s1t': 'अपने ट्रिप पोस्ट कीजिए',
    'how.s1b': 'फ़ोटो या छोटा वीडियो डालिए और जगह टैग कीजिए। धीरे-धीरे आपकी पोस्ट लोगों को दिखाती हैं कि आप कैसे घूमना पसंद करते हैं।',
    'how.s2t': 'अपनी तरफ़ जा रहे लोग ढूँढिए',
    'how.s2b': 'जगह, तारीख़ या मिज़ाज से खोजिए। अपने खाली वीकेंड के हिसाब से ट्रिप देखिए और उन लोगों को फ़ॉलो कीजिए जिनके साथ आप घूमना चाहेंगे।',
    'how.s3t': 'किसी ट्रिप से जुड़िए, या अपना शुरू कीजिए',
    'how.s3b': 'किसी छोटे ग्रुप ट्रिप में सीट माँगिए, या अपना ट्रिप लिस्ट कीजिए: "स्पीति, 12 जनवरी, कौन चलेगा?" जो ट्रिप लिस्ट करता है, वही हर रिक्वेस्ट मंज़ूर करता है।',
    'places.eyebrow': 'जगहें',
    'places.title': 'अगली बार कहाँ चलें?',
    'places.body': 'स्पीति, वर्कला और बीच की कई जगहें। वहाँ से पोस्ट कीजिए, वहाँ के ट्रिप प्लान कीजिए।',
    'places.prev': 'जगहें बाईं ओर खिसकाएँ',
    'places.next': 'जगहें दाईं ओर खिसकाएँ',
    'safety.eyebrow': 'सुरक्षा',
    'safety.title': 'सुरक्षा, जो चुपचाप साथ रहती है',
    'safety.body': 'आपको कौन देखे और आप किसके साथ घूमें, यह आप तय करते हैं। चाहें तो आपका परिवार भी आपके सफ़र की ख़बर रख सकता है।',
    'f1.t': 'महिलाओं के लिए सीटें',
    'f1.b': 'ट्रिप लिस्ट करते समय आप कुछ सीटें महिलाओं के लिए रख सकते हैं। इनके लिए सिर्फ़ वही प्रोफ़ाइल रिक्वेस्ट कर सकती हैं जिनमें जेंडर "महिला" चुना गया है।',
    'f2.t': 'चुनिए कि आपकी प्रोफ़ाइल कौन देखे',
    'f2.b': 'महिलाएँ अपनी प्रोफ़ाइल सिर्फ़ फ़ॉलोअर्स और दूसरी महिलाओं तक रख सकती हैं। जब चाहें इसे बंद कर दीजिए।',
    'f3.t': 'स्नूज़ मोड',
    'f3.b': 'थोड़ा ब्रेक चाहिए? स्नूज़ आपको डिस्कवरी से हटा देता है। जो लोग आपको फ़ॉलो करते हैं, वे आपको अब भी देख सकते हैं।',
    'f4.t': 'फ़ैमिली लिंक',
    'f4.b': 'परिवार को WhatsApp पर एक प्राइवेट लिंक भेजिए। वे आपका ट्रिप प्लान और आख़िरी शेयर की गई लोकेशन देख सकते हैं, कुछ इंस्टॉल किए बिना। लिंक कभी भी बंद कीजिए।',
    'f5.t': 'SOS के साथ 112',
    'f5.b': 'ट्रिप रूम में SOS को 2 सेकंड दबाकर रखिए। आपके ग्रुप को आपकी लोकेशन मिल जाती है, और 112 पर कॉल का बटन तुरंत दिखता है।',
    'f6.t': 'सरकारी आईडी वेरिफ़िकेशन',
    'f6.b': 'DigiLocker वेरिफ़िकेशन अभी शुरू नहीं हुआ है, पर आप इसके क़दम अभी से शुरू कर सकते हैं। वेरिफ़ाइड बैज सिर्फ़ उन्हीं खातों पर दिखता है जो सच में वेरिफ़ाइड हैं।',
    'soon': 'जल्द आ रहा है',
    'lang.title': 'English या हिन्दी, आपकी मर्ज़ी',
    'lang.body': 'पूरा ऐप दोनों भाषाओं में चलता है। सेटिंग्स में कभी भी बदलिए, या यहीं आज़माकर देखिए।',
    'lang.group': 'भाषा',
    'faq.eyebrow': 'सवाल',
    'faq.title': 'काम की बातें',
    'q1': 'क्या इसका कोई ख़र्च है?',
    'a1': 'नहीं। संचारी मुफ़्त है, और ऐप के अंदर कोई पेमेंट नहीं होता। अगर किसी ट्रिप में प्रति व्यक्ति अंदाज़न ख़र्च लिखा है, तो वह आप सीधे ट्रिप लिस्ट करने वाले के साथ तय करते हैं।',
    'q2': 'ट्रिप कौन लिस्ट कर सकता है?',
    'a2': 'संचारी पर कोई भी। जगह, तारीख़, सीटें और मोटा प्लान भरकर एक छोटा फ़ॉर्म भरिए। हर रिक्वेस्ट आप ख़ुद मंज़ूर करते हैं, और पहले तीन तक सवाल पूछ सकते हैं।',
    'q3': 'महिलाओं के लिए सीटें कैसे काम करती हैं?',
    'a3': 'ट्रिप लिस्ट करते समय आप कुछ सीटें महिलाओं के लिए अलग रख सकते हैं। इनके लिए सिर्फ़ वही प्रोफ़ाइल रिक्वेस्ट कर सकती हैं जिनमें जेंडर "महिला" चुना गया है, और हर रिक्वेस्ट फिर भी आप ही मंज़ूर करते हैं।',
    'q4': 'क्या प्रोफ़ाइल वेरिफ़ाइड होती हैं?',
    'a4': 'DigiLocker से आईडी वेरिफ़िकेशन जल्द आ रहा है। यह अभी जुड़ा नहीं है, पर आप रिक्वेस्ट अभी शुरू कर सकते हैं। जो खाता वेरिफ़ाइड नहीं हुआ है, उस पर हम कभी वेरिफ़ाइड बैज नहीं दिखाते।',
    'q5': 'फ़ैमिली लिंक में मेरे परिवार को क्या दिखता है?',
    'a5': 'आपका पहला नाम, ट्रिप, उसकी तारीख़ें और प्लान, आपकी आख़िरी शेयर की गई लोकेशन (अगर आपने उस ट्रिप के लिए शेयरिंग चालू की है), और SOS भेजने पर एक अलर्ट। आप लिंक कभी भी बंद कर सकते हैं।',
    'q6': 'क्या कोई ऐप डाउनलोड करना होगा?',
    'a6': 'नहीं। संचारी आपके फ़ोन के ब्राउज़र में चलता है। इसे होम स्क्रीन पर जोड़िए, फिर यह ऐप की तरह खुलता है।',
    'q7': 'क्या इस पेज की सामग्री असली है?',
    'a7': 'फ़ोटो असली हैं, Pexels के फ़ोटोग्राफ़रों की खींची हुई, और हर फ़ोटो पर व फ़ोटो क्रेडिट पेज पर उनका नाम दिया गया है। ऊपर की फ़ीड पोस्ट और ट्रिप सिर्फ़ उदाहरण हैं, ताकि आप देख सकें कि ऐप कैसा दिखता है।',
    'close.title': 'अगला सफ़र एक पोस्ट से शुरू हो सकता है।',
    'close.body': 'जुड़ना मुफ़्त है। अपनी प्रोफ़ाइल बनाइए, कुछ यात्रियों को फ़ॉलो कीजिए और देखिए कि आपकी तरफ़ कौन जा रहा है।',
    'foot.made': 'भारत में, ध्यान से बनाया गया',
    'foot.terms': 'शर्तें',
    'foot.privacy': 'प्राइवेसी',
    'foot.credits': 'फ़ोटो क्रेडिट',
    'foot.note': 'फ़ोटो Pexels से, Pexels लाइसेंस के तहत इस्तेमाल की गई हैं और उनके फ़ोटोग्राफ़रों को क्रेडिट दिया गया है।'
  };
  var EN = {}; // filled from the page itself so English lives in one place (the HTML)
  var EN_EXTRA = { 'hero.pause': 'Pause slideshow', 'hero.play': 'Play slideshow', 'hero.dot': 'Photo' };
  var TITLE = { en: document.title, hi: 'संचारी: अकेले निकलिए, रास्ते में अच्छे लोग मिलेंगे' };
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

/* Silk background for the language band: a small original WebGL shader in the
   peacock and marigold colours. Draws one still frame for reduced motion and
   pauses when off screen. */
(function () {
  var c = document.querySelector('.lang-card .silk');
  if (!c) return;
  var gl = c.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return;
  var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var fs = 'precision mediump float;uniform vec2 r;uniform float t;' +
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.02;a*=.5;}return v;}' +
    'void main(){vec2 u=gl_FragCoord.xy/r;vec2 q=u*vec2(r.x/r.y,1.)*1.6;' +
    'float w=fb(q+vec2(t*.05,-t*.03));float s=fb(q*1.3+w*1.8+vec2(-t*.04,t*.02));' +
    'float band=smoothstep(.35,.95,sin((u.x*2.2+u.y*1.4+s*2.6)*3.1416)*.5+.5);' +
    'vec3 deep=vec3(.043,.231,.29),pea=vec3(.039,.424,.455),glow=vec3(.37,.72,.70),gold=vec3(.95,.66,0.);' +
    'vec3 col=mix(deep,pea,smoothstep(.2,.8,s));col=mix(col,glow,band*.6);col+=gold*pow(band,5.)*.45*u.x;' +
    'col+=(h(gl_FragCoord.xy+t)-.5)*.025;gl_FragColor=vec4(col,1.);}';
  function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
  var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return;
  var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var on = false, raf = 0, t0 = performance.now();
  function size() {
    var d = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.max(1, Math.round(c.clientWidth * d)), hh = Math.max(1, Math.round(c.clientHeight * d));
    if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; gl.viewport(0, 0, w, hh); }
  }
  function draw(now) {
    size(); gl.uniform2f(uR, c.width, c.height); gl.uniform1f(uT, (now - t0) / 1000 + 20);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (on && !reduce.matches) raf = requestAnimationFrame(draw);
  }
  function start() { if (on) return; on = true; raf = requestAnimationFrame(draw); }
  function stop() { on = false; cancelAnimationFrame(raf); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es[0].isIntersecting && !document.hidden ? start() : stop(); }).observe(c);
  } else start();
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  window.addEventListener('resize', function () { if (!on) draw(performance.now()); });
  draw(performance.now());
})();
