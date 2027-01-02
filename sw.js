/* 구르미사주 서비스 워커: 인터넷이 되면 항상 최신 화면, 끊기면 마지막으로 본 화면.
   버전은 여기에 적지 않음. app.js가 붙여 주는 주소(/sw.js?v=버전)에서 읽고, 버전이 바뀌면 옛 저장소를 지움 */
const VERSION = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "gureumi-app-" + VERSION;
// 긴 글 파일: 처음 읽을 때 받아서 저장
const LAZY = ["/lib/c1.js", "/lib/c2.js", "/lib/c3.js"];
const FILES = ["/", "/app.js", "/manifest.webmanifest", "/gureumi.png", "/lib/gserif7.woff2", "/lib/gserif6.woff2", "/lib/gsans.woff2", "/img/gureumi.webp", "/lib/hanja.woff2", "/app-icon-192.png",
  "/img/i3d/book.webp", "/img/i3d/orbit.webp", "/img/i3d/pouch.webp", "/img/i3d/calendar.webp", "/img/i3d/ny.webp", "/img/i3d/moon.webp", "/img/i3d/tigerf.webp", "/img/i3d/finder.webp", "/img/i3d/home.webp", "/img/i3d/scroll.webp", "/img/i3d/sun.webp", "/img/i3d/hearts.webp", "/img/i3d/d_talk.webp", "/img/i3d/d_me.webp", "/img/sky/sky.webp", "/img/sky/constel.webp", "/img/scene/01-home.webp", "/img/sky/cl_night.webp", "/img/ny.webp"];

self.addEventListener("install", e => {
  // 파일 하나가 없어도 설치가 실패하지 않게 따로따로, 서버에서 새로 받아 저장
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => c.add(new Request(f, { cache: "no-cache" }))))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("gureumi-app-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // 로그인·회원 저장 등 다른 서버로 가는 요청과 버전 확인(version.json)은 건드리지 않음
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const page = e.request.mode === "navigate";
  if (!page && !FILES.includes(url.pathname) && !LAZY.includes(url.pathname) && !url.pathname.startsWith("/img/")) return;
  const key = page ? "/" : url.pathname;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(e.request, { cache: page ? "no-store" : "no-cache" });
      // 카카오 로그인에서 돌아온 주소(?code=)는 저장하지 않음
      // 그림 주소의 ?v=버전이 이 저장소의 버전과 다르면 저장하지 않아서 옛 파일과 새 파일이 섞이지 않음
      const mine = page ? !url.search && url.pathname === "/" : !url.search || url.search === "?v=" + VERSION;
      if (r.ok && !r.redirected && mine) e.waitUntil(cache.put(key, r.clone()));
      return r;
    } catch (err) {
      return (await cache.match(key)) || (page && await caches.match("/")) || Response.error();
    }
  })());
});
