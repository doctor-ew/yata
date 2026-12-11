import test from 'node:test';
import assert from 'node:assert/strict';
import {createSourceHealth, recoveryPlayback, archiveItem, HEALTH_TTL} from '../src/source-health.mjs';
const source = (item, name = 'episode') => ({id: name, provider:'archive', availability:'verified', url:`https://archive.org/download/${item}/${name}.mp4`});
const response = data => ({ok:true, json:async()=>data});

test('dark metadata blocks an entire item, expires, and does not mutate sources', async () => {
  let now = 0, dark = true, calls = 0;
  const health = createSourceHealth({now:()=>now,fetcher:async()=>{calls++;return response(dark?{is_dark:true}:{files:[{}]});}});
  const a=source('removed','one'),b=source('removed','two');
  await health.check(a);await health.check(b);
  assert.equal(calls,1);assert(health.blocked(a));assert(health.blocked(b));assert.equal(a.availability,'verified');
  now=HEALTH_TTL+1;dark=false;await health.check(a);assert.equal(health.blocked(b),false);
});
test('transient metadata failures and empty metadata do not mark a collection removed', async () => {
  for(const fetcher of [async()=>{throw Error('offline');},async()=>({ok:false,status:404}),async()=>response({})]) {
    const health=createSourceHealth({fetcher});assert.equal((await health.check(source('item'))).status,'unknown');assert.equal(!!health.blocked(source('item')),false);
  }
});
test('concurrent checks coalesce and only fixed Archive metadata URLs are fetched', async () => {
  let calls=0,finish;const health=createSourceHealth({fetcher:async url=>{calls++;assert.equal(url,'https://archive.org/metadata/sample');return new Promise(r=>finish=r);}});
  const a=health.check(source('sample')),b=health.check(source('sample','other'));
  finish(response({files:[{}]}));await Promise.all([a,b]);assert.equal(calls,1);
  assert.equal(archiveItem('https://evil.example/download/sample/file.mp4'),null);
  await health.check({url:'https://evil.example/download/sample/file.mp4'});assert.equal(calls,1);
});
test('playback failures cool down only that URL, retry clears it', () => {
  let now=0;const health=createSourceHealth({now:()=>now});const a=source('item','a'),b=source('item','b');
  health.fail(a);assert(health.blocked(a));assert.equal(!!health.blocked(b),false);
  now=61000;assert.equal(!!health.blocked(a),false);health.fail(a);health.retry(a);assert.equal(!!health.blocked(a),false);
});
function fixture(){const episodes=Array.from({length:146},(_,i)=>({id:`e${i}`,season:1,number:i+1,kind:'episode',durationSeconds:100,sources:[source('dark',`file${i}`)]}));episodes.push({id:'working',season:2,number:1,kind:'episode',durationSeconds:100,sources:[source('working')]});return {shows:[{id:'dukes',episodes}],settings:{bumpers:false}};}
test('146 dead episodes are skipped in one recovery without deleting listings', async () => {
 const catalog=fixture(),health=createSourceHealth({fetcher:async()=>response({is_dark:true})});await health.check(source('dark'));
 const active={showId:'dukes',episodeId:'e0',sourceId:'file0',queueMode:'show'};
 assert.equal(recoveryPlayback(catalog,active,health).episode.id,'working');assert.equal(catalog.shows[0].episodes.length,147);
});
test('prefer same-episode alternate source over skipping', () => {
 const catalog=fixture(),episode=catalog.shows[0].episodes[0],health=createSourceHealth();health.fail(episode.sources[0]);episode.sources.push(source('backup','alternate'));
 const next=recoveryPlayback(catalog,{showId:'dukes',episodeId:'e0',sourceId:'file0',queueMode:'show'},health);
 assert.equal(next.source.id,'alternate');assert.equal(next.sameEpisode,true);
});
test('all sources unavailable terminates; a manual queue never wraps backward', async () => {
 const catalog=fixture(),health=createSourceHealth({fetcher:async()=>response({is_dark:true})});await health.check(source('dark'));await health.check(source('working'));
 assert.equal(recoveryPlayback(catalog,{showId:'dukes',episodeId:'e0',sourceId:'file0',queueMode:'show'},health),null);
 assert.equal(recoveryPlayback(fixture(),{showId:'dukes',episodeId:'working',sourceId:'episode',queueMode:'show'},createSourceHealth()),null);
});
