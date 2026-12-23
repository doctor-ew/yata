import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {handleArcade} from '../arcade-server.mjs';

test('collection build only emits the launchers, directory and controller',async()=>{
  const tmp=await mkdtemp(path.join(tmpdir(),'collections-'));
  try{
    const out=path.join(tmp,'release');
    execFileSync(process.execPath,['scripts/build-collections.mjs',out]);
    const paths=await readdir(out,{recursive:true});
    assert.deepEqual(paths.filter(p=>p.includes('.')).sort(),[
      'arcade/arcade.mjs','arcade/index.html','as/games/index.html','as/index.html'
    ]);
    const page=await readFile(path.join(out,'as/games/index.html'),'utf8');
    assert.match(page,/Content-Security-Policy.*challenges.cloudflare.com.*<base href="\/arcade\/">/);
    for(const marker of ['id="game-dialog"','data-filter="athf"','Ruffle MIT license','buddy.mjs','href="/arcade/"'])assert.ok(page.includes(marker),marker);
    const directory=await readFile(path.join(out,'as/index.html'),'utf8');
    for(const html of [page,directory])assert.ok(html.includes('href="/shuttlebay/athflb/index.html"'));
    assert.match(page,/id="shuffle" disabled/);
    assert.doesNotMatch(page,/cartridge-dialog|rel="manifest"/);
  }finally{await rm(tmp,{recursive:true,force:true});}
});

test('directory and games routes use the existing host and method restrictions',async()=>{
  for(const url of ['/as','/as/','/as/games/','/as/games?show=athf','/as/games/index.html']){
    for(const [host,method,status] of [['127.0.0.1:3000','GET',200],['example.org','GET',403],['127.0.0.1:3000','POST',405]]){
      let actual;
      const res={writeHead(code){actual=code;return this},end(){}};
      assert.ok(await handleArcade({url,method,headers:{host}},res));
      assert.equal(actual,status);
    }
  }
  assert.equal(await handleArcade({url:'/as/santana/'},{}),false);
});
