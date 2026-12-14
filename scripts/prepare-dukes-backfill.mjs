import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {validateCatalog,stationSource} from '../src/domain.mjs';
import {publicationDiff,frozenCatalog} from './catalog-publisher.mjs';
const live=JSON.parse(await readFile(process.argv[2]||'/tmp/dukes-live.json','utf8'));
const records=JSON.parse(await readFile('docs/dukes-release/youtube-verification.json','utf8'));
const catalog=structuredClone(live.catalog),show=catalog.shows.find(s=>s.id==='dukes');
const normalize=t=>t.replace(/^.*?(?:S\d+E\d+|\d+x\d+)\s*[- ]*/i,'').replace(/\(dvdrip.*/i,'').toLowerCase().replaceAll('&','and').replace(/[^a-z0-9]/g,'').replace(/^the/,'');
// Explicitly reviewed spelling variants; never match merely by provider numbering.
const aliases={'episode-7':'Repo Man','episode-48':'Arrest Jesse Duke','episode-94':'State Of The County','episode-122':'Diiamonds In The Rough','episode-178':'A Coy Meets Girl','episode-204':'Witness: Jesse Duke','episode-210':'Farewell, Hazzard','episode-226':"A Boy's Best Friend",'episode-232':"Enos' Last Chance",'episode-262':'Dr. Jekyll And Mr. Duke'};
assert.equal(records.length,147);assert.equal(new Set(records.map(r=>r.videoId)).size,147);
for(const r of records){assert(['OK','LOGIN_REQUIRED'].includes(r.status),r.title);if(r.status==='OK')assert.equal(r.playableInEmbed,true,r.title);else assert.equal(r.reason,'Sign in to confirm your age');assert.equal(r.usAvailable,true,r.title);assert.equal(r.freeWithAds,true,r.title);assert(r.durationSeconds>2400&&r.durationSeconds<4000,r.title);assert.equal(normalize(r.title),normalize(r.providerTitle),r.title);}
const byTitle=new Map(records.map(r=>[normalize(r.title),r]));assert.equal(byTitle.size,147);
const matched=new Set(),mapping=[];
for(const e of show.episodes){const r=byTitle.get(normalize(aliases[e.id]||e.title));assert(r,'Unmatched '+e.title);assert(!matched.has(r.videoId),'Duplicate '+r.title);matched.add(r.videoId);
 const source={id:'youtube-'+r.videoId,provider:'youtube',url:r.url,availability:r.status==='OK'?'verified':'unverified'};
 e.sources=[source,...e.sources.filter(s=>s.url!==r.url).map(s=>({...s,availability:s.url.includes('/the-dukes-of-hazzard-1x-04-repo-men/')?'unverified':s.availability}))];e.durationSeconds=r.durationSeconds;if(r.status==='LOGIN_REQUIRED')e.group='YouTube sign-in required · use Original ↗ to watch on YouTube';
 mapping.push({episodeId:e.id,title:e.title,season:e.season,number:e.number,providerTitle:r.title,providerSeason:r.providerSeason,providerNumber:r.providerNumber,url:r.url});
}
for(const r of records.filter(r=>!matched.has(r.videoId))){assert.equal(r.title,'Ding, Dong, The Boss Is Dead');show.episodes.push({id:'dukes-ding-dong-boss-dead',title:r.title,season:5,number:15,durationSeconds:r.durationSeconds,kind:'episode',group:'',sources:[{id:'youtube-'+r.videoId,provider:'youtube',url:r.url,availability:'verified'}]});mapping.push({episodeId:'dukes-ding-dong-boss-dead',title:r.title,url:r.url});}
const valid=validateCatalog(catalog);assert.equal(valid.shows.length,live.catalog.shows.length);
for(const s of live.catalog.shows.filter(s=>s.id!=='dukes'))assert.deepEqual(valid.shows.find(x=>x.id===s.id),s);
assert.deepEqual(valid.channelRegistry,live.catalog.channelRegistry);
const updated=valid.shows.find(s=>s.id==='dukes').episodes;assert.equal(updated.filter(e=>stationSource(e)?.provider==='youtube').length,100);assert.equal(updated.filter(e=>!stationSource(e)).length,47);
const frozen=frozenCatalog(valid);const diff=publicationDiff(live.catalog,frozen.catalog);assert.deepEqual(diff.changedShows.map(s=>s.id),['dukes']);assert.equal(diff.removedSources.length,0);assert.equal(diff.removedEpisodes.length,0);
await writeFile('/tmp/dukes-candidate.json',frozen.text);
await writeFile('docs/dukes-release/episode-mapping.json',JSON.stringify(mapping,null,2)+'\n');
await writeFile('docs/dukes-release/local-review.json',JSON.stringify({baseRevision:live.revision,revision:frozen.revision,counts:frozen.counts,diff},null,2)+'\n');
console.log({baseRevision:live.revision,revision:frozen.revision,dukesEpisodes:show.episodes.length,addedSources:diff.addedSources.length,addedEpisodes:diff.addedEpisodes.length});
