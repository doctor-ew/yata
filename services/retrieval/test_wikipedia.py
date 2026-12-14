import unittest,copy
import core
from test_retrieval import document
class WikipediaTests(unittest.TestCase):
 def fixture(self):
  d=document();d.update(showId='gi-joe',provider='Wikipedia',license='CC BY-SA 4.0',sourceUrl='https://en.wikipedia.org/w/index.php?title=List_of_G.I._Joe:_A_Real_American_Hero_episodes&oldid=1381928546#ep39');d['match'].update(method='reviewed-episode-crosswalk',sourceRevision='1381928546',sourceAnchor='ep39');return self.hash(d)
 def hash(self,d):
  d['evidenceId']=core.digest(core.canonical_bytes({k:v for k,v in d.items() if k not in ['evidenceId','fetchedAt']}));return d
 def test_valid_and_tampered_provenance(self):
  d=self.fixture();core.validate_corpus({'version':1,'catalogRevision':d['catalogRevision'],'documents':[d]})
  for change in [{'sourceUrl':d['sourceUrl'].replace('en.wikipedia.org','evil.example')},{'license':'CC0'},{'showId':'other'}]:
   bad=self.hash(dict(d,**change))
   with self.assertRaises(ValueError):core.validate_corpus({'version':1,'catalogRevision':d['catalogRevision'],'documents':[bad]})
  bad=copy.deepcopy(d);bad['match']['sourceRevision']='1';self.hash(bad)
  with self.assertRaises(ValueError):core.validate_corpus({'version':1,'catalogRevision':d['catalogRevision'],'documents':[bad]})

class StoryRankingTests(unittest.TestCase):
 def corpus(self):
  import json,pathlib
  rows=json.loads((pathlib.Path(__file__).resolve().parents[2]/'docs/gi-joe-search/episode-evidence.json').read_text())['rows']
  return [{'showId':'gi-joe','showTitle':'G.I. Joe: A Real American Hero','episodeTitle':r['title'],'summary':r['summary'],'evidenceId':core.digest(r['episodeId'].encode()),'text':'G.I. Joe: A Real American Hero — '+r['title']+'\n'+r['summary'],'match':{'providerEpisodeTitle':r['title']}} for r in rows]
 def test_plot_words_outrank_common_cobra_titles(self):
  docs=self.corpus()
  self.assertLessEqual(len(core.jev_candidates(docs,'Find GI Joe with a rock band')),40)
  for query,title in [('Find the GI Joe episode where Cobra forms a rock band','Cold Slither'),('Find the G.I. Joe episode where Storm Shadow discovers Excalibur','Excalibur'),('Find the G.I. Joe episode where Barbecue gets mysterious phone calls','The Viper is Coming')]:
   with self.subTest(query=query):self.assertEqual(core.jev_candidates(docs,query)[0]['episodeTitle'],title)
 def test_initialisms_and_subtitle_free_names_are_scoped(self):
  docs=self.corpus();other=dict(docs[0],showId='other',showTitle='Something Else');self.assertEqual(len(core.named_series_documents(docs+[other],'Find GI Joe with a rock band')),95);self.assertEqual(core.named_series_documents(docs,'Find an unrelated story'),[])
 def test_vector_input_keeps_plot_and_removes_series_boilerplate(self):
  self.assertEqual(core.story_query(self.corpus(),'Find the G.I. Joe episode where Cobra forms a rock band'),'cobra forms rock band')
 def test_generic_series_terms_do_not_corroborate_a_fabricated_plot(self):
  docs=self.corpus();byid={d['evidenceId']:d for d in docs};rows=[{'evidenceId':d['evidenceId'],'distance':0.5+i*.001}for i,d in enumerate(docs[:5])];self.assertEqual(core.semantic_candidates(rows,byid,'Find the G.I. Joe episode where Cobra hosts a baking contest on Neptune'),[]);self.assertEqual(core.semantic_candidates(rows[:1],byid,'Find the G.I. Joe episode where Cobra hosts a baking contest on Neptune'),[])

 def test_semantic_neighbors_from_another_show_cannot_escape_explicit_scope(self):
  docs=self.corpus();other=dict(docs[0],showId='other',showTitle='Other Series',evidenceId='a'*64);byid={d['evidenceId']:d for d in docs+[other]};self.assertEqual(core.semantic_candidates([{'evidenceId':other['evidenceId'],'distance':0.1}],byid,'Find the GI Joe episode with a magic sword'),[])
