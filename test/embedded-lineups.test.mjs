import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeed} from '../src/catalog.mjs';
import {browseLibrary,libraryCoverage,krofftLineup} from '../src/library-browser.mjs';
import {playbackQueue,recoverPlayback} from '../src/transport.mjs';
import {buildSchedule} from '../src/domain.mjs';
import {applySharedLineup} from '../src/lineup-share.mjs';
import {createYouTubeSession} from '../src/players.mjs';
import {queueEpisode} from '../src/episode-queue.mjs';

function fixture() {
 const catalog=createSeed();
 const youtube={provider:'youtube',id:'yt-open-tbUiDwvwMP8',url:'https://www.youtube.com/watch?v=tbUiDwvwMP8',availability:'verified'};
 const archive={provider:'archive',id:'ia-example',url:'https://archive.org/download/example/example.mp4',availability:'verified'};
 const episode=(number,sources,group='')=>({id:'krofft-test-'+number,title:'Story '+number,kind:'episode',number,season:1,group,sources,durationSeconds:806});
 const show={id:'krofft-test',title:'Test show',channel:'cartoons',imdbUrl:null,episodes:[
  episode(1,[youtube,archive]),
  episode(2,[{...youtube,id:'yt-open-EDTxeszDuac',availability:'unverified',url:'https://www.youtube.com/watch?v=EDTxeszDuac'}]),
  episode(3,[{...archive,id:'ia-other',url:'https://archive.org/download/another/test.mp4'}]),
  episode(4,[{...archive,id:'ia-gone',availability:'unverified'}],'Source unavailable')
 ]};
 catalog.shows.push(show);
 catalog.settings.bumpers=false;
 const active={showId:show.id,episodeId:show.episodes[0].id,queueMode:'show'};
 return {catalog,show,active,youtube,archive};
}
test('a checked YouTube video rotates and the Krofft preset cannot repeat a short show before the cycle ends',()=>{
 const {catalog,show}=fixture();
 assert.deepEqual(browseLibrary(catalog.shows,{}, {query:'Marty Krofft'}).filter(s=>s.id===show.id),[show]);
 assert.equal(libraryCoverage(show),'4 listed · 2 in rotation · 1 YouTube link');
 const settings=krofftLineup(catalog,1975,100);
 assert.equal(settings.bumpers,false);
 const queue=buildSchedule(applySharedLineup(catalog,settings)).filter(x=>x.show.id===show.id);
 assert.deepEqual(queue.map(x=>x.source.provider),['youtube','archive']);
});
test('show continuation skips handoffs and unavailable files, tries a backup, then the next checked program',()=>{
 const {catalog,show,active,youtube,archive}=fixture();
 assert.deepEqual(playbackQueue(catalog,active).map(e=>e.episode.number),[1,3]);
 assert.equal(recoverPlayback(catalog,active,new Set([youtube.url])).source,archive);
 assert.equal(recoverPlayback(catalog,active,new Set([youtube.url,archive.url])).episode.number,3);
 assert.equal(recoverPlayback(catalog,active,new Set([youtube.url,archive.url,'a','b'])),null);
 assert.equal(recoverPlayback(catalog,{...active,episodeId:show.episodes[2].id},new Set([show.episodes[2].sources[0].url])),null);
});
test('Channel 00 advances on failure without wrapping or rewriting the queue',()=>{
 const {catalog,show,active,youtube,archive}=fixture();
 const q=show.episodes.reduce((c,episode)=>queueEpisode(c,{show,episode,source:episode.sources[0]}),catalog);
 const live={...active,queueMode:'custom-queue'};
 assert.equal(recoverPlayback(q,live,new Set([youtube.url,archive.url])).episode.number,3);
 assert.equal(q.settings.customQueue.length,4);
});
test('a YouTube gesture prompt is distinguishable from an embedding restriction',async()=>{
 let events;
 const errors=[];
 const {youtube}=fixture();
 const session=createYouTubeSession({}, {source:youtube,apiLoader:async()=>({Player:class {
  constructor(_,options){events=options.events;}
  destroy(){}
 }}),onError:(message,reason)=>errors.push(reason)});
 await session.ready;
 events.onAutoplayBlocked();
 events.onError({data:101});
 assert.deepEqual(errors,['interaction',undefined]);
 session.dispose();
});
