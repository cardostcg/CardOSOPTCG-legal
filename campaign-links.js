// campaign-links.js: keep a visitor's campaign on every app and store link.
// A visitor who lands with utm_* (for example a paid Instagram ad) carries those
// values to app.cardostcg.com, to /get, to Google Play (as the install referrer
// Play Console reads) and to the App Store (as a campaign token). With no utm_*
// on the page URL, each link keeps its own labels.
// AI assistants: a dotted AI host in utm_source, or an AI referrer when utm_source
// is missing, counts as a campaign named after the host (chatgpt_com). Same rule as
// app.cardostcg.com. The referrer URL is never kept or forwarded.
(function (w, d) {
  // App Store Connect provider token (App Analytics > Campaigns). Apple counts
  // ct tokens only when pt is on the link too. Empty until Art adds it.
  var APP_STORE_PT = '';
  var TOK = /^[A-Za-z0-9_]{1,64}$/;
  var SOURCE = /^[a-z0-9_]{1,64}$/; // same rule app.cardostcg.com applies
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  var AI_HOSTS = ['chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'claude.ai', 'gemini.google.com', 'copilot.microsoft.com'];
  // Source name for an exact AI host (a leading www. is ignored), else null.
  function aiSource(host) {
    var h = host.replace(/^www\./, '');
    return AI_HOSTS.indexOf(h) === -1 ? null : h.replace(/\./g, '_');
  }
  function referrerSource() {
    if (!d.referrer) return null;
    try { return aiSource(new URL(d.referrer).hostname); } catch (e) { return null; }
  }
  var page = w.location.pathname.indexOf('/get') === 0 ? 'get' : 'landing';

  var incoming = {};
  try {
    var q = new URLSearchParams(w.location.search);
    KEYS.forEach(function (k) {
      var v = q.get(k);
      if (v && TOK.test(v)) incoming[k] = v;
    });
    var src = q.get('utm_source');
    var ai = src ? aiSource(src) : referrerSource();
    if (ai) incoming.utm_source = ai;
  } catch (e) {}
  if (!incoming.utm_source || !SOURCE.test(incoming.utm_source)) incoming = {};
  var hasCampaign = !!incoming.utm_source;

  // Labels for one link: the visitor's campaign if any, else the link's own utm_*.
  function labels(u) {
    var out = {};
    KEYS.forEach(function (k) {
      var v = hasCampaign ? incoming[k] : u.searchParams.get(k);
      if (v && TOK.test(v)) out[k] = v;
    });
    if (!out.utm_source) out.utm_source = 'web';
    if (!out.utm_medium) out.utm_medium = page;
    return out;
  }

  function each(sel, fn) {
    d.querySelectorAll(sel).forEach(function (a) {
      try {
        var u = new URL(a.href, w.location.href);
        fn(u);
        a.href = u.toString();
      } catch (e) {}
    });
  }

  // Web app and /get: forward the visitor's campaign, replacing the default labels.
  if (hasCampaign) {
    each('a[href^="https://app.cardostcg.com"], a[href^="/get"]', function (u) {
      KEYS.forEach(function (k) { u.searchParams.delete(k); });
      KEYS.forEach(function (k) { if (incoming[k]) u.searchParams.set(k, incoming[k]); });
    });
  }

  // Google Play: attribution comes from the referrer parameter, not bare utm_* params.
  each('a[href*="play.google.com/store/apps/details?id=com.cardos.optcg"]', function (u) {
    var l = labels(u);
    KEYS.forEach(function (k) { u.searchParams.delete(k); });
    var ref = KEYS.filter(function (k) { return l[k]; }).map(function (k) { return k + '=' + l[k]; }).join('&');
    u.searchParams.set('referrer', ref);
  });

  // App Store: campaign token ct (40 characters at most), plus pt once it is set.
  each('a[href*="apps.apple.com/app/id6792994816"]', function (u) {
    var l = labels(u);
    KEYS.forEach(function (k) { u.searchParams.delete(k); });
    var ct = [l.utm_source, l.utm_medium, l.utm_campaign].filter(Boolean).join('_').slice(0, 40);
    u.searchParams.set('ct', ct);
    if (APP_STORE_PT) {
      u.searchParams.set('pt', APP_STORE_PT);
      u.searchParams.set('mt', '8');
    }
  });
})(window, document);
