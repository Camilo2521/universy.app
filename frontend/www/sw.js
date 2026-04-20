/**
 * FitTracker Service Worker v3 - Optimized
 * 
 * Strategies:
 * - Cache-First: Static assets (CSS, JS, fonts, icons)
 * - Network-First: API calls, dynamic content (con fallback a cache)
 * - Stale-While-Revalidate: App shell
 */

const APP_VERSION = 'fittracker-v3';
const STATIC_CACHE = `${APP_VERSION}-static`;
const DYNAMIC_CACHE = `${APP_VERSION}-dynamic`;
const ASSETS_TO_PRECACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/db.js',
  '/api.js',
  '/assets/fonts.css',
  '/assets/styles-optimized.css',
  '/assets/styles-components.css',
  '/assets/service-container.js',
  '/assets/cached-database.js',
  '/assets/chart-loader.js',
  '/assets/onboarding.js',
  '/assets/streak-celebration.js',
  '/assets/app-init.js',
  '/assets/page-transitions.js'
];

const RUNTIME_CACHE_URLS = [
  '/assets/chart.min.js',
  '/notifications.js',
  '/streaks.js',
  '/personalization.js'
];

const MAX_CACHE_ITEMS = 50;

/**
 * Install: Precache critical assets
 */
self.addEventListener('install', (event) => {
  console.log('[SW] Installing Service Worker v3...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        return cache.addAll(ASSETS_TO_PRECACHE)
          .catch(err => {
            console.warn('[SW] Some assets failed to cache during install:', err);
            // No fallar la instalación si algunos archivos no están disponibles
            return Promise.resolve();
          });
      })
      .then(() => self.skipWaiting())
  );
});

/**
 * Activate: Cleanup old caches
 */
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating Service Worker v3...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter(name => !name.includes(APP_VERSION))
            .map(name => {
              console.log('[SW] Deleting old cache:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => self.clients.claim())
  );
});

/**
 * Fetch: Smart caching strategies
 */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignorar requests no-HTTP
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // STRATEGY 1: Cache-First para assets estáticos (JS, CSS, fonts)
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // STRATEGY 2: Network-First para HTML y API calls (con fallback a cache)
  if (isHtmlOrApi(url)) {
    event.respondWith(networkFirst(request, DYNAMIC_CACHE));
    return;
  }

  // STRATEGY 3: Cache-First para imágenes
  if (isImage(url)) {
    event.respondWith(cacheFirstImages(request, DYNAMIC_CACHE));
    return;
  }

  // Default: Network
  event.respondWith(fetch(request));
});

/**
 * Cache-First: Use cache, fallback to network
 */
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    
    // Cachear la respuesta exitosa
    if (response.ok) {
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    console.warn(`[SW] Fetch failed for ${request.url}:`, error);
    
    // Retornar offline page si está disponible
    return cache.match('/offline') || 
           new Response('Offline - No cached response available', { status: 503 });
  }
}

/**
 * Network-First: Try network, fallback to cache
 */
async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);

  try {
    const response = await fetch(request);
    
    // Cachear respuestas exitosas
    if (response.ok) {
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    console.warn(`[SW] Network request failed for ${request.url}, using cache`);
    
    // Buscar en cache
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }

    // Si no hay cache, retornar error
    return new Response('Network request failed and no cached response available', { 
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

/**
 * Cache-First para imágenes (con límite de tamaño)
 */
async function cacheFirstImages(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    
    if (response.ok) {
      // Limitar número de imágenes cacheadas
      const allKeys = await cache.keys();
      if (allKeys.length > MAX_CACHE_ITEMS) {
        cache.delete(allKeys[0]);
      }
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    // Retornar placeholder en lugar de fallar
    return new Response('', { status: 404 });
  }
}

/**
 * Identificar assets estáticos
 */
function isStaticAsset(url) {
  return /\.(js|css|woff2|woff|ttf|eot)$/.test(url.pathname) ||
         url.hostname === 'fonts.googleapis.com' ||
         url.hostname === 'fonts.gstatic.com';
}

/**
 * Identificar HTML y API calls
 */
function isHtmlOrApi(url) {
  return url.pathname.endsWith('.html') ||
         url.pathname === '/' ||
         url.pathname.startsWith('/api/');
}

/**
 * Identificar imágenes
 */
function isImage(url) {
  return /\.(png|jpg|jpeg|gif|webp|svg)$/.test(url.pathname);
}

/**
 * Background Sync (para futuro: sincronizar datos cuando vuelva conexión)
 */
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-data') {
    event.waitUntil(syncData());
  }
});

async function syncData() {
  console.log('[SW] Background sync triggered');
  // TODO: Implementar sincronización de datos
}

/**
 * Push Notifications (para futuro: notificaciones push)
 */
self.addEventListener('push', (event) => {
  if (event.data) {
    const options = {
      body: event.data.text(),
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-96.png',
      vibrate: [100, 50, 100],
    };

    event.waitUntil(
      self.registration.showNotification('FitTracker', options)
    );
  }
});

console.log('[SW] Service Worker v3 loaded');
