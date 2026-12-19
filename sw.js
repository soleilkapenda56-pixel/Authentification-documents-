// Service Worker — Vérificateur SKSP
// Version : incrémente ce numéro quand tu modifies les fichiers
const CACHE = "sksp-verif-v1";

// Fichiers à mettre en cache dès l'installation
const FICHIERS = [
  "./verificateur_sksp2.html",
  "./manifest.json"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;

  // On ne cache pas les appels Supabase (données fraîches obligatoires)
  if (req.url.includes(".supabase.co")) {
    e.respondWith(fetch(req).catch(() => new Response("{}", { status: 503 })));
    return;
  }

  // Sinon : cache d'abord, réseau ensuite, puis mise à jour du cache
  e.respondWith(
    caches.match(req).then((hit) => {
      const reseau = fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copie = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copie));
        }
        return res;
      }).catch(() => hit);
      return hit || reseau;
    })
  );
});