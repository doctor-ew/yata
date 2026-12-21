import {AD_POOL_IDS,isKidsProgram,eligibleAdPools,validateCommercialPolicy} from './commercial-policy.mjs';
import{validateSavedLineups}from'./saved-lineups.mjs';
import {DEFAULT_CHANNELS} from './channel-defaults.mjs';
import {validateChannelRegistry} from './channel-registry.mjs';
import{validateEpisodeQueue,episodeQueueSelected,resolveEpisodeQueue}from'./episode-queue.mjs';
import {scheduleSeed,activeRotation} from './remix.mjs';
import { MOVIE_SHOW_ID } from './collections.mjs';
import { migratedShowChannel, mixIncludes, SERIAL_SHOW_IDS } from './channels.mjs';
import { randomRotation, createCommercialBreak } from './shuffle.mjs';
export const COMMERCIAL_SHOW_ID = 'vintage-commercials';
export const STORAGE_KEY = 'drew-tv.catalog.v1';
export const MAX_CATALOG_SHOWS = 512;
export const MAX_CATALOG_EPISODES = 20_000;
export const MAX_IMPORT_BYTES = 8_000_000;
const ID = /^[\w.-]{1,160}$/;
const VIDEO = /^[\w-]{11}$/;
const PLAYLIST = /^[\w-]{10,150}$/;

