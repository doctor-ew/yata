import{normalizeBuddyReply}from'./buddy-reply.mjs';
import{stationSource}from'./domain.mjs';
const text=(value,max)=>typeof value==='string'&&value.trim()&&value.length<=max?value.trim():null;
export function isEpisodeStoryQuestion(question){
 if(typeof question!=='string'||!question.trim()||question.length>1000)return false;
 const lookup=/\b(?:which|what|find|search|remember|looking for|tell me about)\b/i.test(question),watch=/\b(?:watch|play|put on|see)\b/i.test(question);
 const episode=/\b(?:episode|story|plot|happens|happened|involves|about the|character|scene|quote)\b/i.test(question);
 return (lookup||watch)&&episode || watch&&/\b(?:where|in which)\b.{1,120}\b(?:they|he|she|gang|fight|fights|fighting)\b/i.test(question);
}
export function normalizeBuddyConversation(value){
 const answer=typeof value==='string'?value:value?.answer;
 if(typeof answer!=='string'||!answer.trim()||answer.length>12000)throw Error('Your buddy sent an unreadable reply. Try again.');
 const evidence=[],retrieval=value?.retrieval,status=['ok','unsupported-scope','unavailable'].includes(retrieval?.status)?retrieval.status:null;
 for(const item of status==='ok'&&Array.isArray(retrieval?.results)?retrieval.results.slice(0,3):[]){
  if(!item||!text(item.showId,160)||!text(item.episodeId,160)||!text(item.sourceId,160)||!text(item.showTitle,300)||!text(item.episodeTitle,500))continue;
  let url;try{url=new URL(item.sourceUrl);}catch{continue;}
  const tvmaze=item.provider==='TVmaze'&&item.license==='CC BY-SA'&&url.protocol==='https:'&&url.hostname==='www.tvmaze.com'&&!url.port&&!url.username&&!url.password&&!url.search&&!url.hash&&/^\/episodes\/[1-9]\d*\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname);
  const wikipedia=item.provider==='Wikipedia'&&item.license==='CC BY-SA 4.0'&&item.showId==='gi-joe'&&/^https:\/\/en\.wikipedia\.org\/w\/index\.php\?title=List_of_G\.I\._Joe:_A_Real_American_Hero_episodes&oldid=[1-9][0-9]*#ep[1-9][0-9]*$/.test(item.sourceUrl);
  if(!(tvmaze||wikipedia)||item.evidenceType!=='episode-summary'||item.spoilerScope!=='whole-episode'||!/^[a-f0-9]{64}$/.test(item.evidenceId||''))continue;
  const record={showId:item.showId,episodeId:item.episodeId,sourceId:item.sourceId,showTitle:item.showTitle,episodeTitle:item.episodeTitle,sourceUrl:url.href,provider:item.provider,evidenceId:item.evidenceId,evidenceType:'episode-summary',spoilerScope:'whole-episode',license:item.license};
  if(!evidence.some(e=>e.showId===record.showId&&e.episodeId===record.episodeId&&e.sourceId===record.sourceId))evidence.push(record);
 }
 return {answer:normalizeBuddyReply(answer),...(status?{retrieval:{status,notice:text(retrieval.notice,1000)||'',results:evidence}}:{})};
}
export function catalogBuddyEvidence(value,catalog){
 return (normalizeBuddyConversation(value).retrieval?.results||[]).flatMap(item=>{
  const show=catalog?.shows?.find(s=>s.id===item.showId),episode=show?.episodes?.find(e=>e.id===item.episodeId),source=episode?.sources?.find(s=>s.id===item.sourceId);
  if(!show||!episode||episode.kind!=='episode'||!source||stationSource({...episode,sources:[source]})!==source)return [];
  return [{...item,showTitle:show.title,episodeTitle:episode.title}];
 });
}

// Keep exact-series candidates separate from explicitly labelled alternatives.
export function scopeEpisodeConversation(result,shows=[]){
 if(!shows.length)return result;const ids=new Set(shows.map(s=>s.id)),results=result.retrieval?.results||[],matching=results.filter(r=>ids.has(r.showId));
 if(results.length&&matching.length===results.length)return result;
 const names=shows.map(s=>s.title).join(', ');
 const alternatives=!matching.length&&results.length;
 return {...result,answer:matching.length?`I found sourced episode candidates for ${names}. Choose one below; playback has not changed.`:alternatives?`I don’t have a sourced episode match for ${names}. These are possible alternatives from other shows, not the requested episode. Playback has not changed.`:`I don’t have a sourced episode match for ${names} yet. Playback has not changed. Try the episode title or browse that show’s episode list.`,retrieval:result.retrieval?{...result.retrieval,results:matching.length?matching:results}:undefined};
}
