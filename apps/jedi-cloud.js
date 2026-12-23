// JEDI Cloud: online sign-in and storage for the JEDI apps outside claude.ai.
//
// The apps were written for claude.ai, where `window.claude.use('db' | 'user')` gives
// shared storage. Outside claude.ai that API is missing and the apps fall back to
// on-device storage. This file provides the same two capabilities on Firebase
// (Firestore + Auth), so the same page code saves online when a config is present.
//
// It does nothing until ../cloud-config.js defines window.JEDI_CLOUD_CONFIG.
// Every app's data lives under apps/<slug>/ in Firestore, so apps can't see each other.
(function () {
  'use strict';
  if (window.claude && window.claude.use) return; // real claude.ai viewer: leave it alone
  var cfg = window.JEDI_CLOUD_CONFIG;
  if (!cfg || !cfg.firebase || !cfg.firebase.apiKey) return;

  var slug = (location.pathname.split('/').filter(Boolean)[0] || 'site').replace(/[^a-z0-9-]/gi, '');
  var V = '10.14.1';
  var BASE = 'https://www.gstatic.com/firebasejs/' + V + '/';

  function load(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement('script');
      s.src = src; s.async = false; s.onload = ok; s.onerror = function () { bad(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }

  var ready = load(BASE + 'firebase-app-compat.js')
    .then(function () { return Promise.all([load(BASE + 'firebase-auth-compat.js'), load(BASE + 'firebase-firestore-compat.js')]); })
    .then(function () {
      var app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg.firebase);
      var auth = app.auth();
      var fs = app.firestore();
      try { fs.enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}
      return new Promise(function (ok) {
        var done = false;
        auth.onAuthStateChanged(function (u) {
          if (u && !done) { done = true; ok({ auth: auth, fs: fs }); }
          if (!u) auth.signInAnonymously().catch(function () { if (!done) { done = true; ok(null); } });
        });
        setTimeout(function () { if (!done) { done = true; ok(null); } }, 15000);
      });
    })
    .catch(function () { return null; });

  // Snapshot wrappers: claude.ai's db gives `exists` as a boolean and `data()` frozen.
  function docSnap(s) {
    var d = s.exists ? Object.freeze(Object.assign({}, s.data())) : undefined;
    return { id: s.id, exists: !!s.exists, ref: wrapDoc(s.ref), data: function () { return d; },
             metadata: { fromCache: !!(s.metadata && s.metadata.fromCache) } };
  }
  function querySnap(q) {
    var docs = q.docs.map(docSnap);
    return { docs: docs, size: docs.length, empty: docs.length === 0,
             metadata: { fromCache: !!(q.metadata && q.metadata.fromCache) },
             forEach: function (f) { docs.forEach(f); } };
  }
  function sub(ref, wrap, next, err) {
    if (typeof next === 'object' && next) { err = next.error; next = next.next; }
    return ref.onSnapshot({ includeMetadataChanges: false }, function (s) { next && next(wrap(s)); }, function (e) { err && err(e); });
  }
  function wrapQuery(q) {
    return {
      where: function (a, b, c) { return wrapQuery(q.where(a, b, c)); },
      orderBy: function (a, b) { return wrapQuery(q.orderBy(a, b)); },
      limit: function (n) { return wrapQuery(q.limit(n)); },
      get: function () { return q.get().then(querySnap); },
      onSnapshot: function (n, e) { return sub(q, querySnap, n, e); }
    };
  }
  function wrapDoc(r) {
    return {
      id: r.id, path: r.path.replace(/^apps\/[^/]+\//, ''),
      get: function () { return r.get().then(docSnap); },
      set: function (v, o) { return r.set(v, o || {}); },
      update: function (v) { return r.update(v); },
      delete: function () { return r.delete(); },
      collection: function (p) { return wrapCol(r.collection(p)); },
      onSnapshot: function (n, e) { return sub(r, docSnap, n, e); }
    };
  }
  function wrapCol(c) {
    var w = wrapQuery(c);
    w.id = c.id;
    w.doc = function (id) { return wrapDoc(id ? c.doc(id) : c.doc()); };
    w.add = function (v) { return c.add(v).then(wrapDoc); };
    return w;
  }
  function clean(p) { return String(p).replace(/^\/+|\/+$/g, '').split('/').filter(Boolean); }
  // claude.ai paths don't always follow Firestore's odd=collection / even=document rule
  // (e.g. a document at data/users/<id>/state/wallet). Join the last two segments with
  // '~' when the count is off, so every path still maps to one stable Firestore location.
  function fit(segs, wantDoc) {
    segs = segs.slice();
    if ((segs.length % 2 === 0) !== wantDoc) {
      if (segs.length < 2) throw new Error('bad path');
      var last = segs.pop(); segs[segs.length - 1] += '~' + last;
    }
    return segs;
  }
  function walk(root, segs) {
    var ref = root;
    segs.forEach(function (s, i) { ref = i % 2 === 0 ? ref.collection(s) : ref.doc(s); });
    return ref;
  }
  function makeDb(ctx) {
    var root = ctx.fs.doc('apps/' + slug);
    return Object.freeze({
      collection: function (p) { return wrapCol(walk(root, fit(clean(p), false))); },
      doc: function (p) { return wrapDoc(walk(root, fit(clean(p), true))); }
    });
  }
  function makeUser(ctx) {
    var a = ctx.auth;
    return Object.freeze({
      id: function () { return Promise.resolve(a.currentUser ? a.currentUser.uid : null); },
      name: function () { return Promise.resolve(a.currentUser && a.currentUser.displayName || null); },
      isOwner: function () { return Promise.resolve(false); },
      can: function () { return Promise.resolve(!!a.currentUser); },
      isAnonymous: function () { return !!(a.currentUser && a.currentUser.isAnonymous); },
      // Upgrade the anonymous account to Google sign-in, keeping its data.
      signInWithGoogle: function () {
        var p = new firebase.auth.GoogleAuthProvider();
        var u = a.currentUser;
        return (u && u.isAnonymous ? u.linkWithPopup(p) : a.signInWithPopup(p)).catch(function (e) {
          if (e && e.code === 'auth/credential-already-in-use') return a.signInWithCredential(e.credential);
          throw e;
        });
      },
      signOut: function () { return a.signOut(); }
    });
  }
  function downloads() {
    return Object.freeze({
      save: function (o) {
        var blob = o.data instanceof Blob ? o.data : new Blob([o.data]);
        var u = URL.createObjectURL(blob), el = document.createElement('a');
        el.href = u; el.download = o.filename || 'download'; document.body.appendChild(el); el.click();
        setTimeout(function () { URL.revokeObjectURL(u); el.remove(); }, 1000);
        return Promise.resolve();
      }
    });
  }

  // Apps that need a real (non-anonymous) account show a small Google sign-in button.
  if ((cfg.googleSignInApps || []).indexOf(slug) >= 0) {
    ready.then(function (c) {
      if (!c || !c.auth.currentUser || !c.auth.currentUser.isAnonymous) return;
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = 'Sign in with Google to take part';
      b.setAttribute('style', 'position:fixed;right:12px;top:calc(12px + env(safe-area-inset-top,0px));z-index:2147483646;padding:9px 14px;border:0;border-radius:999px;background:#fff;color:#1f2328;font:600 14px system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.3)');
      b.onclick = function () { makeUser(c).signInWithGoogle().then(function () { location.reload(); }).catch(function () {}); };
      document.body.appendChild(b);
    });
  }

  var cache = {};
  window.claude = Object.freeze({
    use: function (name) {
      if (cache[name]) return cache[name];
      var p;
      if (name === 'db') p = ready.then(function (c) { return c ? makeDb(c) : null; });
      else if (name === 'user') p = ready.then(function (c) { return c ? makeUser(c) : null; });
      else if (name === 'downloads') p = Promise.resolve(downloads());
      else p = Promise.resolve(null); // room, sample, assets, dictation: not available outside claude.ai
      return (cache[name] = p);
    }
  });
})();
