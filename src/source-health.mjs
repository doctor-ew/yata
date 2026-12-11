import {parseSourceUrl} from './domain.mjs';
import {playbackQueue, playbackPosition} from './transport.mjs';

export const HEALTH_TTL = 15 * 60 * 1000;
const RETRY_TTL = 60 * 1000;
export function archiveItem(url) {
  try {
    const parsed = parseSourceUrl(url);
    if (parsed.provider !== 'archive' || parsed.kind !== 'video') return null;
    return decodeURIComponent(new URL(parsed.url).pathname.split('/')[2]);
  } catch { return null; }
}

// Health is session-local evidence, never a rewrite of the published catalog.
export function createSourceHealth({fetcher = globalThis.fetch, now = Date.now} = {}) {
  const items = new Map(), failures = new Map(), pending = new Map();
  const fresh = record => record && record.expires > now();
  const blocked = source => fresh(failures.get(source.url)) ||
    (fresh(items.get(archiveItem(source.url))) && items.get(archiveItem(source.url)).status === 'unavailable');
  async function check(source) {
    const item = archiveItem(source.url);
    if (!item) return {status: 'unknown'};
    if (fresh(items.get(item))) return items.get(item);
    if (pending.has(item)) return pending.get(item);
    const request = (async () => {
      let status = 'unknown';
      try {
        const response = await fetcher(`https://archive.org/metadata/${encodeURIComponent(item)}`, {signal: AbortSignal.timeout(8000)});
        if (response.ok) {
          const data = await response.json();
          // A timeout, empty response, 403, 404 or 5xx is not proof of removal.
          if (data.is_dark === true) status = 'unavailable';
          else if (Array.isArray(data.files) && data.files.length) status = 'available';
        }
      } catch { /* Playback can still work when metadata cannot be checked. */ }
      const result = {status, expires: now() + (status === 'unknown' ? RETRY_TTL : HEALTH_TTL)};
      items.set(item, result);
      return result;
    })();
    pending.set(item, request);
    try { return await request; } finally { pending.delete(item); }
  }
  return {check, blocked,
    fail(source) { failures.set(source.url, {expires: now() + RETRY_TTL}); },
    retry(source) { failures.delete(source.url); items.delete(archiveItem(source.url)); },
  };
}

// Prefer an alternative for this episode; otherwise traverse the current queue once.
export function recoveryPlayback(catalog, active, health) {
  const show = catalog.shows.find(s => s.id === active.showId);
  const episode = show?.episodes.find(e => e.id === active.episodeId);
  const usable = source => source.provider !== 'tubi' && !health.blocked(source) && parseSourceUrl(source.url).kind === 'video';
  const alternative = episode?.sources.find(s => s.id !== active.sourceId && usable(s));
  if (alternative) return {show, episode, source: alternative, queuePosition: active.queuePosition, sameEpisode: true};
  const queue = playbackQueue(catalog, active);
  let index = active.queuePosition?.index;
  if (!Number.isInteger(index) || queue[index]?.episode.id !== active.episodeId) index = queue.findIndex(e => e.episode.id === active.episodeId);
  if (index < 0) return null;
  for (let step = 1; step < queue.length; step++) {
    const position = index + step;
    if (position >= queue.length && active.queueMode !== 'station') break;
    const next = position % queue.length, entry = queue[next];
    const source = [entry.source, ...entry.episode.sources].find(usable);
    if (source) return {...entry, source, queuePosition: playbackPosition(queue, next, active.queuePosition?.ownerShowId)};
  }
  return null;
}
