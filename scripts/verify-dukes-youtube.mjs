// Read-only provider metadata audit; does not download video or prove audible playback.
import {readFile,writeFile} from 'node:fs/promises';
const seasons=JSON.parse(await readFile('docs/dukes-release/youtube-offerings.json','utf8'));
const rows=seasons.flatMap(s=>s.rows.map((r,i)=>({...r,providerSeason:s.season,providerNumber:i+1})));
let index=0; const results=[];
await Promise.all(Array.from({length:3},async()=>{while(index<rows.length){const r=rows[index++],url=new URL(r.url);url.search='?v='+url.searchParams.get('v');try{
 const response=await fetch(url,{signal:AbortSignal.timeout(20000)});const body=await response.text();
 const match=body.match(/var ytInitialPlayerResponse = (.*?);<\/script>/);if(!match)throw Error('No player metadata');
 const p=JSON.parse(match[1]),d=p.videoDetails,m=p.microformat?.playerMicroformatRenderer;
 results.push({title:r.title,url:url.href,providerSeason:r.providerSeason,providerNumber:r.providerNumber,freeWithAds:r.text.includes('Free with ads'),videoId:d?.videoId,providerTitle:d?.title,durationSeconds:Number(d?.lengthSeconds),status:p.playabilityStatus?.status,reason:p.playabilityStatus?.reason,playableInEmbed:p.playabilityStatus?.playableInEmbed,usAvailable:m?.availableCountries?.includes('US'),author:d?.author,checkedAt:new Date().toISOString()});
 }catch(e){results.push({title:r.title,url:url.href,error:e.message});}
}}));
results.sort((a,b)=>a.providerSeason-b.providerSeason||a.providerNumber-b.providerNumber);
await writeFile('docs/dukes-release/youtube-verification.json',JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify({total:results.length,eligible:results.filter(r=>r.status==='OK'&&r.playableInEmbed&&r.usAvailable&&r.freeWithAds).length,exceptions:results.filter(r=>r.status!=='OK'||!r.playableInEmbed||!r.usAvailable||!r.freeWithAds)}));
