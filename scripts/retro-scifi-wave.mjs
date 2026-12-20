// Apply the reviewed retro sci-fi selection to a fresh authoritative catalog.
// This script produces candidate files only; it never publishes or replaces heads.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateCatalog,parseSourceUrl,stationSource} from '../src/domain.mjs';
import {frozenCatalog,publicationDiff} from './catalog-publisher.mjs';
import {compatibilityCatalog} from '../src/channel-registry.mjs';
const normalize = v => v.normalize('NFKD').toLowerCase().replace(/\s*\(\d{4}\)\s*$/,'').replace(/[^\p{L}\p{N}]+/gu,'');
export function applyRetroSciFiWave(base,pack) {
  const catalog=validateCatalog(base);
  if(!catalog.channelRegistry)throw Error('A current authoritative registry snapshot is required.');
  const byId=new Map(catalog.shows.map(s=>[s.id,s]));
  const usedUrls=new Set(catalog.shows.flatMap(s=>s.episodes.flatMap(e=>e.sources.map(x=>x.url))));
  const usedIds=new Set(catalog.shows.flatMap(s=>s.episodes.map(e=>e.id)));
  const report=[];
  for(const show of pack.shows) {
    const matches=catalog.shows.filter(s=>normalize(s.title)===normalize(show.title));
    const existing=byId.get(show.id);
    if(matches.some(s=>s.id!==show.id)||existing&&normalize(existing.title)!==normalize(show.title))
      throw Error('Ambiguous existing show identity: '+show.title);
    if(!existing) { const added={...show,imdbUrl:null,episodes:[]};catalog.shows.push(added);byId.set(show.id,added); }
  }
  for(const row of [
    ...pack.youtube.filter(x=>x.verified).map(x=>({...x,provider:'youtube',key:'yt-'+x.videoId,url:'https://www.youtube.com/watch?v='+x.videoId})),
    ...pack.external.map(x=>({...x,provider:'tubi'})),
  ]) {
    const s=byId.get(row.show);
    if(!s)throw Error('Unknown reviewed show: '+row.show);
    const url=parseSourceUrl(row.url).url;
    const movie=row.show==='midnight-matinee';
    const number=movie?Math.max(0,...s.episodes.map(e=>e.number))+1:row.number;
    if(usedUrls.has(url)||s.episodes.some(e=>normalize(e.title)===normalize(row.title)||(!movie&&row.number>0&&e.season===row.season&&e.number===row.number))) {
      report.push({show:s.id,title:row.title,action:'skipped duplicate'});continue;
    }
    const id=s.id+'-'+row.key;
    if(usedIds.has(id))throw Error('Conflicting episode ID: '+id);
    const episode={id,title:row.title,season:row.season,number,durationSeconds:row.durationSeconds,group:'',kind:'episode',sources:[{id:row.key,provider:row.provider,url,availability:'verified'}]};
    if(row.provider==='youtube'&&(!row.embeddable||row.playability!=='OK'||!stationSource(episode)))throw Error('YouTube source not eligible: '+row.videoId);
    if(row.provider==='tubi'&&stationSource(episode))throw Error('External source must not enter rotation.');
    s.episodes.push(episode);usedIds.add(id);usedUrls.add(url);report.push({show:s.id,title:row.title,action:'added',provider:row.provider});
  }
  return {catalog:validateCatalog(catalog),report};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [baseFile,outDir]=process.argv.slice(2);
  if(!baseFile||!outDir)throw Error('Usage: node scripts/retro-scifi-wave.mjs BASE_CATALOG OUTPUT_DIR');
  const base=JSON.parse(await readFile(baseFile,'utf8'));
  const pack=JSON.parse(await readFile(new URL('../data/retro-scifi-wave-selections.json',import.meta.url),'utf8'));
  const {catalog,report}=applyRetroSciFiWave(base,pack);
  const current=frozenCatalog(catalog),compat=frozenCatalog(compatibilityCatalog(current.catalog));
  const diff=publicationDiff(validateCatalog(base),current.catalog);
  if(diff.removedShows.length||diff.removedEpisodes.length||diff.removedSources.length)throw Error('Non-additive candidate.');
  await mkdir(outDir,{recursive:true});
  await writeFile(resolve(outDir,'canonical.json'),current.text);
  await writeFile(resolve(outDir,'compatible.json'),compat.text);
  const receipt={canonical:{revision:current.revision,counts:current.counts},compatible:{revision:compat.revision,counts:compat.counts},diff,report};
  await writeFile(resolve(outDir,'review.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log(JSON.stringify({canonical:receipt.canonical,compatible:receipt.compatible,addedShows:diff.addedShows,addedEpisodes:diff.addedEpisodes.length,addedSources:diff.addedSources.length,removedShows:diff.removedShows.length,removedEpisodes:diff.removedEpisodes.length,removedSources:diff.removedSources.length,changedShows:diff.changedShows},null,2));
}
