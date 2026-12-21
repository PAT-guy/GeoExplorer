// Service worker de GeoExplorer : permet de jouer hors ligne une fois le jeu visité.
// Stratégie « réseau d'abord » : avec du réseau, on charge toujours la dernière version (aucune version périmée
// coincée en cache) ; sans réseau, on sert la copie gardée. Les sauvegardes et records sont dans localStorage,
// que ce fichier ne touche jamais.
const CACHE = 'geoexplorer-v4';
const FICHIERS = ['./', './index.html', './chef-de-forage.html', './engine/mud-window.js', './engine/operations-state.js', './engine/operations-view.js', './engine/operations-dashboard.js', './engine/operations-view.css', './fiche.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon.svg',
  './fonts/ibm-plex-mono-latin-400-normal.woff2', './fonts/ibm-plex-mono-latin-500-normal.woff2', './fonts/ibm-plex-mono-latin-600-normal.woff2', './fonts/ibm-plex-sans-latin-400-normal.woff2', './fonts/ibm-plex-sans-latin-500-normal.woff2', './fonts/ibm-plex-sans-latin-600-normal.woff2', './fonts/source-serif-4-latin-wght-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('geoexplorer-v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if(r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async()=>{
    try {
      const rep = await fetch(r);
      if(rep.ok){
        try { await (await caches.open(CACHE)).put(r,rep.clone()); }
        catch { /* Le réseau reste utilisable même sans espace de stockage. */ }
      }
      return rep;
    } catch {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(r);
      if(hit) return hit;
      if(r.mode==='navigate'){
        const page = await cache.match('./index.html');
        if(page) return page;
      }
      return new Response(null,{status:503});
    }
  })());
});
