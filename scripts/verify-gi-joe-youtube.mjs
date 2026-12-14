// Read-only provider metadata audit; does not download video or prove audible playback.
import {readFile,writeFile} from 'node:fs/promises';
const rows=JSON.parse(await readFile('docs/gi-joe-search/youtube-list.json','utf8')).filter(r=>r.author==='Hasbro').map((r,i)=>({...r,providerNumber:i+1,text:''}));
let index=0; const results=[];
await Promise.all(Array.from({length:3},async()=>{while(index<rows.length){const r=rows[index++],url=new URL(r.url);url.search='?v='+url.searchParams.get('v');try{
 const response=await fetch(url,{signal:AbortSignal.timeout(20000)});const body=await response.text();
 const match=body.match(/var ytInitialPlayerResponse = (.*?);<\/script>/);if(!match)throw Error('No player metadata');
 let raw=match[1],depth=0,quoted=false,escaped=false,end=0;for(let i=0;i<raw.length;i++){const ch=raw[i];if(quoted){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')quoted=false;}else if(ch==='"')quoted=true;else if(ch==='{')depth++;else if(ch==='}'&&--depth===0){end=i+1;break;}}const p=JSON.parse(raw.slice(0,end)),d=p.videoDetails,m=p.microformat?.playerMicroformatRenderer;
 results.push({title:r.title,url:url.href,providerSeason:r.providerSeason,providerNumber:r.providerNumber,listedAuthor:r.author,videoId:d?.videoId,providerTitle:d?.title,durationSeconds:Number(d?.lengthSeconds),status:p.playabilityStatus?.status,reason:p.playabilityStatus?.reason,playableInEmbed:p.playabilityStatus?.playableInEmbed,usAvailable:m?.availableCountries?.includes('US')===true,author:d?.author,channelId:d?.channelId,checkedAt:new Date().toISOString()});
 }catch(e){results.push({title:r.title,url:url.href,error:e.message});}
}}));
results.sort((a,b)=>a.providerSeason-b.providerSeason||a.providerNumber-b.providerNumber);
if(results.some(r=>r.error))throw Error('Incomplete provider response; preserve the last successful receipt. Retry in an ordinary browser.');
await writeFile('docs/gi-joe-search/youtube-verification.json',JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify({total:results.length,eligible:results.filter(r=>r.status==='OK'&&r.playableInEmbed&&r.usAvailable).length,exceptions:results.filter(r=>r.status!=='OK'||!r.playableInEmbed||!r.usAvailable)}));
