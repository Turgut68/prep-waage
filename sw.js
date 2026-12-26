/* Prep Waage: hält die App auf dem Handy bereit, damit sie auch ohne Internet startet.
   Mit Internet wird immer zuerst die neueste Version geholt. */
const LAGER = "prepwaage-5";
const DATEIEN = ["./", "manifest.webmanifest", "icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(LAGER).then(c => c.addAll(DATEIEN.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  /* Unter turgut68.github.io liegen auch andere Apps, deshalb nur eigene alte Lager löschen */
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("prepwaage-") && k !== LAGER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, basis = self.registration.scope;
  if (r.method !== "GET" || !r.url.startsWith(basis)) return;
  const name = new URL(r.url).pathname.slice(new URL(basis).pathname.length);
  const seite = r.mode === "navigate" && (name === "" || name === "index.html"), ziel = seite ? "./" : name;
  /* Alles, was nicht zur App gehört, geht am Lager vorbei */
  if (!DATEIEN.includes(ziel)) return;
  e.respondWith((async () => {
    const lager = await caches.open(LAGER), alt = await lager.match(ziel);
    const netz = fetch(seite ? new Request(r.url, { cache: "no-cache" }) : r).then(a => { if (a.ok) lager.put(ziel, a.clone()); return a; });
    if (!alt) return netz;
    netz.catch(() => { });
    /* Bei schlechtem Empfang nicht warten: nach 2,5 Sekunden kommt die gespeicherte Version */
    const warten = new Promise(ok => setTimeout(() => ok(alt), seite ? 2500 : 0));
    return Promise.race([netz.then(a => a.ok ? a : alt).catch(() => alt), warten]);
  })());
});