function fail(message) { throw new Error(message); }
function text(value, label, max = 500) {
  if (typeof value !== 'string' || value.length > max || !value.trim()) fail(`Invalid ${label}.`);
  return value.trim();
}
function id(value) {
  if (typeof value !== 'string' || !ID.test(value)) fail('Invalid catalog ID.');
  return value;
}
function httpsUrl(raw) {
  let url;
  try { url = new URL(text(raw, 'source URL', 4096)); } catch { fail('Enter a complete HTTPS source URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) fail('Sources must use HTTPS without credentials or custom ports.');
  return url;
}

export function parseSourceUrl(raw) {
  const u = httpsUrl(raw);
  if (['archive.org', 'www.archive.org'].includes(u.hostname)) {
    const match = u.pathname.match(/^\/(details|metadata|download)\/([\w.-]+)(?:\/(.+))?\/?$/);
    if (!match || match[2] === '.' || match[2] === '..') fail('Use an Internet Archive item or video-file URL.');
    if (match[1] === 'download') {
      let file;
      try { file = decodeURIComponent(match[3] || ''); } catch { fail('Invalid Archive filename.'); }
      if (!file.toLowerCase().endsWith('.mp4') || file.split('/').some(p => p === '..' || p === '.') || /[\x00-\x1f\\]/.test(file)) fail('Use a public MP4 file from Internet Archive.');
      return { provider: 'archive', kind: 'video', itemId: match[2], file,
        url: `https://archive.org/download/${match[2]}/${file.split('/').map(encodeURIComponent).join('/')}` };
    }
    if (match[3]) fail('Use the Archive item URL without a filename.');
    return { provider: 'archive', kind: 'item', itemId: match[2], url: `https://archive.org/details/${match[2]}` };
  }
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com', 'youtu.be'].includes(u.hostname)) {
    let videoId = u.hostname === 'youtu.be' ? u.pathname.slice(1).split('/')[0] :
      (u.pathname === '/watch' ? u.searchParams.get('v') : u.pathname.match(/^\/(embed|shorts|live)\/([\w-]+)\/?$/)?.[2]);
    const playlistId = u.searchParams.get('list');
    if (videoId && VIDEO.test(videoId)) return { provider: 'youtube', kind: 'video', videoId,
      url: `https://www.youtube.com/watch?v=${videoId}` };
    if (playlistId && PLAYLIST.test(playlistId) && ['/playlist', '/embed/videoseries', '/watch'].includes(u.pathname)) {
      return { provider: 'youtube', kind: 'playlist', playlistId, url: `https://www.youtube.com/playlist?list=${playlistId}` };
    }
    fail('Use a valid YouTube video or playlist URL.');
  }
  if (['tubitv.com', 'www.tubitv.com'].includes(u.hostname) && /^\/(tv-shows|movies|series)\/\d+(?:\/[^/]+)?\/?$/.test(u.pathname)) {
    return { provider: 'tubi', kind: 'external', url: `https://tubitv.com${u.pathname}` };
  }
  if (['adultswim.com','www.adultswim.com'].includes(u.hostname) && /^\/videos\/[a-z0-9-]+\/[a-z0-9-]+\/?$/.test(u.pathname)) return {provider:'adultswim',kind:'external',url:`https://www.adultswim.com${u.pathname}`};
  fail('Supported sources are Internet Archive, YouTube, Tubi, and official Adult Swim episode pages.');
}

export function parseDuration(value) {
  if (typeof value === 'string' && value.includes(':')) {
    const parts = value.split(':');
    if (parts.length > 3 || parts.some(p => !/^\d+(?:\.\d+)?$/.test(p))) return null;
    value = parts.reduce((n, p) => n * 60 + Number(p), 0);
  }
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n <= 86400 ? n : null;
}

export function archiveEpisodes(itemId, metadata) {
  if (!metadata || !Array.isArray(metadata.files) || !metadata.metadata) fail('Archive returned incomplete item metadata.');
  if (metadata.files.some(f => !f || typeof f !== 'object' || typeof f.name !== 'string')) fail('Archive returned malformed file metadata. Your catalog has not changed.');
  const originals = new Map(metadata.files.map(f => [f.name, f]));
  const groups = new Map();
  for (const f of metadata.files) {
    if (typeof f.name !== 'string' || !/\.mp4$/i.test(f.name) || (f.private && f.private !== 'false')) continue;
    let root = f;
    const seen = new Set();
    while (typeof root.original === 'string' && originals.has(root.original) && !seen.has(root.original)) {
      seen.add(root.original); root = originals.get(root.original);
    }
    const key = (root.name || f.name).replace(/\.[^.]+$/, '').toLowerCase();
    const candidate = { f, score: (f.format === 'h.264' ? 2 : 0) + (parseDuration(f.length) ? 1 : 0) };
    if (!groups.has(key) || candidate.score > groups.get(key).score) groups.set(key, candidate);
  }
  const result = [...groups.values()].map(({ f }, index) => {
    const source = parseSourceUrl(`https://archive.org/download/${itemId}/${f.name.split('/').map(encodeURIComponent).join('/')}`);
    const order = f.name.match(/s(\d+)\s*e(\d+)/i);
    const title = typeof f.title === 'string' && f.title.trim() ? f.title : f.name.replace(/\.mp4$/i, '').replace(/_/g, ' ');
    return { id: `archive-${itemId.slice(0, 70)}-${index}`, title: title.slice(0, 500),
      season: order ? Number(order[1]) : 0, number: order ? Number(order[2]) : index + 1,
      durationSeconds: parseDuration(f.length), group: '', kind: 'episode',
      sources: [{ id: `archive-file-${index}`, provider: 'archive', url: source.url, availability: 'verified' }] };
  });
  if (!result.length) fail('No public MP4 video files were found in this Archive item.');
  return result;
}

export async function importArchive(raw, fetcher = globalThis.fetch, timeoutMs = 12000) {
  const parsed = parseSourceUrl(raw);
  if (parsed.provider !== 'archive' || parsed.kind !== 'item') fail('Enter an Internet Archive item URL to import.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(`https://archive.org/metadata/${parsed.itemId}`, { signal: controller.signal, credentials: 'omit' });
    if (!response.ok) fail(`Archive metadata request failed (${response.status}). Try again or open the original item.`);
    return archiveEpisodes(parsed.itemId, await response.json());
  } catch (error) {
    if (error.name === 'AbortError') fail('Archive took too long to respond. Your catalog has not changed.');
    throw error;
  } finally { clearTimeout(timer); }
}

export function validateCatalog(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.shows) || raw.shows.length > MAX_CATALOG_SHOWS || !raw.shows.length) fail(`Expected a version-1 YATA catalog with 1–${MAX_CATALOG_SHOWS} shows.`);
  const registry=raw.channelRegistry===undefined?null:validateChannelRegistry(raw.channelRegistry);
  const channelDefinitions=registry?.channels??DEFAULT_CHANNELS;
  const showChannelIds=channelDefinitions.filter(c=>c.id!=='mixed').map(c=>c.id);
  if (!Number.isFinite(raw.epoch) || raw.epoch < 0) fail('Invalid station start time.');
  if (!raw.settings || !channelDefinitions.some(channel => channel.id === raw.settings.channel) || typeof raw.settings.bumpers !== 'boolean') fail('Invalid station settings.');
  const rotation = raw.settings.rotation ?? 'random';
  const shuffleSeed = raw.settings.shuffleSeed ?? 1984;
  const storiesPerTurn = raw.settings.storiesPerTurn ?? 1;
  const commercialCount = raw.settings.commercialCount ?? 1;
  const streamShow = raw.settings.streamShow ?? null;
  const streamShows = raw.settings.streamShows ?? null;
  const customShows=raw.settings.customShows??streamShows;
  const customQueue=validateEpisodeQueue(raw.settings.customQueue??[]),customMode=raw.settings.customMode??'shows',customQueueActive=raw.settings.customQueueActive??false;
  if(!['episodes','shows'].includes(customMode)||typeof customQueueActive!=='boolean')fail('Invalid channel 00 mode.');
  const customSeed=raw.settings.customSeed??shuffleSeed,customEpoch=raw.settings.customEpoch??raw.epoch;
  const customTitle=raw.settings.customTitle??'Your Channel',customRotation=raw.settings.customRotation??rotation;
  if(customShows!==null&&!['random','ordered'].includes(customRotation))fail('Invalid channel 00 rotation.');
  if(customShows!==null&&(!Array.isArray(customShows)||customShows.length<1||customShows.length>12||new Set(customShows).size!==customShows.length))fail('Choose 1–12 distinct shows for channel 00.');
  if(customShows!==null){customShows.forEach(id);if(!Number.isInteger(customSeed)||customSeed<0||customSeed>4294967295||!Number.isFinite(customEpoch)||customEpoch<0)fail('Invalid custom channel clock.');text(customTitle,'custom channel title',80);}

  const mixChannels = raw.settings.mixChannels ?? null;
  const channelRemixes = raw.settings.channelRemixes ?? {};
  if(!channelRemixes||typeof channelRemixes!=='object'||Array.isArray(channelRemixes)||Object.entries(channelRemixes).some(([key,value])=>!channelDefinitions.some(c=>c.id===key)||!value||typeof value!=='object'||!Number.isInteger(value.seed)||value.seed<0||value.seed>4294967295||!Number.isFinite(value.epoch)||value.epoch<0))fail('Invalid channel remix settings.');
  if(mixChannels!==null&&(!Array.isArray(mixChannels)||mixChannels.length>showChannelIds.length||new Set(mixChannels).size!==mixChannels.length||mixChannels.some(id=>!showChannelIds.includes(id))))fail('Choose valid distinct channels for the YATA mix.');
  if (streamShows !== null && (!Array.isArray(streamShows) || streamShows.length < 1 || streamShows.length > 12 || new Set(streamShows).size !== streamShows.length)) fail('Choose 1–12 distinct shows for a bespoke channel.');
  if (streamShows !== null) streamShows.forEach(id);
  if (!['random', 'ordered'].includes(rotation)) fail('Choose random or ordered rotation.');
  if (!Number.isInteger(shuffleSeed) || shuffleSeed < 0 || shuffleSeed > 4294967295) fail('Invalid shuffle seed.');
  if (![1, 2, 3, 'random'].includes(commercialCount)) fail('Choose 1, 2, 3 or random commercials per break.');
  if (![1, 2, 3].includes(storiesPerTurn)) fail('Choose 1, 2 or 3 stories per show turn.');
  if (streamShow !== null) id(streamShow);
  const showIds = new Set(), episodeIds = new Set();
  let count = 0;
  const shows = raw.shows.map(s => {
    const sid = id(s.id);
    if (showIds.has(sid)) fail('Duplicate show ID.');
    showIds.add(sid);
    if (!showChannelIds.includes(s.channel) || !Array.isArray(s.episodes)) fail('Invalid show channel or episode list.');
    let imdbUrl = null;
    if (s.imdbUrl != null && s.imdbUrl !== '') {
      const u = httpsUrl(s.imdbUrl);
      if (!['imdb.com', 'www.imdb.com'].includes(u.hostname) || !/^\/title\/tt\d+\/?$/.test(u.pathname)) fail('Use an IMDb title reference URL.');
      imdbUrl = `https://www.imdb.com${u.pathname}`;
    }
    const episodes = s.episodes.map(e => {
      if (++count > MAX_CATALOG_EPISODES) fail('Catalog is limited to 20,000 episodes.');
      const eid = id(e.id);
      if (episodeIds.has(eid)) fail('Duplicate episode ID.');
      episodeIds.add(eid);
      if (!Number.isInteger(e.season) || e.season < 0 || !Number.isInteger(e.number) || e.number < 0) fail('Episode order must contain nonnegative whole numbers.');
      if (e.durationSeconds !== null && (typeof e.durationSeconds !== 'number' || parseDuration(e.durationSeconds) === null)) fail('Runtime must be positive seconds, or null when unknown.');
      if (!['episode', 'bumper'].includes(e.kind) || typeof e.group !== 'string' || e.group.length > 200 || !Array.isArray(e.sources) || e.sources.length > 20) fail('Invalid episode kind, group, or sources.');
      if (sid === COMMERCIAL_SHOW_ID && e.kind !== 'bumper') fail('The vintage commercial collection accepts bumper clips only.');
      const sourceIds = new Set();
      const sources = e.sources.map(source => {
        const sourceId = id(source.id);
        if (sourceIds.has(sourceId)) fail('Duplicate source ID.');
        sourceIds.add(sourceId);
        const p = parseSourceUrl(source.url);
        if (p.provider !== source.provider || (p.provider === 'archive' && p.kind !== 'video') || !['verified', 'unverified'].includes(source.availability)) fail('Invalid source provider or availability.');
        return { id: sourceId, provider: p.provider, url: p.url, availability: source.availability };
      });
      return { id: eid, title: text(e.title, 'episode title'), season: e.season, number: e.number,
        durationSeconds: e.durationSeconds, group: e.group.trim(), kind: e.kind, sources };
    });
    if(s.legacyChannel!==undefined&&(!registry||!DEFAULT_CHANNELS.some(c=>c.id===s.legacyChannel&&c.id!=='mixed')))fail('Invalid legacy show channel.');
    return { id: sid, title: text(s.title, 'show title'), channel: registry?s.channel:migratedShowChannel(sid, s.channel), ...(s.legacyChannel?{legacyChannel:s.legacyChannel}:{}), imdbUrl, episodes };
  });
  // Preserve a legacy show-only stream when its curated show moves channels.
  const migratedStream = streamShow !== null && raw.shows.find(show=>show.id===streamShow)?.channel===raw.settings.channel && shows.find(show=>show.id===streamShow)?.channel!==raw.settings.channel;
  const channel = migratedStream ? shows.find(show=>show.id===streamShow).channel : raw.settings.channel;
  if (streamShows !== null && (streamShow !== null || channel !== 'mixed' || streamShows.some(sid => sid === COMMERCIAL_SHOW_ID || sid === MOVIE_SHOW_ID || !shows.some(show => show.id === sid)))) fail('Invalid bespoke channel selection.');
  if(customShows!==null&&customShows.some(sid=>sid===COMMERCIAL_SHOW_ID||sid===MOVIE_SHOW_ID||!shows.some(s=>s.id===sid)))fail('Invalid saved channel 00 lineup.');
  const savedLineups=validateSavedLineups(raw.settings.savedLineups??[],new Set(shows.filter(s=>s.id!==COMMERCIAL_SHOW_ID&&s.id!==MOVIE_SHOW_ID).map(s=>s.id)));
  const activeLineupId=raw.settings.activeLineupId;
  if(activeLineupId!==undefined&&!savedLineups.some(item=>item.id===activeLineupId))fail('Invalid active personal lineup.');
  if (streamShow === COMMERCIAL_SHOW_ID) fail('Choose a program show for the stream.');
  if (streamShow !== null && !shows.some(show => show.id === streamShow && (channel === 'mixed' || show.channel === channel))) fail('The selected stream show is not in this channel.');
  if (raw.publishedRevision !== undefined && !/^[a-f0-9]{64}$/.test(raw.publishedRevision)) fail('Invalid published catalog revision.');
  let exclusions;
  if (raw.exclusions !== undefined) {
    const input = raw.exclusions;
    if (!input || !Array.isArray(input.episodes) || !Array.isArray(input.sources) || input.episodes.length > 5000 || input.sources.length > 10000) fail('Invalid deletion exclusions.');
    const episodes = input.episodes.map(entry => {
      if (!entry || !Number.isInteger(entry.season) || entry.season < 0 || !Number.isInteger(entry.number) || entry.number < 0 || !['episode','bumper'].includes(entry.kind) || !Array.isArray(entry.urls) || entry.urls.length > 20) fail('Invalid episode exclusion.');
      return {showId:id(entry.showId), title:text(entry.title, 'excluded episode title'), season:entry.season, number:entry.number, kind:entry.kind, urls:[...new Set(entry.urls.map(url=>parseSourceUrl(url).url))]};
    });
    const sources = input.sources.map(entry=>({showId:id(entry.showId),url:parseSourceUrl(entry.url).url}));
    if (episodes.length || sources.length) exclusions = {episodes,sources};
  }
  return { version: 1, epoch: raw.epoch, shows, ...(raw.commercialPolicy?{commercialPolicy:validateCommercialPolicy(raw.commercialPolicy)}:{}), ...(registry?{channelRegistry:registry}:{}), ...(raw.publishedRevision ? {publishedRevision:raw.publishedRevision} : {}), ...(exclusions ? {exclusions} : {}), settings: { ...(raw.settings.savedLineups!==undefined?{savedLineups}:{}),...(activeLineupId!==undefined?{activeLineupId}:{}), channel, bumpers: raw.settings.bumpers, rotation, shuffleSeed, storiesPerTurn, commercialCount, streamShow, ...(streamShows ? {streamShows} : {}),...(customQueue.length?{customQueue,customMode,customQueueActive}:{}),...(customShows?{customShows:[...customShows],customTitle:customTitle.trim(),customSeed,customEpoch,customRotation}:{}), ...(mixChannels!==null?{mixChannels:[...mixChannels]}:{}),...(Object.keys(channelRemixes).length?{channelRemixes:Object.fromEntries(Object.entries(channelRemixes).map(([key,value])=>[key,{seed:value.seed,epoch:value.epoch}]))}:{}) } };
}

