// Issue 73: prepare a metadata-only additive candidate; never publish.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateCatalog,MAX_IMPORT_BYTES,stationSource} from '../src/domain.mjs';
import {validatePublishedManifest,validateRegistryManifestCatalog,catalogCounts} from '../src/published-catalog.mjs';
import {frozenCatalog,publicationDiff} from './catalog-publisher.mjs';
import {compatibilityCatalog} from '../src/channel-registry.mjs';

const pack=JSON.parse(await readFile(new URL('../data/famous-classic-tales-discovery.json',import.meta.url),'utf8'));
const normalize=v=>v.normalize('NFKD').toLowerCase().replace(/\s*\(\d{4}(?:[–-]\d{4})?\)\s*$/,'').replace(/[^\p{L}\p{N}]+/gu,'');
const aliases=new Set([pack.title,'Family Classic Tales','Kenner Family Classics'].map(normalize));
const digest=b=>createHash('sha256').update(b).digest('hex');

export function verifiedBase(manifestInput,bytes) {
  const manifest=validatePublishedManifest(manifestInput);
  if(manifest.version!==2||bytes.length>MAX_IMPORT_BYTES||digest(bytes)!==manifest.revision)
    throw Error('Expected an integrity-checked authoritative v3 snapshot.');
  const catalog=validateCatalog(JSON.parse(bytes.toString('utf8')));
  validateRegistryManifestCatalog(manifest,catalog);
  if(JSON.stringify(catalogCounts(catalog))!==JSON.stringify(manifest.counts))
    throw Error('Snapshot counts differ from manifest.');
  return {manifest,catalog};
}

export function applyFamousClassicTales(input) {
  const catalog=validateCatalog(input);
  if(!catalog.channelRegistry)throw Error('Authoritative registry catalog required.');
  if(!catalog.channelRegistry.channels.some(c=>c.id===pack.proposedChannel))
    throw Error('Proposed channel unavailable.');
  if(catalog.shows.some(s=>s.id!==pack.showId&&aliases.has(normalize(s.title))))
    throw Error('Potential duplicate anthology; reconcile existing show identity.');
  const existing=catalog.shows.find(s=>s.id===pack.showId);
  if(existing&&(normalize(existing.title)!==normalize(pack.title)||existing.channel!==pack.proposedChannel))
    throw Error('Conflicting anthology identity or channel; review manually.');
  const show=existing??{id:pack.showId,title:pack.title,channel:pack.proposedChannel,imdbUrl:null,episodes:[]};
  if(!existing)catalog.shows.push(show);
  const otherTitles=new Map();
  const usedIds=new Set();
  for(const s of catalog.shows)for(const e of s.episodes){
    usedIds.add(e.id);
    if(s.id===pack.showId)continue;
    const key=normalize(e.title);
    if(!otherTitles.has(key))otherTitles.set(key,[]);
    otherTitles.get(key).push({showId:s.id,episodeId:e.id,title:e.title});
  }
  const crossCollectionMatches=[],added=[],retained=[];
  for(const row of pack.episodes){
    const key=normalize(row.title);
    const matches=show.episodes.filter(e=>normalize(e.title)===key||e.season===1&&e.number===row.number||e.id===row.id);
    if(matches.length){
      if(matches.length!==1||normalize(matches[0].title)!==key||matches[0].season!==1||matches[0].number!==row.number)
        throw Error('Conflicting episode identity: '+row.title);
      retained.push(matches[0].id);continue;
    }
    if(usedIds.has(row.id))throw Error('Duplicate episode ID: '+row.id);
    if(otherTitles.has(key))crossCollectionMatches.push({title:row.title,matches:otherTitles.get(key)});
    const episode={id:row.id,title:row.title,season:1,number:row.number,durationSeconds:null,group:'',kind:'episode',sources:[]};
    if(stationSource(episode))throw Error('Unverified episode entered rotation.');
    show.episodes.push(episode);usedIds.add(row.id);added.push(row.id);
  }
  const result=validateCatalog(catalog);
  return {catalog:result,report:{added,retained,crossCollectionMatches,sourceStatus:'No new playable sources verified; review all cross-collection matches before publishing.'}};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [manifestFile,baseFile,outDir]=process.argv.slice(2);
  if(!manifestFile||!baseFile||!outDir)throw Error('Usage: node scripts/famous-classic-tales.mjs V3_MANIFEST BASE_SNAPSHOT OUTPUT_DIR');
  const {manifest,catalog:base}=verifiedBase(JSON.parse(await readFile(manifestFile,'utf8')),await readFile(baseFile));
  const {catalog,report}=applyFamousClassicTales(base);
  const current=frozenCatalog(catalog),compat=frozenCatalog(compatibilityCatalog(current.catalog));
  const diff=publicationDiff(base,current.catalog);
  if(diff.removedShows.length||diff.removedEpisodes.length||diff.removedSources.length||diff.addedSources.length||
    diff.changedShows.some(s=>s.id!==pack.showId))throw Error('Unexpected non-additive candidate.');
  const receipt={baseRevision:manifest.revision,canonical:{revision:current.revision,counts:current.counts},compatible:{revision:compat.revision,counts:compat.counts},diff,report};
  await mkdir(outDir,{recursive:true});
  await writeFile(resolve(outDir,'canonical.json'),current.text,{flag:'wx'});
  await writeFile(resolve(outDir,'compatible.json'),compat.text,{flag:'wx'});
  await writeFile(resolve(outDir,'review.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(receipt,null,2));
}
