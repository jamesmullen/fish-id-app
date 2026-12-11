const CACHE = 'fish-id-v21';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './fonts/fredoka-500.ttf',
  './fonts/fredoka-600.ttf',
  './fonts/fredoka-700.ttf',
  './js/data.js',
  './js/sound.js',
  './js/app.js',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './img/bg/africa.webp',
  './img/bg/amazon.webp',
  './img/bg/aquarium.webp',
  './img/bg/asia.webp',
  './img/bg/coast.webp',
  './img/bg/deep.webp',
  './img/bg/ns_fresh.webp',
  './img/bg/ns_salt.webp',
  './img/bg/ocean.webp',
  './img/bg/pacific.webp',
  './img/bg/polar.webp',
  './img/bg/reef.webp',
  './img/bg/tidepool.webp',
  './img/bg/tropical.webp',
  './img/bg/whales.webp',
  './img/fish/african-lungfish.webp',
  './img/fish/amazon-river-dolphin.webp',
  './img/fish/american-eel.webp',
  './img/fish/american-lobster.webp',
  './img/fish/anglerfish.webp',
  './img/fish/antarctic-toothfish.webp',
  './img/fish/arapaima.webp',
  './img/fish/arctic-char.webp',
  './img/fish/atlantic-cod.webp',
  './img/fish/atlantic-halibut.webp',
  './img/fish/atlantic-herring.webp',
  './img/fish/atlantic-mackerel.webp',
  './img/fish/atlantic-puffin.webp',
  './img/fish/atlantic-redfish.webp',
  './img/fish/atlantic-salmon.webp',
  './img/fish/atlantic-wolffish.webp',
  './img/fish/banded-killifish.webp',
  './img/fish/barnacle.webp',
  './img/fish/barramundi.webp',
  './img/fish/barreleye.webp',
  './img/fish/basking-shark.webp',
  './img/fish/beluga-whale.webp',
  './img/fish/betta.webp',
  './img/fish/black-ghost-knifefish.webp',
  './img/fish/blobfish.webp',
  './img/fish/blue-mussel.webp',
  './img/fish/blue-shark.webp',
  './img/fish/blue-tang.webp',
  './img/fish/blue-whale.webp',
  './img/fish/bluefin-tuna.webp',
  './img/fish/bottlenose-dolphin.webp',
  './img/fish/brook-trout.webp',
  './img/fish/brown-bullhead.webp',
  './img/fish/chain-pickerel.webp',
  './img/fish/cherry-barb.webp',
  './img/fish/cleaner-wrasse.webp',
  './img/fish/clown-loach.webp',
  './img/fish/clownfish.webp',
  './img/fish/coelacanth.webp',
  './img/fish/common-periwinkle.webp',
  './img/fish/coral-trout.webp',
  './img/fish/corydoras.webp',
  './img/fish/cunner.webp',
  './img/fish/discus.webp',
  './img/fish/dwarf-gourami.webp',
  './img/fish/electric-eel.webp',
  './img/fish/electric-yellow-cichlid.webp',
  './img/fish/elephantnose-fish.webp',
  './img/fish/emperor-penguin.webp',
  './img/fish/fangtooth.webp',
  './img/fish/freshwater-angelfish.webp',
  './img/fish/frilled-shark.webp',
  './img/fish/fugu.webp',
  './img/fish/garibaldi.webp',
  './img/fish/gaspereau.webp',
  './img/fish/giant-clam.webp',
  './img/fish/giant-pacific-octopus.webp',
  './img/fish/giant-trevally.webp',
  './img/fish/golden-shiner.webp',
  './img/fish/goldfish.webp',
  './img/fish/great-white-shark.webp',
  './img/fish/green-crab.webp',
  './img/fish/green-moray.webp',
  './img/fish/green-sea-turtle.webp',
  './img/fish/green-sea-urchin.webp',
  './img/fish/greenland-shark.webp',
  './img/fish/gulper-eel.webp',
  './img/fish/guppy.webp',
  './img/fish/haddock.webp',
  './img/fish/hammerhead.webp',
  './img/fish/harbour-seal.webp',
  './img/fish/hatchetfish.webp',
  './img/fish/hermit-crab.webp',
  './img/fish/humpback-whale.webp',
  './img/fish/humphead-wrasse.webp',
  './img/fish/icefish.webp',
  './img/fish/japanese-spider-crab.webp',
  './img/fish/koi.webp',
  './img/fish/lake-whitefish.webp',
  './img/fish/leafy-seadragon.webp',
  './img/fish/leopard-seal.webp',
  './img/fish/leopard-shark.webp',
  './img/fish/lined-seahorse.webp',
  './img/fish/lingcod.webp',
  './img/fish/lionfish.webp',
  './img/fish/lumpfish.webp',
  './img/fish/manatee.webp',
  './img/fish/mandarinfish.webp',
  './img/fish/manta-ray.webp',
  './img/fish/monkfish.webp',
  './img/fish/moon-jellyfish.webp',
  './img/fish/moorish-idol.webp',
  './img/fish/mudskipper.webp',
  './img/fish/narwhal.webp',
  './img/fish/neon-tetra.webp',
  './img/fish/nile-perch.webp',
  './img/fish/north-atlantic-right-whale.webp',
  './img/fish/nurse-shark.webp',
  './img/fish/oarfish.webp',
  './img/fish/ocean-sunfish.webp',
  './img/fish/orca.webp',
  './img/fish/oscar.webp',
  './img/fish/pacu.webp',
  './img/fish/painted-frogfish.webp',
  './img/fish/parrotfish.webp',
  './img/fish/picasso-triggerfish.webp',
  './img/fish/pleco.webp',
  './img/fish/polar-bear.webp',
  './img/fish/polar-cod.webp',
  './img/fish/pollock.webp',
  './img/fish/porbeagle.webp',
  './img/fish/porcupine-pufferfish.webp',
  './img/fish/queen-angelfish.webp',
  './img/fish/rainbow-trout.webp',
  './img/fish/red-bellied-piranha.webp',
  './img/fish/red-sea-bream.webp',
  './img/fish/red-tail-catfish.webp',
  './img/fish/royal-gramma.webp',
  './img/fish/sand-dollar.webp',
  './img/fish/sarcastic-fringehead.webp',
  './img/fish/sawfish.webp',
  './img/fish/sea-anemone.webp',
  './img/fish/sea-lamprey.webp',
  './img/fish/sea-otter.webp',
  './img/fish/sea-raven.webp',
  './img/fish/silver-arowana.webp',
  './img/fish/smallmouth-bass.webp',
  './img/fish/snakehead.webp',
  './img/fish/sockeye-salmon.webp',
  './img/fish/southern-stingray.webp',
  './img/fish/sperm-whale.webp',
  './img/fish/spotted-eagle-ray.webp',
  './img/fish/spotted-ratfish.webp',
  './img/fish/starfish.webp',
  './img/fish/striped-bass.webp',
  './img/fish/thornback-skate.webp',
  './img/fish/threadfin-butterflyfish.webp',
  './img/fish/tiger-shark.webp',
  './img/fish/tigerfish.webp',
  './img/fish/upside-down-catfish.webp',
  './img/fish/viperfish.webp',
  './img/fish/walrus.webp',
  './img/fish/whale-shark.webp',
  './img/fish/white-sucker.webp',
  './img/fish/winter-flounder.webp',
  './img/fish/wobbegong.webp',
  './img/fish/wolf-eel.webp',
  './img/fish/yellow-boxfish.webp',
  './img/fish/yellow-perch.webp',
  './img/fish/zebra-danio.webp'
];
// Precache with cache: 'reload' so GitHub Pages' max-age=600 HTTP cache cannot put a stale
// copy of a file into a brand-new cache version.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((url) =>
        fetch(new Request(url, { cache: 'reload' })).then((res) => {
          if (!res.ok) throw new Error('Precache failed: ' + url + ' (' + res.status + ')');
          return c.put(url, res);
        })
      )))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Pages, scripts, styles and the manifest: network first (revalidating past the HTTP cache),
// falling back to the cached copy when offline. Images and fonts: cache first.
function isNetworkFirst(request, url) {
  if (request.mode === 'navigate') return true;
  const path = url.pathname;
  if (path.endsWith('/')) return true;
  return /\.(html|js|css|json|webmanifest)$/i.test(path);
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    // 'reload' always goes to the network, so a max-age=600 copy in the HTTP cache can't be reused.
    const res = await fetch(request.url, { cache: 'reload', credentials: 'same-origin', redirect: 'follow' });
    if (res && res.ok) {
      cache.put(request.url, res.clone()).catch(() => {});
      return res;
    }
    const hit = await cache.match(request, { ignoreSearch: true });
    return hit || res;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    if (request.mode === 'navigate') {
      const home = await cache.match('./index.html', { ignoreSearch: true });
      if (home) return home;
    }
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok) cache.put(request.url, res.clone()).catch(() => {});
  return res;
}

self.addEventListener('fetch', (e) => {
  const request = e.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(isNetworkFirst(request, url) ? networkFirst(request) : cacheFirst(request));
});