export function parseCatalogJson(input) {
  if (typeof input !== 'string' || new TextEncoder().encode(input).length > MAX_IMPORT_BYTES) fail('Import exceeds the 8 MB catalog limit.');
  let raw;
  try { raw = JSON.parse(input); } catch { fail('That file is not valid JSON. Your catalog has not changed.'); }
  return validateCatalog(raw);
}

export function readCatalog(storage, seed, {persistMigration = true} = {}) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    const catalog = raw ? parseCatalogJson(raw) : validateCatalog(seed);
    if (raw && persistMigration) {
      const previous = JSON.parse(raw);
      if (catalog.shows.some((show, index) => show.channel !== previous.shows[index].channel) || catalog.settings.channel !== previous.settings.channel) {
        try { saveCatalog(storage, catalog); } catch { /* The migrated catalog remains usable when storage is blocked. */ }
      }
    }
    return { catalog, error: null };
  }
  catch { return { catalog: validateCatalog(seed), error: 'Saved catalog could not be read. The starter catalog is shown. Import a backup to recover; saving a change replaces the unreadable copy.' }; }
}
export function saveCatalog(storage, catalog) {
  const valid = validateCatalog(catalog);
  const json = JSON.stringify(valid);
  if (new TextEncoder().encode(json).length > MAX_IMPORT_BYTES) fail('Catalog exceeds the 8 MB storage limit.');
  storage.setItem(STORAGE_KEY, json);
  return valid;
}

