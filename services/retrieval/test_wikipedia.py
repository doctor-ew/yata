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
