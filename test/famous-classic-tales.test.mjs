import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {defaultChannelRegistry,compatibilityCatalog} from '../src/channel-registry.mjs';
import {validateCatalog,stationSource} from '../src/domain.mjs';
import {catalogCounts} from '../src/published-catalog.mjs';
import {publicationDiff,frozenCatalog} from '../scripts/catalog-publisher.mjs';
import {applyFamousClassicTales,verifiedBase} from '../scripts/famous-classic-tales.mjs';

const example=()=>validateCatalog({version:1,epoch:0,channelRegistry:defaultChannelRegistry(),settings:{channel:'mixed',bumpers:true},shows:[{id:'another-show',title:'Another Show',channel:'cartoons',imdbUrl:null,episodes:[{id:'another-episode',title:'Treasure Island',season:1,number:1,durationSeconds:null,group:'',kind:'episode',sources:[]}]}]});
test('add all 31 specials without changing existing shows or enabling playback',()=>{
 const base=example(),{catalog,report}=applyFamousClassicTales(base),show=catalog.shows.at(-1);
 assert.deepEqual(catalog.shows[0],base.shows[0]);assert.equal(show.channel,'cartoons');
 assert.equal(show.episodes.length,31);assert.equal(new Set(show.episodes.map(e=>e.id)).size,31);
 assert.ok(show.episodes.every(e=>!stationSource(e)&&e.sources.length===0&&e.durationSeconds===null));
 assert.equal(report.crossCollectionMatches.length,1);assert.equal(report.crossCollectionMatches[0].title,'Treasure Island');
 assert.equal(publicationDiff(base,catalog).removedEpisodes.length,0);
 assert.deepEqual(catalogCounts(compatibilityCatalog(catalog)),catalogCounts(catalog));
});
test('repeated ingestion is idempotent and retains existing episode records',()=>{
 const initial=applyFamousClassicTales(example()).catalog;
 const second=applyFamousClassicTales(initial);
 assert.deepEqual(second.catalog,initial);assert.equal(second.report.added.length,0);assert.equal(second.report.retained.length,31);
});
test('fails closed on alternate anthology identities',()=>{
 const base=example();base.shows[0].title='Family Classic Tales';
 assert.throws(()=>applyFamousClassicTales(base),/Potential duplicate anthology/);
});
test('fails closed on conflicting episode numbering',()=>{
 const base=applyFamousClassicTales(example()).catalog;base.shows.at(-1).episodes[0].title='Wrong special';
 assert.throws(()=>applyFamousClassicTales(base),/Conflicting episode identity/);
});
test('requires a registry and checks full hash, manifest counts and registry',()=>{
 const base=example(),frozen=frozenCatalog(base),bytes=Buffer.from(frozen.text);
 const manifest={version:2,requires:['channel-registry-v1'],channelIds:base.channelRegistry.channels.map(c=>c.id),revision:frozen.revision,catalog:'data/catalogs/'+frozen.revision+'.json',updatedAt:'2026-12-25T00:00:00Z',counts:frozen.counts};
 assert.equal(verifiedBase(manifest,bytes).manifest.revision,createHash('sha256').update(bytes).digest('hex'));
 assert.throws(()=>verifiedBase(manifest,Buffer.concat([bytes,Buffer.from(' ')])),/integrity-checked/);
 assert.throws(()=>verifiedBase({...manifest,counts:{...manifest.counts,episodes:999}},bytes),/counts/);
 assert.throws(()=>applyFamousClassicTales(compatibilityCatalog(base)),/registry/);
});
