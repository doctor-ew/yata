"""Build a cited, reviewed identity crosswalk. Does not publish or invoke models."""
import json,re,hashlib,pathlib,datetime
from bs4 import BeautifulSoup
OUT=pathlib.Path('docs/gi-joe-search');OUT.mkdir(exist_ok=True)
live=json.load(open('/tmp/gi-joe-live.json'));catalog=live['catalog'];show=next(s for s in catalog['shows'] if s['id']=='gi-joe')
html=pathlib.Path('/tmp/gi-joe-wikipedia.html').read_text();revision=re.search(r'wgRevisionId\\?":(\d+)',html).group(1)
soup=BeautifulSoup(html,'html.parser');wiki=[]
for row in soup.select('tr.vevent')[:95]:
 title=row.select_one('.summary').get_text(' ',strip=True).strip('"');nxt=row.find_next_sibling('tr');desc=nxt.select_one('.description') if nxt else None
 assert desc is not None,title
 for sup in desc.select('sup'):sup.decompose()
 summary=desc.get_text(' ',strip=True).split('Note:')[0].strip();assert 30<len(summary)<=3000,title
 wiki.append({'title':title,'anchor':row.select_one('th')['id'],'summary':summary})
provider=json.load(open('/tmp/yata-gi-joe-coverage-20261214/provider-cache/6880.json'))['episodes'][:95]
def norm(t):
 t=re.sub(r'^\d+(?:-\d+)?\.\s*','',t.lower()).replace('gamesmaster','gamemaster').replace('a real american hero','the m.a.s.s. device')
 t=re.sub(r'part ii\b','part 2',t);t=re.sub(r'part i\b','part 1',t)
 return re.sub('[^a-z0-9]','',t.replace('the ','').replace('part ','').replace('&','and').replace('pt ',''))
rows=[]
for w,p in zip(wiki,provider):
 assert norm(w['title'])==norm(p['name']),(w['title'],p['name'])
 candidates=[e for e in show['episodes'] if e['id'].startswith('episode-') and 2394<=int(e['id'][8:])<=2582 and norm(e['title']) in [norm(w['title']),norm(w['title'].split(':')[0])]]
 assert len(candidates)==1,(w['title'],len(candidates))
 e=candidates[0];assert 1200<e['durationSeconds']<1800,e['title']
 old={'title':e['title'],'season':e['season'],'number':e['number']}
 e.update(title=p['name'],season=p['season'],number=p['number'])
 rows.append({'episodeId':e['id'],'previous':old,'title':p['name'],'season':p['season'],'number':p['number'],'sourceId':e['sources'][0]['id'],'playbackUrl':e['sources'][0]['url'],'durationSeconds':e['durationSeconds'],'providerEpisodeId':p['id'],'identityUrl':p['url'],'summary':w['summary'],'sourceUrl':f'https://en.wikipedia.org/w/index.php?title=List_of_G.I._Joe:_A_Real_American_Hero_episodes&oldid={revision}#{w["anchor"]}','provider':'Wikipedia','license':'CC BY-SA 4.0','providerTitle':w['title'],'anchor':w['anchor'],'revision':revision})
youtube=json.load(open('docs/gi-joe-search/youtube-verification.json'))
for r in rows:
 matches=[y for y in youtube if norm(y['title'].split('|')[0]) in [norm(r['providerTitle']),norm(r['providerTitle'].split(':',1)[-1])]]
 assert len(matches)==1,r['title']
 y=matches[0];assert y['author']=='Hasbro' and y['channelId']=='UC-r13SLLdZtZNmuC2bMnlmw' and y['status']=='OK' and y['playableInEmbed'] and y['usAvailable']
 assert 1200<y['durationSeconds']<1800 and abs(y['durationSeconds']-r['durationSeconds'])<120
 e=next(e for e in show['episodes'] if e['id']==r['episodeId'])
 source={'id':'youtube-'+y['videoId'],'provider':'youtube','url':y['url'],'availability':'verified'}
 e['sources']=[source]+[dict(x,availability='unverified') if any('/'+item+'/' in x['url'] for item in ['gi-joe-1','gi-joe-2','gi-joe-3']) else x for x in e['sources']]
 e['durationSeconds']=y['durationSeconds'];r.update(sourceId=source['id'],playbackUrl=source['url'],durationSeconds=y['durationSeconds'])
assert len(rows)==95 and len({r['episodeId'] for r in rows})==95
OUT.joinpath('episode-evidence.json').write_text(json.dumps({'attribution':'Wikipedia contributors; text normalized to plain text, reference markers and trailing production notes removed. Adaptations licensed CC BY-SA 4.0.','licenseUrl':'https://creativecommons.org/licenses/by-sa/4.0/','sourceRevision':revision,'rows':rows},indent=2)+'\n')
pathlib.Path('/tmp/gi-joe-candidate-raw.json').write_text(json.dumps(catalog))
print({'mapped':len(rows),'revision':revision,'catalogBase':live['revision']})
