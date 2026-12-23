import {readFile} from 'node:fs/promises';

export function readDirectory(){
  return readFile(new URL('../as/index.html',import.meta.url),'utf8');
}

// Reuse the launcher's CSP, Buddy configuration, player controls and attribution.
export async function gamesPage(arcade){
  const template=await readFile(new URL('../as/games.html',import.meta.url),'utf8');
  const head=arcade.match(/<head>(.*?)<\/head>/s)?.[1];
  const credits=arcade.indexOf('<section id="about"');
  const cartridge=arcade.indexOf('<dialog id="cartridge-dialog"');
  const player=arcade.indexOf('<dialog id="game-dialog"');
  if(!head||credits<0||cartridge<credits||player<cartridge)throw Error('Missing shared Arcade markup');
  return template.replace('<!-- launcher-head -->',head.replace('<meta charset=', '<base href="/arcade/"><meta charset=').replace(/<title>.*?<\/title>|<link rel="manifest"[^>]*>/g,'').replace('#211725','#050505'))
    .replace('<!-- credits-and-player -->',arcade.slice(credits,cartridge)+arcade.slice(player));
}
