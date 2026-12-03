// windy-provider.js — REAL public webcams near the middle of your screen, from Windy Webcams (free API key).
//
// What this layer is, honestly:
//   * Each marker is one webcam that Windy lists. We show Windy's still image with credit and a link back to Windy.
//   * The API key lives in your Cloudflare Worker (a secret). The page never sees it.
//   * Windy's image links EXPIRE (free tier: 10 minutes). So we re-ask every 5 minutes, and the panel refuses to
//     show an image once its link is older than 9 minutes, instead of showing a broken picture.
//   * Windy does not tell us when a frame was captured, so the panel says "frame time not provided".
//   * It is a regional sample: up to 50 webcams within a radius of the screen centre (max 250 km).

import { createLiveProvider } from './live-provider.js';
import { fetchJson, proxyUrl, FeedError } from './net.js';

export const MAX_RADIUS_KM = 250;
export const MIN_RADIUS_KM = 10;
export const IMAGE_LIFETIME_MS = 9 * 60_000;      // Windy free-tier links die at 10 min; stop showing them a minute early

/** Search radius from how high the camera is: zoomed out = wide, zoomed in = tight, always inside Windy's limit. */
export function radiusForHeight(heightM) {
  const km = Number.isFinite(heightM) ? (heightM / 1000) * 0.6 : MAX_RADIUS_KM;
  return Math.round(Math.min(MAX_RADIUS_KM, Math.max(MIN_RADIUS_KM, km)));
}

const text = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const httpsUrl = (v) => (typeof v === 'string' && /^https:\/\/[^\s]+$/i.test(v) ? v : null);   // never an http: or javascript: link

/** Worker answer -> records. Returns null when the answer is not the expected shape. */
export function normalizeWindy(json) {
  if (!json || !Array.isArray(json.webcams) || !Number.isFinite(json.now)) return null;
  const out = [];
  for (const w of json.webcams) {
    const id = Number.isInteger(w?.id) ? w.id : null;
    if (id == null || w.status === 'inactive') continue;
    if (!Number.isFinite(w.lat) || !Number.isFinite(w.lon) || Math.abs(w.lat) > 90 || Math.abs(w.lon) > 180) continue;
    const place = [text(w.city), text(w.country)].filter(Boolean).join(', ') || null;
    out.push({
      id: `windy:${id}`, layerId: 'cameras', type: 'camera',
      name: text(w.title) ?? `Webcam ${id}`,
      lon: w.lon, lat: w.lat, alt: 0, heading: null,
      updatedAt: json.now, observedAt: null,                       // when the FRAME was taken is not provided
      attrs: {
        cameraType: 'Still image (Windy Webcams)',
        place,
        imageUrl: httpsUrl(w.image),
        imageExpiresAt: json.now + IMAGE_LIFETIME_MS,
        feedUrl: httpsUrl(w.detail),                               // "Open feed" opens the webcam's page on Windy
        availability: 'Still image from Windy. Frame time not provided',
        credit: 'Windy.com',
        lastVerified: null,
      },
    });
  }
  return out;
}

export function createWindyProvider({ getProxy, getView, fetchImpl, now, setTimer, clearTimer, isVisible = () => true }) {
  const provider = createLiveProvider({
    id: 'windy', layerId: 'cameras',
    name: 'Windy Webcams (via your proxy)',
    attribution: 'Cameras: Webcams by Windy.com — still images, credit and link-back required',
    intervalMs: 5 * 60_000,
    staleAfterMs: 12 * 60_000,
    now, setTimer, clearTimer, isVisible,
    requires: () => (!isVisible() ? 'Layer is switched off, so nothing is being fetched.' : getProxy() ? null : 'Needs the data proxy. Add its address in Settings → Data.'),
    async poll({ now: clock }) {
      const view = getView();
      if (!view || !Number.isFinite(view.lat) || !Number.isFinite(view.lon)) {
        throw new FeedError('Camera is not looking at the globe, so there is no area to request.', { kind: 'config' });
      }
      const radius = radiusForHeight(view.heightM);
      const url = proxyUrl(getProxy(), 'webcams', { lat: view.lat.toFixed(2), lon: view.lon.toFixed(2), radius });
      const { data, meta } = await fetchJson(url, { fetchImpl, timeoutMs: 15_000 });
      const records = normalizeWindy(data);
      if (!records) throw new FeedError('The webcam relay sent an answer in an unexpected shape, so it was ignored.', { kind: 'bad_response' });
      provider.attribution = `Cameras: Webcams by Windy.com — ${records.length} within ${radius} km of the screen centre (regional sample, up to 50). Still images; links expire after ~10 min`;
      return {
        records,
        dataTime: data.now ?? clock(),
        warning: meta.cache === 'STALE' ? 'The proxy could not reach Windy and served an older list (image links may have expired).' : undefined,
      };
    },
  });
  return provider;
}
