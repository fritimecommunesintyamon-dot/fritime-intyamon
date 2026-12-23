/* Fri-Time : service worker (accès aux pages sans connexion).
   Réseau d'abord (toujours la dernière version quand on est en ligne), copie locale en secours. */
const VERSION = 'ft-v176';
const PAGES = [
  './', 'logo-fritime.png', 'logo-fritime-small.png','logo-fritime-bar.png', 'index.html', 'fritime_login.html', 'fritime_dashboard.html', 'fritime_activites_planning.html',
  'fritime_enfants_inscriptions.html', 'fritime_taches.html', 'fritime_comite.html', 'fritime_sondages.html',
  'fritime_contacts.html', 'fritime_budget.html', 'fritime_prestataires.html', 'fritime_idees.html',
  'fritime_documents.html', 'fritime_incidents.html', 'fritime_urgences.html', 'fritime_modifications.html',
  'fritime_ui.css', 'fritime_ui.js', 'fritime_auth.js', 'fritime_supabase.js', 'fritime_brevo.js', 'fritime_calendrier_mail.js', 'fritime_infobulles.js',
  'fritime_data.js', 'fritime_sync.js'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(PAGES.map(function (u) { return c.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || u.pathname.indexOf('/api/') === 0) return;
  e.respondWith(
    fetch(r).then(function (res) {
      if (res && res.ok) { var copie = res.clone(); caches.open(VERSION).then(function (c) { c.put(r, copie); }); }
      return res;
    }).catch(function () {
      return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || caches.match('fritime_dashboard.html'); });
    })
  );
});
