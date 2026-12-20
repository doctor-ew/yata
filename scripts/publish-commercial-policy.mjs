// Owner-only publishing boundary. Validate the whole snapshot before the single
// conditional S3 PUT. No catalog edits or media hosting.
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {commercialRevision,validateCommercialFeed} from '../src/themed-ad-overlay.mjs';
const config=JSON.parse(await readFile(new URL('../deploy/aws-static.json',import.meta.url),'utf8'));
const args=process.argv.slice(2),source=args[0],expected=args[1];
if(!source||!expected||args.length!==2||!(expected==='new'||/^"[a-f0-9]{32}(?:-\d+)?"$/.test(expected)))throw Error('Usage: node scripts/publish-commercial-policy.mjs REVIEWED_JSON EXPECTED_ETAG (or new)');
const raw=JSON.parse(await readFile(source,'utf8'));
raw.revision=await commercialRevision(raw.rules,raw.pools);
await validateCommercialFeed(raw);
const aws=async a=>JSON.parse((await promisify(execFile)('aws',[...a,'--region',config.region,'--output','json'],{maxBuffer:2_000_000})).stdout);
const identity=await aws(['sts','get-caller-identity']);
if(identity.Account!==config.account)throw Error('Unexpected AWS account.');
const key=config.base.slice(1)+'data/commercial-policy-v1.json';
const dir=await mkdtemp(path.join(tmpdir(),'yata-commercial-policy-'));
try{
 const file=path.join(dir,'feed.json');
 await writeFile(file,JSON.stringify(raw,null,2)+'\n');
 const receipt=await aws(['s3api','put-object','--bucket',config.bucket,'--key',key,'--body',file,'--expected-bucket-owner',config.account,
   '--content-type','application/json; charset=utf-8','--cache-control','no-cache, max-age=0, must-revalidate',
   ...(expected==='new'?['--if-none-match','*']:['--if-match',expected])]);
 const invalidation=await aws(['cloudfront','create-invalidation','--distribution-id',config.distribution,'--paths','/'+key]);
 console.log(JSON.stringify({revision:raw.revision,etag:receipt.ETag,invalidation:invalidation.Invalidation.Id},null,2));
}finally{await rm(dir,{recursive:true,force:true});}
