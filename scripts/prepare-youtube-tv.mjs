// Produce a local preview against the exact shared snapshot used in review.
// This command has no publication or network capability.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { frozenCatalog } from './catalog-publisher.mjs';
import { opensOnYouTube, stationSource } from '../src/domain.mjs';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw Error('Provide the reviewed base snapshot path and a new output path.');
const base = frozenCatalog(JSON.parse(await readFile(input, 'utf8')));
assert.equal(base.revision, '05e2656b4a8fcb372f9005d4693e41a21f07d62a5e2c49a0d017ade14ff34405',
  'The base changed. Review the new edition before applying these matches.');
const file = new URL('../docs/youtube-tv-1220/review.jsonl', import.meta.url);
const rows = (await readFile(file, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
const shows = new Map(base.catalog.shows.map(show => [show.id, show]));
for (const key of ['episode', 'url', 'guide']) assert.equal(new Set(rows.map(r => r[key])).size, 564);
assert.equal(rows.length, 564);

for (const r of rows) {
  const show = shows.get(r.showId);
  assert.equal(show.title, r.show);
  let episode = show.episodes.find(e => e.id === r.episode);
  if (r.action === 'New') {
    assert(!episode);
    episode = {id: r.episode, title: r.title, season: r.season, number: r.number,
      durationSeconds: r.seconds, group: '', kind: 'episode', sources: []};
    show.episodes.push(episode);
  } else {
    assert.equal(r.action, 'Alternate');
    assert(episode && !episode.group);
    if (r.showId === 'starsky-hutch') {
      assert.equal(episode.season, 0);
      episode.season = r.season;
      episode.number = r.number;
    }
    // All Archive sources in the 209 matched cartoon and Love Boat rows
    // belonged to unavailable items. Preserve their attribution URLs.
    for (const src of episode.sources) {
      if (src.provider === 'archive') src.availability = 'unverified';
    }
  }
  const source = {id: r.source, provider: 'youtube', url: r.url, availability: 'unverified'};
  assert(opensOnYouTube(source));
  episode.group = 'Open in YouTube · ' + r.check;
  episode.sources.unshift(source);
  assert.equal(stationSource(episode), null);
}
const result = frozenCatalog(base.catalog);
assert.equal(result.revision, 'e33433dd4768b4e16034d5b4d678b487af4b1c679289a711099256ecfe5b4ff4');
await writeFile(output, result.text, {flag: 'wx'});
console.log(result.revision);
