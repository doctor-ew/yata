"""Carry forward active evidence and append only reviewed, current catalog bindings."""
import sys,json,hashlib,pathlib,datetime
sys.path.insert(0,'services/retrieval');from core import validate_corpus,canonical_bytes,digest,document_reservation
catalog_path=sys.argv[1];catalog_raw=pathlib.Path(catalog_path).read_bytes();catalog=json.loads(catalog_raw);revision=digest(catalog_raw);previous=json.load(open('/tmp/yata-current-corpus.json'));shows={s['id']:s for s in catalog['shows']};docs=[];removed=[];rebound=[]
for d in previous['documents']:
 s=shows.get(d['showId']);e=next((e for e in s['episodes'] if e['id']==d['episodeId']),None) if s else None
 assert e and e['title']==d['episodeTitle'] and e['season']==d['season'] and e['number']==d['number'],'Episode identity changed; review required'
 if not any(x['id']==d['sourceId'] and x['availability']=='verified' for x in e['sources']):
  assert d['showId']=='dukes','Unexpected stale source'
  replacement=next((x for x in e['sources'] if x['availability']=='verified' and x['provider']=='youtube'),None)
  if not replacement:
   assert d['episodeId']=='episode-124','Unexpected unavailable episode'
   removed.append(d.copy());continue
  rebound.append({'episodeId':d['episodeId'],'oldSourceId':d['sourceId'],'sourceId':replacement['id']});d['sourceId']=replacement['id']
 d['catalogRevision']=revision;record={k:v for k,v in d.items() if k not in ['evidenceId','fetchedAt']};d['evidenceId']=digest(canonical_bytes(record));docs.append(d)
assert len(removed)==1 and len(rebound)==26
pathlib.Path('docs/gi-joe-search/withheld-evidence.json').write_text(json.dumps({'reason':'No verified standalone source after Dukes repair; YouTube sign-in required','documents':removed,'rebound':rebound},indent=2)+'\n')
rows=json.load(open('docs/gi-joe-search/episode-evidence.json'))['rows'];show=shows['gi-joe'];now=datetime.datetime.now(datetime.timezone.utc).isoformat()
for r in rows:
 e=next(e for e in show['episodes'] if e['id']==r['episodeId']);assert e['sources'][0]['id']==r['sourceId'] and e['sources'][0]['availability']=='verified'
 record={'showId':'gi-joe','episodeId':e['id'],'sourceId':r['sourceId'],'catalogRevision':revision,'showTitle':show['title'],'episodeTitle':e['title'],'season':e['season'],'number':e['number'],'summary':r['summary'],'text':f"{show['title']} — {e['title']}\n{r['summary']}",'provider':'Wikipedia','sourceUrl':r['sourceUrl'],'license':'CC BY-SA 4.0','match':{'method':'reviewed-episode-crosswalk','providerEpisodeId':r['providerEpisodeId'],'providerEpisodeTitle':r['title'],'providerSeason':e['season'],'providerNumber':e['number'],'sourceRevision':r['revision'],'sourceAnchor':r['anchor'],'identityUrl':r['identityUrl']}}
 docs.append({'evidenceId':digest(canonical_bytes(record)),**record,'fetchedAt':now})
corpus={'version':1,'catalogRevision':revision,'generatedAt':now,'documents':docs};validate_corpus(corpus);pathlib.Path('/tmp/gi-joe-expanded-corpus.json').write_text(json.dumps(corpus,ensure_ascii=False,separators=(',',':'))+'\n');report={'previous':len(previous['documents']),'preserved':len(previous['documents'])-len(removed),'rebound':len(rebound),'withheld':len(removed),'added':len(rows),'total':len(docs),'catalogRevision':revision,'maximumReservationMicrousd':sum(document_reservation(d['text']) for d in docs),'scope':'Whole-episode summaries, not transcripts or timed scene search'};pathlib.Path('docs/gi-joe-search/corpus-review.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
