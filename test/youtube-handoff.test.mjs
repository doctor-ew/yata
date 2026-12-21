import test from 'node:test';
import assert from 'node:assert/strict';
import { opensOnYouTube, stationSource } from '../src/domain.mjs';

const source = {id:'yt-open-flXLK8Vb31M', provider:'youtube', availability:'unverified', url:'https://www.youtube.com/watch?v=flXLK8Vb31M'};

test('YouTube handoffs stay out of rotation and do not displace playable sources', () => {
  assert.equal(opensOnYouTube(source),true);
  assert.equal(stationSource({sources:[source]}),null);
  const archive = {provider:'archive',availability:'verified',url:'https://archive.org/download/test/test.mp4'};
  assert.equal(stationSource({sources:[source,archive]}),archive);
  assert.equal(opensOnYouTube(archive),false);
  const checked = {...source,availability:'verified'};
  assert.equal(opensOnYouTube(checked),false);
  assert.equal(stationSource({sources:[checked]}),checked);
});

test('ordinary unverified videos, other IDs and playlists keep existing behavior', () => {
  for (const id of ['source-1','yt-open-2CqemAT4iwI']) assert.equal(opensOnYouTube({...source,id}),false);
  assert.equal(opensOnYouTube({...source,url:'https://www.youtube.com/playlist?list=PLS03fq25kjlSutAJSCx0B-4guWvyqjOqj'}),false);
});
