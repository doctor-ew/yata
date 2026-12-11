import {fetchPublishedCatalog} from '../src/published-catalog.mjs';
import {createSourceHealth, archiveItem} from '../src/source-health.mjs';
const args=process.argv.slice(2);
if (args.length && (args.length!==2 || args[0]!=='--show')) throw Error('Usage: node scripts/check-source-health.mjs [--show SHOW_ID]');
const fetcher=(url,options={})=>fetch(new URL(url,'https://doctorew.com/tv/'),{...options,signal:AbortSignal.timeout(20000)});
const published=await fetchPublishedCatalog({fetcher});
if(!published.catalog)throw Error('Published catalog unavailable.');
const shows=published.catalog.shows.filter(show=>!args.length||show.id===args[1]);
if(!shows.length)throw Error('No matching show.');
const health=createSourceHealth({fetcher}),items=new Map();
for(const show of shows)for(const episode of show.episodes)for(const source of episode.sources){
 const item=archiveItem(source.url);if(!item)continue;
 if(!items.has(item))items.set(item,{source,references:0});items.get(item).references++;
}
const results=[];
// One request at a time; re-use collection results across all episode references.
for(const [item,{source,references}]of items){
 const {status}=await health.check(source);results.push({item,references,status});
}
console.log(JSON.stringify({checkedAt:new Date().toISOString(),revision:published.revision,shows:shows.map(s=>s.id),
 scope:'Archive item metadata only; available means listed files, not verified media playback',results},null,2));
