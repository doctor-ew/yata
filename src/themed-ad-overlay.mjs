// Public commercial content adapter. One revision covers inventory and rules.
// The shared program master and owner catalog remain untouched.
import {validateCatalog} from './domain.mjs';
import {AD_POOL_IDS,SAFE_OFFLINE_POLICY,validateCommercialPolicy} from './commercial-policy.mjs';
import {fetchPublicFeed} from './catalog-feeds.mjs';

const reserved=new Set(AD_POOL_IDS);
const anchor={version:1,epoch:0,settings:{channel:'mixed',bumpers:true}};
export async function commercialRevision(rules,pools){
  const bytes=new TextEncoder().encode(JSON.stringify({rules,pools}));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function validateCommercialFeed(raw){
  const policy=validateCommercialPolicy(raw);
  if(!Array.isArray(raw.pools)||raw.pools.length!==reserved.size||
     new Set(raw.pools.map(s=>s?.id)).size!==reserved.size||
     raw.pools.some(s=>!reserved.has(s?.id)))throw Error('Invalid commercial inventory.');
  const urls=new Set(), ids=new Set();
  for(const pool of raw.pools){
    if(pool.channel!==(pool.id==='vintage-auto-bumps'?'action':'seventies')||
        !Array.isArray(pool.episodes)||pool.episodes.length>1000)throw Error('Invalid commercial pool.');
    for(const e of pool.episodes){
      const s=e?.sources?.[0];
      if(e?.kind!=='bumper'||!Number.isFinite(e.durationSeconds)||e.durationSeconds<8||e.durationSeconds>70||
         !Array.isArray(e.sources)||e.sources.length!==1||s?.provider!=='archive'||s.availability!=='verified'||
         typeof s.url!=='string'||!/^https:\/\/archive\.org\/download\/[^/]+\/[^?#]+\.mp4$/i.test(s.url)||
         urls.has(s.url)||ids.has(e.id))throw Error('Invalid or duplicate commercial clip.');
      urls.add(s.url);ids.add(e.id);
    }
  }
  if(await commercialRevision(raw.rules,raw.pools)!==policy.revision)throw Error('Commercial revision mismatch.');
  const {shows:pools}=validateCatalog({...anchor,shows:raw.pools});
  // Canonical source normalization must not introduce duplicates either.
  const normalizedUrls=pools.flatMap(s=>s.episodes.map(e=>e.sources[0].url));
  if(new Set(normalizedUrls).size!==normalizedUrls.length)throw Error('Duplicate canonical commercial source.');
  return {...policy,pools};
}

const offlineFeed={...SAFE_OFFLINE_POLICY,pools:[]};
export async function loadCommercialPolicy(options={}){
  try{return await fetchPublicFeed({url:new URL('../data/commercial-policy-v1.json',import.meta.url),
    cacheKey:'yata.commercial-policy.v1',validate:validateCommercialFeed,...options});}
  catch{return {data:offlineFeed,source:'offline'};}
}
export function addThemedAdOverlay(catalog,{feed=offlineFeed}={}){
  if(catalog.commercialPolicy?.revision===feed.revision)return catalog;
  const master=catalog.commercialPolicy?catalog.shows.filter(s=>!reserved.has(s.id)):catalog.shows;
  // A reserved ID in an authoritative master is a collision, never overwrite it.
  if(master.some(s=>reserved.has(s.id)))return catalog;
  const urls=new Set(),ids=new Set();
  for(const show of master)for(const episode of show.episodes){
    ids.add(episode.id);for(const s of episode.sources)urls.add(s.url);
  }
  const pools=feed.pools.map(s=>({...s,episodes:s.episodes.filter(e=>!ids.has(e.id)&&!e.sources.some(src=>urls.has(src.url)))}));
  const result=validateCatalog({...catalog,commercialPolicy:validateCommercialPolicy(feed),shows:[...master,...pools]});
  // Cached pre-contract domain modules drop this field; fail closed rather than
  // offering adult pools to a client that cannot interpret the contract.
  return result.commercialPolicy?result:catalog;
}
