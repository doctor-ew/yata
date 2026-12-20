import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSeed} from '../src/catalog.mjs';
import {stationSource,validateCatalog} from '../src/domain.mjs';
import {defaultChannelRegistry} from '../src/channel-registry.mjs';
import {applyRetroSciFiWave} from '../scripts/retro-scifi-wave.mjs';
const pack=JSON.parse(await readFile(new URL('../data/retro-scifi-wave-selections.json',import.meta.url),'utf8'));
const base=()=>validateCatalog({...createSeed(),channelRegistry:defaultChannelRegistry()});
test('reviewed wave is additive, deduplicated, and keeps external links out of rotation',()=>{
 const input=base(),first=applyRetroSciFiWave(input,pack);
 for(const show of input.shows){
  const after=first.catalog.shows.find(s=>s.id===show.id);
  assert.deepEqual(after.episodes.slice(0,show.episodes.length),show.episodes);
 }
 const additions=first.report.filter(r=>r.action==='added');
 assert.equal(additions.length,102);
 assert.equal(additions.filter(r=>r.provider==='youtube').length,98);
 for(const row of additions){
  const item=first.catalog.shows.find(s=>s.id===row.show).episodes.find(e=>e.title===row.title);
  assert.equal(Boolean(stationSource(item)),row.provider==='youtube');
 }
 assert.equal(applyRetroSciFiWave(first.catalog,pack).report.filter(r=>r.action==='added').length,0);
 assert.deepEqual(applyRetroSciFiWave(first.catalog,pack).catalog,first.catalog);
});
test('identity collision must be reviewed rather than silently creating a duplicate show',()=>{
 const input=base();
 input.shows.push({id:'different-thunderbirds',title:'Thunderbirds',channel:'scifi',imdbUrl:null,episodes:[]});
 assert.throws(()=>applyRetroSciFiWave(input,pack),/Ambiguous existing show identity/);
});
