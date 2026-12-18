/* Sanchaari family link viewer. No sign-in: the token in the URL hash is the only key.
   Calls the public RPC s_family_view(tok) with the publishable key (safe for client code). */
(function () {
  'use strict';
  var API = 'https://kkhlnlswxnujbmrkfcuv.supabase.co/rest/v1/rpc/s_family_view';
  var KEY = 'sb_publishable_vz7iE3x-NXZHm9oIcTabgw_RQLgXlcn';
  var REFRESH_MS = 60000;

  var S = {
    en: {
      loading: 'Loading the trip…',
      title: 'Family link',
      tripOf: function (n) { return n + "'s trip"; },
      traveller: 'Your traveller',
      verified: 'Verified',
      where: 'Going to',
      from: 'Starting from',
      dates: 'Dates',
      plan: 'Day by day plan',
      day: function (d) { return 'Day ' + d; },
      locTitle: 'Last shared location',
      locAgo: function (a) { return 'Shared ' + a; },
      locNone: function (n) { return n + ' has not shared a location for this trip yet. It shows here only when location sharing is turned on in the trip.'; },
      locOld: 'This location is more than 2 hours old. It may have changed.',
      openMaps: 'Open in Google Maps',
      sosTitle: function (n) { return n + ' sent an SOS'; },
      sosBody: function (a) { return 'The alert was sent ' + a + '. Try calling them. If you think they are in danger, call 112 now.'; },
      call112: 'Call 112',
      sosMap: 'See SOS location on Google Maps',
      updated: function (a) { return 'Updated ' + a + '. Refreshes every minute.'; },
      refresh: 'Refresh now',
      noTokenT: 'This link is incomplete',
      noTokenB: 'The link seems to be cut off. Please open the full link that was sent to you on WhatsApp, or ask for a new one.',
      goneT: 'This link has expired or was turned off',
      goneB: 'The traveller may have ended the trip or turned off this link. Please ask them for a new family link if you still need one.',
      errT: 'Could not load the trip',
      errB: 'Please check your internet connection. We will try again in a minute.',
      tryAgain: 'Try again',
      noTrip: 'No trip details have been added to this link.',
      help: 'This page is a family link from Sanchaari. It shows a trip plan and the last location the traveller chose to share. It does not track them all the time.',
      just: 'just now',
      min: function (n) { return n === 1 ? '1 minute ago' : n + ' minutes ago'; },
      hr: function (n) { return n === 1 ? '1 hour ago' : n + ' hours ago'; },
      dy: function (n) { return n === 1 ? '1 day ago' : n + ' days ago'; },
      to: ' to ',
      locale: 'en-IN'
    },
    hi: {
      loading: 'ट्रिप की जानकारी आ रही है…',
      title: 'फ़ैमिली लिंक',
      tripOf: function (n) { return n + ' का ट्रिप'; },
      traveller: 'आपके यात्री',
      verified: 'वेरिफ़ाइड',
      where: 'कहाँ जा रहे हैं',
      from: 'कहाँ से',
      dates: 'तारीख़ें',
      plan: 'दिन-ब-दिन प्लान',
      day: function (d) { return 'दिन ' + d; },
      locTitle: 'आख़िरी शेयर की गई लोकेशन',
      locAgo: function (a) { return a + ' शेयर की गई'; },
      locNone: function (n) { return n + ' ने इस ट्रिप के लिए अभी तक लोकेशन शेयर नहीं की है। ट्रिप में लोकेशन शेयरिंग चालू होने पर ही यहाँ दिखती है।'; },
      locOld: 'यह लोकेशन 2 घंटे से ज़्यादा पुरानी है। हो सकता है अब वे कहीं और हों।',
      openMaps: 'Google Maps में खोलें',
      sosTitle: function (n) { return n + ' ने SOS भेजा है'; },
      sosBody: function (a) { return 'अलर्ट ' + a + ' भेजा गया। उन्हें फ़ोन करके देखिए। अगर लगे कि वे ख़तरे में हैं, तो अभी 112 पर कॉल कीजिए।'; },
      call112: '112 पर कॉल करें',
      sosMap: 'SOS की लोकेशन Google Maps में देखें',
      updated: function (a) { return a + ' अपडेट हुआ। हर मिनट अपने आप ताज़ा होता है।'; },
      refresh: 'अभी ताज़ा करें',
      noTokenT: 'यह लिंक अधूरा है',
      noTokenB: 'लगता है लिंक कट गया है। WhatsApp पर भेजा गया पूरा लिंक खोलिए, या नया लिंक माँग लीजिए।',
      goneT: 'यह लिंक ख़त्म हो गया है या बंद कर दिया गया है',
      goneB: 'हो सकता है यात्री ने ट्रिप ख़त्म कर दिया हो या यह लिंक बंद कर दिया हो। ज़रूरत हो तो उनसे नया फ़ैमिली लिंक माँग लीजिए।',
      errT: 'ट्रिप की जानकारी नहीं आ पाई',
      errB: 'कृपया अपना इंटरनेट कनेक्शन देखिए। हम एक मिनट में फिर कोशिश करेंगे।',
      tryAgain: 'फिर कोशिश करें',
      noTrip: 'इस लिंक में ट्रिप की जानकारी नहीं जोड़ी गई है।',
      help: 'यह संचारी का फ़ैमिली लिंक है। इसमें ट्रिप का प्लान और वह आख़िरी लोकेशन दिखती है जो यात्री ने ख़ुद शेयर की है। यह उन्हें हर समय ट्रैक नहीं करता।',
      just: 'अभी',
      min: function (n) { return n + ' मिनट पहले'; },
      hr: function (n) { return n + ' घंटे पहले'; },
      dy: function (n) { return n + ' दिन पहले'; },
      to: ' से ',
      locale: 'hi-IN'
    }
  };

  var lang = (function () {
    try {
      var v = localStorage.getItem('sch.lang');
      if (v) { try { v = JSON.parse(v); } catch (e) { /* plain */ } if (v === 'hi' || v === 'en') return v; }
    } catch (e) { /* private mode */ }
    return /^hi\b/i.test(navigator.language || '') ? 'hi' : 'en';
  })();
  function L() { return S[lang]; }

  var main = document.getElementById('main');
  var token = parseToken(location.hash);
  var data = null, state = 'loading', fetchedAt = null, timer = null, inflight = false;

  function parseToken(h) {
    h = (h || '').replace(/^#\/?/, '');
    if (h.indexOf('=') !== -1) { // also accept #t=<token> or #tok=<token>
      var m = h.match(/(?:^|&)(?:t|tok|token)=([^&]+)/);
      h = m ? m[1] : '';
    }
    try { h = decodeURIComponent(h); } catch (e) { /* keep raw */ }
    h = h.trim();
    return /^[A-Za-z0-9_\-.~]{8,200}$/.test(h) ? h : '';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function firstName(n) { n = String(n || '').trim(); return n ? n.split(/\s+/)[0] : L().traveller; }
  function ago(iso) {
    var t = Date.parse(iso);
    if (!isFinite(t)) return '';
    var s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return L().just;
    if (s < 3600) return L().min(Math.floor(s / 60));
    if (s < 86400) return L().hr(Math.floor(s / 3600));
    return L().dy(Math.floor(s / 86400));
  }
  function ageHours(iso) { var t = Date.parse(iso); return isFinite(t) ? (Date.now() - t) / 3600000 : 0; }
  function fmtDate(d) {
    if (!d) return '';
    var x = /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T00:00:00') : new Date(d);
    if (isNaN(x)) return esc(d);
    try { return x.toLocaleDateString(L().locale, { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return x.toDateString(); }
  }
  function num(v) { var n = Number(v); return isFinite(n) ? n : null; }
  function mapsUrl(lat, lng) { return 'https://www.google.com/maps?q=' + lat.toFixed(6) + ',' + lng.toFixed(6); }
  function planItems(it) {
    if (typeof it === 'string') { try { it = JSON.parse(it); } catch (e) { it = it.split(/\n+/); } }
    if (!Array.isArray(it)) return [];
    return it.map(function (x, i) {
      if (x == null) return null;
      if (typeof x === 'string') return { day: i + 1, text: x };
      var text = x.plan || x.text || x.title || x.desc || x.description || x.note || '';
      if (x.title && (x.plan || x.desc || x.text)) text = x.title + ': ' + (x.plan || x.desc || x.text);
      return { day: num(x.day) || i + 1, text: text };
    }).filter(function (x) { return x && String(x.text).trim(); });
  }

  var IC = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-6.5 8 6.5M6 9.5V20h12V9.5"/></svg>',
    map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l-5 2v14l5-2 6 2 5-2V4l-5 2zM9 4v14M15 6v14"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    alert: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9.5 17h-19zM12 10v4.5M12 17.5v.1"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>',
    wifi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9a14 14 0 0 1 18 0M6 12.5a9 9 0 0 1 12 0M9 16a4.5 4.5 0 0 1 6 0M12 19.5v.1M3 3l18 18"/></svg>'
  };

  function render() {
    var l = L();
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en-IN';
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    main.setAttribute('aria-busy', state === 'loading' ? 'true' : 'false');

    if (state === 'loading') {
      main.innerHTML = '<div class="card"><p class="kicker">' + esc(l.loading) + '</p><div class="skel" style="width:70%"></div><div class="skel"></div><div class="skel" style="width:55%"></div></div>';
      document.title = l.title + ' · Sanchaari';
      return;
    }
    if (state === 'notoken' || state === 'gone') {
      var nt = state === 'notoken';
      main.innerHTML = '<div class="card state">' + IC.link + '<h1>' + esc(nt ? l.noTokenT : l.goneT) + '</h1><p>' + esc(nt ? l.noTokenB : l.goneB) + '</p></div>';
      document.title = l.title + ' · Sanchaari';
      return;
    }
    if (state === 'error' && !data) {
      main.innerHTML = '<div class="card state">' + IC.wifi + '<h1>' + esc(l.errT) + '</h1><p>' + esc(l.errB) + '</p>' +
        '<button type="button" class="btn btn-teal" data-act="refresh">' + esc(l.tryAgain) + '</button></div>';
      return;
    }

    var d = data || {};
    var name = firstName(d.name);
    var trip = d.trip || null;
    var loc = d.loc || null;
    var sos = d.sos || null;
    if (sos && sos.resolved === true) sos = null;
    var h = '';
    document.title = l.tripOf(name) + ' · Sanchaari';

    // SOS banner first, so it cannot be missed
    if (sos) {
      var sl = num(sos.lat), sg = num(sos.lng);
      h += '<section class="sos" role="alert"><h2>' + IC.alert + esc(l.sosTitle(name)) + '</h2>' +
        '<p>' + esc(l.sosBody(ago(sos.at) || l.just)) + '</p>' +
        '<a class="call" href="tel:112">' + IC.phone + esc(l.call112) + '</a>' +
        (sl != null && sg != null ? '<a class="maplink" href="' + esc(mapsUrl(sl, sg)) + '" target="_blank" rel="noopener noreferrer">' + esc(l.sosMap) + '</a>' : '') +
        '</section>';
    }

    // Trip summary
    h += '<section class="card"><p class="kicker">' + esc(l.title) + '</p>' +
      '<h1>' + esc(trip && trip.title ? trip.title : l.tripOf(name)) + '</h1>' +
      (trip && trip.title ? '<p class="muted small">' + esc(l.tripOf(name)) + '</p>' : '') +
      (d.verified === true ? '<span class="badge">' + esc(l.verified) + '</span>' : '');
    if (trip) {
      var where = trip.dest || trip.destination || trip.place || '';
      var from = trip.city || trip.from_city || '';
      var sd = trip.start_date || trip.start, ed = trip.end_date || trip.end;
      h += '<div class="facts">' +
        (where ? '<div class="fact">' + IC.pin + '<div><b>' + esc(l.where) + '</b><span>' + esc(where) + '</span></div></div>' : '') +
        (from ? '<div class="fact">' + IC.home + '<div><b>' + esc(l.from) + '</b><span>' + esc(from) + '</span></div></div>' : '') +
        (sd ? '<div class="fact">' + IC.cal + '<div><b>' + esc(l.dates) + '</b><span>' + fmtDate(sd) + (ed && ed !== sd ? esc(l.to) + fmtDate(ed) : '') + '</span></div></div>' : '') +
        '</div>';
    } else {
      h += '<p class="muted" style="margin-top:12px">' + esc(l.noTrip) + '</p>';
    }
    h += '</section>';

    // Location
    h += '<section class="card"><h2>' + esc(l.locTitle) + '</h2>';
    var la = loc ? num(loc.lat) : null, lg = loc ? num(loc.lng) : null;
    if (la != null && lg != null) {
      h += '<p class="ago">' + esc(l.locAgo(ago(loc.at) || l.just)) + '</p>' +
        (loc.at && ageHours(loc.at) > 2 ? '<p class="stale">' + esc(l.locOld) + '</p>' : '') +
        '<a class="btn btn-teal" href="' + esc(mapsUrl(la, lg)) + '" target="_blank" rel="noopener noreferrer">' + IC.map + esc(l.openMaps) + '</a>';
    } else {
      h += '<p class="muted" style="margin-top:8px">' + esc(l.locNone(name)) + '</p>';
    }
    h += '</section>';

    // Day by day plan
    var items = trip ? planItems(trip.itinerary || trip.plan) : [];
    if (items.length) {
      h += '<section class="card"><h2>' + esc(l.plan) + '</h2><ol class="days">' +
        items.map(function (x) { return '<li class="day"><b>' + esc(l.day(x.day)) + '</b><p>' + esc(x.text) + '</p></li>'; }).join('') +
        '</ol></section>';
    }

    h += '<div class="foot-row"><span id="upd">' + esc(l.updated(fetchedAt ? ago(fetchedAt.toISOString()) : l.just)) + '</span>' +
      '<button type="button" class="refresh" data-act="refresh">' + esc(l.refresh) + '</button></div>' +
      (state === 'error' ? '<p class="stale" role="status">' + esc(l.errB) + '</p>' : '') +
      '<p class="help">' + esc(l.help) + '</p>';
    main.innerHTML = h;
  }

  function load() {
    if (!token) { state = 'notoken'; render(); return; }
    if (inflight) return;
    inflight = true;
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    fetch(API, {
      method: 'POST',
      headers: { 'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ tok: token }),
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (r.status === 400 || r.status === 404) return null; // bad or unknown token
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text().then(function (txt) { return txt ? JSON.parse(txt) : null; });
    }).then(function (j) {
      if (Array.isArray(j)) j = j[0] || null;
      if (j && typeof j === 'object' && 's_family_view' in j && Object.keys(j).length === 1) j = j.s_family_view;
      if (!j || typeof j !== 'object') { data = null; state = 'gone'; }
      else { data = j; state = 'ok'; fetchedAt = new Date(); }
    }).catch(function () {
      state = 'error';
    }).then(function () {
      clearTimeout(to);
      inflight = false;
      render();
    });
  }

  function schedule() {
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      if (document.hidden) return;
      if (state === 'gone' || state === 'notoken') return;
      load();
    }, REFRESH_MS);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lang],[data-act]');
    if (!b) return;
    if (b.hasAttribute('data-lang')) {
      lang = b.getAttribute('data-lang') === 'hi' ? 'hi' : 'en';
      try { localStorage.setItem('sch.lang', JSON.stringify(lang)); } catch (err) { /* ignore */ }
      render();
    } else if (b.getAttribute('data-act') === 'refresh') {
      load();
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && state !== 'gone' && state !== 'notoken' && (!fetchedAt || Date.now() - fetchedAt > 30000)) load();
  });
  window.addEventListener('hashchange', function () { token = parseToken(location.hash); data = null; state = 'loading'; render(); load(); });

  render();
  load();
  schedule();
})();
