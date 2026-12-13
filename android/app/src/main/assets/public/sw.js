/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-25613826'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "8da639472876d9c2c995d56db09f13f9"
  }, {
    "url": "pwa-512x512.png",
    "revision": "6f94afae565b06d962410cfe7055d820"
  }, {
    "url": "pwa-192x192.png",
    "revision": "4faa6690d9cc713fd3d916ef6f38ca9a"
  }, {
    "url": "index.html",
    "revision": "b93c9ce57a0bec2e0816e5123a18f678"
  }, {
    "url": "icon.svg",
    "revision": "de2721402c639f76c1a4f61a9bcfc1a8"
  }, {
    "url": "icon-maskable.svg",
    "revision": "b8f9254adaa6c8547c9d77a3f08543f8"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "27f0e300462bb056d7925bbca892153b"
  }, {
    "url": "src/assets/images/story_space_astronaut_1797088820176.jpg",
    "revision": "7c8b19f1c5fd338786651576c58d66ce"
  }, {
    "url": "src/assets/images/story_secret_radio_1797088821442.jpg",
    "revision": "7c5ad20bad28d6b19e228790383858cd"
  }, {
    "url": "src/assets/images/story_little_moon_1797088817625.jpg",
    "revision": "d7b9972f75a5bd2b64e8af4fb3537591"
  }, {
    "url": "src/assets/images/story_hedgehog_forest_1797088813581.jpg",
    "revision": "62a814be95dbe3d85c5b09ec2f755ae0"
  }, {
    "url": "src/assets/images/story_deep_sea_1797088817784.jpg",
    "revision": "aca742da6e18817d5dece5065192f5a2"
  }, {
    "url": "src/assets/images/story_bear_mailbox_1797088820923.jpg",
    "revision": "22066a14d4e216c3adec85cfd3e0587b"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/web-vlCfB6Sq.js",
    "revision": null
  }, {
    "url": "assets/web-DKO6C2p6.js",
    "revision": null
  }, {
    "url": "assets/web-DJwRU8VB.js",
    "revision": null
  }, {
    "url": "assets/web-DCD25ZRf.js",
    "revision": null
  }, {
    "url": "assets/web-BUci7Yg1.js",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-800-normal-CxbopLd3.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-700-normal-CV6qDkkj.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-600-normal-Y4VTTRme.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-500-normal-DiU8zqi-.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-vietnamese-400-normal-Cg2kxhWu.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-800-normal-B6BjB2Ju.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-700-normal-BajbvANd.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-600-normal-DQgPU_Cg.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-500-normal-9VZagAe1.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-ext-400-normal-D127hM_v.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-800-normal-CusIZhrK.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-700-normal-CfpNZvy6.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-600-normal-DLTa1BUW.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-500-normal-Bf-nb4oT.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-400-normal-Dhut76fR.woff2",
    "revision": null
  }, {
    "url": "assets/material-symbols-outlined-lKcGSGmT.woff2",
    "revision": null
  }, {
    "url": "assets/index-iWwNVjfs.css",
    "revision": null
  }, {
    "url": "assets/index-BsP2lk8O.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "27f0e300462bb056d7925bbca892153b"
  }, {
    "url": "icon.svg",
    "revision": "de2721402c639f76c1a4f61a9bcfc1a8"
  }, {
    "url": "pwa-192x192.png",
    "revision": "4faa6690d9cc713fd3d916ef6f38ca9a"
  }, {
    "url": "pwa-512x512.png",
    "revision": "6f94afae565b06d962410cfe7055d820"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "8da639472876d9c2c995d56db09f13f9"
  }, {
    "url": "manifest.webmanifest",
    "revision": "28bb09a571b569947e74a6376e0c6be6"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(/\/src\/assets\/images\/.*\.(?:png|jpg|jpeg|webp)$/i, new workbox.CacheFirst({
    "cacheName": "story-cover-images",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 30,
      maxAgeSeconds: 2592000
    })]
  }), 'GET');

}));
