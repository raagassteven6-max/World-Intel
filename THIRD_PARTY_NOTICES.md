# Third-party notices

## bilawalsidhu/gods-eye-view — MIT License
https://github.com/bilawalsidhu/gods-eye-view

God's Eye Control is a separate, independently written application. It is **not** a fork and contains no copied files from that project. Phase 2 *adapted these ideas* from it, rewriting them for a browser-only app:

- USGS feed handling: call the public GeoJSON feed straight from the browser and validate the whole snapshot (reject it if any event is malformed, keep the last good data).
- Rate-limit cooldown: honour `Retry-After`, bounded between a minimum and maximum pause.
- Serve-stale-with-a-label instead of showing nothing when a source is down.
- Facts about data sources, e.g. that CelesTrak sends no CORS headers (so a proxy is needed) and that `satellite.js` (`twoline2satrec`, `propagate`) is used for orbit maths.

The reference project is released under the MIT License (Copyright © its authors). Its licence text:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.

Note: that project also bundles some data and assets under other terms (some non-commercial). None of that is used here.

## Libraries loaded at run time
- **CesiumJS** (Apache-2.0) — globe engine, loaded from cdn.jsdelivr.net.
- **satellite.js 6.0.2** (MIT) — SGP4 orbit maths, loaded from cdn.jsdelivr.net only when the satellite layer runs.

## Data
- Earthquakes: U.S. Geological Survey (public domain).
- Aircraft: adsb.lol contributors, Open Database License 1.0 — attribution is shown in the layer panel.
- Orbital elements: CelesTrak.
- Map tiles and place search: © OpenStreetMap contributors.
