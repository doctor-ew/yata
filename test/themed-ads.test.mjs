import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSchedule,bumperPool,validateCatalog} from '../src/domain.mjs';
import {compileGuide} from '../src/tv-guide.mjs';
import {playbackQueue} from '../src/transport.mjs';
import {addThemedAdOverlay as applyOverlay,validateCommercialFeed} from '../src/themed-ad-overlay.mjs';
import {readFileSync} from 'node:fs';
const feed=await validateCommercialFeed(JSON.parse(readFileSync(new URL('../data/commercial-policy-v1.json',import.meta.url),'utf8')));
const THEMED_AD_POOLS=feed.pools;
const addThemedAdOverlay=catalog=>applyOverlay(catalog,{feed});

const episode=(id,number=1,kind='episode')=>({id,title:id,season:1,number,durationSeconds:kind==='episode'?1200:30,group:'',kind,sources:[{id:'src-'+id,url:'https://archive.org/download/ad-fixture/'+id+'.mp4',provider:'archive',availability:'verified'}]});
const show=(id,channel,kind='episode')=>({id,title:id,channel,imdbUrl:null,episodes:[episode(id+'-1',1,kind),episode(id+'-2',2,kind)]});
const fixture=()=>validateCatalog({version:1,epoch:0,settings:{channel:'mixed',bumpers:true,rotation:'random',shuffleSeed:99,storiesPerTurn:1,commercialCount:3,streamShow:null},shows:[show('hero','action'),show('toon','cartoons'),show('nick-show','nick'),show('sci-fi','scifi'),show('drama','drama'),show('comedy','comedy'),show('seventies','seventies'),show('late','late-night'),show('vintage-commercials','cartoons','bumper'),show('nickelodeon-bumps','nick','bumper'),show('adult-swim-bumps','late-night','bumper')]});
const adultIds=new Set(THEMED_AD_POOLS.map(s=>s.id));
const kidsIds=new Set(['vintage-commercials','nickelodeon-bumps']);
const beerId='vintage-beer-bumps';
function audit(schedule){
 let preceding=null;
 for(const e of schedule){
  if(e.episode.kind==='episode'){preceding=e.show;continue;}
  assert.ok(preceding);
  if(['cartoons','nick'].includes(preceding.channel))assert.ok(kidsIds.has(e.show.id),e.show.id);
  else {
   assert.ok(adultIds.has(e.show.id)||e.show.id==='adult-swim-bumps',e.show.id);
   if(e.show.id===beerId)assert.ok(['action','seventies','late-night','drama'].includes(preceding.channel));
   if(e.show.id==='vintage-auto-bumps')assert.ok(['action','scifi','seventies'].includes(preceding.channel));
  }
 }
}
test('overlay is additive, validated, idempotent and leaves master unchanged',()=>{
 const master=fixture(),before=structuredClone(master);
 const combined=addThemedAdOverlay(master);
 assert.deepEqual(master,before);
 assert.equal(applyOverlay(master,{feed:{...feed,revision:'0'.repeat(64),pools:[]}}).shows.length,master.shows.length);
 assert.deepEqual(combined.shows.slice(0,master.shows.length),master.shows);
 assert.deepEqual(addThemedAdOverlay(combined),combined);
 assert.equal(combined.shows.length,master.shows.length+3);
 for(const s of THEMED_AD_POOLS){assert.ok(s.episodes.length>=2);assert.ok(s.episodes.every(e=>e.kind==='bumper'&&e.durationSeconds<=70));}
});
test('mixed stations and all ordinary guide rows route every break to its preceding program, in both rotation modes',()=>{
 const c=addThemedAdOverlay(fixture());
 for(const rotation of ['ordered','random']){
  c.settings.rotation=rotation;
  const mixed=buildSchedule(c,'mixed');
  audit(mixed);assert.deepEqual(mixed,buildSchedule(structuredClone(c),'mixed'));
  for(const row of compileGuide(c))audit(row.schedule);
  c.settings.bumpers=false;
  assert.ok(buildSchedule(c,'mixed').every(e=>e.episode.kind==='episode'));
  c.settings.bumpers=true;
 }
});
test('manual and custom-show streams follow the same program scopes',()=>{
 const c=addThemedAdOverlay(fixture());
 for(const id of ['hero','toon','nick-show','sci-fi','drama','comedy','late'])audit(playbackQueue(c,{queueMode:'show',showId:id,episodeId:id+'-1'}));
 c.settings.streamShows=['hero','toon'];audit(buildSchedule(c,'mixed'));
});
test('action gets general, cars and beer; kids get only children ads; non-adult Sci-Fi excludes alcohol',()=>{
 const c=addThemedAdOverlay(fixture());
 const ids=id=>new Set(bumperPool(c,c.shows.filter(s=>s.id===id)).map(e=>e.show.id));
 assert.deepEqual(ids('hero'),new Set(['vintage-prime-time-bumps','vintage-auto-bumps','vintage-beer-bumps']));
 assert.deepEqual(ids('toon'),kidsIds);assert.deepEqual(ids('nick-show'),kidsIds);
 assert.deepEqual(ids('sci-fi'),new Set(['vintage-prime-time-bumps','vintage-auto-bumps']));
 assert.deepEqual(ids('comedy'),new Set(['vintage-prime-time-bumps']));
 assert.ok(ids('late').has('adult-swim-bumps'));
});
test('no themes is backward compatible, no new ad enters old catalog',()=>{
 const c=fixture();
 assert.ok(buildSchedule(c,'action').some(e=>e.show.id==='vintage-commercials'));
 assert.ok(!buildSchedule(c,'mixed').some(e=>adultIds.has(e.show.id)));
});