// Link-only releases use a source ID prefix compatible with older catalog readers.
// A subsequently verified video can return to the embedded player.
export function opensOnYouTube(source) {
  if (source.provider !== 'youtube' || source.availability !== 'unverified') return false;
  const parsed = parseSourceUrl(source.url);
  return parsed.kind === 'video' && source.id === 'yt-open-' + parsed.videoId;
}

export function stationSource(episode) {
  return episode.sources.find(s => s.availability === 'verified' && s.provider !== 'tubi' && parseSourceUrl(s.url).kind === 'video') ?? null;
}

// Older catalog clients retain the original global pool. A viewer-only overlay
// activates audience-specific pools without changing the published master.
const THEMED_AD_IDS=new Set(AD_POOL_IDS);
const themedBreaks=catalog=>!!catalog.commercialPolicy||catalog.shows.some(show=>THEMED_AD_IDS.has(show.id));
const adCollection=id=>THEMED_AD_IDS.has(id)||id===COMMERCIAL_SHOW_ID||id==='nickelodeon-bumps'||id==='adult-swim-bumps';

export function bumperPool(catalog, shows, index=null) {
  const scoped=shows.filter(show=>!adCollection(show.id));
  const ids=new Set(scoped.map(show=>show.id));
  if(!themedBreaks(catalog)){
    ids.add(COMMERCIAL_SHOW_ID);
    if(scoped.some(show=>show.channel==='late-night'))ids.add('adult-swim-bumps');
    if(scoped.some(isKidsProgram))ids.add('nickelodeon-bumps');
  }else if(scoped.length){
    const pools=eligibleAdPools(scoped[0],catalog.commercialPolicy);
    for(const pool of pools)if(scoped.every(show=>eligibleAdPools(show,catalog.commercialPolicy).includes(pool)))ids.add(pool);
  }
  const selected=index?[...ids].map(id=>index.get(id)).filter(Boolean).sort((a,b)=>a.position-b.position).map(x=>x.show):catalog.shows.filter(show=>ids.has(show.id));
  return selected.flatMap(show => show.episodes
    .filter(episode => episode.kind === 'bumper' && parseDuration(episode.durationSeconds) !== null && stationSource(episode))
    .slice().sort((a, b) => a.season - b.season || a.number - b.number)
    .map(episode => ({ show, episode, source: stationSource(episode), duration: episode.durationSeconds })));
}

