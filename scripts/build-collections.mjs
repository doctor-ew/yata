import {mkdir,mkdtemp,readFile,writeFile,copyFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {buildArcade} from './build-arcade.mjs';
import {readDirectory,gamesPage} from './collections.mjs';

const out=process.argv[2];
if(!out)throw Error('Specify a new output directory');
const tmp=await mkdtemp(path.join(tmpdir(),'yata-shell-'));
try{
  await buildArcade(tmp,{shellOnly:true});
  await mkdir(out);
  await mkdir(path.join(out,'as/games'),{recursive:true});
  await mkdir(path.join(out,'arcade'));
  for(const file of ['index.html','arcade.mjs']){
    await copyFile(path.join(tmp,file),path.join(out,'arcade',file));
  }
  await writeFile(path.join(out,'as/index.html'),await readDirectory());
  const html=await readFile(path.join(tmp,'index.html'),'utf8');
  await writeFile(path.join(out,'as/games/index.html'),await gamesPage(html));
}finally{await rm(tmp,{recursive:true,force:true});}
