// Shared v1 contract. The publisher chooses the rules; this ceiling is a
// compatibility/safety invariant, not a second independently mutable policy.
export const AD_POOL_IDS=Object.freeze(['vintage-prime-time-bumps','vintage-auto-bumps','vintage-beer-bumps']);
const [general,auto,beer]=AD_POOL_IDS;
const kids=Object.freeze(['vintage-commercials','nickelodeon-bumps']);
const ceiling=Object.freeze({
  cartoons:kids,nick:kids,action:[general,auto,beer],scifi:[general,auto],
  seventies:[general,auto,beer],comedy:[general],drama:[general,beer],
  'game-shows':[general],'late-night':[general,beer,'adult-swim-bumps']
});
for(const ids of Object.values(ceiling))Object.freeze(ids);
const nickShows=new Set(['ycdtotv','turkey-tv','double-dare','out-control','salute-shorts','hey-dude','pete-pete']);
export const isKidsProgram=show=>show.channel==='cartoons'||show.channel==='nick'||nickShows.has(show.id);
export const SAFE_OFFLINE_POLICY=Object.freeze({version:1,revision:'0'.repeat(64),rules:Object.freeze({cartoons:kids,nick:kids})});

export function validateCommercialPolicy(raw){
  if(raw?.version!==1||typeof raw.revision!=='string'||! /^[a-f0-9]{64}$/.test(raw.revision)||
      !raw.rules||typeof raw.rules!=='object'||Array.isArray(raw.rules))throw Error('Invalid commercial policy.');
  const rules=Object.create(null);
  for(const [channel,ids] of Object.entries(raw.rules)){
    if(!Object.hasOwn(ceiling,channel)||!Array.isArray(ids)||ids.length>ceiling[channel].length||
       new Set(ids).size!==ids.length||ids.some(id=>!ceiling[channel].includes(id)))throw Error('Invalid commercial routing for '+channel+'.');
    rules[channel]=[...ids];
  }
  return {version:1,revision:raw.revision,rules};
}
export function eligibleAdPools(show,policy){
  const channel=nickShows.has(show.id)?'nick':show.channel;
  // Only the previous themed client (during rolling deployment) can lack a
  // policy with its pools present. Ordinary new clients always carry policy.
  const rules=policy?.rules??ceiling;
  return Object.hasOwn(rules,channel)?rules[channel]:[];
}
