import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addThemedAdOverlay,commercialRevision,loadCommercialPolicy,validateCommercialFeed} from '../src/themed-ad-overlay.mjs';
import {validateCatalog,bumperPool} from '../src/domain.mjs';
const raw=JSON.parse(readFileSync(new URL('../data/commercial-policy-v1.json',import.meta.url)));
const feed=await validateCommercialFeed(raw);
const master=validateCatalog({version:1,epoch:0,settings:{channel:'mixed',bumpers:true},shows:[{id:'hero',title:'Hero',channel:'action',episodes:[]},{id:'cartoon',title:'Cartoon',channel:'cartoons',episodes:[]}]});
const amend=async fn=>{const value=structuredClone(raw);fn(value);value.revision=await commercialRevision(value.rules,value.pools);return value;};
test('reject unsafe routing, duplicate clips, corrupted revision, and non-archive or unverified media',async()=>{
 for(const fn of [
  v=>v.rules.cartoons.push('vintage-beer-bumps'),
  v=>v.rules.scifi.push('vintage-beer-bumps'),
  v=>v.rules.action.push('vintage-commercials'),
  v=>v.pools[0].episodes.push(structuredClone(v.pools[0].episodes[0])),
  v=>v.pools[0].episodes[0].sources[0].availability='unverified',
  v=>v.pools[0].episodes[0].sources[0].url='https://example.com/ad.mp4'
 ])await assert.rejects(validateCommercialFeed(await amend(fn)));
 await assert.rejects(validateCommercialFeed({...raw,revision:'f'.repeat(64)}));
});
test('remote policy changes eligibility without replacing program catalog or client code',async()=>{
 const combined=addThemedAdOverlay(master,{feed});
 assert.ok(bumperPool(combined,[master.shows[0]]).some(e=>e.show.id==='vintage-beer-bumps'));
 const updated=await validateCommercialFeed(await amend(v=>v.rules.action=['vintage-auto-bumps']));
 const next=addThemedAdOverlay(combined,{feed:updated});
 assert.deepEqual(next.shows.slice(0,2),master.shows);
 assert.equal(next.shows.length,combined.shows.length);
 assert.ok(bumperPool(next,[master.shows[0]]).every(e=>e.show.id==='vintage-auto-bumps'));
 assert.equal(next.commercialPolicy.revision,updated.revision);
 assert.deepEqual(validateCatalog(next).commercialPolicy,next.commercialPolicy);
 assert.equal(addThemedAdOverlay(next,{feed:updated}),next);
});
test('invalid network revision never poisons verified cache; cold failure is kid-safe',async()=>{
 const memory=new Map(),storage={setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)};
 const options={storage,fetcher:async()=>new Response(JSON.stringify(raw))};
 assert.equal((await loadCommercialPolicy(options)).source,'network');
 const invalid=await loadCommercialPolicy({...options,fetcher:async()=>new Response(JSON.stringify({...raw,revision:'f'.repeat(64)}))});
 assert.equal(invalid.source,'cache');assert.equal(invalid.data.revision,feed.revision);
 assert.equal((await loadCommercialPolicy({...options,storage:null,fetcher:async()=>{throw Error('offline');}})).source,'offline');
 const offline=addThemedAdOverlay(master);
 assert.deepEqual(bumperPool(offline,[master.shows[0]]),[]);
});
test('master pool-ID collision never overwritten',()=>{
 const collision={...master,shows:[...master.shows,feed.pools[0]]};
 assert.equal(addThemedAdOverlay(collision,{feed}),collision);
});