// Keep one deterministic cursor per eligible pool, not per episode. Mixed and
// custom-show channels choose the pool from the preceding program, never the
// aggregate channel scope. A missing themed pool yields no inappropriate fallback.
function themedBreakPicker(catalog,options){
  const cursors=new Map(), perShow=new Map(), index=new Map(catalog.shows.map((show,position)=>[show.id,{show,position}]));
  return show=>{
    let next=perShow.get(show.id);
    if(!next){
      const pool=bumperPool(catalog,[show],index),key=pool.map(e=>e.episode.id).join(',');
      next=cursors.get(key);
      if(!next){next=createCommercialBreak(pool,{...options,scope:options.scope+':'+key});cursors.set(key,next);}
      perShow.set(show.id,next);
    }
    return next();
  };
}

export function buildSchedule(catalog, channel = catalog.settings.channel) {
  if(channel==='mixed'&&episodeQueueSelected(catalog))return resolveEpisodeQueue(catalog);
  const shows = catalog.shows.filter(s => (!catalog.settings.streamShows || catalog.settings.streamShows.includes(s.id)) && s.id !== COMMERCIAL_SHOW_ID && (s.id !== MOVIE_SHOW_ID || catalog.settings.streamShow === MOVIE_SHOW_ID) && (channel === 'mixed' || s.channel === channel) && (channel!=='mixed'||catalog.settings.streamShow||catalog.settings.streamShows||mixIncludes(catalog.settings,s.channel)) && (!catalog.settings.streamShow || s.id === catalog.settings.streamShow));
  const eligible = e => parseDuration(e.durationSeconds) !== null && stationSource(e);
  const entries = s => s.episodes.filter(eligible).sort((a, b) => a.season - b.season || a.number - b.number)
    .map(episode => ({ show: s, episode, source: stationSource(episode), duration: episode.durationSeconds }));
  const queues = shows.map(s => entries(s).filter(e => e.episode.kind === 'episode'));
  const bumpers = bumperPool(catalog, shows);
  const breakOptions={seed:scheduleSeed(catalog,channel),scope:`${channel}:${catalog.settings.streamShows?.join(',') || catalog.settings.streamShow || 'all'}`,commercialCount:catalog.settings.commercialCount??1};
  const breakForShow=themedBreaks(catalog)?themedBreakPicker(catalog,breakOptions):undefined;
  if (activeRotation(catalog) === 'random') return randomRotation(queues, bumpers, { seed: scheduleSeed(catalog,channel), scope: `${channel}:${catalog.settings.streamShows?.join(',') || catalog.settings.streamShow || 'all'}`, storiesPerTurn: catalog.settings.storiesPerTurn ?? 1, orderedShowIds: SERIAL_SHOW_IDS, includeBumpers: catalog.settings.bumpers, commercialCount: catalog.settings.commercialCount ?? 1, breakForShow });
  const result = [];
  const nextBreak = themedBreaks(catalog)?themedBreakPicker(catalog,{...breakOptions,scope:breakOptions.scope+':ordered',randomize:false}):createCommercialBreak(bumpers, { ...breakOptions,scope:breakOptions.scope+':ordered',randomize:false });
  while (queues.some(q => q.length)) {
    for (const queue of queues) {
      if (!queue.length) continue;
      const first = queue.shift(); result.push(first);
      while (first.episode.group && queue[0]?.episode.group === first.episode.group) result.push(queue.shift());
      if (catalog.settings.bumpers) result.push(...nextBreak(first.show));
    }
  }
  return result;
}

export function schedulePosition(schedule, epoch, now = Date.now() / 1000) {
  const duration = schedule.reduce((sum, e) => sum + e.duration, 0);
  if (!schedule.length || !Number.isFinite(duration) || duration <= 0 || !Number.isFinite(now) || !Number.isFinite(epoch)) return null;
  let offset = ((now - epoch) % duration + duration) % duration;
  for (let index = 0; index < schedule.length; index++) {
    if (offset < schedule[index].duration) return { index, offset, current: schedule[index], next: schedule[(index + 1) % schedule.length], remaining: schedule[index].duration - offset };
    offset -= schedule[index].duration;
  }
  return null;
}

export function timeLabel(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return 'Runtime unknown';
  const n = Math.floor(seconds);
  return n >= 3600 ? `${Math.floor(n / 3600)}:${String(Math.floor(n / 60) % 60).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}` : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}
