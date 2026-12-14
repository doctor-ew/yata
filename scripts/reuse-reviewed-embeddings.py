"""Copy validated embeddings only when model, dimensions and complete input text match."""
import sys,json,pathlib,concurrent.futures,boto3
sys.path.insert(0,'services/retrieval');from core import validate_corpus,validate_embedding,MODEL,DIMENSIONS
old=validate_corpus(json.load(open('/tmp/yata-current-corpus.json')));new=validate_corpus(json.load(open('/tmp/gi-joe-expanded-corpus.json')));staged=validate_corpus(json.load(open('/tmp/gi-joe-staged-corpus.json')));bytext={d['text']:d for d in staged['documents'][:4191]};s=boto3.Session(region_name='us-east-1');assert s.client('sts').get_caller_identity()['Account']=='432230020714';s3=s.client('s3');bucket=json.load(open('/tmp/gi-joe-retrieval-deploy.json'))['outputs']['EvidenceBucket']
def copy(d):
 previous=bytext.get(d['text'])
 if not previous:return 'new-text'
 try:
  raw=s3.get_object(Bucket=bucket,Key='embeddings/'+previous['evidenceId']+'.json')['Body'].read();value=json.loads(raw);assert value['model']==MODEL and value['dimensions']==DIMENSIONS;validate_embedding(value)
 except s3.exceptions.NoSuchKey:return 'no-cache'
 try:s3.put_object(Bucket=bucket,Key='embeddings/'+d['evidenceId']+'.json',Body=raw,ContentType='application/json',IfNoneMatch='*');return 'reused'
 except s3.exceptions.ClientError as e:
  if e.response['Error']['Code']=='PreconditionFailed':return 'already-present'
  raise
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:results=list(pool.map(copy,new['documents']))
from collections import Counter
report={'scope':'Exact text equality plus model/dimension validation from staged snapshot','results':dict(Counter(results))};pathlib.Path('docs/gi-joe-search/embedding-reuse.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
